import { expect, test } from '@playwright/test'
import { cv, items } from '../lib/content'

test('every item opens its panel, and testing all of them approves the release', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await page.locator('[data-id="laptop"]').click()
  const rooms = items.filter((i) => i.id !== 'checklist') // the checklist opens the career page instead
  for (const [i, item] of rooms.entries()) {
    await expect(page.getByRole('heading', { level: 2, name: item.title })).toBeVisible()
    if (i < rooms.length - 1) await page.getByRole('button', { name: /^Next:/ }).click()
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('.panel')).toHaveCount(0)
  await page.locator('[data-id="checklist"]').click()
  await expect(page).toHaveURL(/\/career$/)
  await page.getByRole('link', { name: 'Back to the 3D stage' }).click()
  await expect(page.getByText('Release approved!')).toBeVisible()
  expect(errors).toEqual([])
})

test('the shield shows the thank-you picture, and it opens full size', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-id="shield"]').click()
  const small = page.locator('.picture img')
  await expect(small).toBeVisible()
  expect(await small.evaluate(async (i: HTMLImageElement) => { await i.decode(); return i.naturalWidth })).toBe(1600)
  await page.getByRole('button', { name: 'Open the picture full size' }).click()
  await expect(page.locator('.zoom img')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.zoom')).toBeHidden()
  await expect(page.locator('.panel')).toBeVisible() // Escape closes the picture first, then the panel
})

test('contact form saves a message', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-id="sign"]').click()
  await page.getByLabel('Your name').fill('Trần Văn Test')
  await page.getByLabel('Your email').fill('test@example.com')
  await page.getByLabel('Message').fill('Hello <b>there</b>')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText('Message saved.')).toBeVisible()
})

test('API rejects bad input', async ({ request }) => {
  const bad = [{}, { name: 'A', email: 'nope', body: 'x' }, { name: 'A', email: 'a@b.co', body: '' }, { name: 'A', email: 'a@b.co', body: 'x'.repeat(2001) }]
  for (const data of bad) expect((await request.post('/api/messages', { data })).status()).toBe(400)
  for (const n of [0, 21, 1.5, 'x']) expect((await request.post('/api/bugs', { data: { n } })).status()).toBe(400)
})

test('the bug counter adds up', async ({ request }) => {
  const first = (await (await request.post('/api/bugs', { data: { n: 1 } })).json()).total
  const second = (await (await request.post('/api/bugs', { data: { n: 2 } })).json()).total
  expect(second).toBeGreaterThanOrEqual(first + 2)
})

test('the career page shows the full CV, and nothing scrolls sideways', async ({ page }) => {
  await page.goto('/career')
  await expect(page.getByRole('heading', { level: 1, name: 'Thi Chau' })).toBeVisible()
  for (const j of cv) await expect(page.getByText(j.dates).first()).toBeAttached()
  for (const img of await page.locator('.career img').all()) expect(await img.evaluate(async (i: HTMLImageElement) => { await i.decode(); return i.naturalWidth })).toBeGreaterThan(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0) // the phone number stays private
})

test('career.<domain> opens the career page, and the old résumé link still works', async ({ request }) => {
  expect(await (await request.get('/', { headers: { host: 'career.example.com' } })).text()).toContain('Where I have worked')
  expect((await request.get('/resume')).url()).toContain('/career')
})

test('now and then she sits down at the desk to test, and shouts', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0 }) // always picks the first random action
  await page.goto('/')
  await expect(page.locator('#bubble[data-on=true]')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Surprise me' }).click()
  await expect(page.locator('#bubble.mad[data-on=true]')).toContainText('DEV!!', { timeout: 40_000 })
})

test('visitors can pick the colour of the stage lights, or switch them off', async ({ page }) => {
  await page.goto('/')
  const light = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(light('White lights')).toHaveAttribute('aria-pressed', 'true')
  for (const name of ['Blue lights', 'Yellow lights', 'Rainbow lights', 'Lights off']) {
    await light(name).click()
    await expect(light(name)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.lights [aria-pressed=true]')).toHaveCount(1)
  }
})

test('she wears the áo dài until Tết 2027 is over, then her everyday clothes', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-15T23:59:00+07:00'))
  await page.goto('/career')
  await expect(page.locator('img.thi')).toHaveAttribute('src', '/icons/thi-wave-tet.webp')
  await page.clock.setFixedTime(new Date('2027-02-16T00:01:00+07:00'))
  await page.reload()
  await expect(page.locator('img.thi')).toHaveAttribute('src', '/icons/thi-wave.webp')
  expect((await page.request.get('/icons/thi-wave-tet.webp')).status()).toBe(200)
})

test('the clip plays to the end, and can be paused and played again', async ({ page }) => {
  await page.goto('/clip')
  const bar = page.getByLabel('Position in the clip'), at = async () => +(await bar.inputValue())
  // With reduced motion it waits on a still picture; Play starts from the beginning.
  await expect.poll(at, { timeout: 30_000 }).toBeGreaterThan(20)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(at).toBeLessThan(8)
  await expect.poll(at).toBeGreaterThan(0.3)
  await page.getByRole('button', { name: 'Pause' }).click()
  const stopped = await at()
  await page.waitForTimeout(600)
  expect(await at()).toBe(stopped)
  // No words over her head, and a dark moment when she falls
  await expect(page.locator('#bubble')).toHaveCount(0)
  await bar.fill('22')
  await expect(page.locator('.dark')).toHaveCSS('opacity', '1')
  await bar.fill('35')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.getByRole('button', { name: 'Play again' }).click({ timeout: 20_000 })
  await expect.poll(at).toBeLessThan(20)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('clip.<domain> opens the clip, and the video can be downloaded', async ({ request }) => {
  expect(await (await request.get('/', { headers: { host: 'clip.example.com' } })).text()).toContain('Jumping into 2027')
  expect((await request.head('/clip.mp4')).headers()['content-type']).toBe('video/mp4')
  expect((await request.head('/clip.mp3')).headers()['content-type']).toBe('audio/mpeg')
})

test('the clip starts by itself when motion is welcome', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, reducedMotion: 'no-preference' })
  await page.goto('/clip')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 30_000 })
  await page.close()
})

test('the music plays along with the clip, and can be muted', async ({ page }) => {
  await page.goto('/clip')
  const song = () => page.locator('audio').evaluate((a: HTMLAudioElement) => ({ on: !a.paused, t: a.currentTime }))
  await page.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 })
  await expect.poll(async () => (await song()).t).toBeGreaterThan(0.5)
  const [{ t }, bar] = [await song(), +(await page.getByLabel('Position in the clip').inputValue())]
  expect(Math.abs(t - bar)).toBeLessThan(1)
  await page.getByRole('button', { name: 'Mute' }).click()
  expect((await song()).on).toBe(false)
})
