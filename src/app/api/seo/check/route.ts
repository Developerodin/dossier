import { NextResponse } from 'next/server'

import { loadGsc } from '@/lib/seo/report'
import { loadSettings, toPublicSettings } from '@/lib/seo/settings'
import { requireUser } from '@/lib/seo/requireUser'

export const dynamic = 'force-dynamic'

export async function POST() {
  const { payload, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await loadGsc(payload, {
    preset: '28',
    searchType: 'web',
    mode: { kind: 'background', force: true },
  })
  const settings = await loadSettings(payload)
  return NextResponse.json(toPublicSettings(settings), {
    headers: { 'Cache-Control': 'no-store' },
  })
}
