// Système de traductions pour les emails multilingues
// Utilise CommonJS pour compatibilité avec Next.js API routes

const EMAIL_TRANSLATIONS = {
    // Traductions pour les BONS DE COMMANDE (orders)
    order: {
        subject: {
            fr: "Votre bon de commande",
            de: "Ihr Bestellschein",
        },
        title: {
            fr: "Votre bon de commande",
            de: "Ihr Bestellschein",
        },
        greeting: {
            fr: "Bonjour",
            de: "Guten Tag",
        },
        intro: {
            fr: "Nous avons le plaisir de vous transmettre votre bon de commande pour :",
            de: "Wir freuen uns, Ihnen Ihren Bestellschein für folgendes Produkt zu übermitteln:",
        },
        marque: {
            fr: "Marque",
            de: "Marke",
        },
        modele: {
            fr: "Modèle",
            de: "Modell",
        },
        vendeur: {
            fr: "Vendeur",
            de: "Verkäufer",
        },
        voirAnnonce: {
            fr: "Voir l'annonce",
            de: "Anzeige ansehen",
        },
        cliquerIci: {
            fr: "Cliquez ici",
            de: "Hier klicken",
        },
        infoPaiement: {
            fr: "Informations de paiement",
            de: "Zahlungsinformationen",
        },
        montantAPayer: {
            fr: "Montant à payer",
            de: "Zu zahlender Betrag",
        },
        reference: {
            fr: "Référence",
            de: "Referenz",
        },
        pourFinaliser: {
            fr: "Pour finaliser votre commande, veuillez :",
            de: "Um Ihre Bestellung abzuschließen, gehen Sie bitte wie folgt vor:",
        },
        step1: {
            fr: "Télécharger le bon de commande",
            de: "Bestellschein herunterladen",
        },
        step2: {
            fr: "Effectuer le paiement sur le compte indiqué",
            de: "Zahlung auf das angegebene Konto vornehmen",
        },
        step3: {
            fr: "Valider votre commande en cliquant sur le bouton ci-dessous",
            de: "Bestätigen Sie Ihre Bestellung, indem Sie auf die Schaltfläche unten klicken",
        },
        telechargerBon: {
            fr: "Télécharger le bon de commande",
            de: "Bestellschein herunterladen",
        },
        validerCommande: {
            fr: "Valider ma commande",
            de: "Meine Bestellung bestätigen",
        },
        questions: {
            fr: "Si vous avez des questions, n'hésitez pas à nous contacter.",
            de: "Bei Fragen können Sie sich gerne an uns wenden.",
        },
        cordialement: {
            fr: "Cordialement",
            de: "Mit freundlichen Grüßen",
        },
        equipe: {
            fr: "L'équipe Steyr Tracteurs GMBH",
            de: "Das Team von Steyr Tracteurs GMBH",
        },
        // --- Clés ajoutées pour le nouveau gabarit d'email ---
        eyebrow: {
            fr: "Bon de commande",
            de: "Bestellschein",
        },
        preheader: {
            fr: "Votre bon de commande est disponible, avec le montant et les coordonnées de virement.",
            de: "Ihr Bestellschein ist verfügbar, mit Betrag und Bankverbindung.",
        },
        materiel: {
            fr: "Matériel concerné",
            de: "Betroffenes Material",
        },
        designation: {
            fr: "Désignation",
            de: "Bezeichnung",
        },
        coordonneesBancaires: {
            fr: "Coordonnées bancaires",
            de: "Bankverbindung",
        },
        titulaire: {
            fr: "Titulaire du compte",
            de: "Kontoinhaber",
        },
        referenceAIndiquer: {
            fr: "Référence à indiquer",
            de: "Anzugebende Referenz",
        },
        avertissementReference: {
            fr: "Indiquez impérativement cette référence dans le libellé de votre virement, faute de quoi votre paiement ne pourra pas être rattaché à votre commande.",
            de: "Geben Sie diese Referenz unbedingt im Verwendungszweck Ihrer Überweisung an, andernfalls kann Ihre Zahlung Ihrer Bestellung nicht zugeordnet werden.",
        },
        prochainesEtapes: {
            fr: "Prochaines étapes",
            de: "Nächste Schritte",
        },
        repondreDirectement: {
            fr: "Vous pouvez répondre directement à ce message, un conseiller vous répondra personnellement.",
            de: "Sie können direkt auf diese Nachricht antworten, ein Berater wird Ihnen persönlich antworten.",
        },
    },

    // Traductions pour les DEVIS (quotes)
    devis: {
        subject: {
            fr: "Réponse à votre demande de devis",
            de: "Antwort auf Ihre Angebotsanfrage",
        },
        title: {
            fr: "Réponse à votre demande de devis",
            de: "Antwort auf Ihre Angebotsanfrage",
        },
        greeting: {
            fr: "Bonjour",
            de: "Guten Tag",
        },
        intro: {
            fr: "Nous avons le plaisir de vous faire parvenir notre réponse concernant votre demande de devis pour :",
            de: "Wir freuen uns, Ihnen unsere Antwort auf Ihre Angebotsanfrage für folgendes Produkt zukommen zu lassen:",
        },
        marque: {
            fr: "Marque",
            de: "Marke",
        },
        modele: {
            fr: "Modèle",
            de: "Modell",
        },
        vendeur: {
            fr: "Vendeur",
            de: "Verkäufer",
        },
        voirAnnonce: {
            fr: "Voir l'annonce",
            de: "Anzeige ansehen",
        },
        cliquerIci: {
            fr: "Cliquez ici",
            de: "Hier klicken",
        },
        detailsDevis: {
            fr: "Détails du devis",
            de: "Angebotsdetails",
        },
        montantAPayer: {
            fr: "Montant à payer",
            de: "Zu zahlender Betrag",
        },
        pourFinaliser: {
            fr: "Pour finaliser votre commande, veuillez :",
            de: "Um Ihre Bestellung abzuschließen, gehen Sie bitte wie folgt vor:",
        },
        step1: {
            fr: "Télécharger le devis",
            de: "Angebot herunterladen",
        },
        step2: {
            fr: "Effectuer le paiement sur le compte indiqué",
            de: "Zahlung auf das angegebene Konto vornehmen",
        },
        step3: {
            fr: "Valider votre commande",
            de: "Ihre Bestellung bestätigen",
        },
        telechargerDevis: {
            fr: "Télécharger le devis",
            de: "Angebot herunterladen",
        },
        validerCommande: {
            fr: "Valider ma commande",
            de: "Meine Bestellung bestätigen",
        },
        questions: {
            fr: "Si vous avez des questions, n'hésitez pas à nous contacter.",
            de: "Bei Fragen können Sie sich gerne an uns wenden.",
        },
        cordialement: {
            fr: "Cordialement",
            de: "Mit freundlichen Grüßen",
        },
        equipe: {
            fr: "L'équipe Steyr Tracteurs GMBH",
            de: "Das Team von Steyr Tracteurs GMBH",
        },
        // --- Clés ajoutées pour le nouveau gabarit d'email ---
        eyebrow: {
            fr: "Devis",
            de: "Angebot",
        },
        lead: {
            fr: "voici notre proposition chiffrée pour le matériel que vous avez sélectionné.",
            de: "hier ist unser Preisangebot für das von Ihnen ausgewählte Material.",
        },
        preheader: {
            fr: "Votre devis est disponible, avec le montant et les coordonnées de virement.",
            de: "Ihr Angebot ist verfügbar, mit Betrag und Bankverbindung.",
        },
        reference: {
            fr: "Référence du dossier",
            de: "Vorgangsnummer",
        },
        materiel: {
            fr: "Matériel concerné",
            de: "Betroffenes Material",
        },
        designation: {
            fr: "Désignation",
            de: "Bezeichnung",
        },
        coordonneesBancaires: {
            fr: "Coordonnées bancaires",
            de: "Bankverbindung",
        },
        titulaire: {
            fr: "Titulaire du compte",
            de: "Kontoinhaber",
        },
        referenceAIndiquer: {
            fr: "Référence à indiquer",
            de: "Anzugebende Referenz",
        },
        avertissementReference: {
            fr: "Indiquez impérativement cette référence dans le libellé de votre virement, faute de quoi votre paiement ne pourra pas être rattaché à votre dossier.",
            de: "Geben Sie diese Referenz unbedingt im Verwendungszweck Ihrer Überweisung an, andernfalls kann Ihre Zahlung Ihrem Vorgang nicht zugeordnet werden.",
        },
        prochainesEtapes: {
            fr: "Prochaines étapes",
            de: "Nächste Schritte",
        },
        step1Desc: {
            fr: "Le document reprend le détail et les conditions de la vente.",
            de: "Das Dokument enthält alle Einzelheiten und Verkaufsbedingungen.",
        },
        step2Desc: {
            fr: "Utilisez les coordonnées bancaires ci-dessus en indiquant la référence.",
            de: "Verwenden Sie die obige Bankverbindung und geben Sie die Referenz an.",
        },
        step3Desc: {
            fr: "Confirmez depuis votre espace pour lancer la préparation.",
            de: "Bestätigen Sie in Ihrem Bereich, damit wir mit der Vorbereitung beginnen.",
        },
        validiteDevis: {
            fr: "Ce devis reste valable 30 jours à compter de sa date d'émission.",
            de: "Dieses Angebot ist ab dem Ausstellungsdatum 30 Tage gültig.",
        },
        repondreDirectement: {
            fr: "Vous pouvez répondre directement à ce message, un conseiller vous répondra personnellement.",
            de: "Sie können direkt auf diese Nachricht antworten, ein Berater wird Ihnen persönlich antworten.",
        },
    },
}

