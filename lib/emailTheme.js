/**
 * ============================================================================
 *  SYSTÈME D'EMAIL — Steyr Tracteurs GMBH
 * ============================================================================
 *  Fichier unique regroupant :
 *    1. la configuration marque / société
 *    2. le transporteur SMTP (pool + TLS)
 *    3. les briques de mise en page (tables HTML, styles inline)
 *    4. le rendu HTML + la génération automatique de la version texte
 *    5. l'envoi avec les en-têtes qui évitent le dossier spam
 *
 *  RÈGLES DE DÉLIVRABILITÉ APPLIQUÉES ICI (voir aussi DELIVRABILITE.md) :
 *    - toujours une alternative texte brut (multipart/alternative)
 *    - aucun emoji / point d'exclamation / majuscule dans les sujets
 *    - Reply-To sur une boîte réellement relevée (pas de "no-reply")
 *    - Message-ID, Date et enveloppe SMTP alignés sur le domaine d'envoi
 *    - List-Unsubscribe + List-Unsubscribe-Post sur les notifications
 *    - aucune police distante, aucun @import, aucun script, aucun formulaire
 *    - styles 100 % inline (les <style> sont supprimés par Gmail/Outlook web)
 *    - liens absolus en https sur le domaine de la marque (jamais localhost)
 *    - adresse postale complète en pied de page
 *    - HTML compact (< 102 Ko) pour éviter la troncature Gmail
 * ============================================================================
 */

import nodemailer from "nodemailer"

/* ==========================================================================
   1. MARQUE & SOCIÉTÉ
   ========================================================================== */

export const BRAND = {
    name: "Steyr Tracteurs GMBH",
    shortName: "Steyr Tracteurs",
    wordmarkTop: "STEYR",
    wordmarkBottom: "TRACTEURS GMBH",
    address: "Steyerstrasse 32, A-4300 St. Valentin, Autriche",
    activity: "Commerce de gros de matériel agricole",
    phone: "+43 68 12 09 35 744",
    email: "contact@steyrtracteursgmbh.at",
    privacyEmail: "privacy@steyrtracteursgmbh.at",
}

/* Palette : sobre, contrastée, lisible en mode clair comme en mode sombre. */
export const COLORS = {
    ink: "#12161c",       // titres
    body: "#3d4652",      // texte courant
    muted: "#6d7887",     // légendes, pied de page
    faint: "#98a1ad",     // méta discrète
    line: "#e3e7ec",      // filets
    lineSoft: "#eef1f5",  // filets internes
    surface: "#ffffff",   // carte
    canvas: "#f2f4f7",    // fond de page
    panel: "#f7f9fb",     // encadrés neutres
    accent: "#b01b2e",    // rouge Steyr — CTA & filet de marque
    accentDark: "#8d1425",
    success: "#0f6b46",
    successBg: "#eef8f3",
    warning: "#8a5a00",
    warningBg: "#fdf6e7",
    info: "#1a4f8a",
    infoBg: "#eef4fb",
}

/* Pile système : aucune police téléchargée, aucun @import. */
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace"

/* ==========================================================================
   2. URLS — jamais de localhost dans un email
   ========================================================================== */

const PROD_SITE = "https://steyrtracteursgmbh.at"
const PROD_ADMIN = "https://admix.steyrtracteursgmbh.at"

function publicUrl(candidate, fallback) {
    const value = String(candidate || "").trim().replace(/\/+$/, "")
    if (!value) return fallback
    if (/localhost|127\.0\.0\.1|0\.0\.0\.0|\.local(?::|\/|$)/i.test(value)) return fallback
    if (!/^https:\/\//i.test(value)) return fallback
    return value
}

export function siteUrl(path = "") {
    const base = publicUrl(process.env.EMAIL_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL, PROD_SITE)
    return path ? `${base}${path.startsWith("/") ? path : `/${path}`}` : base
}

export function adminUrl(path = "") {
    const base = publicUrl(process.env.EMAIL_ADMIN_URL || process.env.NEXT_PUBLIC_ADMIN_URL, PROD_ADMIN)
    return path ? `${base}${path.startsWith("/") ? path : `/${path}`}` : base
}

/* ==========================================================================
   3. TRANSPORTEUR SMTP
   ========================================================================== */

let cachedTransporter = null

export function getTransporter() {
    if (cachedTransporter) return cachedTransporter

    const port = Number.parseInt(process.env.SMTP_PORT || "587", 10)
    const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465

    cachedTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        requireTLS: !secure,             // STARTTLS obligatoire sur le port 587
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
        // Le nom annoncé au EHLO doit correspondre au domaine expéditeur :
        // un EHLO générique est un signal négatif pour les filtres.
        name: fromDomain(),
        pool: true,
        maxConnections: 3,
        maxMessages: 50,
        tls: { minVersion: "TLSv1.2" },
    })

    return cachedTransporter
}

