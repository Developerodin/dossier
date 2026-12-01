import { PREFERRED_PROPERTY } from './types'

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const WEBMASTERS = 'https://www.googleapis.com/webmasters/v3'
export const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly'
export const DEFAULT_REDIRECT = 'http://localhost:3000/api/auth/google/callback'

export class GoogleApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const googleConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

export const googleRedirectUri = () => process.env.GOOGLE_REDIRECT_URI || DEFAULT_REDIRECT

const credentials = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new GoogleApiError(500, 'not_configured', 'Google Search Console credentials are not set.')
  }
  return { clientId, clientSecret, redirectUri: googleRedirectUri() }
}

export const googleAuthUrl = (state: string) => {
  const { clientId, redirectUri } = credentials()
  const url = new URL(AUTH_URL)
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', GSC_SCOPE)
  url.searchParams.set('access_type', 'offline')
  url.searchParams.set('prompt', 'consent')
  url.searchParams.set('include_granted_scopes', 'true')
  url.searchParams.set('state', state)
  return url.toString()
}

type TokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  error?: string
  error_description?: string
}

const readTokenError = async (response: Response) => {
  let code = 'token_error'
  let message = 'Google did not accept the connection.'
  try {
    const body = (await response.json()) as TokenResponse
    if (body.error) code = body.error
    if (body.error === 'invalid_grant') {
      message = 'The Google connection expired. Connect again on SEO management.'
    } else if (body.error_description) {
      message = body.error_description
    }
  } catch {
    message = `Google token request failed (${response.status}).`
  }
  return new GoogleApiError(response.status, code, message)
}

export const exchangeCode = async (code: string) => {
  const { clientId, clientSecret, redirectUri } = credentials()
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  })
  if (!response.ok) throw await readTokenError(response)
  const body = (await response.json()) as TokenResponse
  if (!body.refresh_token) {
    throw new GoogleApiError(
      400,
      'no_refresh',
      'Google did not return a refresh token. Connect again and approve access.',
    )
  }
  return body.refresh_token
}

export const refreshAccessToken = async (refreshToken: string) => {
  const { clientId, clientSecret } = credentials()
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
  })
  if (!response.ok) throw await readTokenError(response)
  const body = (await response.json()) as TokenResponse
  if (!body.access_token) {
    throw new GoogleApiError(502, 'no_access', 'Google did not return an access token.')
  }
  return body.access_token
}

const googleFetch = async (accessToken: string, path: string, init?: RequestInit) => {
  const response = await fetch(`${WEBMASTERS}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  if (!response.ok) {
    let message = `Search Console returned HTTP ${response.status}.`
    try {
      const body = (await response.json()) as { error?: { message?: string; status?: string } }
      if (body.error?.message) message = body.error.message
    } catch {
      // Keep the status message. Do not include the request or token.
    }
    throw new GoogleApiError(response.status, String(response.status), message)
  }
  return response.json() as Promise<Record<string, unknown>>
}

export const listSites = async (accessToken: string) => {
  const body = await googleFetch(accessToken, '/sites')
  const entries = Array.isArray(body.siteEntry) ? body.siteEntry : []
  return entries
    .map((entry) => {
      const row = entry as { siteUrl?: string; permissionLevel?: string }
      if (!row.siteUrl) return null
      return {
        siteUrl: row.siteUrl,
        permissionLevel: row.permissionLevel || '',
      }
    })
    .filter((entry): entry is { siteUrl: string; permissionLevel: string } => Boolean(entry))
}

export type AnalyticsRow = {
  keys?: string[]
  clicks?: number
  impressions?: number
  ctr?: number
  position?: number
}

export const searchAnalytics = async (
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>,
) => {
  const encoded = encodeURIComponent(siteUrl)
  const json = await googleFetch(accessToken, `/sites/${encoded}/searchAnalytics/query`, {
    method: 'POST',
    body: JSON.stringify({
      dataState: 'final',
      rowLimit: 25,
      ...body,
    }),
  })
  const rows = Array.isArray(json.rows) ? (json.rows as AnalyticsRow[]) : []
  return rows
}

export const listSitemaps = async (accessToken: string, siteUrl: string) => {
  const encoded = encodeURIComponent(siteUrl)
  const json = await googleFetch(accessToken, `/sites/${encoded}/sitemaps`)
  const rows = Array.isArray(json.sitemap) ? json.sitemap : []
  return rows.map((entry) => {
    const row = entry as {
      path?: string
      lastDownloaded?: string
      errors?: string | number
      warnings?: string | number
      isPending?: boolean
    }
    return {
      path: row.path || '',
      lastDownloaded: row.lastDownloaded || null,
      errors: Number(row.errors || 0),
      warnings: Number(row.warnings || 0),
      pending: Boolean(row.isPending),
    }
  })
}

export const propertyIsPreferred = (siteUrl: string) => siteUrl === PREFERRED_PROPERTY
