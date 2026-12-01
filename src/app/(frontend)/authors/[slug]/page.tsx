import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import { JsonLd } from '@/components/JsonLd'
import { findPublicAuthor, findPublicAuthors } from '@/utilities/publicAuthors'
import { canonicalURL } from '@/utilities/getURL'
import { SITE_NAME } from '@/utilities/siteInfo'
import { breadcrumbSchema, profilePageSchema } from '@/utilities/structuredData'

import '@/components/category/category.css'
import '@/components/magazine/magazine.css'

export const revalidate = 600

type Args = {
  params: Promise<{
    slug: string
  }>
}

export default async function AuthorPage({ params: paramsPromise }: Args) {
  const { slug } = await paramsPromise
  const author = await findPublicAuthor(decodeURIComponent(slug))

  if (!author) notFound()

  const payload = await getPayload({ config: configPromise })
  const posts = await payload.find({
    collection: 'posts',
    depth: 0,
    draft: false,
    limit: 24,
    overrideAccess: false,
    pagination: false,
    sort: '-publishedAt',
    where: {
      and: [{ _status: { equals: 'published' } }, { authors: { contains: author.id } }],
    },
    select: {
      title: true,
      slug: true,
    },
  })

  return (
    <div className="category-page">
      <JsonLd
        data={[
          profilePageSchema(author),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: author.name, path: `/authors/${author.slug}` },
          ]),
        ]}
      />
      <div className="category-page__inner">
        <header className="category-header">
          <div className="category-header__top">
            <h1 className="category-header__title">{author.name}</h1>
            {author.role ? <p className="category-header__description">{author.role}</p> : null}
          </div>
          <p className="category-header__description">{author.bio}</p>
          {author.profileUrls.length > 0 && (
            <ul>
              {author.profileUrls.map((url) => (
                <li key={url}>
                  <a href={url} rel="me">
                    {url}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </header>

        {posts.docs.length > 0 && (
          <section>
            <h2>Stories</h2>
            <ul>
              {posts.docs.map((post) =>
                post.slug ? (
                  <li key={post.id}>
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </li>
                ) : null,
              )}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug } = await paramsPromise
  const author = await findPublicAuthor(decodeURIComponent(slug))

  if (!author) {
    return { title: 'Author not found' }
  }

  const url = canonicalURL(`/authors/${author.slug}`)
  const description = author.role ? `${author.name}, ${author.role}. ${author.bio}` : author.bio

  return {
    title: `${author.name} | ${SITE_NAME}`,
    description,
    alternates: { canonical: url },
  }
}

export async function generateStaticParams() {
  const authors = await findPublicAuthors()
  return authors.map((author) => ({ slug: author.slug }))
}
