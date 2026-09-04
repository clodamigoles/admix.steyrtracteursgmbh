import { useState, useEffect } from 'react'
import {
    Landmark,
    Save,
    AlertCircle,
    CheckCircle2,
    Hash
} from 'lucide-react'

import { appInfosService } from '@/services'
import AdminLayout from '@/components/admin/Layout'

export default function AdminParametres() {
    const [form, setForm] = useState({
        BANK_TITULAIRE: '',
        IBAN: '',
        BIC: '',
        ORDER_PREFIX: ''
    })
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    useEffect(() => {
        fetchParametres()
    }, [])

    const fetchParametres = async () => {
        try {
            setLoading(true)
            const response = await appInfosService.getAll()
            const data = response.data || {}
            setForm({
                BANK_TITULAIRE: data.BANK_TITULAIRE || '',
                IBAN: data.IBAN || '',
                BIC: data.BIC || '',
                ORDER_PREFIX: data.ORDER_PREFIX || 'D7202'
            })
        } catch (error) {
            console.error('Erreur lors du chargement des paramètres:', error)
            setError('Erreur lors du chargement des paramètres')
        } finally {
            setLoading(false)
        }
    }

    const handleChange = (e) => {
        const { name, value } = e.target
        setForm((prev) => ({ ...prev, [name]: value }))
        setSuccess('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        if (!form.BANK_TITULAIRE.trim() || !form.IBAN.trim() || !form.BIC.trim()) {
            setError('Le titulaire, l\'IBAN et le BIC sont obligatoires')
            return
        }

        try {
            setSaving(true)
            await appInfosService.update({
                BANK_TITULAIRE: form.BANK_TITULAIRE,
                IBAN: form.IBAN,
                BIC: form.BIC,
                ORDER_PREFIX: form.ORDER_PREFIX.trim() || 'D7202'
            })
            setSuccess('Coordonnées bancaires enregistrées. Elles seront utilisées pour les prochaines commandes.')
        } catch (error) {
            console.error('Erreur lors de l\'enregistrement:', error)
            setError(error.response?.data?.error || 'Erreur lors de l\'enregistrement des paramètres')
        } finally {
            setSaving(false)
        }
    }

    return (
        <AdminLayout>
            <div className="px-4 sm:px-6 lg:px-8">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
                    <p className="mt-1 text-sm text-gray-600">
                        Coordonnées bancaires transmises automatiquement au client dès qu&apos;une commande est passée.
                    </p>
                </div>

                {error && (
                    <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {success && (
                    <div className="mb-4 flex items-start gap-2 rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
                        <span>{success}</span>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
                        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
                            <div className="flex items-center gap-2 border-b border-gray-200 px-6 py-4">
                                <Landmark className="h-5 w-5 text-blue-600" />
                                <h2 className="text-base font-semibold text-gray-900">Compte bancaire</h2>
                            </div>

                            <div className="space-y-4 px-6 py-5">
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">
                                        Nom du titulaire <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="BANK_TITULAIRE"
                                        value={form.BANK_TITULAIRE}
                                        onChange={handleChange}
                                        placeholder="Steyr Tracteurs GMBH"
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">
                                        IBAN <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="IBAN"
                                        value={form.IBAN}
                                        onChange={handleChange}
                                        placeholder="AT12 3456 7890 1234 5678"
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700">
                                        BIC / SWIFT <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="BIC"
                                        value={form.BIC}
                                        onChange={handleChange}
                                        placeholder="BKAUATWW"
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
                            <div className="flex items-center gap-2 border-b border-gray-200 px-6 py-4">
                                <Hash className="h-5 w-5 text-blue-600" />
                                <h2 className="text-base font-semibold text-gray-900">Références de commande</h2>
                            </div>

                            <div className="px-6 py-5">
                                <label className="mb-1 block text-sm font-medium text-gray-700">Préfixe</label>
                                <input
                                    type="text"
                                    name="ORDER_PREFIX"
                                    value={form.ORDER_PREFIX}
                                    onChange={handleChange}
                                    placeholder="D7202"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <p className="mt-2 text-xs text-gray-500">
                                    Les références sont générées automatiquement sous la forme{' '}
                                    <span className="font-mono">{(form.ORDER_PREFIX || 'D7202') + '001'}</span>, puis incrémentées.
                                    C&apos;est cette référence que le client indique dans le libellé de son virement.
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                <Save className="h-4 w-4" />
                                {saving ? 'Enregistrement...' : 'Enregistrer'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AdminLayout>
    )
}
