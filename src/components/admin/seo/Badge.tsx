import type { ReactNode } from 'react'

import type { BadgeTone } from '@/lib/seo/display'

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={`seo-admin__badge seo-admin__badge--${tone}`}>{children}</span>
}
