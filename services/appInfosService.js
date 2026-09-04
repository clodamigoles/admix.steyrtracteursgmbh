import apiClient from "./api"

export const appInfosService = {
    // Récupérer les paramètres (optionnellement filtrés par catégorie)
    getAll: async (category) => {
        const response = await apiClient.get("/app-infos", { params: category ? { category } : {} })
        return response
    },

    // Récupérer les coordonnées bancaires
    getBanking: async () => {
        const response = await apiClient.get("/app-infos", { params: { category: "banking" } })
        return response
    },

    // Enregistrer un lot de paramètres { BANK_TITULAIRE, IBAN, BIC }
    update: async (values) => {
        const response = await apiClient.put("/app-infos", values)
        return response
    },
}
