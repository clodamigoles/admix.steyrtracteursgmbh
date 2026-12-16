import { useEffect, useState } from "react"
import apiClient from "@/services/api"

const CHAMP = "w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"

function Champ({ label, children }) {
    return (
        <label className="block">
            <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
            {children}
        </label>
    )
}

/** Modal « Envoyer devis » : devis + facture PDF envoyés au client. */
export default function EnvoyerDevisModal({ type, dossier, onClose, onSent }) {
    const [form, setForm] = useState(null)
    const [busy, setBusy] = useState("")
    const [erreur, setErreur] = useState("")
    const [apercus, setApercus] = useState([])

    useEffect(() => {
        apiClient
            .get("/envoi-devis", { params: { type, id: dossier._id } })
            .then((res) => setForm(res.data))
            .catch((e) => setErreur(e.response?.data?.error || "Impossible de charger le dossier"))
    }, [type, dossier._id])

    // Libère les liens d'aperçu remplacés ou à la fermeture
    useEffect(() => () => apercus.forEach((a) => URL.revokeObjectURL(a.url)), [apercus])

    const champ = (nom) => ({
        value: form[nom] ?? "",
        onChange: (e) => {
            setForm((prev) => ({ ...prev, [nom]: e.target.value }))
            setApercus([])
        },
        className: CHAMP,
    })

    const soumettre = async (apercu) => {
        setBusy(apercu ? "apercu" : "envoi")
        setErreur("")
        try {
            const res = await apiClient.post("/envoi-devis", { ...form, type, id: dossier._id, apercu })
            if (apercu) {
                setApercus(
                    res.data.map(({ nom, base64 }) => {
                        const octets = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
                        return { nom, url: URL.createObjectURL(new Blob([octets], { type: "application/pdf" })) }
                    }),
                )
            } else {
                alert(res.message)
                onSent()
            }
        } catch (e) {
            setErreur(e.response?.data?.error || "La demande a échoué")
        } finally {
            setBusy("")
        }
    }

    const bancaireFige = type === "order"

    return (
        <div className="fixed inset-0 bg-gray-900/50 overflow-y-auto z-50">
            <div className="relative my-10 mx-auto p-5 w-11/12 md:w-2/3 lg:w-1/2 shadow-lg rounded-md bg-white">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="text-lg font-medium text-gray-900">Envoyer le devis et la facture</h3>
                        <p className="text-sm text-gray-600">
                            À {dossier.prenom} {dossier.nom} ({dossier.email})
                        </p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Fermer" className="text-gray-400 hover:text-gray-600 text-2xl leading-none">
                        ×
                    </button>
                </div>

                {erreur && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{erreur}</div>}
                {!form && !erreur && <p className="text-sm text-gray-600">Chargement...</p>}

                {form && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault()
                            soumettre(false)
                        }}
                        className="space-y-4"
                    >
                        {form.dejaEnvoye && (
                            <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
                                Déjà envoyé le {new Date(form.dejaEnvoye).toLocaleDateString("fr-FR")} (facture {form.numeroFacture}).
                                Si le montant, la devise ou la TVA changent, un nouveau numéro de facture sera créé.
                            </div>
                        )}

                        <Champ label="Langue du devis, de la facture et de l'email *">
                            <select {...champ("langue")} required>
                                <option value="">-- Sélectionnez une langue --</option>
                                <option value="fr">Français</option>
                                <option value="de">Deutsch (Allemand)</option>
                            </select>
                        </Champ>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <Champ label="Montant TTC *">
                                <input type="number" step="0.01" min="0.01" required {...champ("montant")} />
                            </Champ>
                            <Champ label="Devise">
                                <select {...champ("devise")}>
                                    {["EUR", "USD", "GBP", "CHF"].map((d) => (
                                        <option key={d}>{d}</option>
                                    ))}
                                </select>
                            </Champ>
                            <Champ label="TVA incluse (%)">
                                <input type="number" step="0.1" min="0" max="100" {...champ("tva")} />
                            </Champ>
                            <Champ label="Échéance (jours)">
                                <input type="number" step="1" min="0" max="365" required {...champ("echeanceJours")} />
                            </Champ>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Champ label="IBAN *">
                                <input required readOnly={bancaireFige} {...champ("iban")} />
                            </Champ>
                            <Champ label="BIC *">
                                <input required readOnly={bancaireFige} {...champ("bic")} />
                            </Champ>
                        </div>
                        {bancaireFige && (
                            <p className="text-xs text-gray-500">Coordonnées bancaires modifiables dans Paramètres.</p>
                        )}

                        <Champ label="Remarque imprimée sur les documents (dans la langue choisie)">
                            <textarea rows={3} maxLength={1000} {...champ("note")} />
                        </Champ>

                        {apercus.length > 0 && (
                            <div className="rounded-md bg-blue-50 p-3 text-sm space-y-1">
                                {apercus.map((a) => (
                                    <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" className="block text-blue-700 underline">
                                        {a.nom}
                                    </a>
                                ))}
                            </div>
                        )}

                        <div className="flex flex-wrap justify-end gap-3 pt-2">
                            <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
                                Annuler
                            </button>
                            <button
                                type="button"
                                disabled={!!busy}
                                onClick={(e) => e.currentTarget.form.reportValidity() && soumettre(true)}
                                className="px-4 py-2 border border-blue-600 rounded-md text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                            >
                                {busy === "apercu" ? "Génération..." : "Aperçu PDF"}
                            </button>
                            <button type="submit" disabled={!!busy} className="px-4 py-2 bg-blue-600 rounded-md text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                                {busy === "envoi" ? "Envoi en cours..." : "Envoyer au client"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}
