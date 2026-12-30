import { count, gt } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { messages } from '@/lib/db/schema'

const MAX_PER_HOUR = 20
const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: Request) {
  const data = await req.json().catch(() => null)
  if (!data || typeof data !== 'object') return fail('That message could not be read.', 400)
  const field = (k: string, max: number) => (typeof data[k] === 'string' ? data[k].trim().slice(0, max + 1) : '')
  // Hidden field: people leave it empty, bots fill it in.
  if (field('website', 10)) return NextResponse.json({ ok: true })
  const name = field('name', 80), email = field('email', 160), body = field('body', 2000)
  if (!name || name.length > 80) return fail('Please add your name (up to 80 characters).', 400)
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('That email address does not look right.', 400)
  if (!body || body.length > 2000) return fail('Please write a message (up to 2,000 characters).', 400)

  const db = getDb()
  if (!db) return fail('The message box is not connected yet. Please email me instead.', 503)
  try {
    const hourAgo = new Date(Date.now() - 3_600_000)
    const [{ n }] = await db.select({ n: count() }).from(messages).where(gt(messages.createdAt, hourAgo))
    if (n >= MAX_PER_HOUR) return fail('The message box is busy. Please try later, or email me.', 429)
    await db.insert(messages).values({ name, email, body, createdAt: new Date() })
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (e) {
    console.error('messages', e)
    return fail('Your message was not saved. Please email me instead.', 500)
  }
}
