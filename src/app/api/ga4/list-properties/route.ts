import { NextResponse } from 'next/server'
import { parseSession } from '@/lib/session'
import { ensureAccessToken } from '@/lib/google/refresh'

export async function GET() {
  let sess = await parseSession()
  if (!sess) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  sess = await ensureAccessToken(sess) ?? sess
  if (!sess) return NextResponse.json({ error: 'TOKEN_REFRESH_FAILED' }, { status: 401 })

  const res = await fetch('https://analyticsadmin.googleapis.com/v1beta/accountSummaries', {
    headers: { Authorization: `Bearer ${sess.accessToken}` },
    cache: 'no-store',
  })

  if (!res.ok) {
    const err = await res.text()
    return NextResponse.json({ error: 'ADMIN_API_FAILED', detail: err }, { status: 500 })
  }

  const json = await res.json()
  // flatten properties so UI can render a simple select
  const properties = (json.accountSummaries ?? []).flatMap((acc: any) =>
    (acc.propertySummaries ?? []).map((p: any) => ({
      property: p.property,            // e.g., "properties/417960995"
      displayName: p.displayName,
      account: acc.account,
      accountName: acc.displayName,
    }))
  )

  return NextResponse.json({ properties })
}
