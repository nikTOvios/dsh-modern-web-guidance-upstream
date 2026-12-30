// Offline smoke tests for the DSH adapter. Run: node test/smoke.mjs
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { apply, makeTools, __internal } from '../index.js'

const tools = []
const skills = []
const commands = []
const routes = []
const fakeCtx = {
  inject(services, callback) {
    const child = {
      tools: { register: (tool) => tools.push(tool) },
      skills: { register: (skill) => skills.push(skill) },
      commands: { register: (command) => { commands.push(command); return () => {} } },
      connection: { fetch: { register: (route) => { routes.push(route); return () => {} } } },
      effect(fn) { return fn() },
    }
    callback(child)
    assert.ok(Array.isArray(services) && services.length === 1)
  },
}
apply(fakeCtx)
assert.equal(tools.length, 5)
assert.equal(skills.length, 2)
assert.deepEqual(tools.map((t) => t.name), [
  'modern_web_search',
  'modern_web_retrieve',
  'modern_web_list',
  'modern_web_legacy_scan',
  'modern_web_config',
])
assert.deepEqual(commands.map((c) => c.name), ['modern-web'])
assert.deepEqual(routes.map((r) => [r.path, r.methods]), [
  ['/api/modern-web-guidance/state', ['GET']],
  ['/api/modern-web-guidance/config', ['POST']],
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

const [search, retrieve, list, legacyScan, configTool] = tools
const modernWebCommand = commands[0]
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

// Relaxed retrieve cap: up to 20 IDs per call, 21 rejected.
const allIds = Array.from(__internal.getGuideIds())
const eleven = await retrieve.execute({ ids: allIds.slice(0, 11) }, exec)
assert.equal(eleven.ids.length, 11)
assert.ok(eleven.content.length > 1000)
await assert.rejects(() => retrieve.execute({ ids: allIds.slice(0, 21) }, exec), /at most 20 guide IDs/)
console.log('retrieve 11 ids:', eleven.content.length, 'chars')

// Native config status + .mwgrc mirroring upstream semantics.
const cfgTmp = mkdtempSync(path.join(os.tmpdir(), 'mwg-config-'))
try {
  const proj = path.join(cfgTmp, 'project')
  mkdirSync(path.join(proj, '.git'), { recursive: true })
  const cfgExec = { agent: { session: { header: { cwd: proj } } } }

  const status0 = await configTool.execute({ action: 'status' }, cfgExec)
  assert.equal(status0.ok, true)
  assert.equal(status0.plugin.version, '0.2.1')
  assert.equal(status0.upstream.version, '1.0.4')
  assert.ok(status0.upstream.guideCount > 200)
  assert.ok(status0.upstream.categoryCount > 5)
  assert.equal(status0.project.dir, proj)
  assert.equal(status0.project.configPath, path.join(proj, '.mwgrc'))
  assert.equal(status0.project.configExists, false)
  assert.equal(status0.effective.baseline, 'widely')
  assert.equal(status0.effective.allowOriginTrials, 'unset')
  assert.equal(status0.effective.allowVolatileFeatures, 'unset')
  const statusText = configTool.output.render({}, status0)[0].text
  assert.ok(statusText.includes('Modern Web Guidance 0.2.1'))
  assert.ok(statusText.includes('set-allow-origin-trials') || statusText.includes('/modern-web allow-origin-trials confirm'))

  // Existing unknown keys must survive a Baseline write.
  writeFileSync(path.join(proj, '.mwgrc'), JSON.stringify({ customKey: true }) + '\n')
  const baselineRes = await configTool.execute({ action: 'set-baseline', baseline: 'Baseline 2024' }, cfgExec)
  assert.equal(baselineRes.applied.value, '2024')
  assert.equal(baselineRes.effective.baseline, '2024')
  assert.equal(baselineRes.project.configExists, true)
  let saved = JSON.parse(readFileSync(path.join(proj, '.mwgrc'), 'utf8'))
  assert.deepEqual(saved, { customKey: true, baseline: '2024' })
  await assert.rejects(() => configTool.execute({ action: 'set-baseline', baseline: 'nonsense' }, cfgExec), /Invalid baseline target/)
  await assert.rejects(() => configTool.execute({ action: 'set-baseline' }, cfgExec), /baseline.*required/)
  await assert.rejects(() => configTool.execute({ action: 'allow-origin-trials' }, cfgExec), /human-only/)
  await assert.rejects(() => configTool.execute({ action: 'status', dir: 123 }, cfgExec), /"dir" must be a string/)
  await assert.rejects(() => configTool.execute({ action: 'status', dir: path.join(proj, 'missing') }, cfgExec), /not found/)

  const clearRes = await configTool.execute({ action: 'clear-baseline' }, cfgExec)
  assert.equal(clearRes.effective.baseline, 'widely')
  assert.equal(clearRes.effective.baselineConfigured, false)
  saved = JSON.parse(readFileSync(path.join(proj, '.mwgrc'), 'utf8'))
  assert.deepEqual(saved, { customKey: true })

  // Slash command: human-only confirmation enforced.
  const cmdStatus = await modernWebCommand.handler({ rawInput: 'status', agent: cfgExec.agent })
  assert.equal(cmdStatus.kind, 'success')
  assert.ok(cmdStatus.text.includes('Modern Web Guidance 插件 v0.2.1'))
  const noConfirm = await modernWebCommand.handler({ rawInput: 'allow-origin-trials', agent: cfgExec.agent })
  assert.equal(noConfirm.kind, 'error')
  assert.ok(noConfirm.text.includes('/modern-web allow-origin-trials confirm'))
  saved = JSON.parse(readFileSync(path.join(proj, '.mwgrc'), 'utf8'))
  assert.equal('allowOriginTrials' in saved, false)
  const confirmed = await modernWebCommand.handler({ rawInput: 'allow-origin-trials confirm', agent: cfgExec.agent })
  assert.equal(confirmed.kind, 'success')
  saved = JSON.parse(readFileSync(path.join(proj, '.mwgrc'), 'utf8'))
  assert.equal(saved.allowOriginTrials, true)
  const disabled = await modernWebCommand.handler({ rawInput: 'disable-origin-trials confirm', agent: cfgExec.agent })
  assert.equal(disabled.kind, 'success')
  saved = JSON.parse(readFileSync(path.join(proj, '.mwgrc'), 'utf8'))
  assert.equal(saved.allowOriginTrials, false)
  const cmdBaseline = await modernWebCommand.handler({ rawInput: 'set-baseline newly', agent: cfgExec.agent })
  assert.equal(cmdBaseline.kind, 'success')
  saved = JSON.parse(readFileSync(path.join(proj, '.mwgrc'), 'utf8'))
  assert.equal(saved.baseline, 'newly')
  const cmdUnknown = await modernWebCommand.handler({ rawInput: 'wat', agent: cfgExec.agent })
  assert.equal(cmdUnknown.kind, 'error')
  assert.ok(cmdUnknown.text.includes('用法'))

  // HTTP routes consumed by the visual settings page.
  const stateRoute = routes.find((r) => r.path === '/api/modern-web-guidance/state')
  const configRoute = routes.find((r) => r.path === '/api/modern-web-guidance/config')
  const stateRes = await stateRoute.fetch(new Request(`http://local/api/modern-web-guidance/state?dir=${encodeURIComponent(proj)}`))
  assert.equal(stateRes.status, 200)
  const stateBody = await stateRes.json()
  assert.equal(stateBody.project.dir, proj)
  assert.equal(stateBody.config.baseline, 'newly')

  const noConfirmRes = await configRoute.fetch(new Request('http://local/api/modern-web-guidance/config', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ dir: proj, action: 'set-allow-volatile-features', value: true }),
  }))
  assert.equal(noConfirmRes.status, 400)
  assert.match((await noConfirmRes.json()).error, /Confirmation required/)
  const confirmRes = await configRoute.fetch(new Request('http://local/api/modern-web-guidance/config', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ dir: proj, action: 'set-allow-volatile-features', value: true, confirm: true }),
  }))
  assert.equal(confirmRes.status, 200)
  const confirmBody = await confirmRes.json()
  assert.equal(confirmBody.config.allowVolatileFeatures, true)
  assert.equal(confirmBody.effective.allowVolatileFeatures, 'enabled')
  const badJsonRes = await configRoute.fetch(new Request('http://local/api/modern-web-guidance/config', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad',
  }))
  assert.equal(badJsonRes.status, 400)

  // Malformed .mwgrc: status reports configError, writes return 409 and do not clobber.
  const badText = '{ not json\n'
  writeFileSync(path.join(proj, '.mwgrc'), badText)
  const badState = await stateRoute.fetch(new Request(`http://local/api/modern-web-guidance/state?dir=${encodeURIComponent(proj)}`))
  const badStateBody = await badState.json()
  assert.equal(badState.status, 200)
  assert.match(badStateBody.configError, /Invalid \.mwgrc/)
  assert.equal(badStateBody.config, null)
  const badWrite = await configRoute.fetch(new Request('http://local/api/modern-web-guidance/config', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ dir: proj, action: 'clear-baseline' }),
  }))
  assert.equal(badWrite.status, 409)
  assert.equal(readFileSync(path.join(proj, '.mwgrc'), 'utf8'), badText)

  // Upstream .mwgrc discovery: stop at nearest .mwgrc, else nearest .git, else home.
  const nested = path.join(proj, 'src', 'deep')
  mkdirSync(nested, { recursive: true })
  writeFileSync(path.join(proj, '.mwgrc'), JSON.stringify({ baseline: 'widely' }) + '\n')
  assert.equal(__internal.resolveMwgrcPath(nested, cfgTmp), path.join(proj, '.mwgrc'))
  assert.equal(__internal.normalizeBaselineTarget('baseline widely available'), 'widely')
  assert.equal(__internal.normalizeBaselineTarget('baseline newly available'), 'newly')
  assert.equal(__internal.normalizeBaselineTarget('limited availability'), 'limited')
  assert.equal(__internal.normalizeBaselineTarget('baseline 2023'), '2023')
  assert.equal(__internal.normalizeBaselineTarget('bogus'), undefined)
} finally {
  rmSync(cfgTmp, { recursive: true, force: true })
}

