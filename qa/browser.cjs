const assert = require('node:assert/strict')
const path = require('node:path')
const engine = process.argv[2] ?? 'chromium'
assert(['chromium', 'firefox', 'webkit'].includes(engine), 'Unknown browser engine')
const browserType = require('playwright-core')[engine]

const origin = 'http://localhost'
const root = path.resolve(__dirname, '..')

async function check(page) {
  await page.route('**/images/Recette01.jpg', route => route.abort(), { times: 1 })
  await page.goto(origin)
  await page.locator('.missing-photo').waitFor()
  const skip = page.locator('.skip-link')
  await skip.waitFor({ state: 'attached' })
  // WebKit on Windows omits anchors from the default Tab sequence.
  if (engine === 'webkit') await skip.focus()
  else await page.keyboard.press('Tab')
  await page.locator('.skip-link:focus').waitFor()
  await page.keyboard.press('Enter')
  await page.locator('main:focus').waitFor()
  const pantry = page.locator('.pantry-pill').last()
  for (const pressed of ['true', 'false']) {
    await pantry.press('Space')
    assert(await pantry.evaluate(el => el.matches(':focus')))
    assert.equal(await pantry.getAttribute('aria-pressed'), pressed)
  }
  await page.locator('#dd-ingredients summary').click()
  await page.locator('#dd-ingredients input').fill('choc')
  await page.keyboard.press('ArrowDown')
  assert(await page.locator('#dd-ingredients button[data-v]').first().evaluate(el => el.matches(':focus')))
  await page.keyboard.press('Escape')
  await page.locator('#duration').selectOption('15')
  await page.locator('#impl').selectOption('loops')
  assert.equal(await page.locator('.card').count(), 10)
  await page.locator('#main-search').fill('xyzzy citron')
  await page.locator('#main-search').press('Enter')
  await page.locator('.recovery-btn').filter({ hasText: 'citron' }).click()
  assert.equal(await page.locator('#duration').inputValue(), '15')
  await page.locator('#main-search:focus').waitFor()
  await page.emulateMedia({ forcedColors: 'active' })
  assert.equal(await page.locator('.is-hit .ingredient-name').first().evaluate(el => getComputedStyle(el).textDecorationLine), 'underline')
  await page.emulateMedia({ forcedColors: 'none' })
  await page.locator('#reset-all-btn').click()
  assert.equal(await page.locator('.card').count(), 50)
  const paste = 'Ingrédient'.repeat(30)
  await page.locator('#main-search').fill(paste)
  await page.locator('#main-search').press('Enter')
  assert.equal(await page.locator('#main-search').inputValue(), paste)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.locator('.hero-clear').click()
  const before = await page.locator('.card img').first().elementHandle()
  await page.locator('#main-search').fill('co')
  await page.locator('.search-status--warn').waitFor()
  assert(await before.evaluate(img => img === document.querySelector('.card img')))
  await page.locator('#main-search').fill('coco')
  await page.locator('#main-search').press('Enter')
  assert.equal(await page.locator('.card').count(), 6)
  await page.locator('.hero-clear').click()
  const buttons = page.locator('[data-compare-id]')
  const firstImage = await page.locator('.card img').first().elementHandle()
  for (const index of [0, 1, 2]) await buttons.nth(index).click()
  assert(await buttons.nth(3).isDisabled())
  for (const index of [1, 2]) await buttons.nth(index).click()
  assert(await firstImage.evaluate(img => img === document.querySelector('.card img')))
  await page.locator('#compare-dock-open').click()
  await page.locator('.shopping summary').click()
  await page.locator('[data-shop]').first().check()
  assert.match(await page.locator('.shopping summary').innerText(), /4 \/ 5/)
  await page.locator('#portions').selectOption('2')
  assert.match(await page.locator('.compare-ings').innerText(), /800ml/)
  assert.match(page.url(), /recettes=1&parts=2/)
  await page.reload()
  assert.equal(await page.locator('#portions').inputValue(), '2')
  assert.match(await page.locator('.compare-ings').innerText(), /800ml/)
  assert.equal(await page.locator('[data-shop]:checked').count(), 0)
  await page.locator('[data-compare-remove]').click()
  assert.equal(new URL(page.url()).search, '')
  assert(await buttons.first().evaluate(el => el.matches(':focus')))
  await page.goto(origin + '/?recettes=15,18,19')
  await page.locator('.shopping summary').click()
  const milk = page.locator('.shopping-items label').filter({ has: page.getByText('Lait', { exact: true }) })
  assert.equal(await milk.count(), 1)
  assert.equal(await milk.locator('b').innerText(), '2,1L')
  await page.emulateMedia({ media: 'print' })
  assert(await page.locator('.shopping-menu').isVisible())
  assert(await page.locator('#cards').isHidden())
  assert(await page.locator('.compare-grid').isHidden())
  await page.emulateMedia({ media: 'screen' })
}

async function run() {
  const browser = await browserType.launch({
    executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined,
  })
  try {
    for (const width of [320, 1366]) {
      const page = await browser.newPage({ viewport: { width, height: 820 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      // Serve only the checkout. The test never depends on remote services.
      await page.route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        const relative = decodeURIComponent(url.pathname)
        const file = path.resolve(root, '.' + relative, relative.endsWith('/') ? 'index.html' : '')
        if (!file.startsWith(root + path.sep)) return route.abort()
        return route.fulfill({ path: file })
      })
      await check(page)
      assert.deepEqual(errors, [])
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.close()
      console.log(engine, width + 'px OK')
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
