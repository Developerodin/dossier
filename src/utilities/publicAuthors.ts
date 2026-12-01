import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { absoluteHttpUrls } from './httpUrl'

export type PublicAuthor = {
  id: number
  name: string
  slug: string
  role: string | null
  bio: string
  profileUrls: string[]
  updatedAt: string
}

type AuthorDoc = {
  id: number
  name?: string | null
  slug?: string | null
  role?: string | null
  bio?: string | null
  updatedAt?: string | null
  profileUrls?: { url?: string | null }[] | null
}

const toPublicAuthor = (doc: AuthorDoc): PublicAuthor | null => {
  const name = doc.name?.trim()
  const slug = doc.slug?.trim()
  const bio = doc.bio?.trim()
  if (!name || !slug || !bio) return null

  return {
    id: doc.id,
    name,
    slug,
    role: doc.role?.trim() || null,
    bio,
    profileUrls: absoluteHttpUrls((doc.profileUrls || []).map((entry) => entry?.url)),
    updatedAt: doc.updatedAt || '',
  }
}

/**
 * Users are not publicly readable. This returns only name, slug, role, bio, and
 * profile URLs, and only when a name, slug, and bio all exist.
 */
export const findPublicAuthors = async (): Promise<PublicAuthor[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'users',
    overrideAccess: true,
    depth: 0,
    limit: 200,
    pagination: false,
    select: {
      name: true,
      slug: true,
      role: true,
      bio: true,
      profileUrls: true,
      updatedAt: true,
    },
  })

  return result.docs.flatMap((doc) => {
    const author = toPublicAuthor(doc)
    return author ? [author] : []
  })
}

export const findPublicAuthor = async (slug: string): Promise<PublicAuthor | null> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'users',
    overrideAccess: true,
    depth: 0,
    limit: 1,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
    select: {
      name: true,
      slug: true,
      role: true,
      bio: true,
      profileUrls: true,
      updatedAt: true,
    },
  })

  const doc = result.docs[0]
  return doc ? toPublicAuthor(doc) : null
}
