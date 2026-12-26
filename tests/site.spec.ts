import { expect, test, type Page } from '@playwright/test'
import { reunion } from '../src/config.ts'
import { atInstant } from '../src/utils/time.ts'
import { messages, wordsFor } from '../src/data/languages.ts'

const { start, meeting } = reunion
const issues = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  issues.set(page, errors)
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
})

test.afterEach(async ({ page }) => {
  expect(issues.get(page)).toEqual([])
})

async function open(page: Page) {
  await page.goto('./')
  await page.locator('.phrase').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}

async function mockTime(page: Page, epoch: () => number) {
  await page.route('**/heart.svg?time=*', route => route.fulfill({
    status: 200, headers: { Date: new Date(epoch()).toUTCString() },
  }))
}

test('real host time wins over a wrong device clock on open and reload', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2049-11-08T04:50:00Z'))
  for (let i = 0; i < 2; i++) {
    const clockRequest = page.waitForResponse(r => r.url().includes('heart.svg?time='))
    await open(page)
    const response = await clockRequest
    const timestamp = Date.parse(response.headers().date)
    expect(Number.isFinite(timestamp)).toBeTruthy()
    const expected = atInstant(timestamp)
    expect(Math.abs(Number(await page.locator('.days .digits').textContent()) - expected.days)).toBeLessThanOrEqual(1)
    expect(await page.locator('.phrase p').allTextContents()).toEqual(wordsFor(timestamp).slice(2))
    expect(Math.abs(Number(await page.getByRole('progressbar').getAttribute('aria-valuenow')) - 100 * expected.progress)).toBeLessThan(.02)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex, nofollow/)
    expect(await page.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(800)
    const current = await page.locator('.unit').last().textContent()
    await expect(page.locator('.unit').last()).not.toHaveText(current!)
  }
})

test('responsive desktop, tablet, phone and landscape layouts', async ({ page }) => {
  await open(page)
  for (const [width, height] of [[360, 640], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [852, 393]]) {
    await page.setViewportSize({ width, height })
    const results = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      const items = [...document.querySelectorAll<HTMLElement>('.monogram, h1, .label, .digits, .phrase, .name, .beacon, .controls, .progress, .words')]
      const problems: string[] = []
      if (document.documentElement.scrollWidth > innerWidth) problems.push('scroll')
      for (const item of items) {
        const r = item.getBoundingClientRect()
        if (!r.width) continue
        if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < -1) problems.push(item.className + ' outside viewport')
      }
      for (const [a, b] of [['.dedication', '.days'], ['.units', '.distance'], ['.distance', '.progress'], ['.progress', '.words']]) {
        if (rect(a).bottom > rect(b).top + .1) problems.push(a + ' overlaps ' + b)
      }
      if (rect('.phrase').right > rect('.phrase:last-child').left + 1) problems.push('phrases overlap')
      const image = rect('img')
      const chin = image.top + image.height * .59
      if (innerWidth < innerHeight && chin > rect('h1').top + 30) problems.push('face covered')
      if (innerWidth >= innerHeight && image.x + image.width * .43 > rect('.composition').left) problems.push('face covered')
      return problems
    })
    expect(results, width + '×' + height).toEqual([])
  }
})

test('VAN and B travel symmetrically, meet the heart and restore on refresh', async ({ page }) => {
  let progress = 0
  await mockTime(page, () => start + (meeting - start) * progress)
  const distances: number[] = []
  for (progress of [0, .5, .5, 1]) {
    await open(page)
    const layout = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      const x = (selector: string) => rect(selector).x + rect(selector).width / 2
      const y = (selector: string) => rect(selector).y + rect(selector).height / 2
      return {
        center: x('.distance'), heart: x('.beacon'), left: x('.van'), right: x('.baha'),
        yLeft: y('.van'), yRight: y('.baha'), yHeart: y('.beacon'),
        gap: rect('.beacon').left - rect('.van').right,
        line: document.querySelector('.distance .track, .distance line, .distance hr'),
        background: getComputedStyle(document.querySelector('.distance')!).backgroundImage,
      }
    })
    expect(layout.heart).toBeCloseTo(layout.center, 0)
    expect(layout.heart - layout.left).toBeCloseTo(layout.right - layout.heart, 0)
    expect(layout.yLeft).toBeCloseTo(layout.yRight, 0)
    expect(layout.yHeart).toBeCloseTo(layout.yRight, 0)
    expect(layout.line).toBeNull()
    expect(layout.background).toBe('none')
    expect(layout.gap).toBeGreaterThan(-.1)
    if (progress === 1) expect(layout.gap).toBeCloseTo(0, 0)
    distances.push(layout.gap)
  }
  expect(distances[0]).toBeGreaterThan(100)
  expect(distances[1]).toBeCloseTo(distances[0] / 2, 0)
  expect(distances[2]).toBeCloseTo(distances[1], 0)
})

