/**
 * Données et textes partagés par l'envoi « devis + facture » (PDF et email).
 */

export const LANGUES = ["fr", "de"]
export const DEVISES = ["EUR", "USD", "GBP", "CHF"]
export const VALIDITE_DEVIS_JOURS = 30

const TEXTES = {
    fr: {
        devis: "Devis",
        facture: "Facture",
        numero: "Numéro",
        date: "Date",
        valableJusquau: "Valable jusqu'au",
        echeance: "À régler avant le",
        referencePaiement: "Référence à indiquer",
        client: "Client",
        livraison: "Adresse de livraison",
        tel: "Tél.",
        tvaSociete: "N° TVA",
        designation: "Désignation",
        quantite: "Qté",
        prixUnitaire: "Prix unitaire",
        montant: "Montant",
        marque: "Marque",
        modele: "Modèle",
        totalHT: "Total HT",
        tva: (taux) => `TVA ${taux} %`,
        total: "Total",
        totalAPayer: "Total à payer",
        validite: `Ce devis reste valable ${VALIDITE_DEVIS_JOURS} jours à compter de sa date d'émission.`,
        bonPourAccord: "Bon pour accord (date et signature)",
        coordonnees: "Règlement par virement bancaire",
        titulaire: "Titulaire",
        banque: "Banque",
        avertissement: "Indiquez impérativement la référence dans le libellé de votre virement.",
        note: "Remarque",
        page: "Page",
        fichierDevis: "Devis",
        fichierFacture: "Facture",
        email: {
            sujet: (ref) => `Votre devis et votre facture ${ref}`,
            eyebrow: "Devis et facture",
            titre: "Votre devis et votre facture",
            bonjour: "Bonjour",
            lead: "veuillez trouver en pièces jointes votre devis ainsi que la facture à régler.",
            preheader: "Devis et facture joints au format PDF.",
            materiel: "Matériel concerné",
            paiement: "Paiement",
            pieces: "Pièces jointes : le devis et la facture au format PDF.",
            suivre: "Consulter mon dossier",
        },
    },
    de: {
        devis: "Angebot",
        facture: "Rechnung",
        numero: "Nummer",
        date: "Datum",
        valableJusquau: "Gültig bis",
        echeance: "Zahlbar bis",
        referencePaiement: "Verwendungszweck",
        client: "Kunde",
        livraison: "Lieferadresse",
        tel: "Tel.",
        tvaSociete: "UID-Nr.",
        designation: "Bezeichnung",
        quantite: "Menge",
        prixUnitaire: "Einzelpreis",
        montant: "Betrag",
        marque: "Marke",
        modele: "Modell",
        totalHT: "Nettobetrag",
        tva: (taux) => `USt. ${taux} %`,
        total: "Gesamtbetrag",
        totalAPayer: "Zahlbetrag",
        validite: `Dieses Angebot ist ab dem Ausstellungsdatum ${VALIDITE_DEVIS_JOURS} Tage gültig.`,
        bonPourAccord: "Einverstanden (Datum und Unterschrift)",
        coordonnees: "Zahlung per Banküberweisung",
        titulaire: "Kontoinhaber",
        banque: "Bank",
        avertissement: "Geben Sie den Verwendungszweck unbedingt bei Ihrer Überweisung an.",
        note: "Anmerkung",
        page: "Seite",
        fichierDevis: "Angebot",
        fichierFacture: "Rechnung",
        email: {
            sujet: (ref) => `Ihr Angebot und Ihre Rechnung ${ref}`,
            eyebrow: "Angebot und Rechnung",
            titre: "Ihr Angebot und Ihre Rechnung",
            bonjour: "Guten Tag",
            lead: "anbei erhalten Sie Ihr Angebot sowie die zu begleichende Rechnung.",
            preheader: "Angebot und Rechnung als PDF im Anhang.",
            materiel: "Betroffenes Material",
            paiement: "Zahlung",
            pieces: "Anhänge: Angebot und Rechnung als PDF.",
            suivre: "Meinen Vorgang ansehen",
        },
    },
}

export function textes(langue) {
    return TEXTES[langue] || TEXTES.fr
}

export function formatMontant(valeur, devise, langue) {
    const locale = langue === "de" ? "de-AT" : "fr-FR"
    const nombre = Number(valeur).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    return `${nombre} ${devise}`
}

export function formatDateLangue(date, langue) {
    return new Date(date).toLocaleDateString(langue === "de" ? "de-AT" : "fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Europe/Vienna",
    })
}
