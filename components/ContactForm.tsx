'use client'
import { useState } from 'react'
import { me } from '@/lib/content'

export function ContactForm({ demo }: { demo?: boolean }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (demo) { setState('error'); setError('This is a preview, so the form is not connected yet. It starts working once the site is live.'); return }
    const form = e.currentTarget
    setState('sending')
    try {
      const r = await fetch('/api/messages', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.error ?? 'Your message was not saved. Please try again, or email me.')
      form.reset()
      setState('sent')
    } catch (err) {
      setState('error')
      setError(err instanceof TypeError ? 'No connection. Please try again, or email me.' : (err as Error).message)
    }
  }
  return (
    <>
      <dl className="reach">
        <div><dt>Email</dt><dd><a href={`mailto:${me.email}`}>{me.email}</a></dd></div>
        <div><dt>Phone</dt><dd><a href={`tel:${me.phone}`}>{me.phone}</a></dd></div>
      </dl>
      {state === 'sent' ? (
        <p className="sent" role="status">Message saved. I will reply by email.</p>
      ) : (
        <form onSubmit={send}>
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" required maxLength={80} autoComplete="name" />
          <label htmlFor="email">Your email</label>
          <input id="email" name="email" type="email" required maxLength={160} autoComplete="email" />
          <label htmlFor="body">Message</label>
          <textarea id="body" name="body" required maxLength={2000} rows={4} />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="trap" />
          {state === 'error' && <p role="alert" className="err">{error}</p>}
          <button className="go" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
        </form>
      )}
    </>
  )
}
