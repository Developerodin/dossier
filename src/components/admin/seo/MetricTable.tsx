'use client'

import React, { useState } from 'react'

import { sortByMetric, type MetricSortKey, type SortDirection } from '@/lib/seo/display'
import { formatCtr, formatInt, formatPosition } from '@/lib/seo/format'

export type MetricTableRow = {
  label: string
  clicks: number
  impressions: number
  ctr: number
  position: number
  href?: string
}

const COLUMNS: { key: MetricSortKey; label: string; numeric: boolean }[] = [
  { key: 'label', label: 'Name', numeric: false },
  { key: 'clicks', label: 'Clicks', numeric: true },
  { key: 'impressions', label: 'Impressions', numeric: true },
  { key: 'ctr', label: 'CTR', numeric: true },
  { key: 'position', label: 'Position', numeric: true },
]

const cell = (row: MetricTableRow, key: MetricSortKey) => {
  if (key === 'clicks') return formatInt(row.clicks)
  if (key === 'impressions') return formatInt(row.impressions)
  if (key === 'ctr') return formatCtr(row.ctr)
  if (key === 'position') return formatPosition(row.position)
  return row.label
}

export function MetricTable({
  rows,
  empty,
  labelHeader = 'Name',
  labelOf,
  renderLabel,
}: {
  rows: MetricTableRow[]
  empty: string
  labelHeader?: string
  labelOf?: (row: MetricTableRow) => string
  renderLabel?: (row: MetricTableRow) => React.ReactNode
}) {
  const [sort, setSort] = useState<{ key: MetricSortKey; direction: SortDirection }>({
    key: 'clicks',
    direction: 'desc',
  })
  if (!rows.length) return <p className="seo-admin__note">{empty}</p>

  const readLabel = labelOf ?? ((row: MetricTableRow) => row.label)
  const sorted = sortByMetric(rows, sort.key, sort.direction, readLabel)
  const toggle = (key: MetricSortKey) => {
    setSort((current) => {
      if (current.key !== key) return { key, direction: key === 'label' ? 'asc' : 'desc' }
      return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
    })
  }

  return (
    <div className="seo-admin__scroll">
      <table>
        <thead>
          <tr>
            <th className="seo-admin__rank">#</th>
            {COLUMNS.map((column) => {
              const header = column.key === 'label' ? labelHeader : column.label
              const active = sort.key === column.key
              return (
                <th
                  key={column.key}
                  className={column.numeric ? 'seo-admin__num' : undefined}
                  aria-sort={
                    active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button
                    type="button"
                    className="seo-admin__sort"
                    onClick={() => toggle(column.key)}
                  >
                    {header}
                    {active ? (
                      <span aria-hidden="true">{sort.direction === 'asc' ? '↑' : '↓'}</span>
                    ) : null}
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, index) => (
            <tr key={`${row.label}-${index}`}>
              <td className="seo-admin__rank">{index + 1}</td>
              <td>
                {renderLabel ? (
                  renderLabel(row)
                ) : row.href ? (
                  <a href={row.href} target="_blank" rel="noreferrer">
                    {row.label}
                  </a>
                ) : (
                  readLabel(row)
                )}
              </td>
              {COLUMNS.filter((column) => column.key !== 'label').map((column) => (
                <td key={column.key} className={`seo-admin__num seo-admin__num--${column.key}`}>
                  {cell(row, column.key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