/* ==========================================================================
   4. IDENTITÉ DE L'EXPÉDITEUR
   ========================================================================== */

function parseAddress(raw) {
    const value = String(raw || "").trim()
    const angled = value.match(/^(.*)<\s*([^>]+)\s*>$/)
    if (angled) {
        return {
            name: angled[1].trim().replace(/^"|"$/g, "") || BRAND.name,
            email: angled[2].trim(),
        }
    }
    return { name: BRAND.name, email: value || BRAND.email }
}

export function sender() {
    const raw = process.env.SMTP_FROM || process.env.SMTP_USER || BRAND.email
    const parsed = parseAddress(raw)
    return {
        name: parsed.name,
        email: parsed.email,
        formatted: `"${parsed.name.replace(/"/g, "")}" <${parsed.email}>`,
    }
}

function fromDomain() {
    const email = sender().email
    return email.includes("@") ? email.split("@").pop() : "steyrtracteursgmbh.at"
}

export function replyToAddress() {
    return process.env.EMAIL_REPLY_TO || BRAND.email
}

/* ==========================================================================
   5. UTILITAIRES
   ========================================================================== */

export function esc(value) {
    if (value === null || value === undefined) return ""
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
}

/** Neutralise les emoji, points d'exclamation et majuscules criardes du sujet. */
export function cleanSubject(subject) {
    const cleaned = String(subject || "")
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}]/gu, "")
        .replace(/[!]+/g, "")
        .replace(/\s{2,}/g, " ")
        .replace(/\s+([,.:;])/g, "$1")
        .replace(/\s+-\s+/g, " - ")
        .trim()
    // Un sujet entièrement en majuscules est un marqueur de spam classique.
    if (cleaned.length > 8 && cleaned === cleaned.toUpperCase()) {
        return cleaned.charAt(0) + cleaned.slice(1).toLowerCase()
    }
    return cleaned.slice(0, 150)
}

function messageId() {
    const random = Math.random().toString(36).slice(2, 12)
    return `<${Date.now().toString(36)}.${random}@${fromDomain()}>`
}

/* ==========================================================================
   6. BRIQUES DE CONTENU
   --------------------------------------------------------------------------
   Chaque brique renvoie { html, text } : la version texte est construite
   en même temps que le HTML, jamais après coup par un convertisseur.
   ========================================================================== */

const H = { html: "", text: "" }

/** Paragraphe(s) de texte courant. */
export function paragraph(...texts) {
    const items = texts.flat().filter(Boolean)
    return {
        html: items
            .map(
                (t) =>
                    `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:25px;color:${COLORS.body};">${t}</p>`
            )
            .join(""),
        text: items.map(stripTags).join("\n\n"),
    }
}

/** Intertitre de section. */
export function heading(text) {
    return {
        html: `<p style="margin:32px 0 12px;font-family:${FONT};font-size:12px;line-height:16px;letter-spacing:1.2px;text-transform:uppercase;color:${COLORS.faint};font-weight:600;">${esc(text)}</p>`,
        text: `\n${String(text).toUpperCase()}\n${"-".repeat(String(text).length)}`,
    }
}

/**
 * Tableau libellé / valeur.
 * rows : [ [libellé, valeur] | { label, value, strong } ]
 */
