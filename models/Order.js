import mongoose from "mongoose"

const orderSchema = new mongoose.Schema(
    {
        // Référence de commande affichée au client (ex: D7202001)
        numeroCommande: {
            type: String,
            trim: true,
            unique: true,
            sparse: true,
            index: true,
        },

        // Infos client (reprises du DevisForm)
        nom: {
            type: String,
            required: true,
            trim: true,
        },
        prenom: {
            type: String,
            required: true,
            trim: true,
        },
        // Raison sociale (facultatif)
        entreprise: {
            type: String,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
        },
        telephone: {
            type: String,
            required: true,
            trim: true,
        },

        // Adresse de facturation
        numeroRue: {
            type: String,
            trim: true,
            default: "_",
        },
        rue: {
            type: String,
            required: true,
            trim: true,
        },
        // Appartement, suite, unité, etc. (facultatif)
        complementAdresse: {
            type: String,
            trim: true,
        },
        codePostal: {
            type: String,
            required: true,
            trim: true,
        },
        ville: {
            type: String,
            required: true,
            trim: true,
        },
        canton: {
            type: String,
            trim: true,
        },
        pays: {
            type: String,
            trim: true,
            default: "Autriche",
        },

        // Adresse de livraison distincte (case "Expédier à une adresse différente ?")
        livraisonDifferente: {
            type: Boolean,
            default: false,
        },
        adresseLivraison: {
            prenom: { type: String, trim: true },
            nom: { type: String, trim: true },
            entreprise: { type: String, trim: true },
            rue: { type: String, trim: true },
            complementAdresse: { type: String, trim: true },
            codePostal: { type: String, trim: true },
            ville: { type: String, trim: true },
            pays: { type: String, trim: true },
        },

        // Conditions d'expédition annoncées au client au moment de la commande
        livraison: {
            gratuite: {
                type: Boolean,
                default: true,
            },
            delaiMin: {
                type: Number,
                default: 5,
            },
            delaiMax: {
                type: Number,
                default: 7,
            },
        },

        // Mode de paiement: uniquement le virement bancaire pour le moment
        modePaiement: {
            type: String,
            enum: ["virement"],
            default: "virement",
        },

        // Opt-in newsletter coché dans le récapitulatif
        newsletter: {
            type: Boolean,
            default: false,
        },

        // Acceptation des conditions générales de vente
        cgvAcceptees: {
            type: Boolean,
            default: false,
        },

        // Relation avec l'annonce
        annonceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Annonce",
            required: true,
        },
        annonceTitre: {
            type: String,
            trim: true,
        },
        annoncePrice: {
            type: Number,
            required: true,
        },
        annonceDevise: {
            type: String,
            default: "EUR",
        },

        // Notes de commande (facultatif)
        message: {
            type: String,
            trim: true,
        },

        // Statut de la commande. Parcours: en_attente -> payee -> en_cours
        // (préparation) -> expediee -> termine (livrée). Voir constants/orderStatus.js
        statut: {
            type: String,
            enum: ["en_attente", "payee", "en_cours", "expediee", "termine", "annule"],
            default: "en_attente",
        },

        // Note interne saisie par l'admin lors d'un changement de statut
        noteAdmin: {
            type: String,
            trim: true,
        },

        // Informations bancaires (affichées quand statut = en_attente)
        infoBancaires: {
            titulaire: {
                type: String,
                default: "",
                trim: true,
            },
            iban: {
                type: String,
                default: "",
                trim: true,
            },
            bic: {
                type: String,
                default: "",
                trim: true,
            },
            montant: {
                type: Number,
                required: true,
            },
            devise: {
                type: String,
                default: "EUR",
            },
            // NOUVEAUX CHAMPS
            bonCommande: {
                type: String, // URL du bon de commande
            },
            bonCommandeDownloadUrl: {
                type: String,
            },
            dateEnvoi: {
                type: Date,
            },
            emailEnvoye: {
                type: Boolean,
                default: false,
            },
            dateEmailEnvoye: {
                type: Date,
            },
        },

        // Dernier envoi « devis + facture » au client
        envoiDevis: {
            numeroFacture: String,
            dateFacture: Date,
            montant: Number,
            devise: String,
            tva: Number,
            langue: String,
            echeanceJours: Number,
            note: String,
            dateEnvoi: Date,
        },

        // Documents uploadés par le client
        documentsClient: {
            bordereauPaiement: {
                public_id: String,
                secure_url: String,
                original_filename: String,
                size: Number,
                format: String,
                uploaded_at: Date,
            },
        },

        // Dates importantes
        dateCommande: {
            type: Date,
            default: Date.now,
        },
        datePaiement: {
            type: Date,
        },
        datePassageEnCours: {
            type: Date,
        },
        dateExpedition: {
            type: Date,
        },
        dateTerminee: {
            type: Date,
        },
    },
    {
        timestamps: true,
    },
)

// Index pour les recherches
orderSchema.index({ statut: 1, createdAt: -1 })
orderSchema.index({ annonceId: 1 })
orderSchema.index({ email: 1 })
orderSchema.index({ createdAt: -1 })

export default mongoose.models.Order || mongoose.model("Order", orderSchema)