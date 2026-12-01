'use client'

import Link from 'next/link'
import React, { useLayoutEffect, useRef, useState } from 'react'

import type { BreakingNewsItem } from './types'

/** Reading speed for the breaking strip. A longer list takes longer to loop. */
const PIXELS_PER_SECOND = 48

type BreakingListProps = {
  items: BreakingNewsItem[]
  listRef?: React.Ref<HTMLUListElement>
}

export function BreakingList({ items, listRef }: BreakingListProps) {
  return (
    <ul className="home-breaking__list" ref={listRef}>
      {items.map((item) => (
        <li key={item.id} className="home-breaking__item">
          <Link href={`/posts/${item.slug}`} className="home-breaking__link">
            {item.title}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function BreakingMarquee({ items }: { items: BreakingNewsItem[] }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [duration, setDuration] = useState<string | null>(null)

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const list = listRef.current
    if (!viewport || !list) return

    const apply = () => {
      const distance = list.offsetWidth
      const next =
        distance > viewport.clientWidth && distance > 0 ? `${distance / PIXELS_PER_SECOND}s` : null
      setDuration((current) => (current === next ? current : next))
    }

    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(viewport)
    observer.observe(list)
    return () => observer.disconnect()
  }, [items])

  return (
    <div className="home-breaking__marquee" aria-hidden="true" ref={viewportRef}>
      <div
        className={
          duration ? 'home-breaking__track home-breaking__track--ready' : 'home-breaking__track'
        }
        style={duration ? ({ '--breaking-duration': duration } as React.CSSProperties) : undefined}
      >
        <BreakingList items={items} listRef={listRef} />
        {duration ? <BreakingList items={items} /> : null}
      </div>
    </div>
  )
}
