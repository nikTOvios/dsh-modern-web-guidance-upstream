/**
 * dsh-modern-web-guidance-upstream — DSH adapter for GoogleChrome's Modern Web Guidance.
 *
 * The official `modern-web-guidance` npm package (v1.0.4, Apache-2.0) is kept
 * verbatim under ./upstream/modern-web-guidance. This file is the thin DSH
 * adapter:
 *   - tools  modern_web_search / modern_web_retrieve / modern_web_list /
 *            modern_web_legacy_scan (all offline, telemetry disabled);
 *   - skills modern-web-guidance (DSH-mapped instructions) and
 *            chrome-extensions (official instructions).
 *
 * Zero npm dependencies. Search imports the official search module directly;
 * retrieve/list/legacy-scan spawn the official CLI with this process's Node
 * runtime (ELECTRON_RUN_AS_NODE=1 when hosted inside DSH Desktop).
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const PLUGIN_ROOT = path.dirname(fileURLToPath(import.meta.url))
const UPSTREAM_ROOT = path.join(PLUGIN_ROOT, 'upstream', 'modern-web-guidance')
const SKILLS_ROOT = path.join(UPSTREAM_ROOT, 'skills')
const MWG_DIR = path.join(SKILLS_ROOT, 'modern-web-guidance')
const MWG_CLI = path.join(MWG_DIR, 'modern-web.mjs')
const MWG_SEARCH = path.join(MWG_DIR, 'search.mjs')
const MWG_GUIDES = path.join(MWG_DIR, 'gen', 'guides.json')
const CHROME_EXT_DIR = path.join(SKILLS_ROOT, 'chrome-extensions')
const CHROME_EXT_SKILL = path.join(CHROME_EXT_DIR, 'SKILL.md')
const ADAPTED_MWG_SKILL = path.join(PLUGIN_ROOT, 'skills', 'modern-web-guidance', 'SKILL.md')

export const name = 'modern-web-guidance-upstream'
export const version = '0.1.0'

function text(value) {
  return [{ type: 'text', text: String(value) }]
}

function abortError() {
  const err = new Error('modern-web-guidance: operation aborted')
  err.name = 'AbortError'
  return err
}

function sessionCwd(exec) {
  const cwd = exec?.agent?.session?.header?.cwd
  return typeof cwd === 'string' && cwd ? cwd : process.cwd()
}

function parseFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw)
  const frontmatter = match ? match[1] : ''
  const content = raw.slice(match ? match[0].length : 0).trimStart()
  let description = ''
  const lines = frontmatter.split(/\r?\n/)
  const at = lines.findIndex((line) => /^description:\s*/.test(line))
  if (at >= 0) {
    const inline = lines[at].replace(/^description:\s*/, '').trim()
    if (/^[>|][+-]?$/.test(inline)) {
      const block = []
      for (let i = at + 1; i < lines.length; i++) {
        if (/^\s+/.test(lines[i])) block.push(lines[i].replace(/^\s{2}/, ''))
        else break
      }
      description = (inline.startsWith('>') ? block.join(' ') : block.join('\n'))
        .replace(/\s+/g, ' ')
        .trim()
    } else {
      description = inline.replace(/^['"]|['"]$/g, '').trim()
    }
  }
  return { description, content }
}

function readSkillRegistration(file, { whenToUse, resourceBase, fallbackDescription } = {}) {
  const raw = readFileSync(file, 'utf8')
  const parsed = parseFrontmatter(raw)
  const description = parsed.description || fallbackDescription
  if (!description) throw new Error(`modern-web-guidance: no description in ${file}`)
  const registration = {
    name: path.basename(path.dirname(file)) === 'modern-web-guidance' ? 'modern-web-guidance' : 'chrome-extensions',
    description,
    content: parsed.content,
    source: 'bundled',
    path: file,
    resourceBase: resourceBase || { kind: 'directory', path: path.dirname(file) },
    invocation: { modelInvocable: true, userInvocable: true },
  }
  if (whenToUse) registration.whenToUse = whenToUse
  return registration
}

let searchModulePromise = null
function loadSearchModule() {
  if (!searchModulePromise) {
    searchModulePromise = import(pathToFileURL(MWG_SEARCH).href)
  }
  return searchModulePromise
}

function upstreamEnv() {
  return {
    ...process.env,
    // Upstream CLI honours both; keep it fully local and silent.
    DISABLE_TELEMETRY: '1',
    ENABLE_FILE_LOGGING: 'false',
    // DSH Desktop's process.execPath is the Electron executable. This makes
    // spawning it behave as the Node runtime that runs the upstream .mjs CLI.
    ELECTRON_RUN_AS_NODE: '1',
  }
}

function runUpstreamCli(args, { cwd = PLUGIN_ROOT, signal } = {}) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve({ code: -1, stdout: '', stderr: '', aborted: true })
      return
    }
    let child
    try {
      // Keep --telemetry=false before any user paths so a `--` terminator in
      // args still lets the upstream CLI recognize it as a CLI flag.
      child = spawn(process.execPath, [MWG_CLI, '--telemetry=false', ...args], {
        cwd,
        env: upstreamEnv(),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      resolve({ code: -1, stdout: '', stderr: String(error?.message ?? error), aborted: false })
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    const onAbort = () => {
      try { child.kill() } catch {}
    }
    const finish = (value) => {
      if (settled) return
      settled = true
      if (signal) {
        try { signal.removeEventListener?.('abort', onAbort) } catch {}
      }
      resolve({ ...value, aborted: Boolean(signal?.aborted) })
    }
    if (signal) signal.addEventListener?.('abort', onAbort, { once: true })
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('error', (error) => finish({ code: -1, stdout, stderr: `${stderr}\nspawn error: ${error?.message ?? error}` }))
    child.on('close', (code) => finish({ code: code ?? -1, stdout, stderr }))
  })
}

