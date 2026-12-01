import { NextResponse } from 'next/server'

import { loadDashboard } from '@/lib/seo/report'
import { requireUser } from '@/lib/seo/requireUser'
import { RANGE_PRESETS, SEARCH_TYPES, type RangePreset, type SearchType } from '@/lib/seo/types'

export const dynamic = 'force-dynamic'

const presetOf = (value: string | null): RangePreset =>
  RANGE_PRESETS.includes(value as RangePreset) ? (value as RangePreset) : '28'

const typeOf = (value: string | null): SearchType =>
  SEARCH_TYPES.includes(value as SearchType) ? (value as SearchType) : 'web'

export async function GET(request: Request) {
  const { payload, user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(request.url)
  const refresh = url.searchParams.get('refresh') === '1'
  const data = await loadDashboard(payload, {
    preset: presetOf(url.searchParams.get('preset')),
    searchType: typeOf(url.searchParams.get('type')),
    mode: refresh
      ? { kind: 'background', force: url.searchParams.get('force') === '1' }
      : { kind: 'view' },
  })

  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
}
