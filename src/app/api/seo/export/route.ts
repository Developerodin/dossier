import { NextResponse } from 'next/server'

import { buildPdf, buildXlsx } from '@/lib/seo/exportReport'
import { loadDashboard } from '@/lib/seo/report'
import { requireUser } from '@/lib/seo/requireUser'
import { todayPt } from '@/lib/seo/dates'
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
  const format = url.searchParams.get('format')
  if (format !== 'pdf' && format !== 'xlsx') {
    return NextResponse.json({ error: 'Choose pdf or xlsx.' }, { status: 400 })
  }

  const data = await loadDashboard(payload, {
    preset: presetOf(url.searchParams.get('preset')),
    searchType: typeOf(url.searchParams.get('type')),
    mode: { kind: 'export' },
  })
  const stamp = todayPt()
  const body = format === 'pdf' ? await buildPdf(data) : await buildXlsx(data)
  const filename = `seo-report-${stamp}.${format}`
  const type =
    format === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

  return new NextResponse(new Uint8Array(body), {
    headers: {
      'Content-Type': type,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
