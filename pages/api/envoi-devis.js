/**
 * Envoi au client du devis et de la facture (PDF), depuis un devis ou une commande.
 *
 * GET  ?type=devis|order&id=…      valeurs par défaut du formulaire
 * POST { type, id, apercu, … }     apercu = true : renvoie les PDF sans rien envoyer
 *
 * Réservé aux administrateurs connectés.
 */

import mongoose from "mongoose"
import { put } from "@vercel/blob"
import { connectDB } from "@/lib/mongodb"
import { Devis, Order, AppInfos } from "@/models"
import { withAuth } from "@/lib/middleware/auth"
import { BRAND, sendMail, renderEmail, paragraph, heading, dataTable, callout, notice, button, esc, siteUrl } from "@/lib/emailTheme"
import { genererPdf } from "@/lib/pdfDocuments"
import { LANGUES, DEVISES, textes, formatMontant, formatDateLangue } from "@/lib/facturation"
import { DELAI_PAIEMENT_JOURS } from "@/constants/orderStatus"

export default withAuth(async function handler(req, res) {
    if (!["GET", "POST"].includes(req.method)) {
        res.setHeader("Allow", "GET, POST")
        return res.status(405).json({ success: false, error: "Méthode non autorisée" })
    }

    try {
        await connectDB()

        const source = req.method === "GET" ? req.query : req.body || {}
        const { type, id } = source
        if (!["devis", "order"].includes(type) || !mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, error: "Demande invalide" })
        }

        const Modele = type === "devis" ? Devis : Order
        const dossier = await Modele.findById(id)
            .populate({ path: "annonceId", select: "titre marque modele prix devise" })
            .lean()
        if (!dossier) {
            return res.status(404).json({ success: false, error: "Dossier introuvable" })
        }

        const reglages = await lireReglages()

        if (req.method === "GET") {
            return res.status(200).json({ success: true, data: valeursParDefaut(type, dossier, reglages) })
        }

        return await traiter(res, { type, Modele, dossier, reglages, saisie: req.body })
    } catch (error) {
        console.error("Erreur envoi devis + facture:", error)
        return res.status(500).json({ success: false, error: `Erreur serveur : ${error.message}` })
    }
})

async function lireReglages() {
    const cles = ["BANK_TITULAIRE", "IBAN", "BIC", "BANK_NAME", "COMPANY_UID"]
    const [titulaire, iban, bic, nom, uid] = await Promise.all(
        cles.map(async (cle) => String((await AppInfos.getValue(cle)) || "").trim()),
    )
    return { banque: { titulaire: titulaire || BRAND.name, iban, bic, nom }, uid }
}

function valeursParDefaut(type, dossier, { banque, uid }) {
    const annonce = dossier.annonceId || {}
    const precedent = dossier.envoiDevis || {}
    const reponse = dossier.reponseAdmin || {}
    const info = dossier.infoBancaires || {}

    return {
        montant:
            precedent.montant ??
            (type === "devis" ? reponse.montantAPayer ?? annonce.prix : info.montant ?? dossier.annoncePrice) ??
            "",
        devise:
            precedent.devise ||
            (type === "devis" ? reponse.devise : info.devise || dossier.annonceDevise) ||
            annonce.devise ||
            "EUR",
        tva: precedent.tva ?? 0,
        langue: precedent.langue || reponse.langue || "",
        echeanceJours: precedent.echeanceJours ?? DELAI_PAIEMENT_JOURS,
        note: precedent.note || "",
        // Commandes : la page client affiche toujours les coordonnées des paramètres
        iban: (type === "devis" && reponse.iban) || banque.iban,
        bic: (type === "devis" && reponse.bic) || banque.bic,
        titulaire: banque.titulaire,
        uidSociete: uid,
        dejaEnvoye: precedent.dateEnvoi || null,
        numeroFacture: precedent.numeroFacture || null,
    }
}

async function prochainNumeroFacture(annee) {
    const compteur = await AppInfos.findOneAndUpdate(
        { key: `FACTURE_SEQUENCE_${annee}` },
        {
            $inc: { value: 1 },
            $setOnInsert: { description: `Compteur des factures ${annee}`, category: "settings", isActive: true },
        },
        { new: true, upsert: true },
    )
    return `F-${annee}-${String(compteur.value).padStart(4, "0")}`
}

async function traiter(res, { type, Modele, dossier, reglages, saisie }) {
    const erreur = (message) => res.status(400).json({ success: false, error: message })

    const apercu = saisie.apercu === true
    const langue = saisie.langue
    const devise = saisie.devise
    const montant = Math.round(Number(saisie.montant) * 100) / 100
    const tva = Number(saisie.tva) || 0
    const echeanceJours = Number(saisie.echeanceJours)
    const note = String(saisie.note || "").trim().slice(0, 1000)

    if (!LANGUES.includes(langue)) return erreur("Veuillez choisir la langue")
    if (!DEVISES.includes(devise)) return erreur("Devise invalide")
    if (!(montant > 0)) return erreur("Le montant doit être supérieur à 0")
    if (tva < 0 || tva > 100) return erreur("Taux de TVA invalide")
    if (!Number.isInteger(echeanceJours) || echeanceJours < 0 || echeanceJours > 365) return erreur("Échéance invalide")

    const banque = { ...reglages.banque }
    if (type === "devis") {
        banque.iban = String(saisie.iban || "").trim()
        banque.bic = String(saisie.bic || "").trim()
    }
    if (!banque.iban || !banque.bic) return erreur("IBAN et BIC requis (voir Paramètres)")

    const t = textes(langue)
    const annonce = dossier.annonceId || {}
    const suffixe = String(dossier._id).slice(-8).toUpperCase()
    const reference = type === "devis" ? `DEV-${suffixe}` : dossier.numeroCommande || `CMD-${suffixe}`
    const numeroDevis = `DEV-${type === "devis" ? suffixe : reference}`

    // Le numéro de facture est conservé tant que les chiffres ne changent pas
    const precedent = dossier.envoiDevis || {}
    const identique =
        precedent.numeroFacture && precedent.montant === montant && precedent.devise === devise && (precedent.tva || 0) === tva
    const date = identique && precedent.dateFacture ? new Date(precedent.dateFacture) : new Date()
    const numeroFacture = identique
        ? precedent.numeroFacture
        : apercu
          ? "F-APERCU"
          : await prochainNumeroFacture(date.getFullYear())
    const echeance = new Date(Date.now() + echeanceJours * 86400000)

    const nomClient = [dossier.prenom, dossier.nom].filter(Boolean).join(" ")
    const adresse = (a) => [
        [a.numeroRue, a.rue].filter((v) => v && v !== "_").join(" "),
        a.complementAdresse,
        [a.codePostal, a.ville].filter(Boolean).join(" "),
        [a.canton, a.pays].filter(Boolean).join(", "),
    ]
    const livraison = dossier.livraisonDifferente && dossier.adresseLivraison

    const donnees = {
        langue,
        date,
        echeance,
        reference,
        client: [dossier.entreprise || nomClient, dossier.entreprise && nomClient, ...adresse(dossier), dossier.email, `${t.tel} ${dossier.telephone}`],
        livraison: livraison
            ? [[livraison.prenom, livraison.nom].filter(Boolean).join(" ") || nomClient, livraison.entreprise, ...adresse(livraison)]
            : null,
        article: {
            titre: annonce.titre || dossier.annonceTitre || "-",
            marque: annonce.marque,
            modele: annonce.modele,
        },
        montant,
        devise,
        tva,
        banque,
        note,
        uidSociete: reglages.uid,
    }

    const [pdfDevis, pdfFacture] = await Promise.all([
        genererPdf("devis", { ...donnees, numero: numeroDevis }),
        genererPdf("facture", { ...donnees, numero: numeroFacture }),
    ])
    const fichiers = [
        { filename: `${t.fichierDevis}-${numeroDevis}.pdf`, content: pdfDevis, contentType: "application/pdf" },
        { filename: `${t.fichierFacture}-${numeroFacture}.pdf`, content: pdfFacture, contentType: "application/pdf" },
    ]

    if (apercu) {
        return res.status(200).json({
            success: true,
            data: fichiers.map((f) => ({ nom: f.filename, base64: f.content.toString("base64") })),
        })
    }

    // Enregistré avant l'envoi : un nouvel essai après un échec SMTP réutilise le numéro
    const envoi = { numeroFacture, dateFacture: date, montant, devise, tva, langue, echeanceJours, note }
    await Modele.updateOne(
        { _id: dossier._id },
        { envoiDevis: { ...envoi, dateEnvoi: identique ? precedent.dateEnvoi : undefined } },
    )

    await envoyerEmail({ type, dossier, donnees, nomClient, numeroFacture, fichiers })

    const miseAJour = { "envoiDevis.dateEnvoi": new Date() }
    if (type === "order") {
        Object.assign(miseAJour, {
            "infoBancaires.titulaire": banque.titulaire,
            "infoBancaires.iban": banque.iban,
            "infoBancaires.bic": banque.bic,
            "infoBancaires.montant": montant,
            "infoBancaires.devise": devise,
            "infoBancaires.emailEnvoye": true,
            "infoBancaires.dateEmailEnvoye": new Date(),
        })
    } else {
        Object.assign(miseAJour, {
            "reponseAdmin.iban": banque.iban,
            "reponseAdmin.bic": banque.bic,
            "reponseAdmin.montantAPayer": montant,
            "reponseAdmin.devise": devise,
            "reponseAdmin.langue": langue,
            "reponseAdmin.dateReponse": new Date(),
            "reponseAdmin.emailEnvoye": true,
            "reponseAdmin.dateEmailEnvoye": new Date(),
        })
        if (["nouveau", "en_cours", "expire", "refuse"].includes(dossier.statut)) miseAJour.statut = "envoye"

        // Copie du devis pour le lien de téléchargement de la page client
        try {
            const blob = await put(fichiers[0].filename, pdfDevis, {
                access: "public",
                contentType: "application/pdf",
                addRandomSuffix: true,
            })
            miseAJour["reponseAdmin.contrat"] = blob.url
        } catch (error) {
            console.warn("Copie du devis non enregistrée (email déjà envoyé):", error.message)
        }
    }
    await Modele.updateOne({ _id: dossier._id }, miseAJour)

    return res.status(200).json({ success: true, message: `Devis et facture ${numeroFacture} envoyés à ${dossier.email}` })
}

