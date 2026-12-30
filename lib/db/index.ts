import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import * as schema from './schema'

let db: ReturnType<typeof connect> | null = null
function connect(url: string) {
  return drizzle(createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN }), { schema })
}
/** Null when no database is configured, so the site still works without one. */
export function getDb() {
  const url = process.env.TURSO_DATABASE_URL
  if (!url) return null
  return (db ??= connect(url))
}
