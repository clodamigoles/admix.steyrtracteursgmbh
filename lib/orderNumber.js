import { AppInfos, Order } from "@/models"

// Préfixe par défaut des références de commande (ex: D7202001)
const DEFAULT_PREFIX = "D7202"
const SEQUENCE_KEY = "ORDER_SEQUENCE"
const PREFIX_KEY = "ORDER_PREFIX"

/**
 * Génère la prochaine référence de commande (format D7202XXX).
 * Le compteur est incrémenté de façon atomique dans la collection AppInfos.
 */
export async function genererNumeroCommande() {
    let prefix = DEFAULT_PREFIX

    try {
        const dbPrefix = await AppInfos.getValue(PREFIX_KEY)
        if (dbPrefix) prefix = String(dbPrefix).trim()
    } catch (error) {
        console.warn("⚠️ Erreur récupération préfixe commande, utilisation du préfixe par défaut:", error)
    }

    const compteur = await AppInfos.findOneAndUpdate(
        { key: SEQUENCE_KEY },
        {
            $inc: { value: 1 },
            $setOnInsert: {
                description: "Compteur incrémental des références de commande",
                category: "settings",
                isActive: true,
            },
        },
        { new: true, upsert: true },
    )

    const sequence = Number(compteur?.value) || 1
    let numero = `${prefix}${String(sequence).padStart(3, "0")}`

    let tentative = 0
    while (await Order.exists({ numeroCommande: numero })) {
        tentative += 1
        const suivant = await AppInfos.findOneAndUpdate({ key: SEQUENCE_KEY }, { $inc: { value: 1 } }, { new: true })
        numero = `${prefix}${String(Number(suivant?.value) || sequence + tentative).padStart(3, "0")}`
        if (tentative > 50) break
    }

    return numero
}
