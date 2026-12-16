/**
 * Génération des PDF « devis » et « facture » (pdf-lib, polices standard).
 */

import { PDFDocument, StandardFonts, rgb } from "pdf-lib"
import { BRAND } from "@/lib/emailTheme"
import { textes, formatMontant, formatDateLangue, VALIDITE_DEVIS_JOURS } from "@/lib/facturation"

const A4 = [595.28, 841.89]
const MARGE = 48
const LARGEUR = A4[0] - MARGE * 2

const hex = (h) => rgb(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))
const ENCRE = hex("#12161c")
const GRIS = hex("#6d7887")
const LIGNE = hex("#e3e7ec")
const FOND = hex("#f7f9fb")
const ACCENT = hex("#b01b2e")
const BLANC = rgb(1, 1, 1)

/**
 * Les polices standard ne couvrent que l'alphabet occidental (WinAnsi) :
 * les autres caractères (noms tchèques, polonais…) perdent leur accent.
 */
function nettoyer(font, valeur) {
    return Array.from(String(valeur ?? "").replace(/\s+/g, " "))
        .map((caractere) => {
            const remplacements = { "ł": "l", "Ł": "L", "đ": "d", "Đ": "D" }
            for (const essai of [caractere, remplacements[caractere], caractere.normalize("NFD").replace(/\p{M}/gu, "")]) {
                if (!essai) continue
                try {
                    font.encodeText(essai)
                    return essai
                } catch {
                    // caractère suivant
                }
            }
            return "?"
        })
        .join("")
}

function couperEnLignes(font, texte, taille, largeurMax) {
    const lignes = []
    let courante = ""
    for (let mot of nettoyer(font, texte).split(" ")) {
        // Un mot plus large que la colonne est découpé
        while (font.widthOfTextAtSize(mot, taille) > largeurMax) {
            let n = mot.length - 1
            while (n > 1 && font.widthOfTextAtSize(mot.slice(0, n), taille) > largeurMax) n--
            if (courante) lignes.push(courante)
            lignes.push(mot.slice(0, n))
            courante = ""
            mot = mot.slice(n)
        }
        const essai = courante ? `${courante} ${mot}` : mot
        if (font.widthOfTextAtSize(essai, taille) > largeurMax) {
            lignes.push(courante)
            courante = mot
        } else {
            courante = essai
        }
    }
    if (courante) lignes.push(courante)
    return lignes
}

/**
 * @param {"devis"|"facture"} type
 * @param {object} d  { langue, numero, date, echeance, reference, client, livraison,
 *                      article, montant, devise, tva, banque, note, uidSociete }
 */