function cleanStderr(stderr) {
  return String(stderr || '').trim()
}

function readSavedOutput(stdout) {
  const match = /saved to (.+?) to prevent CLI stdout truncation\./.exec(stdout)
  if (!match) return null
  const file = match[1].trim()
  if (!existsSync(file)) return null
  try {
    const content = readFileSync(file, 'utf8').replace(/^\n+/, '').trimEnd()
    try { unlinkSync(file) } catch {}
    return content
  } catch {
    return null
  }
}

let guideIdsCache = null
function getGuideIds() {
  if (!guideIdsCache) {
    const raw = JSON.parse(readFileSync(MWG_GUIDES, 'utf8'))
    if (!Array.isArray(raw)) throw new Error(`modern-web-guidance: invalid guide catalog at ${MWG_GUIDES}`)
    guideIdsCache = new Set(
      raw.map((entry) => entry?.id).filter((id) => typeof id === 'string' && id.length > 0),
    )
  }
  return guideIdsCache
}

function validateIdList(ids, validIds = getGuideIds()) {
  if (!Array.isArray(ids)) throw new Error('modern_web_retrieve: "ids" must be an array of guide IDs')
  const clean = []
  for (const value of ids) {
    if (typeof value !== 'string') throw new Error('modern_web_retrieve: each guide id must be a string')
    const id = value.trim()
    if (!id) continue
    if (!clean.includes(id)) clean.push(id)
  }
  if (clean.length === 0) throw new Error('modern_web_retrieve: ids must contain at least one guide ID (get IDs from modern_web_search)')
  if (clean.length > 10) throw new Error('modern_web_retrieve: ids supports at most 10 guide IDs per call')
  const unknown = clean.filter((id) => !validIds.has(id))
  if (unknown.length > 0) {
    throw new Error(
      `modern_web_retrieve: No guide found for unknown id(s): ${unknown.map((id) => JSON.stringify(id)).join(', ')}. `
      + 'Use modern_web_search or modern_web_list to get valid guide IDs.',
    )
  }
  return clean
}

