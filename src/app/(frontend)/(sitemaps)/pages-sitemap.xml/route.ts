import { getServerSideSitemap, type ISitemapField } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

import { canonicalURL } from '@/utilities/getURL'
import { findPublicAuthors } from '@/utilities/publicAuthors'

const withLastmod = (loc: string, lastmod?: string | null): ISitemapField =>
  lastmod ? { loc, lastmod } : { loc }

const getPagesSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })

    const [results, latestPost, authors] = await Promise.all([
      payload.find({
        collection: 'pages',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1000,
        pagination: false,
        where: {
          _status: {
            equals: 'published',
          },
        },
        select: {
          slug: true,
          updatedAt: true,
        },
      }),
      payload.find({
        collection: 'posts',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1,
        sort: '-updatedAt',
        where: {
          _status: {
            equals: 'published',
          },
        },
        select: {
          updatedAt: true,
        },
      }),
      findPublicAuthors(),
    ])

    const latestContent = latestPost.docs[0]?.updatedAt
    const home = canonicalURL('/')
    const entries = new Map<string, ISitemapField>([
      [home, withLastmod(home, latestContent)],
      [canonicalURL('/posts'), withLastmod(canonicalURL('/posts'), latestContent)],
    ])

    for (const page of results.docs || []) {
      if (!page?.slug || page.slug === 'search') continue
      const loc = page.slug === 'home' ? home : canonicalURL(`/${page.slug}`)
      const lastmod = page.slug === 'home' ? latestContent : page.updatedAt
      entries.set(loc, withLastmod(loc, lastmod))
    }

    if (!entries.has(canonicalURL('/contact'))) {
      entries.set(canonicalURL('/contact'), { loc: canonicalURL('/contact') })
    }

    for (const author of authors) {
      const loc = canonicalURL(`/authors/${author.slug}`)
      entries.set(loc, withLastmod(loc, author.updatedAt))
    }

    return [...entries.values()]
  },
  ['pages-sitemap'],
  {
    tags: ['pages-sitemap', 'posts-sitemap'],
    revalidate: 3600,
  },
)

export async function GET() {
  const sitemap = await getPagesSitemap()

  return getServerSideSitemap(sitemap)
}
