import { eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { counters } from '@/lib/db/schema'

export const dynamic = 'force-dynamic'
const KEY = 'bugs'
const off = () => NextResponse.json({ error: 'No database' }, { status: 503 })

export async function GET() {
  const db = getDb()
  if (!db) return off()
  try {
    const [row] = await db.select().from(counters).where(eq(counters.key, KEY))
    return NextResponse.json({ total: row?.value ?? 0 })
  } catch (e) { console.error('bugs', e); return off() }
}

export async function POST(req: Request) {
  const data = await req.json().catch(() => null)
  const n = Number(data?.n)
  if (!Number.isInteger(n) || n < 1 || n > 20) return NextResponse.json({ error: 'n must be 1 to 20' }, { status: 400 })
  const db = getDb()
  if (!db) return off()
  try {
    const [row] = await db.insert(counters).values({ key: KEY, value: n })
      .onConflictDoUpdate({ target: counters.key, set: { value: sql`${counters.value} + ${n}` } }).returning()
    return NextResponse.json({ total: row.value })
  } catch (e) { console.error('bugs', e); return off() }
}