export function dataTable(rows, options = {}) {
    const list = (rows || [])
        .map((r) => (Array.isArray(r) ? { label: r[0], value: r[1] } : r))
        .filter((r) => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== "")

    if (!list.length) return H

    const cells = list
        .map((row, index) => {
            const last = index === list.length - 1
            const border = last ? "" : `border-bottom:1px solid ${COLORS.lineSoft};`
            const valueStyle = row.strong
                ? `font-weight:600;color:${COLORS.ink};font-family:${row.mono ? MONO : FONT};font-size:${row.mono ? "14px" : "15px"};letter-spacing:${row.mono ? "0.4px" : "0"};`
                : `color:${COLORS.body};font-family:${FONT};font-size:15px;`
            return `<tr>
<td class="kvl" style="padding:11px 0;${border}font-family:${FONT};font-size:13px;line-height:20px;color:${COLORS.muted};white-space:nowrap;vertical-align:top;">${esc(row.label)}</td>
<td class="kvv" align="right" style="padding:11px 0 11px 16px;${border}${valueStyle}line-height:22px;vertical-align:top;">${row.raw ? row.value : esc(row.value)}</td>
</tr>`
        })
        .join("")

    const pad = options.plain ? "0" : "4px 20px"
    const shell = options.plain
        ? ""
        : `background:${COLORS.panel};border:1px solid ${COLORS.line};border-radius:6px;`

    return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 20px;${shell}"><tr><td style="padding:${pad};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">${cells}</table></td></tr></table>`,
        text: list.map((r) => `  ${r.label} : ${stripTags(String(r.value))}`).join("\n"),
    }
}

/** Bloc mis en avant (référence de commande, montant…). */
export function callout({ label, value, note, tone = "neutral" }) {
    const tones = {
        neutral: { bg: COLORS.panel, border: COLORS.line, ink: COLORS.ink, meta: COLORS.muted },
        success: { bg: COLORS.successBg, border: "#cfe7dc", ink: COLORS.success, meta: "#4a7f66" },
        warning: { bg: COLORS.warningBg, border: "#f0dfb4", ink: COLORS.warning, meta: "#8a6b2a" },
        info: { bg: COLORS.infoBg, border: "#cfdff2", ink: COLORS.info, meta: "#456b96" },
    }
    const c = tones[tone] || tones.neutral

    return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 20px;background:${c.bg};border:1px solid ${c.border};border-radius:6px;">
<tr><td style="padding:18px 20px;text-align:center;">
${label ? `<p style="margin:0 0 6px;font-family:${FONT};font-size:12px;line-height:16px;letter-spacing:0.8px;text-transform:uppercase;color:${c.meta};">${esc(label)}</p>` : ""}
<p style="margin:0;font-family:${MONO};font-size:22px;line-height:30px;font-weight:700;letter-spacing:1px;color:${c.ink};">${esc(value)}</p>
${note ? `<p style="margin:8px 0 0;font-family:${FONT};font-size:13px;line-height:19px;color:${c.meta};">${esc(note)}</p>` : ""}
</td></tr></table>`,
        text: `\n  ${label ? `${label} : ` : ""}${value}${note ? `\n  ${note}` : ""}\n`,
    }
}

/** Encadré d'information / d'avertissement. */
export function notice(text, tone = "info") {
    const tones = {
        info: { bg: COLORS.infoBg, border: "#cfdff2", ink: COLORS.info },
        warning: { bg: COLORS.warningBg, border: "#f0dfb4", ink: COLORS.warning },
        success: { bg: COLORS.successBg, border: "#cfe7dc", ink: COLORS.success },
    }
    const c = tones[tone] || tones.info

    return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 20px;background:${c.bg};border-left:3px solid ${c.ink};border-radius:0 6px 6px 0;">
<tr><td style="padding:14px 18px;font-family:${FONT};font-size:14px;line-height:22px;color:${c.ink};">${text}</td></tr></table>`,
        text: `\n  > ${stripTags(text)}\n`,
    }
}

/** Étapes numérotées. */
export function steps(items) {
    const list = (items || []).filter(Boolean)
    if (!list.length) return H

    const rows = list
        .map((item, i) => {
            const title = typeof item === "string" ? item : item.title
            const desc = typeof item === "string" ? "" : item.description
            const last = i === list.length - 1
            return `<tr>
<td width="30" valign="top" style="padding:0 12px ${last ? "0" : "16px"} 0;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="26" height="26" align="center" valign="middle" style="width:26px;height:26px;background:${COLORS.ink};border-radius:13px;font-family:${FONT};font-size:12px;font-weight:700;color:#ffffff;line-height:26px;">${i + 1}</td>
</tr></table>
</td>
<td valign="top" style="padding:0 0 ${last ? "0" : "16px"};">
<p style="margin:2px 0 0;font-family:${FONT};font-size:15px;line-height:22px;font-weight:600;color:${COLORS.ink};">${esc(title)}</p>
${desc ? `<p style="margin:3px 0 0;font-family:${FONT};font-size:14px;line-height:21px;color:${COLORS.muted};">${esc(desc)}</p>` : ""}
</td></tr>`
        })
        .join("")

    return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 24px;">${rows}</table>`,
        text: list
            .map((item, i) => {
                const title = typeof item === "string" ? item : item.title
                const desc = typeof item === "string" ? "" : item.description
                return `  ${i + 1}. ${title}${desc ? ` — ${desc}` : ""}`
            })
            .join("\n"),
    }
}