// Langues disponibles
const AVAILABLE_LANGUAGES = ["fr", "de"]

/**
 * Récupère une traduction pour un type d'email donné
 * @param {string} emailType - Type d'email ('order' ou 'devis')
 * @param {string} path - Chemin de la traduction (ex: 'title', 'greeting', etc.)
 * @param {string} language - Code de langue ('fr', 'de', etc.)
 * @returns {string} - Traduction trouvée, sinon fallback en français
 */
function getTranslation(emailType, path, language = "fr") {
    try {
        // Vérifier que le type d'email existe
        if (!EMAIL_TRANSLATIONS[emailType]) {
            console.warn(`[TRADUCTIONS] Type d'email inconnu: ${emailType}`)
            return `[MISSING TYPE: ${emailType}]`
        }

        // Vérifier que le chemin existe
        if (!EMAIL_TRANSLATIONS[emailType][path]) {
            console.warn(`[TRADUCTIONS] Chemin inconnu: ${emailType}.${path}`)
            return `[MISSING PATH: ${path}]`
        }

        // Récupérer la traduction dans la langue demandée
        const translation = EMAIL_TRANSLATIONS[emailType][path][language]

        // Si la traduction n'existe pas, fallback sur français
        if (!translation) {
            console.warn(`[TRADUCTIONS] Traduction manquante pour ${emailType}.${path} en ${language}, fallback sur français`)
            return EMAIL_TRANSLATIONS[emailType][path]["fr"] || `[MISSING: ${emailType}.${path}.${language}]`
        }

        return translation
    } catch (error) {
        console.error(`[TRADUCTIONS] Erreur lors de la récupération de ${emailType}.${path}.${language}:`, error)
        return `[ERROR: ${emailType}.${path}.${language}]`
    }
}

/**
 * Récupère le sujet de l'email
 * @param {string} emailType - Type d'email ('order' ou 'devis')
 * @param {string} language - Code de langue
 * @param {string} annonceTitre - Titre de l'annonce (optionnel)
 * @returns {string} - Sujet de l'email
 */
function getEmailSubject(emailType, language, annonceTitre = "") {
    const baseSubject = getTranslation(emailType, "subject", language)
    if (annonceTitre) {
        return `${baseSubject} - ${annonceTitre}`
    }
    return baseSubject
}

// Export en CommonJS pour Next.js API routes
module.exports = {
    EMAIL_TRANSLATIONS,
    AVAILABLE_LANGUAGES,
    getTranslation,
    getEmailSubject,
}
