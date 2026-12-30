import { expect, test } from '@playwright/test'
import { items } from '../lib/content'

test('every item opens its panel, and testing all of them approves the release', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
  await page.locator('[data-id="laptop"]').click()
  for (const [i, item] of items.entries()) {
    await expect(page.getByRole('heading', { level: 2, name: item.title })).toBeVisible()
    if (i < items.length - 1) await page.getByRole('button', { name: /^Next:/ }).click()
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('.panel')).toHaveCount(0)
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

test('text résumé works, and nothing scrolls sideways', async ({ page }) => {
  await page.goto('/resume')
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0) // the phone number stays private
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
