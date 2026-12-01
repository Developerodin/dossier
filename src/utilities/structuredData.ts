import type { Category, Post } from '@/payload-types'

import { getImageURL } from './generateMeta'
import { canonicalURL } from './getURL'
import {
  EDITORIAL_CATEGORY_SLUGS,
  SITE_ALTERNATE_NAMES,
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  SITE_LOGO_PATH,
  SITE_NAME,
} from './siteInfo'

type Schema = Record<string, unknown>

const organizationId = () => `${canonicalURL('/')}#organization`
const websiteId = () => `${canonicalURL('/')}#website`

const publisherLogo = () => ({
  '@type': 'ImageObject',
  url: `${canonicalURL('/')}${SITE_LOGO_PATH}`,
  width: 948,
  height: 235,
})

const organizationNode = (sameAs?: string[]): Schema => ({
  '@type': 'NewsMediaOrganization',
  '@id': organizationId(),
  name: SITE_NAME,
  alternateName: SITE_ALTERNATE_NAMES,
  url: canonicalURL('/'),
  description: SITE_DESCRIPTION,
  logo: publisherLogo(),
  knowsAbout: [
    'Artificial intelligence',
    'Startups',
    'Venture capital',
    'Big Tech',
    'Cybersecurity',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'editorial',
    url: canonicalURL('/contact'),
    availableLanguage: 'English',
  },
  ...(sameAs?.length ? { sameAs } : {}),
})

const namedAuthors = (post: Post) =>
  (post.populatedAuthors || []).filter(
    (author): author is NonNullable<typeof author> & { name: string } => Boolean(author?.name),
  )

const authorNodes = (post: Post): Schema[] => {
  const people = namedAuthors(post)

  if (!people.length) {
    return [{ '@type': 'Organization', name: SITE_NAME, url: canonicalURL('/') }]
  }

  return people.map((author) => {
    const hasProfile = Boolean(author.slug && author.bio?.trim())

    return {
      '@type': 'Person',
      name: author.name,
      ...(hasProfile ? { url: canonicalURL(`/authors/${author.slug}`) } : {}),
    }
  })
}

const newsArticleNode = (post: Post): Schema => {
  const url = canonicalURL(`/posts/${post.slug}`)
  const allCategories = (post.categories || []).filter(
    (item): item is Category => typeof item === 'object' && item !== null,
  )
  const topicCategories = allCategories.filter(
    (category) => !EDITORIAL_CATEGORY_SLUGS.includes(category.slug as string),
  )
  const categories = topicCategories.length ? topicCategories : allCategories
  const image = getImageURL(post.heroImage || post.meta?.image)
  const description = (post.meta?.description || post.excerpt || '').trim()

  return {
    '@type': 'NewsArticle',
    '@id': `${url}#article`,
    headline: post.title.slice(0, 110),
    ...(description ? { description } : {}),
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: [image],
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    author: authorNodes(post),
    publisher: {
      '@type': 'NewsMediaOrganization',
      '@id': organizationId(),
      name: SITE_NAME,
      url: canonicalURL('/'),
      logo: publisherLogo(),
    },
    isPartOf: { '@id': websiteId() },
    ...(categories.length
      ? {
          articleSection: categories.map((category) => category.title),
          keywords: categories.map((category) => category.title).join(', '),
        }
      : {}),
    ...(post.readingTime ? { timeRequired: `PT${post.readingTime}M` } : {}),
    inLanguage: SITE_LANGUAGE,
    isAccessibleForFree: true,
  }
}

const breadcrumbNode = (items: { name: string; path: string }[]): Schema => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: canonicalURL(item.path),
  })),
})

export const organizationSchema = (sameAs?: string[]): Schema => ({
  '@context': 'https://schema.org',
  ...organizationNode(sameAs),
})

export const websiteSchema = (): Schema => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': websiteId(),
  name: SITE_NAME,
  alternateName: SITE_ALTERNATE_NAMES,
  url: canonicalURL('/'),
  description: SITE_DESCRIPTION,
  inLanguage: SITE_LANGUAGE,
  publisher: { '@id': organizationId() },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${canonicalURL('/')}/search?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
})

export const breadcrumbSchema = (items: { name: string; path: string }[]): Schema => ({
  '@context': 'https://schema.org',
  ...breadcrumbNode(items),
})

export const articleGraphSchema = (
  post: Post,
  breadcrumbs: { name: string; path: string }[],
  sameAs?: string[],
): Schema => ({
  '@context': 'https://schema.org',
  '@graph': [organizationNode(sameAs), newsArticleNode(post), breadcrumbNode(breadcrumbs)],
})

export const collectionPageSchema = (category: {
  title: string
  slug?: string | null
  description?: string | null
}): Schema => {
  const url = canonicalURL(`/categories/${category.slug}`)

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': url,
    name: `${category.title} news`,
    url,
    ...(category.description ? { description: category.description } : {}),
    isPartOf: { '@id': websiteId() },
    about: { '@type': 'Thing', name: category.title },
    inLanguage: SITE_LANGUAGE,
  }
}

export const profilePageSchema = (author: {
  name: string
  slug: string
  role?: string | null
  bio: string
  profileUrls?: string[]
}): Schema => {
  const url = canonicalURL(`/authors/${author.slug}`)

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': url,
    url,
    name: author.name,
    mainEntity: {
      '@type': 'Person',
      name: author.name,
      description: author.bio,
      url,
      ...(author.role ? { jobTitle: author.role } : {}),
      ...(author.profileUrls?.length ? { sameAs: author.profileUrls } : {}),
    },
  }
}
