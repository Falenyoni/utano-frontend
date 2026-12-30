import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { publicSlides, moveSlide } from '../src/features/public/homeContent.ts'
import { matchRoutes } from 'react-router'
import { createServer } from 'vite'

test('manual carousel wraps both directions', () => {
  assert.equal(publicSlides.length, 3)
  assert.equal(moveSlide(0, -1), 2)
  assert.equal(moveSlide(2, 1), 0)
  assert.equal(moveSlide(1, 1), 2)
  assert.equal(moveSlide(0, 1), 1)
  assert.equal(moveSlide(0, 1, 0), 0)
})

test('legacy carousel asset URLs are retired and only reviewed clinic imagery is included', () => {
  assert.deepEqual(publicSlides.map(slide => slide.image), [
    '/utano-reception-6607261f.webp',
    '/utano-consultation-943c5abb.webp',
    '/utano-team-7d4c6cff.webp',
  ])
  for (const file of ['clinic-welcome.webp', 'clinic-consultation.webp', 'clinic-team.webp']) {
    assert.equal(existsSync(new URL('../public/' + file, import.meta.url)), false)
  }
})

test('all carousel images are distinct static WebP assets, not animated WebPs', () => {
  assert.equal(new Set(publicSlides.map(slide => slide.image)).size, publicSlides.length)
  for (const slide of publicSlides) {
    const image = readFileSync(new URL('../public' + slide.image, import.meta.url))
    assert.equal(image.toString('ascii', 0, 4), 'RIFF')
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
    for (let i = 12; i + 8 <= image.length;) {
      const chunk = image.toString('ascii', i, i + 4)
      const length = image.readUInt32LE(i + 4)
      assert.notEqual(chunk, 'ANIM', slide.image + ' must not be animated')
      assert.notEqual(chunk, 'ANMF', slide.image + ' must not contain animation frames')
      i += 8 + length + (length % 2)
    }
  }
})

test('authentication uses only reviewed static images, without carousel behavior', () => {
  const shell = readFileSync(new URL('../src/shared/components/AuthShell.tsx', import.meta.url), 'utf8')
  const paths = [...shell.matchAll(/['"](\/utano-[^'"]+\.webp)['"]/g)].map(match => match[1])
  assert.deepEqual(paths, ['/utano-team-7d4c6cff.webp', '/utano-consultation-943c5abb.webp'])
  assert.ok(paths.every(path => publicSlides.some(slide => slide.image === path)))
  assert.doesNotMatch(shell, /PhotoCarousel|publicSlides|setInterval|setTimeout/)
  const login = readFileSync(new URL('../src/features/auth/LoginPage.tsx', import.meta.url), 'utf8')
  const setup = readFileSync(new URL('../src/features/setup/SetupPage.tsx', import.meta.url), 'utf8')
  assert.match(login, /<AuthShell variant="login">/)
  assert.match(setup, /<AuthShell variant="setup" wide>/)
  // The verification-success page remains a plain form shell.
  assert.match(setup, /<AuthShell>/)
})

test('root and login are public while dashboard and existing clinical paths remain protected', async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' })
  try {
    const { routes } = await vite.ssrLoadModule('/src/app/router.tsx')
    for (const path of ['/', '/login', '/setup', '/forgot-password', '/reset-password', '/verify-email']) {
      const matches = matchRoutes(routes, path)
      assert.ok(matches, path)
      assert.equal(matches.length, 1, path + ' should remain outside the authenticated layout')
    }
    for (const path of ['/dashboard', '/patients', '/patients/new', '/patients/example/visits', '/consultations/new', '/billing/example', '/settings/branding']) {
      const matches = matchRoutes(routes, path)
      assert.ok(matches, path)
      assert.ok(matches.length >= 3, path + ' should include the app and auth guards')
      assert.equal(matches[1].route.element.type.name, 'ProtectedRoute', path)
    }
  } finally {
    await vite.close()
  }
})