for (const scenario of ['midnight', 'meeting']) {
  test('crosses Berlin ' + scenario + ' without a refresh', async ({ page }) => {
    const boundary = scenario === 'midnight' ? Date.parse('2026-12-25T23:00Z') : meeting
    let origin: number | undefined
    await mockTime(page, () => {
      origin ??= performance.now()
      return boundary - 2500 + performance.now() - origin
    })
    await open(page)
    if (scenario === 'midnight') {
      await expect(page.locator('.phrase p')).toHaveText(['Je t’aime.', 'Tu es magnifique.'])
      await expect(page.locator('.phrase p')).toHaveText(['Ti amo.', 'Sei bellissima.'])
      await expect(page.locator('.phrase span')).toHaveText(['(Italian)', '(Italian)'])
    } else {
      await expect(page.locator('.together')).toHaveCount(0)
      await expect(page.locator('.together')).toHaveCount(1)
      await expect(page.locator('.celebration')).toHaveCount(1)
      await expect(page.locator('.subtitle')).toHaveText('Together since')
      await expect(page.locator('.unit .digits')).toHaveText(['00', '00', '00'])
      await expect(page.locator('.unit .digits')).toHaveText(['00', '00', '01'])
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    }
  })
}

test('the letter and calendar work with the keyboard, and sound is opt-in', async ({ page }) => {
  await open(page)
  const sound = page.getByRole('button', { name: 'Ambient music' })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.paused)).toBeTruthy()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  const link = await page.locator('dialog a').getAttribute('href')
  expect(decodeURIComponent(link!)).toContain('DTSTART:20270313T192000Z')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('slider')).toBeVisible()
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.paused)).toBeTruthy()
})

test('reconnect uses a valid edge Date even when the asset has a cache age', async ({ page }) => {
  let connected = false
  await page.route('**/heart.svg?time=*', route => route.fulfill({
    status: 200, headers: {
      Date: connected ? new Date(start).toUTCString() : 'unavailable',
      Age: '300', 'X-Cache': 'HIT',
    },
  }))
  await page.goto('./')
  await expect(page.getByRole('status')).toBeVisible()
  await expect(page.locator('.phrase')).toHaveCount(0)
  connected = true
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect(page.locator('.days .digits')).toHaveText('78')
  await expect(page.locator('.phrase p')).toHaveText(['Je t’aime.', 'Tu es magnifique.'])
})

test('all daily pairs fit the two columns on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  let day = 0
  await mockTime(page, () => start + day * 86_400_000)
  await open(page)
  for (; day < messages.length; day++) {
    const [code, name, first, second] = messages[day]
    if (day) await page.evaluate(() => dispatchEvent(new Event('online')))
    await page.locator(`.phrase p[lang="${code}"]`).first().waitFor()
    await expect(page.locator('.phrase p')).toHaveText([first, second])
    const fits = await page.evaluate(async () => {
      await document.fonts.ready
      const paragraphs = [...document.querySelectorAll<HTMLElement>('.phrase p')]
      const [a, b] = paragraphs.map(p => p.getBoundingClientRect())
      return document.body.scrollHeight <= innerHeight && a.right <= innerWidth / 2 && b.left >= innerWidth / 2 &&
        paragraphs.every(p => p.scrollWidth <= p.clientWidth + 1)
    })
    expect(fits, name).toBeTruthy()
  }
})