/**
 * Bouton d'action. Un seul appel à l'action principal par email :
 * multiplier les boutons dégrade le score de délivrabilité.
 */
export function button(label, url, variant = "primary") {
    if (!url) return H
    const primary = variant === "primary"
    const bg = primary ? COLORS.accent : COLORS.surface
    const fg = primary ? "#ffffff" : COLORS.ink
    const border = primary ? COLORS.accent : "#cbd2db"

    return {
        html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px;"><tr>
<td align="center" bgcolor="${bg}" style="border-radius:6px;border:1px solid ${border};">
<a href="${esc(url)}" target="_blank" rel="noopener" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${fg};text-decoration:none;border-radius:6px;">${esc(label)}</a>
</td></tr></table>`,
        text: `  ${label} : ${url}`,
    }
}

/** Regroupe plusieurs boutons côte à côte (empilés sur mobile). */
export function buttonRow(...buttons) {
    const list = buttons.flat().filter((b) => b && b.html)
    if (!list.length) return H
    const cells = list
        .map((b) => `<td style="padding:0 8px 8px 0;">${b.html}</td>`)
        .join("")
    return {
        html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 4px;"><tr class="stack">${cells}</tr></table>`,
        text: list.map((b) => b.text).join("\n"),
    }
}

/** Filet de séparation. */
export function divider() {
    return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:8px 0 24px;"><tr><td style="border-top:1px solid ${COLORS.line};font-size:0;line-height:0;">&nbsp;</td></tr></table>`,
        text: "\n---\n",
    }
}

function stripTags(value) {
    return String(value)
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .trim()
}

/* ==========================================================================
   6bis. TEXTES DU GABARIT (multilingue)
   ========================================================================== */

const CHROME = {
    fr: {
        closing: "Cordialement,",
        team: `L'équipe ${BRAND.name}`,
        platform: `Plateforme ${BRAND.name}`,
        activity: BRAND.activity,
        address: BRAND.address,
        reason: (host) => `Vous recevez ce message parce qu'une demande a été enregistrée à votre nom sur ${host}.`,
        internalReason: `Notification interne envoyée automatiquement par ${BRAND.name}.`,
        replyHint: "Répondez simplement à ce message si vous souhaitez nous joindre.",
    },
    de: {
        closing: "Mit freundlichen Grüßen,",
        team: `Das Team von ${BRAND.name}`,
        platform: `Plattform ${BRAND.name}`,
        activity: "Großhandel mit Landmaschinen",
        address: "Steyerstraße 32, A-4300 St. Valentin, Österreich",
        reason: (host) => `Sie erhalten diese Nachricht, weil unter Ihrem Namen eine Anfrage auf ${host} registriert wurde.`,
        internalReason: `Interne Benachrichtigung, automatisch versendet von ${BRAND.name}.`,
        replyHint: "Antworten Sie einfach auf diese Nachricht, wenn Sie uns erreichen möchten.",
    },
}

function chrome(lang) {
    return CHROME[String(lang || "fr").toLowerCase().slice(0, 2)] || CHROME.fr
}

/* ==========================================================================
   7. GABARIT
   ========================================================================== */

/**
 * @param {object} o
 * @param {string} o.preheader  Texte d'aperçu affiché dans la boîte de réception.
 * @param {string} o.eyebrow    Surtitre court (type de document).
 * @param {string} o.title      Titre principal.
 * @param {string} [o.lead]     Chapô sous le titre.
 * @param {Array}  o.blocks     Briques { html, text }.
 * @param {string} [o.signature]
 * @param {string} [o.reason]   Phrase expliquant pourquoi le message est reçu.
 * @param {boolean}[o.internal] Email interne (admin) : pied de page allégé.
 */