async function envoyerEmail({ type, dossier, donnees, nomClient, numeroFacture, fichiers }) {
    const { langue, reference, montant, devise, banque, article, echeance } = donnees
    const t = textes(langue)
    const e = t.email
    const total = formatMontant(montant, devise, langue)

    const { html, text } = renderEmail({
        lang: langue,
        eyebrow: e.eyebrow,
        title: e.titre,
        lead: `${e.bonjour} ${esc(nomClient)}, ${e.lead}`,
        preheader: `${reference} - ${total}. ${e.preheader}`,
        blocks: [
            callout({ label: t.totalAPayer, value: total, note: `${t.echeance} ${formatDateLangue(echeance, langue)}` }),
            heading(e.materiel),
            dataTable([
                [t.designation, article.titre],
                [t.marque, article.marque],
                [t.modele, article.modele],
            ]),
            heading(e.paiement),
            dataTable([
                { label: t.titulaire, value: banque.titulaire, strong: true },
                { label: t.banque, value: banque.nom, strong: true },
                { label: "IBAN", value: banque.iban, strong: true, mono: true },
                { label: "BIC / SWIFT", value: banque.bic, strong: true, mono: true },
                { label: t.referencePaiement, value: reference, strong: true, mono: true },
                { label: t.facture, value: numeroFacture },
            ]),
            notice(esc(t.avertissement), "warning"),
            paragraph(esc(e.pieces)),
            button(e.suivre, siteUrl(`/${type === "devis" ? "devis" : "orders"}/${dossier._id}`)),
        ],
    })

    await sendMail({
        to: dossier.email,
        subject: e.sujet(reference),
        html,
        text,
        refId: reference,
        attachments: fichiers,
    })
}
