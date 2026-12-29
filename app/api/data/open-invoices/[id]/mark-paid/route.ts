import { NextResponse } from 'next/server'
import { moveOrgRecord } from '@/lib/orgFirestore'
import { isTeamAuthContext, requireModuleAccess } from '@/lib/team-auth'
import type { CreatePaidInvoiceInput, PaidInvoice } from '@/types'

type RouteContext = {
  params: Promise<{ id: string }>
}

/** Moves an open invoice to paid invoices, saving the submitted edits with it. */
export async function POST(request: Request, context: RouteContext) {
  const openAccess = await requireModuleAccess('open-invoices', 'write')
  if (!isTeamAuthContext(openAccess)) {
    return openAccess
  }

  const paidAccess = await requireModuleAccess('paid-invoices', 'write')
  if (!isTeamAuthContext(paidAccess)) {
    return paidAccess
  }

  const { id } = await context.params

  try {
    const body = (await request.json()) as CreatePaidInvoiceInput
    const record = await moveOrgRecord<PaidInvoice>(
      openAccess.orgId,
      { from: 'open_invoices', to: 'paid_invoices', id },
      body,
    )
    return NextResponse.json({ record })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to mark invoice as paid'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
