import Link from 'next/link'
import React from 'react'

import '../seo/styles/index.scss'

export const AfterNavLinks: React.FC = () => {
  return (
    <div className="seo-nav">
      <p className="seo-nav__label">SEO</p>
      <Link href="/admin/seo">SEO dashboard</Link>
      <Link href="/admin/seo-management">SEO management</Link>
    </div>
  )
}
