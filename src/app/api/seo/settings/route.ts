import { NextResponse } from 'next/server'

import { loadSettings, saveSettings, toPublicSettings } from '@/lib/seo/settings'
import { requireUser } from '@/lib/seo/requireUser'
import { SECTION_KEYS, type SectionKey } from '@/lib/seo/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { payload, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const settings = await loadSettings(payload)
  return NextResponse.json(toPublicSettings(settings), {
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(request: Request) {
  const { payload, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as {
    sections?: Partial<Record<SectionKey, boolean>>
  } | null
  if (!body) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  const data: Record<string, unknown> = {}

  if (body.sections) {
    for (const key of SECTION_KEYS) {
      if (typeof body.sections[key] === 'boolean') data[key] = body.sections[key]
    }
  }

  if (Object.keys(data).length) await saveSettings(payload, data)
  const settings = await loadSettings(payload)
  return NextResponse.json(toPublicSettings(settings), {
    headers: { 'Cache-Control': 'no-store' },
  })
}
