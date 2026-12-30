window.__ModuleLoader__.load({
  id: `dsh-modern-web-guidance-upstream`,
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    const React = require('react')
    const { Button, Modal, Switch } = require('@deepseek-ai/dsh-client-ui-primitives/client')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'modern-web-guidance'
    const API_BASE = 'api/modern-web-guidance'

    const zh = {
      nav: 'Modern Web Guidance',
      title: 'Modern Web Guidance',
      subtitle: 'Google Chrome 官方离线 Web 指南，已接入 DeepSeek Harness。',
      loading: '加载中…',
      retry: '重试',
      refresh: '重新读取',
      projectTitle: '项目',
      projectHint: '配置写入该项目的 .mwgrc（官方约定，与 Google CLI 通用）。',
      projectDefault: '默认目录（DSH 进程目录）',
      projectCustom: '自定义目录…',
      projectPathPlaceholder: '输入项目目录绝对路径，例如 D:\\project 或 /home/me/project',
      load: '加载',
      currentProject: '当前项目',
      configPath: '.mwgrc 路径',
      configExists: '已存在',
      configMissing: '尚未创建，保存后生成',
      statsGuides: '指南',
      statsCategories: '分类',
      statsUpstream: '上游版本',
      statsPlugin: '插件版本',
      baselineTitle: 'Baseline 目标',
      baselineHint: '控制指南里哪些 Web 特性可以直接使用、无需兼容回退。默认 widely（广泛可用）。',
      baselineWidely: 'widely — 广泛可用（默认）',
      baselineNewly: 'newly — 新近可用',
      baselineLimited: 'limited — 有限可用',
      baselineYear: '指定年份（如 2024）',
      baselineYearPlaceholder: '四位年份，例如 2024',
      baselineApply: '保存 Baseline',
      baselineInvalidYear: '请输入四位年份，例如 2024',
      baselineSaved: '已更新项目 .mwgrc 的 Baseline 目标。',
      gatesTitle: '实验与易变特性（opt-in 门控）',
      gatesHint: 'Google 要求这两类开关默认关闭，只能由开发者本人在可视化界面确认后开启；AI 工具不能修改。',
      gateOriginTitle: 'Origin Trial 实验特性',
      gateOriginDesc: '允许使用处于浏览器 Origin Trial 阶段的实验性 Web 指南（allowOriginTrials）。',
      gateVolatileTitle: 'volatile 易变特性',
      gateVolatileDesc: '允许使用 API 仍可能变动的指南（allowVolatileFeatures）。',
      gateEnabled: '已开启',
      gateDisabled: '已显式禁用',
      gateUnset: '未设置（默认关闭）',
      gateToggleLabel: '允许该项目使用此类指南',
      gateTurnOn: '开启',
      gateTurnOff: '禁用',
      noticeGateEnabled: '已写入 .mwgrc：已开启该 opt-in 开关。',
      noticeGateDisabled: '已写入 .mwgrc：已显式禁用该 opt-in 开关。',
      confirmEnableTitle: '开启「{gate}」？',
      confirmDisableTitle: '禁用「{gate}」？',
      confirmEnableBody: '这会把 "{key}": true 写入 {path}。该特性仍可能变化或处于实验阶段，确认你了解风险并同意为这个项目开启。',
      confirmDisableBody: '这会把 "{key}": false 写入 {path}。项目将显式禁用对应指南，AI 不得绕过这项配置。',
      confirmCancel: '取消',
      confirmOk: '确认写入',
      rawConfigTitle: '查看原始 .mwgrc',
      rawConfigEmpty: '{}',
      footerNote: '配置只影响当前选择的项目。等价 CLI 命令：/modern-web status 或 /modern-web set-baseline <目标>。',
      errorTitle: '出错了',
      invalidConfig: '无法解析 .mwgrc，请先修复或删除该文件后再保存。',
      configErrorTitle: '.mwgrc 解析失败',
      loadingState: '正在读取项目配置…',
      noConfigYet: '该项目还没有 .mwgrc；调整上面的选项并保存后自动创建。',
    }

    const en = {
      nav: 'Modern Web Guidance',
      title: 'Modern Web Guidance',
      subtitle: 'Google Chrome’s offline modern web guides, integrated into DeepSeek Harness.',
      loading: 'Loading…',
      retry: 'Retry',
      refresh: 'Reload',
      projectTitle: 'Project',
      projectHint: 'Configuration is written to this project’s .mwgrc (the same file Google’s CLI reads).',
      projectDefault: 'Default directory (DSH process cwd)',
      projectCustom: 'Custom directory…',
      projectPathPlaceholder: 'Absolute project path, e.g. D:\\project or /home/me/project',
      load: 'Load',
      currentProject: 'Current project',
      configPath: '.mwgrc path',
      configExists: 'exists',
      configMissing: 'not created yet; it will be written on save',
      statsGuides: 'Guides',
      statsCategories: 'Categories',
      statsUpstream: 'Upstream',
      statsPlugin: 'Plugin',
      baselineTitle: 'Baseline target',
      baselineHint: 'Controls which web features the guides treat as safe without fallbacks. Default: widely.',
      baselineWidely: 'widely — Widely available (default)',
      baselineNewly: 'newly — Newly available',
      baselineLimited: 'limited — Limited availability',
      baselineYear: 'Specific year (e.g. 2024)',
      baselineYearPlaceholder: 'Four-digit year, e.g. 2024',
      baselineApply: 'Save Baseline',
      baselineInvalidYear: 'Enter a four-digit year, e.g. 2024',
      baselineSaved: 'Saved the project Baseline target to .mwgrc.',
      gatesTitle: 'Experimental & volatile features (opt-in gates)',
      gatesHint: 'Google requires these gates to stay off by default and be enabled only by the developer in person; AI tools cannot change them.',
      gateOriginTitle: 'Origin Trial features',
      gateOriginDesc: 'Allow guides for experimental web features that are still in browser Origin Trials (allowOriginTrials).',
      gateVolatileTitle: 'Volatile features',
      gateVolatileDesc: 'Allow guides whose APIs may still change (allowVolatileFeatures).',
      gateEnabled: 'Enabled',
      gateDisabled: 'Explicitly disabled',
      gateUnset: 'Not set (off by default)',
      gateToggleLabel: 'Allow these guides for this project',
      gateTurnOn: 'Enable',
      gateTurnOff: 'Disable',
      noticeGateEnabled: 'Wrote .mwgrc: opt-in gate enabled.',
      noticeGateDisabled: 'Wrote .mwgrc: opt-in gate explicitly disabled.',
      confirmEnableTitle: 'Enable “{gate}”?',
      confirmDisableTitle: 'Disable “{gate}”?',
      confirmEnableBody: 'This writes "{key}": true to {path}. These features are still experimental or may change; confirm you understand the risk and opt in for this project.',
      confirmDisableBody: 'This writes "{key}": false to {path}. The project explicitly disables these guides and AI must not bypass it.',
      confirmCancel: 'Cancel',
      confirmOk: 'Confirm and write',
      rawConfigTitle: 'Raw .mwgrc',
      rawConfigEmpty: '{}',
      footerNote: 'Configuration affects the selected project only. CLI equivalent: /modern-web status or /modern-web set-baseline <target>.',
      errorTitle: 'Error',
      invalidConfig: 'Cannot parse .mwgrc. Fix or remove the file before saving.',
      configErrorTitle: '.mwgrc parse error',
      loadingState: 'Loading project configuration…',
      noConfigYet: 'This project has no .mwgrc yet; change an option above and save to create it.',
    }

    const S = {
      page: {
        maxWidth: '820px',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        color: 'var(--dsw-alias-label-primary, inherit)',
        paddingBottom: '16px',
      },
      header: { display: 'flex', flexDirection: 'column', gap: '6px' },
      titleRow: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
      h1: { margin: 0, fontSize: '22px', fontWeight: 600, lineHeight: 1.3 },
      subtitle: { margin: 0, fontSize: '14px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.5 },
      card: {
        padding: '18px',
        borderRadius: 'var(--dsw-radius-xl, 14px)',
        border: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.24))',
        background: 'var(--dsw-alias-settings-card-fill, rgba(127,127,127,.06))',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      },
      cardTitle: { margin: 0, fontSize: '15px', fontWeight: 600, lineHeight: 1.4 },
      cardHint: { margin: 0, fontSize: '13px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.5 },
      row: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
      grow: { flex: '1 1 240px', minWidth: 0 },
      input: {
        boxSizing: 'border-box',
        width: '100%',
        height: '34px',
        padding: '0 10px',
        borderRadius: '8px',
        border: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.35))',
        background: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08))',
        color: 'inherit',
        fontSize: '13px',
        outline: 'none',
      },
      mono: { fontSize: '12px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', wordBreak: 'break-all' },
      statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px' },
      stat: {
        padding: '12px 14px',
        borderRadius: '10px',
        border: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.2))',
        background: 'var(--dsw-alias-bg-module-platform, rgba(127,127,127,.04))',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      },
      statLabel: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)' },
      statValue: { fontSize: '16px', fontWeight: 600, lineHeight: 1.3 },
      gateRow: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '12px 0',
        borderTop: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.2))',
      },
      gateInfo: { display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 },
      gateTitleRow: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
      gateTitle: { fontSize: '14px', fontWeight: 500 },
      gateDesc: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.5 },
      metaRow: { display: 'flex', flexDirection: 'column', gap: '4px' },
      metaLabel: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)' },
      banner: (tone) => ({
        padding: '10px 12px',
        borderRadius: '10px',
        fontSize: '13px',
        lineHeight: 1.5,
        border: '0.5px solid ' + (tone === 'error'
          ? 'var(--dsw-alias-state-error-primary, #dc2626)'
          : 'rgba(34,197,94,.45)'),
        background: tone === 'error' ? 'rgba(239,68,68,.10)' : 'rgba(34,197,94,.10)',
        color: tone === 'error'
          ? 'var(--dsw-alias-state-error-primary, #dc2626)'
          : 'var(--dsw-alias-state-success-primary, #15803d)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        justifyContent: 'space-between',
      }),
      badge: (tone) => {
        const map = {
          neutral: { bg: 'rgba(127,127,127,.12)', fg: 'var(--dsw-alias-label-secondary, #4b5563)' },
          green: { bg: 'rgba(34,197,94,.14)', fg: 'var(--dsw-alias-state-success-primary, #15803d)' },
          amber: { bg: 'rgba(245,158,11,.16)', fg: 'var(--dsw-alias-state-warning-primary, #b45309)' },
          red: { bg: 'rgba(239,68,68,.12)', fg: 'var(--dsw-alias-state-error-primary, #dc2626)' },
        }
        const c = map[tone] || map.neutral
        return {
          display: 'inline-flex',
          alignItems: 'center',
          height: '22px',
          padding: '0 9px',
          borderRadius: '999px',
          fontSize: '11px',
          fontWeight: 500,
          lineHeight: 1,
          whiteSpace: 'nowrap',
          background: c.bg,
          color: c.fg,
        }
      },
      pre: {
        margin: 0,
        padding: '12px',
        borderRadius: '10px',
        border: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.2))',
        background: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08))',
        fontSize: '12px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        overflowX: 'auto',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      },
      detailsSummary: { cursor: 'pointer', fontSize: '13px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', userSelect: 'none' },
      footer: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.6 },
    }

    function formatMessage(template, values) {
      return String(template).replace(/\{(\w+)\}/g, (_, key) => (key in values ? String(values[key]) : `{${key}}`))
    }

    function makeWorkspaceStore(ctx) {
      let snapshot = { phase: 'pending', items: [] }
      const listeners = new Set()
      const store = {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }
      const emit = () => {
        for (const listener of Array.from(listeners)) {
          try { listener() } catch {}
        }
      }
      ctx.inject(['workspaces'], (scope) => {
        const list = scope.workspaces && scope.workspaces.list
        if (!list) return
        const sync = () => {
          const next = list.getSnapshot()
          snapshot = next && typeof next === 'object' ? next : { phase: 'pending', items: [] }
          emit()
        }
        sync()
        scope.effect(() => {
          const off = list.subscribe(sync)
          return () => { try { off && off() } catch {} }
        }, 'modern-web-guidance: workspace subscription')
      })
      return store
    }

    async function requestJson(url, init) {
      const response = await fetch(url, init)
      let data = null
      try { data = await response.json() } catch {}
      if (!response.ok || !data || data.ok === false) {
        const message = data && typeof data.error === 'string' && data.error
          ? data.error
          : `HTTP ${response.status}`
        throw new Error(message)
      }
      return data
    }

    async function fetchState(dir) {
      const query = dir ? `?dir=${encodeURIComponent(dir)}` : ''
      return requestJson(`${API_BASE}/state${query}`, { headers: { accept: 'application/json' } })
    }

    async function postConfig(payload) {
      return requestJson(`${API_BASE}/config`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      })
    }

    function gateStateOf(status, key) {
      const value = status && status.config ? status.config[key] : undefined
      if (value === true) return 'enabled'
      if (value === false) return 'disabled'
      return 'unset'
    }

    function GateRow({ t, title, desc, state, disabled, onToggle }) {
      const badgeTone = state === 'enabled' ? 'amber' : state === 'disabled' ? 'neutral' : 'neutral'
      const badgeText = state === 'enabled' ? t('gateEnabled') : state === 'disabled' ? t('gateDisabled') : t('gateUnset')
      return h('div', { style: S.gateRow },
        h('div', { style: S.gateInfo },
          h('div', { style: S.gateTitleRow },
            h('span', { style: S.gateTitle }, title),
            h('span', { style: S.badge(badgeTone) }, badgeText),
          ),
          h('span', { style: S.gateDesc }, desc),
        ),
        h(Switch, {
          checked: state === 'enabled',
          onChange: (next) => onToggle(next),
          label: `${t('gateToggleLabel')}: ${title}`,
          disabled: Boolean(disabled),
          title: disabled ? t('loadingState') : undefined,
        }),
      )
    }

    function ModernWebSection(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const useWorkspaceSnapshot = typeof props.useWorkspaceSnapshot === 'function'
        ? props.useWorkspaceSnapshot
        : (selector) => selector({ phase: 'ready', items: [] })
      const workspaceSnapshot = useWorkspaceSnapshot((snapshot) => snapshot)

      const [dir, setDir] = useState('')
      const [customMode, setCustomMode] = useState(false)
      const [dirInput, setDirInput] = useState('')
      const [status, setStatus] = useState(null)
      const [loading, setLoading] = useState(false)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [baselineMode, setBaselineMode] = useState('widely')
      const [baselineYear, setBaselineYear] = useState('')
      const [pendingGate, setPendingGate] = useState(null)
      const pickedRef = useRef(false)

      const syncBaselineDraft = useCallback((data) => {
        const effective = data && data.effective ? data.effective : null
        const baseline = effective && typeof effective.baseline === 'string' ? effective.baseline : 'widely'
        if (/^\d{4}$/.test(baseline)) {
          setBaselineMode('year')
          setBaselineYear(baseline)
        } else {
          setBaselineMode(['widely', 'newly', 'limited'].includes(baseline) ? baseline : 'widely')
          setBaselineYear('')
        }
      }, [])

      const load = useCallback(async (targetDir) => {
        setLoading(true)
        setError('')
        try {
          const data = await fetchState(targetDir)
          setStatus(data)
          setDir(data.project.dir)
          if (!customMode) setDirInput(data.project.dir)
          syncBaselineDraft(data)
        } catch (err) {
          setError(err && err.message ? err.message : String(err))
        } finally {
          setLoading(false)
        }
      }, [customMode, syncBaselineDraft])

      useEffect(() => {
        if (pickedRef.current) return
        if (workspaceSnapshot.phase === 'ready') {
          pickedRef.current = true
          const first = Array.isArray(workspaceSnapshot.items) ? workspaceSnapshot.items[0] : null
          if (first && typeof first.path === 'string' && first.path) load(first.path)
          else load('')
        }
      }, [workspaceSnapshot.phase, workspaceSnapshot.items, load])

      useEffect(() => {
        const timer = setTimeout(() => {
          if (pickedRef.current) return
          pickedRef.current = true
          load('')
        }, 500)
        return () => clearTimeout(timer)
      }, [load])

      const workspaces = Array.isArray(workspaceSnapshot.items) ? workspaceSnapshot.items : []
      const matchedWorkspace = workspaces.find((item) => item && item.path === dir)
      const selectedProjectValue = customMode
        ? '__custom__'
        : (matchedWorkspace ? matchedWorkspace.path : '__default__')

      const onSelectProject = (event) => {
        const value = event.target.value
        if (value === '__custom__') {
          setCustomMode(true)
          setDirInput(dir || '')
          return
        }
        setCustomMode(false)
        setNotice('')
        setError('')
        pickedRef.current = true
        if (value === '__default__') {
          load('')
        } else {
          setDir(value)
          setDirInput(value)
          load(value)
        }
      }

      const onSubmitPath = (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        const value = dirInput.trim()
        if (!value) return
        pickedRef.current = true
        setCustomMode(true)
        setDir(value)
        setNotice('')
        load(value)
      }

      const mutate = async (payload, successText) => {
        if (!status || saving) return
        setSaving(true)
        setError('')
        setNotice('')
        try {
          const data = await postConfig({ dir: status.project.dir, ...payload })
          setStatus(data)
          setDir(data.project.dir)
          syncBaselineDraft(data)
          setNotice(successText)
        } catch (err) {
          setError(err && err.message ? err.message : String(err))
        } finally {
          setSaving(false)
        }
      }

      const saveBaseline = () => {
        let target = baselineMode
        if (baselineMode === 'year') {
          target = baselineYear.trim()
          if (!/^(?:baseline\s+)?\d{4}$/i.test(target)) {
            setError(t('baselineInvalidYear'))
            return
          }
        }
        mutate({ action: 'set-baseline', value: target }, t('baselineSaved'))
      }

      const configError = Boolean(status && status.configError)
      const disabledForWrite = !status || configError || saving
      const rawConfigText = status && status.config ? JSON.stringify(status.config, null, 2) : t('rawConfigEmpty')
      const gateDefs = [
        {
          id: 'originTrials',
          key: 'allowOriginTrials',
          action: 'set-allow-origin-trials',
          title: t('gateOriginTitle'),
          desc: t('gateOriginDesc'),
        },
        {
          id: 'volatileFeatures',
          key: 'allowVolatileFeatures',
          action: 'set-allow-volatile-features',
          title: t('gateVolatileTitle'),
          desc: t('gateVolatileDesc'),
        },
      ]

      const confirmGate = () => {
        if (!pendingGate) return
        const { spec, next } = pendingGate
        setPendingGate(null)
        const message = next ? t('noticeGateEnabled') : t('noticeGateDisabled')
        mutate({ action: spec.action, value: next, confirm: true }, message)
      }

      const gateModal = pendingGate ? h(Modal, {
        open: true,
        onClose: () => setPendingGate(null),
        closeLabel: t('confirmCancel'),
        title: formatMessage(pendingGate.next ? t('confirmEnableTitle') : t('confirmDisableTitle'), { gate: pendingGate.spec.title }),
        description: formatMessage(pendingGate.next ? t('confirmEnableBody') : t('confirmDisableBody'), {
          key: pendingGate.spec.key,
          path: status && status.project ? status.project.configPath : '.mwgrc',
        }),
        tone: 'warning',
        footer: h('div', { style: S.row },
          h(Button, { variant: 'ghost', onClick: () => setPendingGate(null), disabled: saving }, t('confirmCancel')),
          h(Button, { variant: 'primary', onClick: confirmGate, disabled: saving }, t('confirmOk')),
        ),
      }) : null

      return h('div', { style: S.page },
        h('header', { style: S.header },
          h('div', { style: S.titleRow },
            h('h1', { style: S.h1 }, t('title')),
            status ? h('span', { style: S.badge('neutral') }, `${t('statsPlugin')} v${status.plugin.version}`) : null,
            status ? h('span', { style: S.badge('neutral') }, `upstream v${status.upstream.version}`) : null,
          ),
          h('p', { style: S.subtitle }, t('subtitle')),
        ),

        error ? h('div', { style: S.banner('error') },
          h('span', null, `${t('errorTitle')}: ${error}`),
          h(Button, { variant: 'outline', size: 'sm', onClick: () => load(status && status.project ? status.project.dir : dirInput) }, t('retry')),
        ) : null,
        notice ? h('div', { style: S.banner('success') }, h('span', null, notice)) : null,

        h('section', { style: S.card },
          h('h2', { style: S.cardTitle }, t('projectTitle')),
          h('p', { style: S.cardHint }, t('projectHint')),
          h('div', { style: S.row },
            h('div', { style: S.grow },
              h('select', {
                value: selectedProjectValue,
                onChange: onSelectProject,
                style: S.input,
                'aria-label': t('currentProject'),
                disabled: loading || saving,
              },
                workspaces.length > 0 && !matchedWorkspace ? h('option', { value: '__default__' }, t('projectDefault')) : null,
                workspaces.length === 0 ? h('option', { value: '__default__' }, t('projectDefault')) : null,
                workspaces.map((item) => h('option', { key: item.workspaceId || item.path, value: item.path }, `${item.title || item.path} — ${item.path}`)),
                h('option', { value: '__custom__' }, t('projectCustom')),
              ),
            ),
            h(Button, { variant: 'outline', size: 'sm', onClick: () => load(status && status.project ? status.project.dir : dir), disabled: loading || saving }, t('refresh')),
          ),
          customMode ? h('form', { onSubmit: onSubmitPath, style: S.row },
            h('div', { style: S.grow },
              h('input', {
                value: dirInput,
                onChange: (event) => setDirInput(event.target.value),
                placeholder: t('projectPathPlaceholder'),
                style: S.input,
                spellCheck: false,
                disabled: loading || saving,
              }),
            ),
            h(Button, { type: 'submit', variant: 'primary', size: 'sm', disabled: loading || saving || !dirInput.trim() }, t('load')),
          ) : null,
          status ? h('div', { style: { ...S.metaRow, gap: '6px' } },
            h('div', null,
              h('div', { style: S.metaLabel }, t('currentProject')),
              h('div', { style: S.mono }, status.project.dir),
            ),
            h('div', null,
              h('div', { style: S.metaLabel }, t('configPath')),
              h('div', { style: S.mono }, `${status.project.configPath} · ${status.project.configExists ? t('configExists') : t('configMissing')}`),
            ),
          ) : h('p', { style: S.cardHint }, loading ? t('loadingState') : ''),
        ),

        status ? h('div', { style: S.statsGrid },
          h('div', { style: S.stat }, h('span', { style: S.statLabel }, t('statsGuides')), h('span', { style: S.statValue }, String(status.upstream.guideCount))),
          h('div', { style: S.stat }, h('span', { style: S.statLabel }, t('statsCategories')), h('span', { style: S.statValue }, String(status.upstream.categoryCount))),
          h('div', { style: S.stat }, h('span', { style: S.statLabel }, t('statsUpstream')), h('span', { style: S.statValue }, `v${status.upstream.version}`)),
          h('div', { style: S.stat }, h('span', { style: S.statLabel }, t('statsPlugin')), h('span', { style: S.statValue }, `v${status.plugin.version}`)),
        ) : null,

        configError && status ? h('div', { style: S.banner('error') },
          h('span', null, `${t('configErrorTitle')}: ${status.configError}`),
        ) : null,

        h('section', { style: S.card },
          h('h2', { style: S.cardTitle }, t('baselineTitle')),
          h('p', { style: S.cardHint }, t('baselineHint')),
          h('div', { style: S.row },
            h('div', { style: { ...S.grow, maxWidth: '260px' } },
              h('select', {
                value: baselineMode,
                onChange: (event) => setBaselineMode(event.target.value),
                style: S.input,
                disabled: disabledForWrite,
                'aria-label': t('baselineTitle'),
              },
                h('option', { value: 'widely' }, t('baselineWidely')),
                h('option', { value: 'newly' }, t('baselineNewly')),
                h('option', { value: 'limited' }, t('baselineLimited')),
                h('option', { value: 'year' }, t('baselineYear')),
              ),
            ),
            baselineMode === 'year' ? h('div', { style: { ...S.grow, maxWidth: '180px' } },
              h('input', {
                value: baselineYear,
                onChange: (event) => setBaselineYear(event.target.value.replace(/[^\d]/g, '').slice(0, 4)),
                placeholder: t('baselineYearPlaceholder'),
                inputMode: 'numeric',
                style: S.input,
                disabled: disabledForWrite,
              }),
            ) : null,
            h(Button, { variant: 'primary', size: 'sm', onClick: saveBaseline, disabled: disabledForWrite || loading }, t('baselineApply')),
          ),
        ),

        h('section', { style: S.card },
          h('h2', { style: S.cardTitle }, t('gatesTitle')),
          h('p', { style: S.cardHint }, t('gatesHint')),
          status && !status.configError ? gateDefs.map((spec, index) => h('div', { key: spec.id, style: index === 0 ? { marginTop: '2px' } : undefined },
            h(GateRow, {
              t,
              title: spec.title,
              desc: spec.desc,
              state: gateStateOf(status, spec.key),
              disabled: disabledForWrite || loading,
              onToggle: (next) => {
                setNotice('')
                setError('')
                setPendingGate({ spec, next })
              },
            }),
          )) : h('p', { style: S.cardHint }, loading ? t('loadingState') : t('invalidConfig')),
        ),

        h('section', { style: { ...S.card, paddingTop: '12px', paddingBottom: '12px' } },
          h('details', null,
            h('summary', { style: S.detailsSummary }, t('rawConfigTitle')),
            h('pre', { style: { ...S.pre, marginTop: '10px' } }, rawConfigText),
          ),
          status && !status.project.configExists ? h('p', { style: S.cardHint }, t('noConfigYet')) : null,
        ),

        h('footer', { style: S.footer }, t('footerNote')),
        gateModal,
      )
    }

    const inject = ['slots', 'locale']

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'modern-web-guidance: locale')
      const t = ctx.locale.bind(NS)
      const workspaceStore = makeWorkspaceStore(ctx)
      ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'modern-web-guidance',
        order: 85,
        label: () => t('nav'),
        locale: NS,
        inject: () => ({ hooks: { workspaceSnapshot: workspaceStore } }),
      }, ModernWebSection)), 'modern-web-guidance: settings section')
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})