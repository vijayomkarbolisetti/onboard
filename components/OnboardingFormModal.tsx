'use client'

import { Plus, Save, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { WyraSelect } from '@/components/CompanyNameSelect'
import { notify } from '@/lib/toast'
import type { CreateOnboardingInput, Onboarding, SaasMspAgreement } from '@/types'

const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Closed', label: 'Closed' },
  { value: 'In progress', label: 'In progress' },
] as const

const SAAS_MSP_OPTIONS: { value: SaasMspAgreement; label: string }[] = [
  { value: 'SaaS', label: 'SaaS' },
  { value: 'MSP', label: 'MSP' },
]

interface OnboardingFormModalProps {
  open: boolean
  mode: 'create' | 'edit'
  initial?: Onboarding | null
  onClose: () => void
  onSubmit: (input: CreateOnboardingInput) => Promise<void>
}

const emptyForm: CreateOnboardingInput = {
  organization: '',
  committedMonths: '',
  saasMsp: '',
  agreementSignedDate: '',
  noOfAiSdrs: '',
  onboardingDate: '',
  endDate: '',
  committedAmount: '',
  paidAmount: '',
  campaignLaunchDate: '',
  noOfCampaigns: '',
  targetedLeads: '',
  contactedLeads: '',
  interestedLeads: '',
  totalReplies: '',
  status: '',
  remark: '',
}

function toFormValue(value: string | number | undefined | null) {
  if (value === null || value === undefined) return ''
  return String(value)
}

function toFormValues(record: Onboarding): CreateOnboardingInput {
  return {
    organization: record.organization ?? '',
    committedMonths: toFormValue(record.committedMonths),
    saasMsp: record.saasMsp ?? '',
    agreementSignedDate: record.agreementSignedDate ?? '',
    noOfAiSdrs: toFormValue(record.noOfAiSdrs),
    onboardingDate: record.onboardingDate ?? '',
    endDate: record.endDate ?? '',
    committedAmount: toFormValue(record.committedAmount),
    paidAmount: toFormValue(record.paidAmount),
    campaignLaunchDate: record.campaignLaunchDate ?? '',
    noOfCampaigns: toFormValue(record.noOfCampaigns),
    targetedLeads: toFormValue(record.targetedLeads),
    contactedLeads: toFormValue(record.contactedLeads),
    interestedLeads: toFormValue(record.interestedLeads),
    totalReplies: toFormValue(record.totalReplies),
    status: record.status ?? '',
    remark: record.remark ?? '',
  }
}

const leadMetricFields = [
  ['targetedLeads', 'Targeted Leads'],
  ['contactedLeads', 'Contacted Leads'],
  ['interestedLeads', 'Interested Leads'],
  ['totalReplies', 'Total Replies'],
] as const satisfies ReadonlyArray<
  readonly [
    keyof Pick<
      CreateOnboardingInput,
      'targetedLeads' | 'contactedLeads' | 'interestedLeads' | 'totalReplies'
    >,
    string,
  ]
>

