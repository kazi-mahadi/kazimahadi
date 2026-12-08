'use client'

import { useTranslations } from 'next-intl'
import Modal from './Modal'

interface Props {
  title: string
  message: string
  confirmLabel: string
  loadingLabel: string
  loading?: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({ title, message, confirmLabel, loadingLabel, loading, error, onConfirm, onCancel }: Props) {
  const t = useTranslations('common')
  return (
    <Modal title={title} onClose={loading ? () => {} : onCancel}>
      <p className="text-sm text-muted">{message}</p>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-outline" onClick={onCancel} disabled={loading}>
          {t('cancel')}
        </button>
        <button className="btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? loadingLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
