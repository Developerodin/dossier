import { getServerSideSitemap, type ISitemapField } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

import type { Media } from '@/payload-types'
import { canonicalURL } from '@/utilities/getURL'
import { isAbsoluteHttpUrl } from '@/utilities/httpUrl'

type CachedImage = {
  loc: string
  title?: string
  caption?: string
}

type CachedEntry = {
  loc: string
  lastmod?: string
  images?: CachedImage[]
}

const toImageEntry = (image: unknown, title: string): CachedImage | null => {
  if (!image || typeof image !== 'object' || !('url' in image)) return null
  const media = image as Media
  const raw = typeof media.url === 'string' ? media.url.trim() : ''
  if (!raw || raw === 'undefined' || raw === 'null') return null

  const loc = raw.startsWith('/') ? canonicalURL(raw) : raw
  // Keep a string inside unstable_cache. A URL object serializes to {} and
  // next-sitemap then prints <image:loc>undefined</image:loc>.
  if (!isAbsoluteHttpUrl(loc)) return null

  return {
    loc,
    title,
    ...(typeof media.alt === 'string' && media.alt.trim() ? { caption: media.alt } : {}),
  }
}

const toSitemapFields = (entries: CachedEntry[]): ISitemapField[] =>
  entries.map((entry) => {
    const images = (entry.images || []).flatMap((image) => {
      if (!isAbsoluteHttpUrl(image.loc)) return []
      return [
        {
          loc: new URL(image.loc),
          ...(image.title ? { title: image.title } : {}),
          ...(image.caption ? { caption: image.caption } : {}),
        },
      ]
    })

    return {
      loc: entry.loc,
      ...(entry.lastmod ? { lastmod: entry.lastmod } : {}),
      ...(images.length ? { images } : {}),
    }
  })

const getPostsSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })

    const results = await payload.find({
      collection: 'posts',
      overrideAccess: false,
      draft: false,
      depth: 1,
      limit: 5000,
      pagination: false,
      sort: '-publishedAt',
      where: {
        _status: {
          equals: 'published',
        },
      },
      select: {
        slug: true,
        title: true,
        heroImage: true,
        updatedAt: true,
      },
      populate: {
        media: { url: true, filename: true, alt: true },
      },
    })

    const sitemap: CachedEntry[] = results.docs
      ? results.docs
          .filter((post) => Boolean(post?.slug))
          .map((post) => {
            const image = toImageEntry(post.heroImage, post.title)

            return {
              loc: canonicalURL(`/posts/${post.slug}`),
              ...(post.updatedAt ? { lastmod: post.updatedAt } : {}),
              ...(image ? { images: [image] } : {}),
            }
          })
      : []

    return sitemap
  },
  ['posts-sitemap'],
  {
    tags: ['posts-sitemap'],
    revalidate: 3600,
  },
)

export async function GET() {
  const sitemap = toSitemapFields(await getPostsSitemap())

  return getServerSideSitemap(sitemap)
}
