// Offline smoke tests for the DSH adapter. Run: node test/smoke.mjs
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { apply, makeTools, __internal } from '../index.js'

const tools = []
const skills = []
const fakeCtx = {
  inject(services, callback) {
    callback({
      tools: { register: (tool) => tools.push(tool) },
      skills: { register: (skill) => skills.push(skill) },
    })
    assert.ok(Array.isArray(services) && services.length === 1)
  },
}
apply(fakeCtx)
assert.equal(tools.length, 4)
assert.equal(skills.length, 2)
assert.deepEqual(tools.map((t) => t.name), [
  'modern_web_search',
  'modern_web_retrieve',
  'modern_web_list',
  'modern_web_legacy_scan',
])
assert.deepEqual(skills.map((s) => s.name), ['modern-web-guidance', 'chrome-extensions'])
for (const skill of skills) {
  assert.equal(skill.source, 'bundled')
  assert.ok(skill.description.length > 40, `${skill.name} description`)
  assert.ok(skill.content.length > 200, `${skill.name} content`)
  assert.ok(skill.path && skill.path.includes('SKILL.md'))
  assert.equal(skill.resourceBase.kind, 'directory')
}
assert.ok(!skills[0].content.includes('npx -y modern-web-guidance'))
assert.ok(skills[0].content.includes('modern_web_search'))

const [search, retrieve, list, legacyScan] = tools
const exec = { agent: { session: { header: { cwd: process.cwd() } } } }

const s = await search.execute({ query: 'light dismiss dialog' }, exec)
assert.ok(s.count > 0, 'search should return results')
assert.ok(s.results.some((r) => r.id.includes('dialog')), 'search should find a dialog guide')
console.log('search:', s.count, 'results; first =', s.results[0].id)
assert.ok(search.output.render({}, s)[0].text.includes(s.results[0].id))

const r = await retrieve.execute({ ids: [s.results[0].id] }, exec)
assert.ok(r.content.length > 1000, 'retrieve should return full guide text')
assert.ok(r.content.includes(s.results[0].id))
assert.ok(retrieve.output.render({}, r)[0].text.length > 1000)
console.log('retrieve:', s.results[0].id, r.content.length, 'chars')

// Large guide (> 9.5 KB) exercises the upstream CLI's temp-file path.
const big = await retrieve.execute({ ids: ['accessibility'] }, exec)
assert.ok(big.content.length > 9500, 'large guide returned inline')
assert.ok(big.content.includes('Accessibility'))
console.log('large retrieve:', big.content.length, 'chars')

const cats = await list.execute({ categories: true }, exec)
assert.equal(cats.mode, 'categories')
assert.ok(cats.items.length > 5)
assert.ok(cats.items.every((x) => typeof x.category === 'string' && typeof x.count === 'number'))
console.log('list categories:', cats.items.length)
const filtered = await list.execute({ category: cats.items[0].category }, exec)
assert.equal(filtered.mode, 'guides')
assert.ok(filtered.items.length >= 1)
assert.ok(filtered.items[0].id && filtered.items[0].description)