export async function genererPdf(type, d) {
    const t = textes(d.langue)
    const pdf = await PDFDocument.create()
    const normal = await pdf.embedFont(StandardFonts.Helvetica)
    const gras = await pdf.embedFont(StandardFonts.HelveticaBold)

    let page = pdf.addPage(A4)
    let y = A4[1]

    const ecrire = (texte, x, yPos, { taille = 10, font = normal, couleur = ENCRE, droite = false } = {}) => {
        const propre = nettoyer(font, texte)
        const depart = droite ? x - font.widthOfTextAtSize(propre, taille) : x
        page.drawText(propre, { x: depart, y: yPos, size: taille, font, color: couleur })
    }
    const paragraphe = (texte, x, largeur, { taille = 10, font = normal, couleur = ENCRE, interligne = 14 } = {}) => {
        for (const ligne of couperEnLignes(font, texte, taille, largeur)) {
            ecrire(ligne, x, y, { taille, font, couleur })
            y -= interligne
        }
    }
    const rectangle = (x, yPos, largeur, hauteur, couleur) =>
        page.drawRectangle({ x, y: yPos, width: largeur, height: hauteur, color: couleur })
    const reserver = (hauteur) => {
        if (y - hauteur < 80) {
            page = pdf.addPage(A4)
            y = A4[1] - MARGE
        }
    }
    const droite = A4[0] - MARGE

    // Bandeau de marque
    rectangle(0, A4[1] - 90, A4[0], 90, ENCRE)
    rectangle(0, A4[1] - 94, A4[0], 4, ACCENT)
    ecrire(BRAND.wordmarkTop, MARGE, A4[1] - 46, { taille: 22, font: gras, couleur: BLANC })
    ecrire(BRAND.wordmarkBottom, MARGE, A4[1] - 62, { taille: 9, couleur: hex("#8f98a5") })
    ecrire(t[type].toUpperCase(), droite, A4[1] - 54, { taille: 22, font: gras, couleur: BLANC, droite: true })

    // Société (gauche) et informations du document (droite)
    const hautBloc = A4[1] - 126
    const adresseSociete = d.langue === "de" ? "Steyerstraße 32, A-4300 St. Valentin, Österreich" : BRAND.address
    y = hautBloc
    ecrire(BRAND.name, MARGE, y, { font: gras })
    y -= 14
    for (const ligne of [adresseSociete, BRAND.phone, BRAND.email, d.uidSociete && `${t.tvaSociete} ${d.uidSociete}`]) {
        if (ligne) paragraphe(ligne, MARGE, 240, { taille: 9, couleur: GRIS, interligne: 13 })
    }
    const basSociete = y

    const meta = [
        [t.numero, d.numero],
        [t.date, formatDateLangue(d.date, d.langue)],
        type === "facture"
            ? [t.echeance, formatDateLangue(d.echeance, d.langue)]
            : [t.valableJusquau, formatDateLangue(d.date.getTime() + VALIDITE_DEVIS_JOURS * 86400000, d.langue)],
        type === "facture" && [t.referencePaiement, d.reference],
    ].filter(Boolean)
    y = hautBloc
    for (const [libelle, valeur] of meta) {
        ecrire(libelle, 340, y, { taille: 9, couleur: GRIS })
        ecrire(valeur, droite, y, { taille: 10, font: gras, droite: true })
        y -= 17
    }
    y = Math.min(y, basSociete) - 22

    // Client et, le cas échéant, adresse de livraison
    const hautClient = y
    const bloc = (titre, lignes, x) => {
        y = hautClient
        ecrire(titre.toUpperCase(), x, y, { taille: 8, font: gras, couleur: ACCENT })
        y -= 16
        lignes.filter(Boolean).forEach((ligne, i) => paragraphe(ligne, x, 230, { font: i === 0 ? gras : normal }))
        return y
    }
    let basClient = bloc(t.client, d.client, MARGE)
    if (d.livraison) basClient = Math.min(basClient, bloc(t.livraison, d.livraison, 320))
    y = basClient - 20

    // Tableau
    const colQte = 350
    const colPU = 450
    rectangle(MARGE, y - 7, LARGEUR, 24, ENCRE)
    const entete = { taille: 9, font: gras, couleur: BLANC }
    ecrire(t.designation, MARGE + 8, y + 1, entete)
    ecrire(t.quantite, colQte, y + 1, entete)
    ecrire(t.prixUnitaire, colPU, y + 1, { ...entete, droite: true })
    ecrire(t.montant, droite - 8, y + 1, { ...entete, droite: true })
    y -= 26

    const taux = Number(d.tva) || 0
    const ht = Math.round((d.montant / (1 + taux / 100)) * 100) / 100
    const hautLigne = y
    paragraphe(d.article.titre, MARGE + 8, 280, { font: gras })
    const details = [
        d.article.marque && `${t.marque} : ${d.article.marque}`,
        d.article.modele && `${t.modele} : ${d.article.modele}`,
    ].filter(Boolean)
    for (const detail of details) paragraphe(detail, MARGE + 8, 280, { taille: 9, couleur: GRIS, interligne: 12 })
    ecrire("1", colQte + 6, hautLigne)
    ecrire(formatMontant(d.montant, d.devise, d.langue), colPU, hautLigne, { droite: true })
    ecrire(formatMontant(d.montant, d.devise, d.langue), droite - 8, hautLigne, { droite: true })
    y -= 4
    page.drawLine({ start: { x: MARGE, y }, end: { x: droite, y }, thickness: 0.7, color: LIGNE })
    y -= 20

    // Totaux (le montant saisi est TTC)
    reserver(80)
    if (taux > 0) {
        for (const [libelle, valeur] of [[t.totalHT, ht], [t.tva(taux), d.montant - ht]]) {
            ecrire(libelle, 340, y, { couleur: GRIS })
            ecrire(formatMontant(valeur, d.devise, d.langue), droite - 8, y, { droite: true })
            y -= 16
        }
    }
    y -= 8
    rectangle(330, y - 9, droite - 330, 28, FOND)
    ecrire(type === "facture" ? t.totalAPayer : t.total, 340, y, { taille: 12, font: gras })
    ecrire(formatMontant(d.montant, d.devise, d.langue), droite - 8, y, { taille: 12, font: gras, couleur: ACCENT, droite: true })
    y -= 40

    if (d.note) {
        reserver(60)
        ecrire(t.note.toUpperCase(), MARGE, y, { taille: 8, font: gras, couleur: ACCENT })
        y -= 15
        for (const bloc of d.note.split(/\r?\n/)) {
            reserver(20)
            paragraphe(bloc, MARGE, LARGEUR)
        }
        y -= 12
    }

    if (type === "facture") {
        const lignes = [
            [t.titulaire, d.banque.titulaire],
            [t.banque, d.banque.nom],
            ["IBAN", d.banque.iban],
            ["BIC / SWIFT", d.banque.bic],
            [t.referencePaiement, d.reference],
            [t.montant, formatMontant(d.montant, d.devise, d.langue)],
        ].filter(([, valeur]) => valeur)
        const hauteur = lignes.length * 17 + 52
        reserver(hauteur)
        rectangle(MARGE, y - hauteur + 14, LARGEUR, hauteur, FOND)
        rectangle(MARGE, y - hauteur + 14, 3, hauteur, ACCENT)
        y -= 6
        ecrire(t.coordonnees, MARGE + 16, y, { taille: 11, font: gras })
        y -= 22
        for (const [libelle, valeur] of lignes) {
            ecrire(libelle, MARGE + 16, y, { taille: 9, couleur: GRIS })
            ecrire(valeur, MARGE + 160, y, { font: gras })
            y -= 17
        }
        paragraphe(t.avertissement, MARGE + 16, LARGEUR - 32, { taille: 9, couleur: ACCENT })
    } else {
        reserver(100)
        paragraphe(t.validite, MARGE, LARGEUR, { taille: 9, couleur: GRIS })
        y -= 24
        ecrire(t.bonPourAccord, 320, y, { taille: 9, couleur: GRIS })
        page.drawLine({ start: { x: 320, y: y - 45 }, end: { x: droite, y: y - 45 }, thickness: 0.7, color: GRIS })
    }

    // Pied de page
    const pages = pdf.getPages()
    pages.forEach((p, i) => {
        page = p
        page.drawLine({ start: { x: MARGE, y: 52 }, end: { x: droite, y: 52 }, thickness: 0.7, color: LIGNE })
        ecrire(`${BRAND.name} · ${adresseSociete}`, MARGE, 38, { taille: 8, couleur: GRIS })
        ecrire(`${t.page} ${i + 1}/${pages.length}`, droite, 38, { taille: 8, couleur: GRIS, droite: true })
    })

    pdf.setTitle(`${t[type]} ${d.numero}`)
    pdf.setAuthor(BRAND.name)
    return Buffer.from(await pdf.save())
}
