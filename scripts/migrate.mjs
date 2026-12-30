import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { client } from './env.mjs'
await migrate(drizzle(client), { migrationsFolder: './drizzle' })
console.log('Database is up to date.')
client.close()
