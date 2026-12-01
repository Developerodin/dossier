import { randomBytes } from 'crypto'
import { NextResponse } from 'next/server'

import { googleAuthUrl, googleConfigured, googleRedirectUri } from '@/lib/seo/google'
import { requireUser } from '@/lib/seo/requireUser'

export const dynamic = 'force-dynamic'

const STATE_COOKIE = 'gsc_oauth_state'

export async function GET(request: Request) {
  const { user } = await requireUser()
  if (!user) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }
  if (!googleConfigured()) {
    return NextResponse.redirect(
      new URL('/admin/seo-management?google=not_configured', request.url),
    )
  }

  const state = randomBytes(24).toString('hex')
  const response = NextResponse.redirect(googleAuthUrl(state))
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: googleRedirectUri().startsWith('https://'),
    path: '/',
    maxAge: 600,
  })
  return response
}
