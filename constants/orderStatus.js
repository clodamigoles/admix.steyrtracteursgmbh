/**
 * Vocabulaire commun du cycle de vie d'une commande.
 *
 * Les valeurs `en_attente`, `en_cours` et `termine` sont historiques: elles
 * existent déjà en base et sont conservées telles quelles, seul leur libellé
 * change. `payee` et `expediee` complètent le parcours en cinq étapes.
 *
 * Ce fichier est dupliqué à l'identique dans le site public
 * (steyrtracteursgmbh/constants/orderStatus.js): garder les deux en phase.
 */

export const ORDER_STEPS = [
    { value: "en_attente", label: "Paiement attendu", tone: "warning" },
    { value: "payee", label: "Payée", tone: "info" },
    { value: "en_cours", label: "En préparation", tone: "info" },
    { value: "expediee", label: "Expédiée", tone: "primary" },
    { value: "termine", label: "Livrée", tone: "success" },
]

export const ORDER_STATUS_ANNULE = { value: "annule", label: "Annulée", tone: "danger" }

export const ORDER_STATUSES = [...ORDER_STEPS, ORDER_STATUS_ANNULE]

export const ORDER_STATUS_VALUES = ORDER_STATUSES.map((s) => s.value)

export function orderStatus(statut) {
    return ORDER_STATUSES.find((s) => s.value === statut) || null
}

export function orderStatusLabel(statut) {
    return orderStatus(statut)?.label || statut || "—"
}

/** Position dans le parcours en cinq étapes, ou -1 pour une commande annulée. */
export function orderStepIndex(statut) {
    return ORDER_STEPS.findIndex((s) => s.value === statut)
}

/** Délai laissé au client pour effectuer le virement, en jours. */
export const DELAI_PAIEMENT_JOURS = 3

/** Conditions de livraison annoncées par défaut. */
export const LIVRAISON_GRATUITE = true
export const LIVRAISON_DELAI_MIN = 5
export const LIVRAISON_DELAI_MAX = 7