// Client bundle loads through DSH's lazy-CJS module loader contract and
// registers the visual settings page.
const clientSource = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
let loadedModule = null
new Function('window', clientSource)({
  __ModuleLoader__: {
    load(mod) { loadedModule = mod },
  },
})
assert.equal(loadedModule.id, 'dsh-modern-web-guidance-upstream')
const fakeReact = { createElement: () => null, useState: () => [], useEffect: () => {}, useRef: () => ({}), useCallback: (fn) => fn }
const clientExports = loadedModule.factory((name) => {
  if (name === 'react') return fakeReact
  if (name === '@deepseek-ai/dsh-client-ui-primitives/client') return { Button: () => null, Modal: () => null, Switch: () => null }
  throw new Error(`unexpected require: ${name}`)
})
assert.deepEqual(clientExports.inject, ['slots', 'locale'])
const clientSlots = []
const clientCtx = {
  locale: { register: () => () => {}, bind: () => (key) => key },
  slots: {
    inject: (_name, fn) => fn(),
    register: (options, component) => { clientSlots.push({ options, component }); return () => {} },
  },
  effect(fn) { return fn() },
  inject() {},
}
clientExports.apply(clientCtx)
assert.equal(clientSlots.length, 1)
assert.equal(clientSlots[0].options.name, 'settings.section')
assert.equal(clientSlots[0].options.id, 'modern-web-guidance')
assert.equal(typeof clientSlots[0].component, 'function')
assert.equal(typeof clientSlots[0].options.inject().hooks.workspaceSnapshot.getSnapshot, 'function')
console.log('client bundle registered settings.section:', clientSlots[0].options.id)
// Simplified visual page copy: plain-language range cards, collapsed advanced sections.
assert.ok(clientSource.includes("modeWidely: '稳妥（推荐）'"))
assert.ok(clientSource.includes("gatesTitle: '高级选项：允许使用实验性新功能'"))
assert.ok(clientSource.includes("advancedTitle: '高级信息（一般不用看）'"))
assert.equal(clientSource.includes("baselineTitle: 'Baseline 目标'"), false)
console.log('client simplified UI copy verified')

console.log('ALL SMOKE TESTS PASSED')
