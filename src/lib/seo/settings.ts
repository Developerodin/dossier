import type { Payload } from 'payload'

import { googleConfigured } from './google'
import {
  PREFERRED_PROPERTY,
  SECTION_KEYS,
  type FileCheck,
  type PublicSettings,
  type SearchProperty,
  type SectionKey,
  type SectionVisibility,
} from './types'

export type SettingsDoc = {
  showSearchConsole?: boolean | null
  showTopArticles?: boolean | null
  showBlogCount?: boolean | null
  showKeywords?: boolean | null
  showJsonLd?: boolean | null
  showFiles?: boolean | null
  showMissingSeo?: boolean | null
  showOutreach?: boolean | null
  googleRefreshToken?: string | null
  googleConnected?: boolean | null
  googleConnectedAt?: string | null
  selectedProperty?: string | null
  availableProperties?: unknown
  lastFetchAt?: string | null
  lastFinalDate?: string | null
  lastConnectionError?: string | null
  fileCheck?: unknown
}

const asProperties = (value: unknown): SearchProperty[] => {
  if (!Array.isArray(value)) return []
  return value
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null
      const row = entry as { siteUrl?: unknown; permissionLevel?: unknown }
      if (typeof row.siteUrl !== 'string' || !row.siteUrl) return null
      return {
        siteUrl: row.siteUrl,
        permissionLevel: typeof row.permissionLevel === 'string' ? row.permissionLevel : '',
      }
    })
    .filter((entry): entry is SearchProperty => Boolean(entry))
}

const preferredOnly = (value: unknown): SearchProperty[] => {
  const match = asProperties(value).find((property) => property.siteUrl === PREFERRED_PROPERTY)
  return match ? [match] : []
}

const listLeaksOtherProperties = (value: unknown) => {
  if (!Array.isArray(value)) return false
  return value.some((entry) => {
    if (!entry || typeof entry !== 'object') return true
    return (entry as { siteUrl?: unknown }).siteUrl !== PREFERRED_PROPERTY
  })
}

export const sectionVisibility = (doc: SettingsDoc): SectionVisibility => {
  const visibility = {} as SectionVisibility
  for (const key of SECTION_KEYS) {
    visibility[key] = doc[key] !== false
  }
  return visibility
}

export const loadSettings = async (payload: Payload) => {
  const doc = (await payload.findGlobal({
    slug: 'seo-settings',
    overrideAccess: true,
  } as never)) as SettingsDoc
  const listLeaks = listLeaksOtherProperties(doc.availableProperties)
  const selectionLeaks =
    Boolean(doc.selectedProperty) && doc.selectedProperty !== PREFERRED_PROPERTY
  if (!listLeaks && !selectionLeaks) return doc

  const availableProperties = preferredOnly(doc.availableProperties)
  await saveSettings(payload, {
    availableProperties,
    ...(selectionLeaks ? { selectedProperty: PREFERRED_PROPERTY } : {}),
  })
  return {
    ...doc,
    availableProperties,
    ...(selectionLeaks ? { selectedProperty: PREFERRED_PROPERTY } : {}),
  }
}

export const saveSettings = async (payload: Payload, data: Record<string, unknown>) => {
  await payload.updateGlobal({
    slug: 'seo-settings',
    data,
    overrideAccess: true,
  } as never)
}

export const toPublicSettings = (doc: SettingsDoc): PublicSettings => {
  const availableProperties = preferredOnly(doc.availableProperties)
  const propertyReady = Boolean(
    doc.googleConnected && doc.googleRefreshToken && availableProperties.length === 1,
  )

  return {
    configured: googleConfigured(),
    connected: Boolean(doc.googleConnected && doc.googleRefreshToken),
    connectedAt: doc.googleConnectedAt || null,
    selectedProperty: PREFERRED_PROPERTY,
    availableProperties,
    preferredProperty: PREFERRED_PROPERTY,
    propertyReady,
    lastFetchAt: doc.lastFetchAt || null,
    lastFinalDate: doc.lastFinalDate || null,
    lastConnectionError: doc.lastConnectionError || null,
    sections: sectionVisibility(doc),
  }
}

export const parseFileCheck = (value: unknown) => {
  if (!value || typeof value !== 'object') return null
  const row = value as { checkedAt?: unknown; results?: unknown }
  if (typeof row.checkedAt !== 'string' || !Array.isArray(row.results)) return null
  const results = row.results.filter((entry): entry is FileCheck => {
    if (!entry || typeof entry !== 'object') return false
    const file = entry as FileCheck
    return typeof file.path === 'string' && typeof file.state === 'string'
  })
  return { checkedAt: row.checkedAt, results }
}

export const isSectionKey = (value: string): value is SectionKey =>
  (SECTION_KEYS as readonly string[]).includes(value)