function makeSearchTool() {
  return {
    name: 'modern_web_search',
    description:
      'Search Google Modern Web Guidance use-case guides by topic (English 2–5 word action-oriented query, e.g. "light dismiss dialog", "responsive data table"). '
      + 'Runs the official upstream search locally with telemetry disabled; returns guide ids and descriptions for modern_web_retrieve.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Focused English query for one web platform capability or UI pattern (2–5 words; no framework/app names).',
        },
        limit: {
          type: 'integer',
          description: 'Maximum number of results (1–20). Default: 10.',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => {
        const lines = [`Modern Web Guidance search: "${value.query}" — ${value.count} result(s)`]
        for (const item of value.results || []) {
          const extra = []
          if (item.category) extra.push(`category: ${item.category}`)
          if (typeof item.similarity === 'number') extra.push(`similarity: ${item.similarity}`)
          if (item.featuresUsed?.length) extra.push(`features: ${item.featuresUsed.join(', ')}`)
          lines.push(`- ${item.id}${extra.length ? ` (${extra.join('; ')})` : ''}: ${item.description}`)
        }
        if (value.count === 0) {
          lines.push('No matching guide. Try rephrasing once with concrete HTML/CSS/UI nouns, or use modern_web_list with categories: true.')
        }
        if (value.notice) lines.push(`Note: ${value.notice}`)
        lines.push('Next: call modern_web_retrieve with the chosen id(s).')
        return text(lines.join('\n'))
      },
    },
    async execute(args, exec) {
      if (args?.query !== undefined && typeof args.query !== 'string') {
        throw new Error('modern_web_search: "query" must be a non-empty string')
      }
      const query = typeof args?.query === 'string' ? args.query.trim() : ''
      if (!query) throw new Error('modern_web_search: "query" is required')
      if (args?.limit !== undefined && !Number.isInteger(args.limit)) {
        throw new Error('modern_web_search: "limit" must be an integer between 1 and 20')
      }
      const limit = args?.limit !== undefined ? Math.max(1, Math.min(20, args.limit)) : 10
      if (exec?.signal?.aborted) throw abortError()
      const { searchUseCases } = await loadSearchModule()
      // Upstream search.mjs writes modern-web.log only when this env var is
      // exactly "true"; force it off for the duration of this call.
      const previousLogging = process.env.ENABLE_FILE_LOGGING
      process.env.ENABLE_FILE_LOGGING = 'false'
      let raw
      try {
        raw = await searchUseCases(query, limit)
      } finally {
        if (previousLogging === undefined) delete process.env.ENABLE_FILE_LOGGING
        else process.env.ENABLE_FILE_LOGGING = previousLogging
      }
      const results = raw.map((r) => ({
        id: r.id,
        description: r.description,
        category: r.category,
        similarity: r.similarity,
        tokenCount: r.tokenCount,
        ...(r.featuresUsed?.length ? { featuresUsed: r.featuresUsed } : {}),
      }))
      const value = { query, limit, count: results.length, results }
      if (/[\p{L}&&\P{ASCII}]/v.test(query) && results.length === 0) {
        value.notice = 'Search queries must be in English (e.g. search "light dismiss dialog").'
      }
      return value
    },
  }
}

function makeRetrieveTool() {
  return {
    name: 'modern_web_retrieve',
    description:
      'Load the full Google Modern Web Guidance guide(s) for one or more guide IDs returned by modern_web_search (up to 10 IDs). '
      + 'Runs the official upstream CLI locally with telemetry disabled and returns the complete guide text inline, even for guides over 9.5 KB.',
    parameters: {
      type: 'object',
      properties: {
        ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'Guide id(s), e.g. ["dialog"] or ["html", "accessibility"]. Get ids from modern_web_search.',
        },
      },
      required: ['ids'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => {
        const parts = [value.content || '']
        if (value.errors) parts.push(`\nErrors:\n${value.errors}`)
        return text(parts.join('\n').trim())
      },
    },
    async execute(args, exec) {
      const ids = validateIdList(args?.ids)
      if (exec?.signal?.aborted) throw abortError()
      const res = await runUpstreamCli(['retrieve', '--', ids.join(',')], {
        cwd: sessionCwd(exec),
        signal: exec?.signal,
      })
      if (res.aborted) throw abortError()
      const saved = readSavedOutput(res.stdout)
      const content = saved ?? res.stdout.trim()
      const errors = cleanStderr(res.stderr)
      if (res.code !== 0 && !content) {
        throw new Error(errors || `modern-web-guidance retrieve failed (exit ${res.code})`)
      }
      const value = { ids, content }
      if (errors) value.errors = errors
      return value
    },
  }
}

