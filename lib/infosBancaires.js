import { AppInfos } from "@/models"

/**
 * Coordonnées bancaires actuellement enregistrées dans l'administration.
 * Lues à chaque requête pour que toute modification soit répercutée immédiatement.
 */
export async function getInfosBancairesActuelles() {
    try {
        const [titulaire, iban, bic] = await Promise.all([
            AppInfos.getValue("BANK_TITULAIRE"),
            AppInfos.getValue("IBAN"),
            AppInfos.getValue("BIC"),
        ])

        return {
            titulaire: titulaire ? String(titulaire).trim() : "",
            iban: iban ? String(iban).trim() : "",
            bic: bic ? String(bic).trim() : "",
        }
    } catch (error) {
        console.warn("⚠️ Erreur récupération des coordonnées bancaires:", error)
        return { titulaire: "", iban: "", bic: "" }
    }
}

/**
 * Renvoie la commande avec les coordonnées bancaires à jour.
 * Les valeurs enregistrées sur la commande servent de repli si le paramétrage est vide.
 */
export function appliquerInfosBancaires(order, infos) {
    if (!order) return order

    const data = typeof order.toObject === "function" ? order.toObject() : { ...order }
    const enregistrees = data.infoBancaires || {}

    data.infoBancaires = {
        ...enregistrees,
        titulaire: infos.titulaire || enregistrees.titulaire || "",
        iban: infos.iban || enregistrees.iban || "",
        bic: infos.bic || enregistrees.bic || "",
    }

    return data
}
