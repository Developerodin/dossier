import { NextResponse } from 'next/server'

import { exchangeCode, GoogleApiError, listSites } from '@/lib/seo/google'
import { refreshAccessToken } from '@/lib/seo/google'
import { requireUser } from '@/lib/seo/requireUser'
import { saveSettings } from '@/lib/seo/settings'
import { PREFERRED_PROPERTY } from '@/lib/seo/types'

export const dynamic = 'force-dynamic'

const STATE_COOKIE = 'gsc_oauth_state'

const finish = (request: Request, code: string) => {
  const response = NextResponse.redirect(
    new URL(`/admin/seo-management?google=${code}`, request.url),
  )
  response.cookies.set(STATE_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
  return response
}

export async function GET(request: Request) {
  const { payload, user } = await requireUser()
  if (!user) return finish(request, 'unauthorized')

  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const cookie = request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1)

  if (!code || !state || !cookie || cookie !== state) return finish(request, 'state')

  try {
    const refreshToken = await exchangeCode(code)
    const accessToken = await refreshAccessToken(refreshToken)
    const properties = await listSites(accessToken)
    const preferred = properties.find((property) => property.siteUrl === PREFERRED_PROPERTY)

    await saveSettings(payload, {
      googleRefreshToken: refreshToken,
      googleConnected: true,
      googleConnectedAt: new Date().toISOString(),
      availableProperties: preferred ? [preferred] : [],
      selectedProperty: PREFERRED_PROPERTY,
      lastConnectionError: preferred
        ? ''
        : `The connected Google account does not include ${PREFERRED_PROPERTY}. Connect an account that has it. Nothing is queried until then.`,
    })
    return finish(request, 'connected')
  } catch (error) {
    const reason = error instanceof GoogleApiError ? error.code : 'exchange'
    const safe = ['no_refresh', 'invalid_grant', 'not_configured'].includes(reason)
      ? reason
      : 'exchange'
    return finish(request, safe)
  }
}
