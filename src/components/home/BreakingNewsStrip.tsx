import React from 'react'
import { Zap } from 'lucide-react'

import { BreakingList, BreakingMarquee } from './BreakingMarquee'
import type { BreakingNewsItem } from './types'

type BreakingNewsStripProps = {
  items: BreakingNewsItem[]
}

/** Headlines exposed to assistive tech and reduced-motion. The marquee loops the full list. */
const STATIC_BREAKING_LIMIT = 12

export const BreakingNewsStrip: React.FC<BreakingNewsStripProps> = ({ items }) => {
  if (!items.length) return null

  const staticItems = items.slice(0, STATIC_BREAKING_LIMIT)

  return (
    <aside className="home-breaking" aria-label="Breaking news">
      <div className="home-breaking__label">
        <Zap className="home-breaking__icon" aria-hidden="true" />
        <span>Breaking</span>
      </div>

      <div className="home-breaking__viewport">
        {/* Accessible / reduced-motion track */}
        <div className="home-breaking__static">
          <BreakingList items={staticItems} />
        </div>

        {/* Visual marquee; hidden from AT to avoid duplicate announcements */}
        <BreakingMarquee items={items} />
      </div>
    </aside>
  )
}
