import React from 'react'

import { SITE_NAME } from '@/utilities/siteInfo'

export const Icon = () => {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={SITE_NAME} className="admin-icon" height={18} src="/favicon.svg" width={18} />
  )
}