export function renderEmail(o) {
    const blocks = (o.blocks || []).filter((b) => b && (b.html || b.text))
    const bodyHtml = blocks.map((b) => b.html).join("\n")
    const bodyText = blocks
        .map((b) => b.text)
        .filter((t) => t && t.trim())
        .join("\n\n")

    const lang = String(o.lang || "fr").toLowerCase().slice(0, 2)
    const c = chrome(lang)
    const preheader = o.preheader || o.lead || o.title
    const signature = o.signature || (o.internal ? c.platform : c.team)
    const reason = o.reason || (o.internal ? c.internalReason : c.reason(siteUrl().replace(/^https:\/\//, "")))

    const html = `<!doctype html>
<html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(o.title)}</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<style>
/* Les clients qui suppriment cette balise gardent un rendu correct :
   tout le style structurant est inline. Ici uniquement des ajustements. */
body{margin:0!important;padding:0!important;width:100%!important;}
table{border-collapse:collapse!important;}
img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;}
a{color:${COLORS.accent};}
@media only screen and (max-width:620px){
  .sh{padding-left:22px!important;padding-right:22px!important;}
  .h1{font-size:23px!important;line-height:31px!important;}
  .stack,.stack td{display:block!important;width:100%!important;}
  .stack td{padding:0 0 10px 0!important;}
  .stack td table{width:100%!important;}
  .stack a{display:block!important;text-align:center!important;}
  /* Libellé au-dessus de la valeur : évite qu'un IBAN se coupe en deux. */
  .kvl,.kvv{display:block!important;width:100%!important;text-align:left!important;}
  .kvl{padding:12px 0 2px 0!important;border-bottom:0!important;}
  .kvv{padding:0 0 12px 0!important;}
}
@media only screen and (max-width:420px){
  .eyebrow{display:none!important;}
}
</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.canvas};">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:${COLORS.canvas};">${esc(preheader)}</div>
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;&#8203;&#847;</div>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background:${COLORS.canvas};">
<tr><td align="center" style="padding:32px 12px;">

<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${COLORS.surface};border:1px solid ${COLORS.line};border-radius:8px;overflow:hidden;">

  <!-- Bandeau de marque -->
  <tr><td style="background:${COLORS.ink};padding:22px 32px;" class="sh">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
      <tr>
        <td align="left" style="font-family:${FONT};">
          <span style="display:block;font-size:19px;line-height:23px;font-weight:700;letter-spacing:3px;color:#ffffff;">${BRAND.wordmarkTop}</span>
          <span style="display:block;margin-top:3px;font-size:10px;line-height:14px;letter-spacing:2.4px;color:#8f98a5;white-space:nowrap;">${BRAND.wordmarkBottom}</span>
        </td>
        ${o.eyebrow
            ? `<td class="eyebrow" align="right" valign="middle" style="font-family:${FONT};font-size:10px;line-height:14px;letter-spacing:1.4px;text-transform:uppercase;color:#8f98a5;white-space:nowrap;">${esc(o.eyebrow)}</td>`
            : ""}
      </tr>
    </table>
  </td></tr>
  <tr><td style="height:3px;background:${COLORS.accent};font-size:0;line-height:0;">&nbsp;</td></tr>

  <!-- Titre -->
  <tr><td class="sh" style="padding:36px 32px 0;">
    <h1 class="h1" style="margin:0;font-family:${FONT};font-size:26px;line-height:34px;font-weight:700;letter-spacing:-0.4px;color:${COLORS.ink};">${esc(o.title)}</h1>
    ${o.lead ? `<p style="margin:12px 0 0;font-family:${FONT};font-size:16px;line-height:25px;color:${COLORS.muted};">${o.lead}</p>` : ""}
  </td></tr>

  <!-- Corps -->
  <tr><td class="sh" style="padding:28px 32px 8px;">
${bodyHtml}
  </td></tr>

  <!-- Signature -->
  <tr><td class="sh" style="padding:8px 32px 32px;">
    <p style="margin:0;font-family:${FONT};font-size:15px;line-height:24px;color:${COLORS.body};">${esc(c.closing)}<br><strong style="color:${COLORS.ink};">${esc(signature)}</strong></p>
  </td></tr>

  <!-- Pied de page -->
  <tr><td class="sh" style="padding:22px 32px 26px;background:${COLORS.panel};border-top:1px solid ${COLORS.line};">
    <p style="margin:0 0 8px;font-family:${FONT};font-size:13px;line-height:20px;color:${COLORS.body};">
      <strong style="color:${COLORS.ink};">${BRAND.name}</strong><br>
      ${esc(c.address)}<br>
      <a href="tel:${BRAND.phone.replace(/\s/g, "")}" style="color:${COLORS.body};text-decoration:none;">${BRAND.phone}</a>
      &nbsp;·&nbsp;
      <a href="mailto:${BRAND.email}" style="color:${COLORS.body};text-decoration:none;">${BRAND.email}</a>
    </p>
    <p style="margin:0;font-family:${FONT};font-size:12px;line-height:18px;color:${COLORS.faint};">
      ${esc(reason)} ${esc(c.replyHint)}
    </p>
  </td></tr>

</table>

<p style="margin:16px 0 0;font-family:${FONT};font-size:11px;line-height:17px;color:${COLORS.faint};text-align:center;">
  ${esc(c.activity)} &nbsp;·&nbsp; <a href="${siteUrl()}" style="color:${COLORS.faint};text-decoration:underline;">${siteUrl().replace(/^https:\/\//, "")}</a>
</p>

</td></tr>
</table>
</body>
</html>`

    const text = [
        BRAND.name.toUpperCase(),
        "=".repeat(BRAND.name.length),
        "",
        o.title,
        o.lead ? stripTags(o.lead) : "",
        "",
        bodyText,
        "",
        c.closing,
        signature,
        "",
        "--",
        BRAND.name,
        c.address,
        `${BRAND.phone} · ${BRAND.email}`,
        siteUrl(),
        "",
        reason,
    ]
        .filter((line) => line !== undefined && line !== null)
        .join("\n")
        .replace(/\n{4,}/g, "\n\n\n")

    return { html, text }
}

/* ==========================================================================
   8. ENVOI
   ========================================================================== */

/**
 * Envoie un email en appliquant tous les en-têtes de délivrabilité.
 *
 * @param {object} o
 * @param {string|string[]} o.to
 * @param {string} o.subject
 * @param {string} o.html
 * @param {string} o.text
 * @param {string} [o.replyTo]
 * @param {string} [o.refId]       Identifiant métier (commande, devis) — évite
 *                                 le regroupement abusif des fils Gmail.
 * @param {boolean}[o.internal]    Notification interne.
 * @param {Array}  [o.attachments]
 */
export async function sendMail(o) {
    const transporter = getTransporter()
    const from = sender()
    const subject = cleanSubject(o.subject)
    const listId = `<${o.internal ? "notifications" : "transactionnel"}.${fromDomain()}>`

    const headers = {
        // Permet aux filtres d'identifier un message généré par un système
        // légitime plutôt qu'une campagne non sollicitée.
        "Auto-Submitted": "auto-generated",
        "X-Auto-Response-Suppress": "OOF, AutoReply",
        "List-Id": listId,
        // Gmail et Outlook favorisent nettement les expéditeurs qui offrent
        // un moyen de désinscription en un clic, même sur du transactionnel.
        "List-Unsubscribe": `<mailto:${BRAND.privacyEmail}?subject=Desinscription>, <${siteUrl("/contact")}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    }
    if (o.refId) headers["X-Entity-Ref-ID"] = String(o.refId)

    return transporter.sendMail({
        from: from.formatted,
        sender: from.email,
        to: o.to,
        replyTo: o.replyTo || replyToAddress(),
        subject,
        html: o.html,
        text: o.text,             // alternative texte : indispensable
        attachments: o.attachments,
        messageId: messageId(),
        date: new Date(),
        headers,
        // L'enveloppe SMTP (MAIL FROM) doit rester sur le domaine authentifié
        // pour que l'alignement SPF/DMARC soit validé.
        envelope: {
            from: from.email,
            to: Array.isArray(o.to) ? o.to : String(o.to).split(/\s*,\s*/),
        },
        // Retire l'en-tête X-Mailer: nodemailer.
        xMailer: false,
        disableFileAccess: true,
        disableUrlAccess: true,
    })
}

/** Vérifie la connexion SMTP (utile au démarrage ou dans un script de test). */
export async function verifySmtp() {
    return getTransporter().verify()
}
