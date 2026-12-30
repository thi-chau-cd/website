// Prints the messages people sent through the site, newest first.
import { client } from './env.mjs'
const { rows } = await client.execute('select name, email, body, created_at from messages order by id desc limit 50')
if (!rows.length) console.log('No messages yet.')
for (const r of rows) console.log(`${new Date(Number(r.created_at) * 1000).toLocaleString()}  ${r.name} <${r.email}>\n${r.body}\n`)
client.close()
