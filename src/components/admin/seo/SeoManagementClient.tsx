'use client'

import React, { useEffect, useState } from 'react'

import { formatWhen } from '@/lib/seo/format'
import {
  PLATFORM_LABELS,
  PREFERRED_PROPERTY,
  SECTION_KEYS,
  type PublicSettings,
  type SectionKey,
} from '@/lib/seo/types'

import { Badge } from './Badge'
import './styles/index.scss'

const SECTION_LABELS: Record<SectionKey, string> = {
  showSearchConsole: 'Search Console performance',
  showTopArticles: 'Top performing articles',
  showBlogCount: 'Blog count per month',
  showKeywords: 'Keywords used in each blog',
  showJsonLd: 'JSON-LD schema',
  showFiles: 'robots.txt, sitemap, llms.txt, and agents.md',
  showMissingSeo: 'SEO fields not filled',
  showOutreach: 'Outreach',
}

const PLATFORMS = Object.keys(PLATFORM_LABELS)

const OUR_PAGE_ORIGIN = 'https://techdossier.org'

type BlogOption = {
  id: number
  title?: string | null
  slug?: string | null
}

const today = () => {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

const emptyActivity = () => ({
  platform: 'tumblr',
  date: today(),
  linkedPost: '',
  shortTitle: '',
  ourPage: '',
  postedUrl: '',
  notes: '',
})

const GOOGLE_MESSAGES: Record<string, string> = {
  connected: 'Google is connected.',
  not_configured:
    'The Google client id and secret are not available to the server. Restart it after adding them.',
  unauthorized: 'Sign in to the admin panel, then connect Google.',
  state: 'The connection attempt expired. Try again.',
  no_refresh: 'Google did not return a refresh token. Connect again and approve access.',
  invalid_grant: 'The Google connection expired. Connect again.',
  exchange: 'Google did not complete the connection. Try again.',
}

export function SeoManagementClient() {
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [sections, setSections] = useState<PublicSettings['sections'] | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [checking, setChecking] = useState(false)
  const [posts, setPosts] = useState<BlogOption[]>([])
  const [activity, setActivity] = useState(emptyActivity)
  const [savingActivity, setSavingActivity] = useState(false)
  const [activityMessage, setActivityMessage] = useState<string | null>(null)
  const [activityError, setActivityError] = useState<string | null>(null)

  const apply = (next: PublicSettings) => {
    setSettings(next)
    setSections(next.sections)
  }

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('google')
    let cancelled = false
    void fetch('/api/seo/settings', { credentials: 'include' })
      .then(async (response) => {
        if (cancelled) return
        if (!response.ok) throw new Error('unauthorized')
        if (code && GOOGLE_MESSAGES[code]) setMessage(GOOGLE_MESSAGES[code])
        apply((await response.json()) as PublicSettings)
      })
      .catch(() => {
        if (!cancelled) setError('Sign in to the admin panel to manage SEO.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void fetch('/api/posts?limit=300&depth=0&sort=title&where[_status][equals]=published', {
      credentials: 'include',
    })
      .then(async (response) => {
        if (!response.ok || cancelled) return
        const body = (await response.json()) as { docs?: BlogOption[] }
        if (!cancelled) setPosts(body.docs || [])
      })
      .catch(() => {
        if (!cancelled) setPosts([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const onLinkedPost = (id: string) => {
    const post = posts.find((item) => String(item.id) === id)
    setActivity((current) => ({
      ...current,
      linkedPost: id,
      ourPage: post?.slug ? `${OUR_PAGE_ORIGIN}/posts/${post.slug}` : current.ourPage,
    }))
  }

  const saveActivity = async () => {
    setActivityError(null)
    setActivityMessage(null)
    if (!activity.date) {
      setActivityError('Date is required.')
      return
    }
    if (!activity.postedUrl.trim()) {
      setActivityError('Posted URL is required.')
      return
    }
    setSavingActivity(true)
    try {
      const response = await fetch('/api/outreach', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: activity.platform,
          date: activity.date,
          postedUrl: activity.postedUrl.trim(),
          ...(activity.linkedPost ? { linkedPost: Number(activity.linkedPost) } : {}),
          ...(activity.shortTitle.trim() ? { shortTitle: activity.shortTitle.trim() } : {}),
          ...(activity.ourPage.trim() ? { ourPage: activity.ourPage.trim() } : {}),
          ...(activity.notes.trim() ? { notes: activity.notes.trim() } : {}),
        }),
      })
      const body = (await response.json().catch(() => ({}))) as {
        errors?: { message?: string }[]
        error?: string
      }
      if (!response.ok) {
        setActivityError(
          body.errors?.[0]?.message || body.error || 'The activity could not be saved.',
        )
        return
      }
      setActivity(emptyActivity())
      setActivityMessage('Saved. It will show on the SEO dashboard.')
    } catch {
      setActivityError('The activity could not be saved.')
    } finally {
      setSavingActivity(false)
    }
  }

  const save = async () => {
    if (!sections) return
    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/seo/settings', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections }),
      })
      const body = (await response.json()) as PublicSettings & { error?: string }
      if (!response.ok) {
        setError(body.error || 'The settings could not be saved.')
        return
      }
      apply(body)
      setMessage('Saved. Hidden sections are removed from the dashboard and from downloads.')
    } catch {
      setError('The settings could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const check = async () => {
    setChecking(true)
    setError(null)
    try {
      const response = await fetch('/api/seo/check', { method: 'POST', credentials: 'include' })
      const body = (await response.json()) as PublicSettings & { error?: string }
      if (!response.ok) {
        setError(body.error || 'Search Console could not be checked.')
        return
      }
      apply(body)
      setMessage(
        body.lastFinalDate
          ? `Checked. The newest final date Search Console has returned is ${body.lastFinalDate}.`
          : body.lastConnectionError ||
              'Checked. Search Console has not published performance data for this property yet. A new property can take about a week.',
      )
    } catch {
      setError('Search Console could not be checked.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="seo-admin">
      <p className="seo-admin__kicker">Search</p>
      <h1>SEO management</h1>
      <p className="seo-admin__lede">
        Section switches apply to every admin. A hidden section stays off the dashboard and out of
        downloads.
      </p>
      {message && <p className="seo-admin__banner">{message}</p>}
      {error && <p className="seo-admin__banner seo-admin__banner--bad">{error}</p>}

      <section className="seo-admin__card">
        <h2>Google Search Console</h2>
        {!settings && !error && <p>Loading connection status.</p>}
        {settings && (
          <>
            <div className="seo-admin__connection">
              <Badge tone={settings.connected ? 'good' : settings.configured ? 'warn' : 'bad'}>
                {settings.connected
                  ? 'Connected'
                  : settings.configured
                    ? 'Not connected'
                    : 'Not configured'}
              </Badge>
              <span>
                {settings.configured
                  ? settings.connected
                    ? `Since ${formatWhen(settings.connectedAt)}.`
                    : 'Connect an account that can read the property.'
                  : 'The server does not have the Google client id and secret yet.'}
              </span>
            </div>
            <p className="seo-admin__note">Property: {PREFERRED_PROPERTY}.</p>
            <p className="seo-admin__note">
              Last fetch: {formatWhen(settings.lastFetchAt)}. Newest final date returned:{' '}
              {settings.lastFinalDate || 'none yet'}.
            </p>
            {settings.lastConnectionError && (
              <p className="seo-admin__banner seo-admin__banner--bad">
                {settings.lastConnectionError}
              </p>
            )}
            <div className="seo-admin__actions">
              {settings.configured ? (
                // Full navigation is required so the browser can follow the Google redirect.
                // eslint-disable-next-line @next/next/no-html-link-for-pages
                <a
                  className="btn btn--style-primary btn--size-medium"
                  href="/api/auth/google/start"
                >
                  {settings.connected ? 'Reconnect Google' : 'Connect Google'}
                </a>
              ) : (
                <span>Connect is available after the server can read the Google credentials.</span>
              )}
              <button
                type="button"
                className={`btn btn--style-secondary btn--size-medium${!settings.propertyReady || checking ? ' btn--disabled' : ''}`}
                onClick={() => void check()}
                disabled={!settings.propertyReady || checking}
              >
                {checking ? 'Checking…' : 'Check for data'}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="seo-admin__card">
        <h2>Log off-page work</h2>
        <p className="seo-admin__note">
          Outreach and other off-page posts. Choosing a blog fills Our page. You can still edit that
          URL before saving.
        </p>
        {activityMessage && <p className="seo-admin__banner">{activityMessage}</p>}
        {activityError && (
          <p className="seo-admin__banner seo-admin__banner--bad">{activityError}</p>
        )}
        <div className="seo-admin__fields">
          <label className="seo-admin__field">
            Platform
            <select
              value={activity.platform}
              onChange={(event) => setActivity({ ...activity, platform: event.target.value })}
            >
              {PLATFORMS.map((value) => (
                <option key={value} value={value}>
                  {PLATFORM_LABELS[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="seo-admin__field">
            Date
            <input
              type="date"
              value={activity.date}
              onChange={(event) => setActivity({ ...activity, date: event.target.value })}
            />
          </label>
          <label className="seo-admin__field">
            Linked blog (optional)
            <select
              value={activity.linkedPost}
              onChange={(event) => onLinkedPost(event.target.value)}
            >
              <option value="">—</option>
              {posts.map((post) => (
                <option key={post.id} value={post.id}>
                  {post.title || post.slug || `Post ${post.id}`}
                </option>
              ))}
            </select>
          </label>
          <label className="seo-admin__field">
            Short title
            <input
              type="text"
              value={activity.shortTitle}
              onChange={(event) => setActivity({ ...activity, shortTitle: event.target.value })}
            />
          </label>
          <label className="seo-admin__field seo-admin__field--wide">
            Our page
            <input
              type="url"
              placeholder={`${OUR_PAGE_ORIGIN}/posts/...`}
              value={activity.ourPage}
              onChange={(event) => setActivity({ ...activity, ourPage: event.target.value })}
            />
          </label>
          <label className="seo-admin__field seo-admin__field--wide">
            Posted URL
            <input
              type="url"
              placeholder="https://..."
              value={activity.postedUrl}
              onChange={(event) => setActivity({ ...activity, postedUrl: event.target.value })}
            />
          </label>
          <label className="seo-admin__field seo-admin__field--full">
            Notes
            <textarea
              value={activity.notes}
              onChange={(event) => setActivity({ ...activity, notes: event.target.value })}
            />
          </label>
        </div>
        <div className="seo-admin__actions">
          <button
            type="button"
            className={`btn btn--size-medium seo-admin__save${savingActivity ? ' btn--disabled' : ''}`}
            onClick={() => void saveActivity()}
            disabled={savingActivity}
          >
            {savingActivity ? 'Saving…' : 'Save activity'}
          </button>
        </div>
      </section>

      <section className="seo-admin__card">
        <h2>Dashboard sections</h2>
        {sections && (
          <div className="seo-admin__checks">
            {SECTION_KEYS.map((key) => (
              <label className="seo-admin__check" key={key}>
                <span>{SECTION_LABELS[key]}</span>
                <span className="seo-admin__check-side">
                  <span
                    className={`seo-admin__switch${sections[key] ? ' seo-admin__switch--on' : ''}`}
                  >
                    {sections[key] ? 'On' : 'Off'}
                  </span>
                  <input
                    type="checkbox"
                    checked={sections[key]}
                    onChange={(event) => setSections({ ...sections, [key]: event.target.checked })}
                  />
                </span>
              </label>
            ))}
          </div>
        )}
        <div className="seo-admin__actions">
          <button
            type="button"
            className={`btn btn--style-primary btn--size-medium${!sections || saving ? ' btn--disabled' : ''}`}
            onClick={() => void save()}
            disabled={!sections || saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </section>
    </div>
  )
}
