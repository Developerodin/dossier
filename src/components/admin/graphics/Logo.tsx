import React from 'react'

import { SITE_NAME } from '@/utilities/siteInfo'

export const Logo = () => {
  return (
    <span className="admin-logo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={SITE_NAME}
        className="admin-logo__img admin-logo__img--on-light"
        src="/dossier-logo-black.png"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        aria-hidden="true"
        className="admin-logo__img admin-logo__img--on-dark"
        src="/dossier-logo-white.png"
      />
    </span>
  )
}