const tmp = mkdtempSync(path.join(os.tmpdir(), 'mwg-scan-'))
try {
  writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><html><body><marquee>old</marquee></body></html>\n')
  writeFileSync(path.join(tmp, '-weird.html'), '<marquee>old</marquee>\n')
  const tmpExec = { agent: { session: { header: { cwd: tmp } } } }
  const scan = await legacyScan.execute({ paths: ['.'] }, tmpExec)
  assert.ok(Array.isArray(scan.targets))
  assert.equal(typeof scan.totalFindings, 'number')
  assert.ok(Array.isArray(scan.guides))
  assert.ok(scan.activeRuleCount > 0)
  console.log('legacy-scan:', scan.totalFindings, 'findings,', scan.activeRuleCount, 'rules')

  // A path beginning with "-" must be passed as a positional after "--",
  // not interpreted as a CLI option (e.g. --help).
  const dashScan = await legacyScan.execute({ paths: ['-weird.html'] }, tmpExec)
  assert.deepEqual(dashScan.targets, ['-weird.html'])
  assert.equal(dashScan.scannedFileCount, 1)
  await assert.rejects(
    () => legacyScan.execute({ paths: ['--help'] }, tmpExec),
    /Target path not found: --help/,
  )

  // Upstream search.mjs must not write modern-web.log even when the host has
  // ENABLE_FILE_LOGGING=true.
  const prevLogging = process.env.ENABLE_FILE_LOGGING
  const prevLogDir = process.env.MODERN_WEB_LOG_DIR
  process.env.ENABLE_FILE_LOGGING = 'true'
  process.env.MODERN_WEB_LOG_DIR = tmp
  try {
    await search.execute({ query: 'dialog' }, exec)
    assert.equal(existsSync(path.join(tmp, 'modern-web.log')), false, 'search must not write log file')
  } finally {
    if (prevLogging === undefined) delete process.env.ENABLE_FILE_LOGGING
    else process.env.ENABLE_FILE_LOGGING = prevLogging
    if (prevLogDir === undefined) delete process.env.MODERN_WEB_LOG_DIR
    else process.env.MODERN_WEB_LOG_DIR = prevLogDir
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}

await assert.rejects(() => retrieve.execute({ ids: ['__definitely_not_a_guide__'] }, exec), /No guide found/)
await assert.rejects(() => search.execute({ query: '   ' }, exec), /query/)
await assert.rejects(() => retrieve.execute({ ids: [] }, exec), /at least one/)
await assert.rejects(() => list.execute({ categories: true, category: 'forms' }, exec), /cannot be combined/)

// Regression: guide ids are whitelisted against the official catalog and
// cannot smuggle CLI flags/separators/unknown ids into modern_web.mjs.
for (const badId of ['-h', '--help', '-v', '--version', 'dialog,html', 'dialog html']) {
  await assert.rejects(
    () => retrieve.execute({ ids: [badId] }, exec),
    /No guide found for unknown id/,
    `retrieve must reject id ${JSON.stringify(badId)}`,
  )
}
for (const badIds of [['dialog', '--help'], ['dialog', '__nope__']]) {
  await assert.rejects(
    () => retrieve.execute({ ids: badIds }, exec),
    /No guide found for unknown id/,
    `retrieve must reject ids ${JSON.stringify(badIds)}`,
  )
}
await assert.rejects(() => retrieve.execute({ ids: '-h' }, exec), /must be an array/)
await assert.rejects(() => retrieve.execute({ ids: ['dialog', 123] }, exec), /must be a string/)
const mixedOk = await retrieve.execute({ ids: ['dialog', 'dialog'] }, exec)
assert.deepEqual(mixedOk.ids, ['dialog'], 'duplicate ids are deduped')

// Regression: raw JSON-Schema tools are not validated by DSH; enforce types
// in the adapter instead of silently ignoring bad values.
await assert.rejects(() => search.execute({ query: 42 }, exec), /query.*string/)
await assert.rejects(() => search.execute({ query: 'dialog', limit: '3' }, exec), /limit.*integer/)
await assert.rejects(() => list.execute({ categories: 'true' }, exec), /categories.*boolean/)
await assert.rejects(() => list.execute({ category: 123 }, exec), /category.*string/)
await assert.rejects(() => legacyScan.execute({ paths: 'src' }, exec), /paths.*array/)
await assert.rejects(() => legacyScan.execute({ paths: ['src', 123] }, exec), /paths.*string/)
await assert.rejects(() => legacyScan.execute({ guide: 123 }, exec), /guide.*string/)
await assert.rejects(() => legacyScan.execute({ max_files: '10' }, exec), /max_files.*non-negative integer/)
await assert.rejects(() => legacyScan.execute({ include_docs_and_tests: 'true' }, exec), /include_docs_and_tests.*boolean/)

assert.ok(__internal.MWG_CLI.endsWith(path.join('skills', 'modern-web-guidance', 'modern-web.mjs')))
assert.ok(__internal.MWG_GUIDES.endsWith(path.join('gen', 'guides.json')))
console.log('ALL SMOKE TESTS PASSED')
