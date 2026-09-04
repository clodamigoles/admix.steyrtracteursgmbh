import { Order, AppInfos } from "@/models"
import dbConnect from "@/lib/mongodb"
import { genererNumeroCommande } from "@/lib/orderNumber"
import { getInfosBancairesActuelles, appliquerInfosBancaires } from "@/lib/infosBancaires"

export default async function handler(req, res) {
    const { method } = req

    await dbConnect()

    switch (method) {
        case "POST":
            try {
                const {
                    nom,
                    prenom,
                    email,
                    telephone,
                    numeroRue,
                    rue,
                    codePostal,
                    ville,
                    canton,
                    pays,
                    annonceId,
                    annonceTitre,
                    annoncePrice,
                    annonceDevise,
                    message,
                } = req.body

                // Validation des champs requis
                if (!nom || !prenom || !email || !telephone || !rue || !codePostal || !ville || !annonceId || !annoncePrice) {
                    return res.status(400).json({
                        success: false,
                        message: "Tous les champs requis doivent être renseignés",
                    })
                }

                // Récupérer les coordonnées bancaires configurées depuis l'admin
                let titulaire = ''
                let iban = ''
                let bic = ''

                try {
                    const [dbTitulaire, dbIban, dbBic] = await Promise.all([
                        AppInfos.getValue('BANK_TITULAIRE'),
                        AppInfos.getValue('IBAN'),
                        AppInfos.getValue('BIC'),
                    ])

                    if (dbTitulaire) titulaire = String(dbTitulaire).trim()
                    if (dbIban) iban = String(dbIban).trim()
                    if (dbBic) bic = String(dbBic).trim()
                } catch (dbError) {
                    console.warn('⚠️ Erreur récupération infos bancaires:', dbError)
                }

                // Générer la référence de virement (format D7202XXX)
                let numeroCommande = null
                try {
                    numeroCommande = await genererNumeroCommande()
                } catch (numeroError) {
                    console.warn('⚠️ Erreur génération numéro de commande:', numeroError)
                }

                // Créer la commande avec les infos bancaires de la DB
                const order = await Order.create({
                    numeroCommande,
                    nom,
                    prenom,
                    email,
                    telephone,
                    numeroRue: numeroRue || "_",
                    rue,
                    codePostal,
                    ville,
                    canton,
                    pays: pays || "Autriche",
                    annonceId,
                    annonceTitre,
                    annoncePrice,
                    annonceDevise: annonceDevise || "EUR",
                    message,
                    statut: "en_attente",
                    infoBancaires: {
                        titulaire,
                        iban,
                        bic,
                        montant: annoncePrice,
                        devise: annonceDevise || "EUR",
                        dateEnvoi: new Date(),
                    },
                })

                // Envoyer les emails de confirmation (ne pas attendre pour ne pas bloquer)
                try {
                    const orderWithData = await Order.findById(order._id).populate({
                        path: "annonceId",
                        select: "titre marque modele prix devise photos vendeurId",
                        populate: {
                            path: "vendeurId",
                            select: "nom email telephone ville",
                        },
                    })
                    
                    // Import des fonctions d'email
                    const { envoyerEmailConfirmationClient, envoyerEmailNotificationAdmin } = require('@/utils/orderEmails')
                    
                    await envoyerEmailConfirmationClient(orderWithData)
                    await envoyerEmailNotificationAdmin(orderWithData)
                    
                    console.log('✅ Emails de confirmation envoyés')
                } catch (emailError) {
                    console.error('⚠️ Erreur envoi emails (commande créée quand même):', emailError)
                }

                res.status(201).json({
                    success: true,
                    message: "Commande créée avec succès",
                    data: order,
                })
            } catch (error) {
                console.error("❌ Erreur création commande:", error)
                res.status(400).json({
                    success: false,
                    message: "Erreur lors de la création de la commande",
                    error: error.message,
                })
            }
            break

        case "GET":
            try {
                const { page = 1, limit = 20, statut, annonceId } = req.query

                const filter = {}

                if (statut) filter.statut = statut
                if (annonceId) filter.annonceId = annonceId

                const pageNum = Number.parseInt(page)
                const limitNum = Number.parseInt(limit)
                const skip = (pageNum - 1) * limitNum

                const orders = await Order.find(filter)
                    .populate("annonceId", "titre prix devise")
                    .sort({ createdAt: -1 })
                    .limit(limitNum)
                    .skip(skip)

                const total = await Order.countDocuments(filter)

                // Coordonnées bancaires lues en temps réel depuis le paramétrage
                const infos = await getInfosBancairesActuelles()

                res.status(200).json({
                    success: true,
                    data: orders.map((o) => appliquerInfosBancaires(o, infos)),
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        pages: Math.ceil(total / limitNum),
                    },
                })
            } catch (error) {
                console.error("❌ Erreur récupération commandes:", error)
                res.status(400).json({
                    success: false,
                    message: "Erreur lors de la récupération des commandes",
                    error: error.message,
                })
            }
            break

        default:
            res.status(400).json({
                success: false,
                message: "Méthode non autorisée",
            })
            break
    }
}