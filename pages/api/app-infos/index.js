import { connectDB } from "@/lib/mongodb"
import { AppInfos } from "@/models"

// Clés de configuration exposées à l'administration
const CLES_AUTORISEES = {
    BANK_TITULAIRE: { description: "Titulaire du compte bancaire", category: "banking" },
    IBAN: { description: "IBAN pour les virements clients", category: "banking" },
    BIC: { description: "Code BIC / SWIFT", category: "banking" },
    ORDER_PREFIX: { description: "Préfixe des références de commande (ex: D7202)", category: "settings" },
}

export default async function handler(req, res) {
    await connectDB()

    switch (req.method) {
        case "GET":
            return await getAppInfos(req, res)
        case "PUT":
            return await updateAppInfos(req, res)
        default:
            return res.status(405).json({
                success: false,
                error: "Méthode non autorisée",
            })
    }
}

// GET /api/app-infos?category=banking
async function getAppInfos(req, res) {
    try {
        const { category } = req.query

        const filter = { isActive: true }
        if (category) filter.category = category

        const items = await AppInfos.find(filter)

        const data = {}
        items.forEach((item) => {
            data[item.key] = item.value
        })

        return res.status(200).json({
            success: true,
            data,
        })
    } catch (error) {
        console.error("❌ Erreur récupération app-infos:", error)
        return res.status(500).json({
            success: false,
            error: "Erreur lors de la récupération des paramètres",
            details: error.message,
        })
    }
}

// PUT /api/app-infos  { BANK_TITULAIRE, IBAN, BIC, ... }
async function updateAppInfos(req, res) {
    try {
        const entrees = Object.entries(req.body || {}).filter(([key]) => key in CLES_AUTORISEES)

        if (entrees.length === 0) {
            return res.status(400).json({
                success: false,
                error: `Aucun paramètre valide fourni (clés acceptées: ${Object.keys(CLES_AUTORISEES).join(", ")})`,
            })
        }

        await Promise.all(
            entrees.map(([key, value]) =>
                AppInfos.findOneAndUpdate(
                    { key },
                    {
                        value: typeof value === "string" ? value.trim() : value,
                        description: CLES_AUTORISEES[key].description,
                        category: CLES_AUTORISEES[key].category,
                        isActive: true,
                    },
                    { new: true, upsert: true, runValidators: true },
                ),
            ),
        )

        const items = await AppInfos.find({ key: { $in: Object.keys(CLES_AUTORISEES) }, isActive: true })
        const data = {}
        items.forEach((item) => {
            data[item.key] = item.value
        })

        return res.status(200).json({
            success: true,
            message: "Paramètres enregistrés",
            data,
        })
    } catch (error) {
        console.error("❌ Erreur mise à jour app-infos:", error)
        return res.status(500).json({
            success: false,
            error: "Erreur lors de l'enregistrement des paramètres",
            details: error.message,
        })
    }
}
