export const formatInt = (value: number) => new Intl.NumberFormat('en-US').format(Math.round(value))

export const formatCtr = (value: number | null | undefined) => {
  if (value == null || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(1)}%`
}

export const formatPosition = (value: number | null | undefined) => {
  if (value == null || Number.isNaN(value)) return '—'
  return value.toFixed(1)
}

export const formatWhen = (iso: string | null | undefined) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Los_Angeles',
  }).format(date)
}
