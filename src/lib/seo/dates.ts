import type { RangePreset } from './types'

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/

export const toIsoDate = (year: number, month: number, day: number) => {
  const dt = new Date(Date.UTC(year, month - 1, day))
  return dt.toISOString().slice(0, 10)
}

export const todayPt = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)

export const addDays = (iso: string, days: number) => {
  const match = ISO.exec(iso)
  if (!match) return iso
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString().slice(0, 10)
}

export const addMonths = (iso: string, months: number) => {
  const match = ISO.exec(iso)
  if (!match) return iso
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const shifted = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 0),
  ).getUTCDate()
  return toIsoDate(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, Math.min(day, lastDay))
}

export const eachDate = (start: string, end: string) => {
  const dates: string[] = []
  let cursor = start
  while (cursor <= end && dates.length < 600) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
  }
  return dates
}

export const requestedRange = (preset: RangePreset, now = new Date()) => {
  const requestedEnd = todayPt(now)
  const earliest = addMonths(requestedEnd, -16)
  const requestedStart =
    preset === '16m' ? earliest : addDays(requestedEnd, -(Number(preset) - 1))
  const historyClamped = requestedStart < earliest
  return {
    requestedStart: historyClamped ? earliest : requestedStart,
    requestedEnd,
    historyClamped,
    earliest,
  }
}

export const newestDate = (dates: string[]) => {
  if (!dates.length) return null
  return dates.reduce((latest, date) => (date > latest ? date : latest))
}

export const dateLabel = (iso: string | null | undefined) => {
  if (!iso) return '—'
  const day = iso.slice(0, 10)
  return ISO.test(day) ? day : iso
}

export const monthLabel = (month: string) => {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  if (!match) return month
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt)
}