export function OnboardingFormModal({
  open,
  mode,
  initial,
  onClose,
  onSubmit,
}: OnboardingFormModalProps) {
  const isEdit = mode === 'edit'
  const [form, setForm] = useState<CreateOnboardingInput>(() =>
    open && mode === 'edit' && initial ? toFormValues(initial) : emptyForm,
  )
  const [submitting, setSubmitting] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    if (isEdit && initial) {
      setForm(toFormValues(initial))
    } else {
      setForm(emptyForm)
    }
  }, [open, isEdit, initial])

  const setField = <K extends keyof CreateOnboardingInput>(
    key: K,
    value: CreateOnboardingInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const statusOptions = useMemo(() => {
    const current = form.status.trim()
    if (!current) return [...STATUS_OPTIONS]
    if (STATUS_OPTIONS.some((option) => option.value === current)) {
      return [...STATUS_OPTIONS]
    }
    return [{ value: current, label: current }, ...STATUS_OPTIONS]
  }, [form.status])

  const handleClose = () => {
    if (submitting) return
    setForm(emptyForm)
    onClose()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    setSubmitting(true)
    try {
      await onSubmit({
        organization: form.organization.trim(),
        committedMonths: form.committedMonths.trim(),
        saasMsp: form.saasMsp,
        agreementSignedDate: form.agreementSignedDate,
        noOfAiSdrs: form.noOfAiSdrs.trim(),
        onboardingDate: form.onboardingDate,
        endDate: form.endDate,
        committedAmount: form.committedAmount.trim(),
        paidAmount: form.paidAmount.trim(),
        campaignLaunchDate: form.campaignLaunchDate,
        noOfCampaigns: form.noOfCampaigns.trim(),
        targetedLeads: form.targetedLeads.trim(),
        contactedLeads: form.contactedLeads.trim(),
        interestedLeads: form.interestedLeads.trim(),
        totalReplies: form.totalReplies.trim(),
        status: form.status.trim(),
        remark: form.remark.trim(),
      })
      notify.success(isEdit ? 'Client tracker updated' : 'Client tracker created')
      setForm(emptyForm)
      onClose()
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : `Failed to ${isEdit ? 'update' : 'create'} client tracker`,
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!open || !mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 theme-overlay backdrop-blur-sm"
        onClick={handleClose}
        aria-label="Close modal"
      />
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden theme-modal">
        <div className="h-1 shrink-0 bg-wyra-gradient" />
        <div className="flex shrink-0 items-center justify-between border-b border-theme px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0 pr-3">
            <h2 className="text-lg font-bold text-theme-fg">
              {isEdit ? 'Edit Client Tracker' : 'Create Client Tracker'}
            </h2>
            <p className="text-sm text-theme-muted">
              {isEdit
                ? 'Update organization details and campaign metrics'
                : 'Add a new organization to the pipeline'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="shrink-0 rounded-lg p-2 text-theme-muted transition hover:bg-theme-hover hover:text-theme-fg"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
            <label className="block space-y-2">
              <span className="wyra-label">Organization</span>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setField('organization', e.target.value)}
                placeholder="Enter organization name"
                className="wyra-input"
              />
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="wyra-label">Committed Months</span>
                <input
                  type="text"
                  value={form.committedMonths}
                  onChange={(e) => setField('committedMonths', e.target.value)}
                  placeholder="e.g. 6 or 6+6"
                  className="wyra-input"
                />
              </label>

              <label className="block space-y-2">
                <span className="wyra-label">SaaS / MSP</span>
                <WyraSelect
                  value={form.saasMsp}
                  onChange={(value) => setField('saasMsp', value as SaasMspAgreement | '')}
                  placeholder="Select SaaS or MSP"
                  options={SAAS_MSP_OPTIONS}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="wyra-label">Agreement Signed Date</span>
                <input
                  type="date"
                  value={form.agreementSignedDate}
                  onChange={(e) => setField('agreementSignedDate', e.target.value)}
                  className="wyra-input"
                />
              </label>

              <label className="block space-y-2">
                <span className="wyra-label">No.of AI SDRs</span>
                <input
                  type="text"
                  value={form.noOfAiSdrs}
                  onChange={(e) => setField('noOfAiSdrs', e.target.value)}
                  placeholder="Enter value"
                  className="wyra-input"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="wyra-label">Onboarding Date</span>
                <input
                  type="date"
                  value={form.onboardingDate}
                  onChange={(e) => setField('onboardingDate', e.target.value)}
                  className="wyra-input"
                />
              </label>

              <label className="block space-y-2">
                <span className="wyra-label">End Date</span>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setField('endDate', e.target.value)}
                  className="wyra-input"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-2">
                <span className="wyra-label">Committed Amount</span>
                <input
                  type="text"
                  value={form.committedAmount}
                  onChange={(e) => setField('committedAmount', e.target.value)}
                  placeholder="Enter amount"
                  className="wyra-input"
                />
              </label>

              <label className="block space-y-2">
                <span className="wyra-label">Paid Amount</span>
                <input
                  type="text"
                  value={form.paidAmount}
                  onChange={(e) => setField('paidAmount', e.target.value)}
                  placeholder="Enter amount"
                  className="wyra-input"
                />
              </label>
            </div>

            <label className="block space-y-2">
              <span className="wyra-label">1st campaign Launch date</span>
              <input
                type="date"
                value={form.campaignLaunchDate}
                onChange={(e) => setField('campaignLaunchDate', e.target.value)}
                className="wyra-input"
              />
            </label>

            <label className="block space-y-2">
              <span className="wyra-label">no.of campaigns</span>
              <input
                type="text"
                value={form.noOfCampaigns}
                onChange={(e) => setField('noOfCampaigns', e.target.value)}
                placeholder="Enter value"
                className="wyra-input"
              />
            </label>

            <fieldset className="space-y-3 rounded-xl border border-theme bg-theme-hover/40 p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-theme-muted">
                Lead metrics
              </legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {leadMetricFields.map(([key, label]) => (
                  <label key={key} className="flex min-w-0 flex-col gap-2">
                    <span className="wyra-label text-sm leading-snug">{label}</span>
                    <input
                      type="text"
                      value={form[key]}
                      onChange={(e) => setField(key, e.target.value)}
                      placeholder="Enter value"
                      className="wyra-input"
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block space-y-2">
              <span className="wyra-label">Status</span>
              <WyraSelect
                value={form.status}
                onChange={(value) => setField('status', value)}
                placeholder="Select status"
                options={statusOptions}
              />
            </label>

            <label className="block space-y-2">
              <span className="wyra-label">Remark</span>
              <textarea
                value={form.remark}
                onChange={(e) => setField('remark', e.target.value)}
                placeholder="Add notes or context..."
                rows={4}
                className="wyra-input resize-none"
              />
            </label>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-theme p-5 sm:flex-row sm:justify-end sm:p-6">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-theme px-5 py-2.5 text-sm font-medium text-theme-muted transition hover:bg-theme-hover hover:text-theme-fg"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-wyra disabled:opacity-60">
              {isEdit ? <Save size={16} /> : <Plus size={16} />}
              {submitting
                ? isEdit
                  ? 'Saving...'
                  : 'Creating...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create Client Tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

/** @deprecated Use OnboardingFormModal */
export const CreateOnboardingModal = OnboardingFormModal
