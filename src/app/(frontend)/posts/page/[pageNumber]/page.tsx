import type { Metadata } from 'next/types'

import { CollectionArchive } from '@/components/CollectionArchive'
import { PageRange } from '@/components/PageRange'
import { Pagination } from '@/components/Pagination'
import { CATEGORY_POSTS_PER_PAGE } from '@/components/category'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import { notFound, permanentRedirect } from 'next/navigation'
import React from 'react'
import PageClient from './page.client'
import { canonicalURL } from '@/utilities/getURL'
import { SITE_NAME } from '@/utilities/siteInfo'

export const revalidate = 600

type Args = {
  params: Promise<{
    pageNumber: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {
  const { pageNumber } = await paramsPromise
  const sanitizedPageNumber = Number(pageNumber)

  if (!Number.isInteger(sanitizedPageNumber) || sanitizedPageNumber < 1) notFound()
  if (sanitizedPageNumber === 1) permanentRedirect('/posts')

  const payload = await getPayload({ config: configPromise })
  const { isEnabled: draft } = await draftMode()

  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    draft,
    limit: CATEGORY_POSTS_PER_PAGE,
    page: sanitizedPageNumber,
    overrideAccess: draft,
    where: draft ? undefined : { _status: { equals: 'published' } },
  })

  if (
    posts.docs.length === 0 ||
    (posts.totalPages != null && sanitizedPageNumber > posts.totalPages)
  ) {
    notFound()
  }

  return (
    <div className="pt-8 pb-8">
      <PageClient />
      <div className="container mb-16">
        <div className="prose dark:prose-invert max-w-none">
          <h1>Posts</h1>
        </div>
      </div>

      <div className="container mb-8">
        <PageRange
          collection="posts"
          currentPage={posts.page}
          limit={CATEGORY_POSTS_PER_PAGE}
          totalDocs={posts.totalDocs}
        />
      </div>

      <CollectionArchive posts={posts.docs} />

      <div className="container">
        {posts?.page && posts?.totalPages > 1 && (
          <Pagination page={posts.page} totalPages={posts.totalPages} />
        )}
      </div>
    </div>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { pageNumber } = await paramsPromise
  const url = canonicalURL(`/posts/page/${pageNumber}`)

  return {
    title: `Latest technology news, page ${pageNumber || ''} | ${SITE_NAME}`,
    description: `Latest technology news and analysis from ${SITE_NAME}, page ${pageNumber}.`,
    alternates: { canonical: url },
  }
}

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const { totalDocs } = await payload.count({
    collection: 'posts',
    overrideAccess: false,
    where: {
      _status: {
        equals: 'published',
      },
    },
  })

  const totalPages = Math.ceil(totalDocs / CATEGORY_POSTS_PER_PAGE)
  const pages: { pageNumber: string }[] = []

  for (let i = 2; i <= totalPages; i++) {
    pages.push({ pageNumber: String(i) })
  }

  return pages
}
