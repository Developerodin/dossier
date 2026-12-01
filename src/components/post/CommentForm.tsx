'use client'

import React, { FormEvent, useEffect, useState } from 'react'

import {
  COMMENT_MAX_WORDS,
  COMMENT_MESSAGES,
  countWords,
  validateCommentFields,
} from '@/lib/comments/validateComment'

type CommentFormProps = {
  postId: number
}

type FormToken = {
  startedAt: number
  token: string
}

export const CommentForm: React.FC<CommentFormProps> = ({ postId }) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [comment, setComment] = useState('')
  const [formToken, setFormToken] = useState<FormToken | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  useEffect(() => {
    if (hasSubmitted) return
    let cancelled = false

    const loadToken = async () => {
      try {
        const response = await fetch('/api/post-comments', { cache: 'no-store' })
        const data = (await response.json().catch(() => null)) as FormToken | null
        if (!response.ok || !data?.token || !Number.isInteger(data.startedAt)) {
          throw new Error('token')
        }
        if (!cancelled) setFormToken(data)
      } catch {
        if (!cancelled) setError(COMMENT_MESSAGES.expired)
      }
    }

    void loadToken()
    return () => {
      cancelled = true
    }
  }, [hasSubmitted])

  const words = countWords(comment)
  const overLimit = words > COMMENT_MAX_WORDS

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const form = event.currentTarget
    const trap = String(new FormData(form).get('comment_trap') || '')

    if (!formToken) {
      setError(COMMENT_MESSAGES.expired)
      return
    }

    const fields = validateCommentFields({
      authorName: name,
      email,
      phone,
      body: comment,
    })
    if (!fields.ok && !trap.trim()) {
      setError(fields.message)
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/post-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          authorName: name,
          email,
          phone,
          body: comment,
          commentTrap: trap,
          startedAt: formToken.startedAt,
          token: formToken.token,
        }),
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        setError(data?.message || COMMENT_MESSAGES.generic)
        return
      }

      setHasSubmitted(true)
      setName('')
      setEmail('')
      setPhone('')
      setComment('')
      form.reset()
    } catch {
      setError(COMMENT_MESSAGES.generic)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mag-post__comment-form-block">
      <h2 id="leave-a-comment-heading" className="mag-post__comment-form-title">
        Leave a comment
      </h2>
      <p className="mag-post__comment-note">
        Name and comment are published after approval. Email or phone is required so we can reach
        you, and stays with the admin team only.
      </p>

      {hasSubmitted ? (
        <div className="mag-post__comment-success" role="status">
          <p>{COMMENT_MESSAGES.received}</p>
          <button
            type="button"
            className="mag-post__comment-submit"
            onClick={() => {
              setHasSubmitted(false)
              setFormToken(null)
              setError(null)
            }}
          >
            Leave another comment
          </button>
        </div>
      ) : (
        <form
          className="mag-post__comment-form"
          onSubmit={onSubmit}
          noValidate
          aria-labelledby="leave-a-comment-heading"
        >
          <div className="mag-post__comment-trap" aria-hidden="true">
            <label>
              Company
              <input
                type="text"
                name="comment_trap"
                tabIndex={-1}
                autoComplete="off"
                defaultValue=""
              />
            </label>
          </div>

          <div className="mag-post__comment-fields">
            <label className="mag-post__comment-field">
              <span className="mag-post__comment-label">
                Name <span aria-hidden="true">*</span>
              </span>
              <input
                className="mag-post__comment-input"
                type="text"
                name="authorName"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                maxLength={80}
                required
                aria-required="true"
              />
            </label>
            <label className="mag-post__comment-field">
              <span className="mag-post__comment-label">Email</span>
              <input
                className="mag-post__comment-input"
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={254}
                inputMode="email"
              />
            </label>
            <label className="mag-post__comment-field">
              <span className="mag-post__comment-label">Phone</span>
              <input
                className="mag-post__comment-input"
                type="tel"
                name="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                maxLength={32}
                inputMode="tel"
              />
            </label>
          </div>

          <label className="mag-post__comment-field">
            <span className="mag-post__comment-label">
              Comment <span aria-hidden="true">*</span>
            </span>
            <textarea
              className="mag-post__comment-textarea"
              name="comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={5}
              maxLength={2000}
              required
              aria-required="true"
              aria-describedby="comment-hint comment-word-count"
            />
          </label>

          <div className="mag-post__comment-foot">
            <p id="comment-hint" className="mag-post__comment-hint">
              Up to 100 words. Enter an email or a phone number.
            </p>
            <p
              id="comment-word-count"
              className={`mag-post__comment-count${overLimit ? ' mag-post__comment-count--over' : ''}`}
            >
              {words} / {COMMENT_MAX_WORDS} words
            </p>
          </div>

          {error ? (
            <p className="mag-post__comment-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="mag-post__comment-submit" type="submit" disabled={isLoading || !formToken}>
            {isLoading ? 'Sending…' : 'Submit comment'}
          </button>
        </form>
      )}
    </div>
  )
}