function makeListTool() {
  return {
    name: 'modern_web_list',
    description:
      'Browse the Google Modern Web Guidance catalog: list category slugs with guide counts, or list guide ids/descriptions filtered by category. '
      + 'Runs the official upstream CLI locally with telemetry disabled.',
    parameters: {
      type: 'object',
      properties: {
        categories: {
          type: 'boolean',
          description: 'When true, return category slugs with guide counts instead of guides.',
        },
        category: {
          type: 'string',
          description: 'Filter guides by one or more category slugs (comma-separated, e.g. "forms,accessibility"). Cannot combine with categories: true.',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => {
        const lines = [value.mode === 'categories' ? 'Modern Web Guidance categories:' : 'Modern Web Guidance guides:']
        for (const item of value.items || []) {
          lines.push(value.mode === 'categories' ? `- ${item.category}: ${item.count}` : `- ${item.id}: ${item.description}`)
        }
        return text(lines.join('\n'))
      },
    },
    async execute(args, exec) {
      if (args?.categories !== undefined && typeof args.categories !== 'boolean') {
        throw new Error('modern_web_list: "categories" must be a boolean')
      }
      if (args?.category !== undefined && typeof args.category !== 'string') {
        throw new Error('modern_web_list: "category" must be a string')
      }
      const wantCategories = args?.categories === true
      const category = typeof args?.category === 'string' ? args.category.trim() : ''
      if (wantCategories && category) {
        throw new Error('modern_web_list: "categories" and "category" cannot be combined')
      }
      const cliArgs = ['list']
      if (wantCategories) cliArgs.push('--categories')
      if (category) cliArgs.push('--category', category)
      if (exec?.signal?.aborted) throw abortError()
      const res = await runUpstreamCli(cliArgs, { cwd: sessionCwd(exec), signal: exec?.signal })
      if (res.aborted) throw abortError()
      if (res.code !== 0) throw new Error(cleanStderr(res.stderr) || `modern-web-guidance list failed (exit ${res.code})`)
      let items
      try {
        items = JSON.parse(res.stdout.trim() || '[]')
      } catch {
        throw new Error(`modern-web-guidance list returned invalid JSON: ${res.stdout.slice(0, 300)}`)
      }
      if (!Array.isArray(items)) throw new Error('modern-web-guidance list returned an unexpected payload')
      return { mode: wantCategories ? 'categories' : 'guides', ...(category ? { category } : {}), items }
    },
  }
}

function makeLegacyScanTool() {
  return {
    name: 'modern_web_legacy_scan',
    description:
      'Run the official Modern Web Guidance legacy-scan on project files to find deterministic legacy web-platform patterns '
      + '(about 20% of the guide corpus has rules). Runs locally with telemetry disabled and returns structured JSON findings.',
    parameters: {
      type: 'object',
      properties: {
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'File or directory paths to scan, relative to the session working directory (default: ["."]).',
        },
        guide: {
          type: 'string',
          description: 'Optional guide id to limit the scan to that guide\'s rules.',
        },
        max_files: {
          type: 'integer',
          description: 'Maximum files to scan (0 means unlimited). Optional.',
        },
        include_docs_and_tests: {
          type: 'boolean',
          description: 'Include docs and test files (skipped by default).',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(JSON.stringify(value, null, 2)),
    },
    async execute(args, exec) {
      if (args?.paths !== undefined && !Array.isArray(args.paths)) {
        throw new Error('modern_web_legacy_scan: "paths" must be an array of strings')
      }
      let paths
      if (args?.paths === undefined || args.paths.length === 0) {
        paths = ['.']
      } else {
        paths = []
        for (const value of args.paths) {
          if (typeof value !== 'string') {
            throw new Error('modern_web_legacy_scan: each item in "paths" must be a string')
          }
          if (value.trim()) paths.push(value.trim())
        }
        if (paths.length === 0) {
          throw new Error('modern_web_legacy_scan: "paths" must contain at least one non-empty path')
        }
      }
      if (args?.guide !== undefined && typeof args.guide !== 'string') {
        throw new Error('modern_web_legacy_scan: "guide" must be a string')
      }
      if (args?.max_files !== undefined && (!Number.isInteger(args.max_files) || args.max_files < 0)) {
        throw new Error('modern_web_legacy_scan: "max_files" must be a non-negative integer')
      }
      if (args?.include_docs_and_tests !== undefined && typeof args.include_docs_and_tests !== 'boolean') {
        throw new Error('modern_web_legacy_scan: "include_docs_and_tests" must be a boolean')
      }
      const cliArgs = ['legacy-scan']
      if (typeof args?.guide === 'string' && args.guide.trim()) cliArgs.push('--guide', args.guide.trim())
      if (args?.max_files !== undefined) cliArgs.push('--max-files', String(args.max_files))
      if (args?.include_docs_and_tests === true) cliArgs.push('--include-docs-and-tests')
      // Options must precede `--`; paths after it may safely begin with `-`.
      cliArgs.push('--json', '--', ...paths)
      if (exec?.signal?.aborted) throw abortError()
      const res = await runUpstreamCli(cliArgs, { cwd: sessionCwd(exec), signal: exec?.signal })
      if (res.aborted) throw abortError()
      if (res.code !== 0) {
        const detail = cleanStderr(res.stderr) || res.stdout.trim() || `exit ${res.code}`
        throw new Error(detail)
      }
      let data
      try {
        data = JSON.parse(res.stdout.trim())
      } catch {
        throw new Error(`modern-web-guidance legacy-scan returned invalid JSON: ${res.stdout.slice(0, 300)}`)
      }
      return data
    },
  }
}

export function makeTools() {
  return [makeSearchTool(), makeRetrieveTool(), makeListTool(), makeLegacyScanTool()]
}

export function makeSkills() {
  return [
    readSkillRegistration(ADAPTED_MWG_SKILL, {
      whenToUse: 'Any web UI, CSS layout/animation, or client-side JS task: search the bundled catalog first, retrieve the matching guide, then implement.',
      resourceBase: { kind: 'directory', path: MWG_DIR },
      fallbackDescription: 'Google Chrome Modern Web Guidance for modern HTML/CSS/client-side JS best practices.',
    }),
    readSkillRegistration(CHROME_EXT_SKILL, {
      whenToUse: 'Building, reviewing, debugging, or publishing a Chrome extension (Manifest V3).',
      resourceBase: { kind: 'directory', path: CHROME_EXT_DIR },
      fallbackDescription: 'Chrome Extensions Manifest V3 engineering guidance from Google Chrome.',
    }),
  ]
}

export function apply(ctx) {
  ctx.inject(['tools'], (tctx) => {
    for (const tool of makeTools()) tctx.tools.register(tool)
  })
  ctx.inject(['skills'], (sctx) => {
    for (const skill of makeSkills()) sctx.skills.register(skill)
  })
}

/** Exposed for offline self-checks only; not part of the DSH plugin surface. */
export const __internal = {
  parseFrontmatter,
  validateIdList,
  readSavedOutput,
  makeSearchTool,
  makeRetrieveTool,
  makeListTool,
  makeLegacyScanTool,
  MWG_CLI,
  MWG_SEARCH,
  MWG_GUIDES,
  getGuideIds,
  ADAPTED_MWG_SKILL,
  CHROME_EXT_SKILL,
}
