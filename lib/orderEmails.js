/**
 * Emails de commande utilisant les coordonnées bancaires stockées en base
 * (AppInfos). Mise en page et règles anti-spam : voir lib/emailTheme.js
 */

import { AppInfos } from "@/models"
import {
    BRAND,
    sendMail,
    renderEmail,
    paragraph,
    heading,
    dataTable,
    callout,
    notice,
    steps,
    button,
    divider,
    esc,
    siteUrl,
    adminUrl,
} from "@/lib/emailTheme"

/* --------------------------------------------------------------------------
   Coordonnées bancaires
   -------------------------------------------------------------------------- */

async function getBankingInfos() {
    try {
        const [titulaire, iban, bic, bankName] = await Promise.all([
            AppInfos.getValue("BANK_TITULAIRE"),
            AppInfos.getValue("IBAN"),
            AppInfos.getValue("BIC"),
            AppInfos.getValue("BANK_NAME"),
        ])

        return {
            titulaire: titulaire || BRAND.name,
            iban: iban || "",
            bic: bic || "",
            bankName: bankName || "",
        }
    } catch (error) {
        console.error("Erreur récupération infos bancaires:", error)
        return { titulaire: BRAND.name, iban: "", bic: "", bankName: "" }
    }
}

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

function nomComplet(o) {
    return [o?.prenom, o?.nom].filter(Boolean).join(" ").trim() || "Client"
}

function adresseLivraison(o) {
    return [
        [o?.numeroRue, o?.rue].filter((v) => v && v !== "_").join(" "),
        [o?.codePostal, o?.ville].filter(Boolean).join(" "),
        o?.canton,
        o?.pays,
    ].filter(Boolean)
}

function reference(order) {
    return order?.numeroCommande || `CMD-${String(order?._id || "").slice(-8).toUpperCase()}`
}

function montantFormate(valeur, devise) {
    const nombre = Number(valeur)
    if (Number.isNaN(nombre)) return `${valeur} ${devise || ""}`.trim()
    return `${nombre.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${devise || "EUR"}`
}

/* ==========================================================================
   CLIENT — confirmation de commande
   ========================================================================== */

export async function envoyerEmailConfirmationClient(order) {
    try {
        const banque = await getBankingInfos()
        const annonce = order.annonceId || {}
        const vendeur = annonce?.vendeurId
        const ref = reference(order)
        const devise = order.infoBancaires?.devise || order.annonceDevise || annonce.devise || "EUR"
        const montant = montantFormate(order.infoBancaires?.montant ?? order.annoncePrice ?? annonce.prix, devise)
        const urlSuivi = siteUrl(`/orders/${order._id}`)

        const { html, text } = renderEmail({
            eyebrow: "Confirmation de commande",
            title: "Votre commande est enregistrée",
            lead: `Bonjour ${esc(nomComplet(order))}, merci pour votre confiance. Voici le détail de votre commande et les informations de paiement.`,
            preheader: `Commande ${ref} — ${montant} à virer avec la référence ${ref}.`,
            blocks: [
                callout({ label: "Référence de commande", value: ref }),

                heading("Matériel commandé"),
                dataTable([
                    ["Désignation", annonce.titre || order.annonceTitre],
                    ["Marque", annonce.marque],
                    ["Modèle", annonce.modele],
                    ["Prix", montantFormate(order.annoncePrice ?? annonce.prix, order.annonceDevise || annonce.devise)],
                    ["Vendeur", vendeur?.nom],
                ]),

                heading("Adresse de livraison"),
                dataTable([
                    ["Destinataire", nomComplet(order)],
                    ["Adresse", adresseLivraison(order).join(", ")],
                    ["Téléphone", order.telephone],
                ]),

                divider(),

                heading("Coordonnées bancaires"),
                paragraph("Effectuez le virement sur le compte ci-dessous pour finaliser votre commande."),
                dataTable([
                    { label: "Titulaire du compte", value: banque.titulaire, strong: true },
                    { label: "Banque", value: banque.bankName, strong: true },
                    { label: "IBAN", value: banque.iban, strong: true, mono: true },
                    { label: "BIC / SWIFT", value: banque.bic, strong: true, mono: true },
                    { label: "Montant à virer", value: montant, strong: true },
                    { label: "Référence à indiquer", value: ref, strong: true, mono: true },
                ]),

                notice(
                    `Indiquez impérativement la référence <strong>${esc(ref)}</strong> dans le libellé du virement, faute de quoi votre paiement ne pourra pas être rattaché à cette commande.`,
                    "warning"
                ),

                heading("Prochaines étapes"),
                steps([
                    { title: "Effectuer le virement", description: `${montant} sur le compte indiqué ci-dessus.` },
                    { title: "Déposer votre bordereau", description: "Téléversez le justificatif depuis votre page de commande." },
                    { title: "Validation et expédition", description: "Nous traitons la commande dès réception des fonds." },
                ]),

                button("Suivre ma commande", urlSuivi, "primary"),

                paragraph(
                    "Pour toute question, répondez à ce message en conservant la référence de commande en objet."
                ),
            ],
            reason: `Vous recevez ce message parce que la commande ${ref} a été passée à votre nom sur ${siteUrl().replace(/^https:\/\//, "")}.`,
        })

        await sendMail({
            to: order.email,
            subject: `Commande ${ref} confirmée - ${annonce.titre || order.annonceTitre || "votre matériel"}`,
            html,
            text,
            refId: ref,
        })

        console.log("Email de confirmation client envoyé à:", order.email)
        return { success: true }
    } catch (error) {
        console.error("Erreur envoi email client:", error)
        throw error
    }
}

