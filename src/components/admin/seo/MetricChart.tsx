'use client'

import { useState, type MouseEvent } from 'react'

type Point = { date: string; value: number | null }

const width = 640
const height = 188
const pad = { left: 52, right: 16, top: 16, bottom: 32 }

const shortDate = (value: string) => (value.length >= 10 ? value.slice(5) : value)

export function MetricChart({
  points,
  label,
  format,
  tone,
}: {
  points: Point[]
  label: string
  format: (value: number) => string
  tone: 'clicks' | 'impressions' | 'position'
}) {
  const [active, setActive] = useState<number | null>(null)
  const numeric = points
    .map((point) => point.value)
    .filter((value): value is number => value != null)
  if (!points.length || !numeric.length) return null

  const min = Math.min(...numeric)
  const max = Math.max(...numeric)
  const span = max - min || 1
  const innerWidth = width - pad.left - pad.right
  const innerHeight = height - pad.top - pad.bottom
  const baseline = height - pad.bottom
  const coords = points.map((point, index) => {
    if (point.value == null) return null
    const x = pad.left + (index / Math.max(points.length - 1, 1)) * innerWidth
    const y = pad.top + (1 - (point.value - min) / span) * innerHeight
    return { x, y }
  })

  const segments: { x: number; y: number }[][] = []
  let current: { x: number; y: number }[] = []
  for (const point of coords) {
    if (!point) {
      if (current.length) segments.push(current)
      current = []
    } else {
      current.push(point)
    }
  }
  if (current.length) segments.push(current)

  const line = segments
    .map((segment) =>
      segment
        .map(
          (point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`,
        )
        .join(' '),
    )
    .join(' ')
  const area = segments
    .map((segment) => {
      const first = segment[0]
      const last = segment[segment.length - 1]
      const edge = segment
        .map(
          (point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`,
        )
        .join(' ')
      return `${edge} L${last.x.toFixed(1)},${baseline} L${first.x.toFixed(1)},${baseline} Z`
    })
    .join(' ')

  const showDots = points.length <= 40
  const activePoint = active != null ? coords[active] : null
  const activeValue = active != null ? points[active] : null
  const readout =
    activeValue && activeValue.value != null
      ? `${activeValue.date}: ${format(activeValue.value)}`
      : null

  const onMove = (event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const x = ((event.clientX - rect.left) / rect.width) * width
    let best = -1
    let bestDist = Infinity
    coords.forEach((point, index) => {
      if (!point) return
      const dist = Math.abs(point.x - x)
      if (dist < bestDist) {
        best = index
        bestDist = dist
      }
    })
    if (best >= 0) setActive(best)
  }

  return (
    <figure className={`seo-admin__chart seo-admin__chart--${tone}`}>
      <figcaption>
        <span>{label}</span>
        {readout && <strong>{readout}</strong>}
      </figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={readout ? `${label}. ${readout}` : label}
        onMouseMove={onMove}
        onMouseLeave={() => setActive(null)}
      >
        <line
          x1={pad.left}
          y1={pad.top}
          x2={width - pad.right}
          y2={pad.top}
          stroke="currentColor"
          strokeOpacity="0.15"
        />
        <line
          x1={pad.left}
          y1={baseline}
          x2={width - pad.right}
          y2={baseline}
          stroke="currentColor"
          strokeOpacity="0.28"
        />
        <text x={4} y={pad.top + 4} fontSize="11" fill="currentColor">
          {format(max)}
        </text>
        <text x={4} y={baseline} fontSize="11" fill="currentColor">
          {format(min)}
        </text>
        <path d={area} fill="currentColor" fillOpacity="0.2" stroke="none" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        {showDots &&
          coords.map((point, index) =>
            point ? (
              <circle
                key={points[index].date}
                cx={point.x}
                cy={point.y}
                r="2.4"
                fill="currentColor"
              />
            ) : null,
          )}
        {activePoint && activeValue?.value != null && (
          <>
            <line
              x1={activePoint.x}
              y1={pad.top}
              x2={activePoint.x}
              y2={baseline}
              stroke="currentColor"
              strokeOpacity="0.45"
            />
            <circle cx={activePoint.x} cy={activePoint.y} r="5" fill="currentColor" />
          </>
        )}
        <text x={pad.left} y={height - 8} fontSize="11" fill="currentColor">
          {shortDate(points[0]?.date || '')}
        </text>
        <text
          x={width - pad.right - 36}
          y={height - 8}
          fontSize="11"
          fill="currentColor"
          textAnchor="end"
        >
          {shortDate(points[points.length - 1]?.date || '')}
        </text>
      </svg>
    </figure>
  )
}
