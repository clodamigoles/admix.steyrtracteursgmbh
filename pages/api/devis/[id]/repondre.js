/**
 * Réponse admin à une demande de devis : enregistre la proposition chiffrée
 * puis envoie l'email au client dans sa langue (fr / de).
 *
 * Mise en page et règles anti-spam : voir lib/emailTheme.js
 */

import { connectDB } from "@/lib/mongodb"
import { Devis } from "@/models"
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
    buttonRow,
    divider,
    esc,
    siteUrl,
} from "@/lib/emailTheme"

const { getTranslation, getEmailSubject } = require("@/lib/email-translations")

export default async function handler(req, res) {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST")
        return res.status(405).json({
            success: false,
            error: "Méthode non autorisée",
        })
    }

    await connectDB()

    const { id } = req.query
    const { contrat, iban, bic, montantAPayer, devise = "EUR", langue } = req.body

    try {
        if (!contrat || !iban || !bic || !montantAPayer) {
            return res.status(400).json({
                success: false,
                error: "Tous les champs sont requis (devis, IBAN, BIC, montant)",
            })
        }

        if (!langue) {
            return res.status(400).json({
                success: false,
                error: "La langue est requise",
            })
        }

        if (montantAPayer <= 0) {
            return res.status(400).json({
                success: false,
                error: "Le montant doit être supérieur à 0",
            })
        }

        const devis = await Devis.findById(id).populate({
            path: "annonceId",
            select: "titre marque modele prix devise photos vendeurId",
            populate: {
                path: "vendeurId",
                select: "nom email telephone ville",
            },
        })

        if (!devis) {
            return res.status(404).json({
                success: false,
                error: "Devis introuvable",
            })
        }

        // `contrat` contient déjà l'URL Cloudinary complète du document.
        const contratDownloadUrl = contrat

        const updatedDevis = await Devis.findByIdAndUpdate(
            id,
            {
                "reponseAdmin.contrat": contrat,
                "reponseAdmin.contratDownloadUrl": contratDownloadUrl,
                "reponseAdmin.iban": iban.trim(),
                "reponseAdmin.bic": bic.trim(),
                "reponseAdmin.montantAPayer": montantAPayer,
                "reponseAdmin.devise": devise,
                "reponseAdmin.langue": langue,
                "reponseAdmin.dateReponse": new Date(),
                statut: "envoye",
            },
            { new: true },
        ).populate({
            path: "annonceId",
            select: "titre marque modele prix devise photos",
            populate: {
                path: "vendeurId",
                select: "nom email telephone ville",
            },
        })

        await envoyerEmailClient(updatedDevis, langue)

        await Devis.findByIdAndUpdate(id, {
            "reponseAdmin.emailEnvoye": true,
            "reponseAdmin.dateEmailEnvoye": new Date(),
        })

        return res.status(200).json({
            success: true,
            data: updatedDevis,
            message: "Réponse envoyée avec succès au client",
        })
    } catch (error) {
        console.error("Erreur API réponse devis:", error)
        return res.status(500).json({
            success: false,
            error: "Erreur serveur lors de l'envoi de la réponse",
            details: error.message,
        })
    }
}

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

function nomComplet(d) {
    return [d?.prenom, d?.nom].filter(Boolean).join(" ").trim()
}

function reference(devis) {
    return `DEV-${String(devis?._id || "").slice(-8).toUpperCase()}`
}

function montantFormate(valeur, devise, langue) {
    const nombre = Number(valeur)
    const locale = String(langue).startsWith("de") ? "de-AT" : "fr-FR"
    if (Number.isNaN(nombre)) return `${valeur} ${devise || ""}`.trim()
    return `${nombre.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${devise || "EUR"}`
}

/* --------------------------------------------------------------------------
   Email client — réponse au devis
   -------------------------------------------------------------------------- */

async function envoyerEmailClient(devis, langue) {
    try {
        const t = (path) => getTranslation("devis", path, langue)

        const annonce = devis.annonceId || {}
        const vendeur = annonce.vendeurId
        const reponse = devis.reponseAdmin || {}
        const ref = reference(devis)
        const montant = montantFormate(reponse.montantAPayer, reponse.devise, langue)
        const urlProduit = annonce._id ? siteUrl(`/ads/${annonce._id}`) : siteUrl("/ads")
        const urlValidation = siteUrl(`/devis/${devis._id}/valider`)
        const contratDownloadUrl = reponse.contratDownloadUrl || reponse.contrat

        const { html, text } = renderEmail({
            lang: langue,
            eyebrow: t("eyebrow"),
            title: t("title"),
            lead: `${t("greeting")} ${esc(nomComplet(devis))}, ${t("lead")}`,
            preheader: `${ref} — ${montant}. ${t("preheader")}`,
            blocks: [
                paragraph(esc(t("intro"))),

                callout({ label: t("reference"), value: ref }),

                heading(t("materiel")),
                dataTable([
                    [t("designation"), annonce.titre],
                    [t("marque"), annonce.marque],
                    [t("modele"), annonce.modele],
                    [t("vendeur"), vendeur?.nom],
                    {
                        label: t("voirAnnonce"),
                        value: `<a href="${esc(urlProduit)}" style="color:#b01b2e;">${esc(t("cliquerIci"))}</a>`,
                        raw: true,
                    },
                ]),

                divider(),

                heading(t("coordonneesBancaires")),
                dataTable([
                    { label: t("titulaire"), value: BRAND.name, strong: true },
                    { label: "IBAN", value: reponse.iban, strong: true, mono: true },
                    { label: "BIC / SWIFT", value: reponse.bic, strong: true, mono: true },
                    { label: t("montantAPayer"), value: montant, strong: true },
                    { label: t("referenceAIndiquer"), value: ref, strong: true, mono: true },
                ]),

                notice(`<strong>${esc(ref)}</strong> — ${esc(t("avertissementReference"))}`, "warning"),

                heading(t("prochainesEtapes")),
                paragraph(esc(t("pourFinaliser"))),
                steps([
                    { title: t("step1"), description: t("step1Desc") },
                    { title: t("step2"), description: t("step2Desc") },
                    { title: t("step3"), description: t("step3Desc") },
                ]),

                buttonRow(
                    button(t("validerCommande"), urlValidation, "primary"),
                    button(t("telechargerDevis"), contratDownloadUrl, "secondary"),
                ),

                notice(esc(t("validiteDevis")), "info"),

                paragraph(esc(t("repondreDirectement"))),
            ],
        })

        await sendMail({
            to: devis.email,
            subject: `${getEmailSubject("devis", langue, annonce.titre)} - ${ref}`,
            html,
            text,
            refId: ref,
        })

        console.log("Email de réponse au devis envoyé à:", devis.email)
    } catch (error) {
        console.error("Erreur envoi email de réponse au devis:", error)
        throw error
    }
}
