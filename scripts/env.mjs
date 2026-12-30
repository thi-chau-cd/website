import { existsSync } from 'node:fs'
import { createClient } from '@libsql/client'
if (existsSync('.env.local')) process.loadEnvFile('.env.local')
if (!process.env.TURSO_DATABASE_URL) {
  console.error('Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) in .env.local first. See README.md.')
  process.exit(1)
}
export const client = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN })
