import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'

import { formatDateTime } from '@/utilities/formatDateTime'

import { CommentForm } from './CommentForm'

type PostCommentsProps = {
  postId: number
}

export async function PostComments({ postId }: PostCommentsProps) {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'comments',
    depth: 0,
    limit: 100,
    overrideAccess: false,
    select: {
      authorName: true,
      body: true,
      createdAt: true,
    },
    sort: '-createdAt',
    where: {
      and: [{ post: { equals: postId } }, { status: { equals: 'approved' } }],
    },
  })

  const comments = [...result.docs].reverse()
  const truncated = result.totalDocs > comments.length

  return (
    <section className="mag-post__comments" aria-labelledby="post-comments-heading">
      <div className="mag-post__comment-list-block">
        <h2 id="post-comments-heading" className="mag-post__comments-title">
          Comments
        </h2>
        {truncated ? (
          <p className="mag-post__comments-note">Showing the latest 100 comments.</p>
        ) : null}
        {comments.length === 0 ? (
          <p className="mag-post__comments-empty">Be the first to comment.</p>
        ) : (
          <ol className="mag-post__comment-list">
            {comments.map((comment) => (
              <li key={comment.id} className="mag-post__comment">
                <div className="mag-post__comment-meta">
                  <span className="mag-post__comment-name">{comment.authorName}</span>
                  {comment.createdAt ? (
                    <time dateTime={comment.createdAt}>{formatDateTime(comment.createdAt)}</time>
                  ) : null}
                </div>
                <p className="mag-post__comment-body">{comment.body}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
      <CommentForm postId={postId} />
    </section>
  )
}