/* ==========================================================================
   ADMIN — notification interne
   ========================================================================== */

export async function envoyerEmailNotificationAdmin(order) {
    try {
        const adminEmail = process.env.ADMIN_EMAIL || BRAND.email
        const annonce = order.annonceId || {}
        const vendeur = annonce?.vendeurId
        const ref = reference(order)
        const devise = order.infoBancaires?.devise || order.annonceDevise || annonce.devise || "EUR"
        const montant = montantFormate(order.infoBancaires?.montant ?? order.annoncePrice ?? annonce.prix, devise)

        const { html, text } = renderEmail({
            eyebrow: "Notification interne",
            title: "Nouvelle commande à traiter",
            lead: `${esc(nomComplet(order))} a commandé ${esc(annonce.titre || order.annonceTitre || "un matériel")}.`,
            preheader: `${ref} — ${montant} — ${nomComplet(order)}`,
            internal: true,
            signature: "Plateforme Steyr Tracteurs GMBH",
            blocks: [
                callout({
                    label: "Montant en attente de virement",
                    value: montant,
                    note: `Référence ${ref}`,
                    tone: "warning",
                }),

                heading("Commande"),
                dataTable([
                    ["Référence", ref],
                    ["Identifiant", String(order._id)],
                    ["Statut", order.statut === "en_attente" ? "En attente de paiement" : order.statut],
                    [
                        "Reçue le",
                        new Date(order.dateCommande || order.createdAt || Date.now()).toLocaleString("fr-FR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                        }),
                    ],
                ]),

                heading("Matériel"),
                dataTable([
                    ["Désignation", annonce.titre || order.annonceTitre],
                    ["Marque", annonce.marque],
                    ["Modèle", annonce.modele],
                    ["Prix", montantFormate(order.annoncePrice ?? annonce.prix, order.annonceDevise || annonce.devise)],
                    ["Vendeur", vendeur?.nom],
                ]),

                heading("Client"),
                dataTable([
                    ["Nom", nomComplet(order)],
                    { label: "Email", value: `<a href="mailto:${esc(order.email)}" style="color:#b01b2e;">${esc(order.email)}</a>`, raw: true },
                    { label: "Téléphone", value: `<a href="tel:${esc(String(order.telephone || "").replace(/\s/g, ""))}" style="color:#b01b2e;">${esc(order.telephone)}</a>`, raw: true },
                    ["Livraison", adresseLivraison(order).join(", ")],
                ]),

                order.message
                    ? notice(`<strong>Message du client :</strong><br>${esc(order.message).replace(/\n/g, "<br>")}`, "info")
                    : null,

                notice("Action requise : vérifier la réception du virement puis valider la commande.", "warning"),

                button("Gérer la commande", adminUrl(`/admin/orders/${order._id}`), "primary"),
            ],
        })

        await sendMail({
            to: adminEmail,
            subject: `Nouvelle commande ${ref} - ${annonce.titre || order.annonceTitre || "matériel"} (${montant})`,
            html,
            text,
            refId: ref,
            internal: true,
            replyTo: order.email,
        })

        console.log("Email de notification admin envoyé à:", adminEmail)
        return { success: true }
    } catch (error) {
        console.error("Erreur envoi email admin:", error)
        throw error
    }
}
