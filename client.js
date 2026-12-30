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
      subtitle: '让 AI 写网页时，优先使用浏览器原生支持的现代写法，少写过时的兼容代码。',
      projectTitle: '项目',
      projectCurrentLabel: '当前项目',
      projectDefault: '当前文件夹',
      projectCustom: '其他文件夹（输入路径）…',
      projectPathPlaceholder: '输入项目文件夹的完整路径，例如 D:\\project 或 /home/me/project',
      open: '打开',
      refresh: '刷新',
      loadingState: '正在读取项目配置…',
      baselineTitle: '网页新功能的使用范围',
      baselineHint: '决定 AI 推荐功能时用多新的标准。拿不准就选「稳妥」。',
      modeWidely: '稳妥（推荐）',
      modeWidelyDesc: '只用所有主流浏览器都支持的功能，最不容易出问题。',
      modeNewly: '较新',
      modeNewlyDesc: '主流浏览器更新到新版就能用，兼顾新功能和兼容性。',
      modeLimited: '尝鲜',
      modeLimitedDesc: '只有部分浏览器支持也允许使用，新功能最多，但有些用户可能看不到效果。',
      savedPrefix: '当前已设置：',
      savedDefaultSuffix: '（默认）',
      modeYearLabel: '按年份（{year}）',
      baselineApply: '保存使用范围',
      baselineSaved: '已保存。之后 AI 会按新的范围推荐网页功能。',
      baselineYearActiveHint: '当前按年份 {year} 精确设置；可在下方「高级信息」中修改，或直接在上面选择一种常用范围。',
      yearTitle: '按具体年份设置',
      yearHint: '直接指定一个年份作为兼容标准（适合熟悉 Web 标准的用户）。保存后会覆盖上面的常用范围。',
      yearPlaceholder: '四位年份，例如 2024',
      yearApply: '保存年份',
      yearInvalid: '请输入四位年份，例如 2024',
      yearSaved: '已按年份保存使用范围。',
      advancedTitle: '高级信息（一般不用看）',
      gatesTitle: '高级选项：允许使用实验性新功能',
      gatesHint: '默认关闭，普通用户不用打开。开启后，AI 可能推荐还在测试、以后可能变化的功能。',
      gatesOnCount: '已开启 {count} 项',
      gatesOff: '默认关闭',
      gateOriginTitle: '浏览器实验中的功能（Origin Trial）',
      gateOriginShort: '浏览器实验中的功能',
      gateOriginDesc: '还在 Chrome 里小范围测试的新功能，未来可能改名或取消。',
      gateVolatileTitle: '尚未稳定的功能（volatile）',
      gateVolatileShort: '尚未稳定的功能',
      gateVolatileDesc: '浏览器已经支持，但用法以后还可能变化的新功能。',
      gateOn: '已开启',
      gateOff: '未开启',
      gateToggleLabel: '允许使用这类功能',
      confirmEnableTitle: '确定开启「{gate}」吗？',
      confirmDisableTitle: '确定关闭「{gate}」吗？',
      confirmEnableBody: '开启后，AI 可能会在这个项目里推荐还在实验阶段的新功能，这些功能以后可能失效或改变。该设置只对当前项目生效。',
      confirmDisableBody: '关闭后，AI 不会在这个项目里推荐这类功能。该设置只对当前项目生效。',
      confirmCancel: '取消',
      confirmEnableOk: '确定开启',
      confirmDisableOk: '确定关闭',
      noticeGateEnabled: '已开启。之后 AI 可以在这个项目里使用这类新功能。',
      noticeGateDisabled: '已关闭。AI 不会在这个项目里推荐这类功能。',
      infoProjectPath: '项目位置',
      infoConfigPath: '配置文件',
      infoConfigExists: '已创建',
      infoConfigMissing: '尚未创建，保存设置后会自动生成',
      infoVersion: '版本',
      versionText: '插件 v{plugin} · 内置数据 v{upstream}',
      infoCatalog: '内置指南',
      catalogText: '{guides} 篇指南 · {categories} 个分类',
      rawConfigTitle: '配置文件内容（.mwgrc）',
      rawConfigEmpty: '{}',
      footerNote: '这些设置只对当前选择的项目生效。',
      errorTitle: '出错了',
      invalidConfig: '这个项目的 .mwgrc 配置文件格式有误，请先修复或删除它。',
      configErrorTitle: '.mwgrc 解析失败',
      retry: '重试',
      loading: '读取中…',
    }

    const en = {
      nav: 'Modern Web Guidance',
      title: 'Modern Web Guidance',
      subtitle: 'Helps the AI write web pages with modern browser features instead of outdated compatibility code.',
      projectTitle: 'Project',
      projectCurrentLabel: 'Current project',
      projectDefault: 'Current folder',
      projectCustom: 'Other folder (enter path)…',
      projectPathPlaceholder: 'Absolute project folder path, e.g. D:\\project or /home/me/project',
      open: 'Open',
      refresh: 'Refresh',
      loadingState: 'Loading project settings…',
      baselineTitle: 'How new can web features be?',
      baselineHint: 'Choose how aggressively the AI should use newer web features. Pick Safe if you are not sure.',
      modeWidely: 'Safe (recommended)',
      modeWidelyDesc: 'Only use features supported by all major browsers. Least likely to break.',
      modeNewly: 'Recent',
      modeNewlyDesc: 'Use features supported by the latest versions of major browsers. A good balance.',
      modeLimited: 'Cutting edge',
      modeLimitedDesc: 'Allow features supported by only some browsers. Newest features, but some visitors may not see them.',
      savedPrefix: 'Currently set to: ',
      savedDefaultSuffix: ' (default)',
      modeYearLabel: 'Year {year}',
      baselineApply: 'Save range',
      baselineSaved: 'Saved. The AI will use the new range for this project.',
      baselineYearActiveHint: 'Currently using the year {year} setting. Change it under “Advanced info” below, or pick a common range above.',
      yearTitle: 'Set by year',
      yearHint: 'Use a specific year as the compatibility target (for people familiar with web standards). Saving this replaces the range above.',
      yearPlaceholder: 'Four-digit year, e.g. 2024',
      yearApply: 'Save year',
      yearInvalid: 'Enter a four-digit year, e.g. 2024',
      yearSaved: 'Saved the year-based range.',
      advancedTitle: 'Advanced info (usually not needed)',
      gatesTitle: 'Advanced option: allow experimental features',
      gatesHint: 'Off by default — most people do not need this. When enabled, the AI may suggest features that are still being tested and may change later.',
      gatesOnCount: '{count} enabled',
      gatesOff: 'Off by default',
      gateOriginTitle: 'Experimental browser features (Origin Trial)',
      gateOriginShort: 'experimental browser features',
      gateOriginDesc: 'New features still being tested by Chrome; they may be renamed or removed later.',
      gateVolatileTitle: 'Not-yet-stable features (volatile)',
      gateVolatileShort: 'not-yet-stable features',
      gateVolatileDesc: 'Features browsers already support, but whose usage may still change.',
      gateOn: 'On',
      gateOff: 'Off',
      gateToggleLabel: 'Allow these features',
      confirmEnableTitle: 'Turn on “{gate}”?',
      confirmDisableTitle: 'Turn off “{gate}”?',
      confirmEnableBody: 'When turned on, the AI may suggest experimental features in this project. These features may stop working or change later. This setting applies only to the current project.',
      confirmDisableBody: 'When turned off, the AI will not suggest these features in this project. This setting applies only to the current project.',
      confirmCancel: 'Cancel',
      confirmEnableOk: 'Turn on',
      confirmDisableOk: 'Turn off',
      noticeGateEnabled: 'Turned on. The AI may use these features in this project.',
      noticeGateDisabled: 'Turned off. The AI will not suggest these features in this project.',
      infoProjectPath: 'Project location',
      infoConfigPath: 'Settings file',
      infoConfigExists: 'created',
      infoConfigMissing: 'not created yet; saving a setting will create it',
      infoVersion: 'Version',
      versionText: 'Plugin v{plugin} · bundled data v{upstream}',
      infoCatalog: 'Bundled guides',
      catalogText: '{guides} guides · {categories} categories',
      rawConfigTitle: 'Settings file contents (.mwgrc)',
      rawConfigEmpty: '{}',
      footerNote: 'These settings apply only to the selected project.',
      errorTitle: 'Something went wrong',
      invalidConfig: 'The .mwgrc settings file for this project is malformed. Fix or delete it first.',
      configErrorTitle: '.mwgrc parse error',
      retry: 'Retry',
      loading: 'Loading…',
    }

    const S = {
      page: {
        maxWidth: '760px',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        color: 'var(--dsw-alias-label-primary, inherit)',
        paddingBottom: '16px',
      },
      header: { display: 'flex', flexDirection: 'column', gap: '6px' },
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
      cardHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' },
      cardTitle: { margin: 0, fontSize: '15px', fontWeight: 600, lineHeight: 1.4 },
      cardHint: { margin: 0, fontSize: '13px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.5 },
      subTitle: { margin: 0, fontSize: '13px', fontWeight: 600, lineHeight: 1.4 },
      row: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
      grow: { flex: '1 1 220px', minWidth: 0 },
      input: {
        boxSizing: 'border-box',
        width: '100%',
        height: '36px',
        padding: '0 10px',
        borderRadius: '8px',
        border: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.35))',
        background: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08))',
        color: 'inherit',
        fontSize: '13px',
        outline: 'none',
      },
      projectPathText: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', wordBreak: 'break-all', lineHeight: 1.5 },
      mono: { fontSize: '12px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', wordBreak: 'break-all' },
      optionCard: (selected, disabled) => ({
        display: 'flex',
        alignItems: 'flex-start',
        gap: '10px',
        padding: '12px 14px',
        borderRadius: '10px',
        border: selected
          ? '1px solid var(--dsw-alias-brand-primary, #2563eb)'
          : '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.24))',
        background: selected ? 'rgba(37,99,235,.08)' : 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }),
      radio: { marginTop: '3px', accentColor: 'var(--dsw-alias-brand-primary, #2563eb)', flex: '0 0 auto' },
      optionText: { display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 },
      optionTitle: { fontSize: '14px', fontWeight: 500, lineHeight: 1.4 },
      optionDesc: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.5 },
      gateRow: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '12px 0 0',
        borderTop: '0.5px solid var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.2))',
      },
      gateInfo: { display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 },
      gateTitleRow: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
      gateTitle: { fontSize: '14px', fontWeight: 500 },
      gateDesc: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)', lineHeight: 1.5 },
      metaRow: { display: 'flex', flexDirection: 'column', gap: '8px' },
      metaItem: { display: 'flex', flexDirection: 'column', gap: '2px' },
      metaLabel: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary, #6b7280)' },
      metaValue: { fontSize: '13px', lineHeight: 1.5 },
      divider: { height: '0.5px', background: 'var(--dsw-alias-settings-card-stroke, rgba(127,127,127,.2))' },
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
      detailsSummary: { cursor: 'pointer', fontSize: '14px', fontWeight: 600, color: 'var(--dsw-alias-label-primary, inherit)', userSelect: 'none', lineHeight: 1.5 },
      detailsBody: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' },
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

    function isYearBaseline(value) {
      return typeof value === 'string' && /^\d{4}$/.test(value)
    }

    function GateRow({ t, title, desc, state, disabled, onToggle }) {
      return h('div', { style: S.gateRow },
        h('div', { style: S.gateInfo },
          h('div', { style: S.gateTitleRow },
            h('span', { style: S.gateTitle }, title),
            h('span', { style: S.badge(state === 'enabled' ? 'amber' : 'neutral') }, state === 'enabled' ? t('gateOn') : t('gateOff')),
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

    function OptionCard({ name, checked, disabled, onChange, title, desc }) {
      return h('label', { style: S.optionCard(checked, disabled) },
        h('input', {
          type: 'radio',
          name,
          checked,
          disabled,
          onChange: () => onChange(),
          style: S.radio,
        }),
        h('span', { style: S.optionText },
          h('span', { style: S.optionTitle }, title),
          h('span', { style: S.optionDesc }, desc),
        ),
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
        if (isYearBaseline(baseline)) {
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

      const savedBaseline = status && status.effective && typeof status.effective.baseline === 'string'
        ? status.effective.baseline
        : 'widely'
      const savedBaselineConfigured = Boolean(status && status.effective && status.effective.baselineConfigured)
      const savedBaselineMode = isYearBaseline(savedBaseline) ? 'year' : savedBaseline
      const savedBaselineText = isYearBaseline(savedBaseline)
        ? formatMessage(t('modeYearLabel'), { year: savedBaseline })
        : savedBaseline === 'newly'
          ? t('modeNewly')
          : savedBaseline === 'limited'
            ? t('modeLimited')
            : t('modeWidely')
      const baselineDirty = baselineMode !== 'year' && baselineMode !== savedBaselineMode

      const saveBaseline = () => {
        if (baselineMode === 'year') return
        mutate({ action: 'set-baseline', value: baselineMode }, t('baselineSaved'))
      }

      const saveYear = () => {
        const target = baselineYear.trim()
        if (!isYearBaseline(target)) {
          setError(t('yearInvalid'))
          return
        }
        mutate({ action: 'set-baseline', value: target }, t('yearSaved'))
      }

      const onYearChange = (event) => {
        const value = event.target.value.replace(/[^\d]/g, '').slice(0, 4)
        setBaselineYear(value)
        if (value) {
          setBaselineMode('year')
        } else if (!isYearBaseline(savedBaseline)) {
          setBaselineMode(['widely', 'newly', 'limited'].includes(savedBaseline) ? savedBaseline : 'widely')
        } else {
          setBaselineMode('year')
        }
      }

      const configError = Boolean(status && status.configError)
      const disabledForWrite = !status || configError || saving
      const rawConfigText = status && status.config ? JSON.stringify(status.config, null, 2) : t('rawConfigEmpty')
      const yearDirty = isYearBaseline(baselineYear.trim()) && baselineYear.trim() !== (isYearBaseline(savedBaseline) ? savedBaseline : '')
      const gateDefs = [
        {
          id: 'originTrials',
          key: 'allowOriginTrials',
          action: 'set-allow-origin-trials',
          title: t('gateOriginTitle'),
          shortTitle: t('gateOriginShort'),
          desc: t('gateOriginDesc'),
        },
        {
          id: 'volatileFeatures',
          key: 'allowVolatileFeatures',
          action: 'set-allow-volatile-features',
          title: t('gateVolatileTitle'),
          shortTitle: t('gateVolatileShort'),
          desc: t('gateVolatileDesc'),
        },
      ]
      const gatesEnabledCount = status && !configError
        ? gateDefs.filter((spec) => gateStateOf(status, spec.key) === 'enabled').length
        : 0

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
        title: formatMessage(pendingGate.next ? t('confirmEnableTitle') : t('confirmDisableTitle'), { gate: pendingGate.spec.shortTitle }),
        description: pendingGate.next ? t('confirmEnableBody') : t('confirmDisableBody'),
        tone: 'warning',
        footer: h('div', { style: S.row },
          h(Button, { variant: 'ghost', onClick: () => setPendingGate(null), disabled: saving }, t('confirmCancel')),
          h(Button, { variant: 'primary', onClick: confirmGate, disabled: saving }, pendingGate.next ? t('confirmEnableOk') : t('confirmDisableOk')),
        ),
      }) : null

      return h('div', { style: S.page },
        h('header', { style: S.header },
          h('h1', { style: S.h1 }, t('title')),
          h('p', { style: S.subtitle }, t('subtitle')),
        ),

        error ? h('div', { style: S.banner('error') },
          h('span', null, `${t('errorTitle')}: ${error}`),
          h(Button, { variant: 'outline', size: 'sm', onClick: () => load(status && status.project ? status.project.dir : dirInput) }, t('retry')),
        ) : null,
        notice ? h('div', { style: S.banner('success') }, h('span', null, notice)) : null,

        h('section', { style: S.card },
          h('div', { style: S.cardHeader },
            h('h2', { style: S.cardTitle }, t('projectTitle')),
            h(Button, { variant: 'outline', size: 'sm', onClick: () => load(status && status.project ? status.project.dir : dir), disabled: loading || saving }, t('refresh')),
          ),
          h('select', {
            value: selectedProjectValue,
            onChange: onSelectProject,
            style: S.input,
            'aria-label': t('projectCurrentLabel'),
            disabled: loading || saving,
          },
            workspaces.length > 0 && !matchedWorkspace ? h('option', { value: '__default__' }, t('projectDefault')) : null,
            workspaces.length === 0 ? h('option', { value: '__default__' }, t('projectDefault')) : null,
            workspaces.map((item) => h('option', { key: item.workspaceId || item.path, value: item.path, title: item.path }, item.title || item.path)),
            h('option', { value: '__custom__' }, t('projectCustom')),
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
            h(Button, { type: 'submit', variant: 'primary', size: 'sm', disabled: loading || saving || !dirInput.trim() }, t('open')),
          ) : null,
          status ? h('div', { style: S.projectPathText }, status.project.dir)
            : h('p', { style: S.cardHint }, loading ? t('loadingState') : ''),
        ),

        configError && status ? h('div', { style: S.banner('error') },
          h('span', null, `${t('configErrorTitle')}: ${status.configError}`),
        ) : null,

        h('section', { style: S.card },
          h('div', { style: S.cardHeader },
            h('h2', { style: S.cardTitle }, t('baselineTitle')),
            status && !configError ? h('span', { style: S.badge('neutral') }, `${t('savedPrefix')}${savedBaselineText}${savedBaselineConfigured ? '' : t('savedDefaultSuffix')}`) : null,
          ),
          h('p', { style: S.cardHint }, t('baselineHint')),
          status && !configError ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
            h(OptionCard, {
              name: 'mwg-baseline-option',
              checked: baselineMode === 'widely',
              disabled: disabledForWrite || loading,
              onChange: () => setBaselineMode('widely'),
              title: t('modeWidely'),
              desc: t('modeWidelyDesc'),
            }),
            h(OptionCard, {
              name: 'mwg-baseline-option',
              checked: baselineMode === 'newly',
              disabled: disabledForWrite || loading,
              onChange: () => setBaselineMode('newly'),
              title: t('modeNewly'),
              desc: t('modeNewlyDesc'),
            }),
            h(OptionCard, {
              name: 'mwg-baseline-option',
              checked: baselineMode === 'limited',
              disabled: disabledForWrite || loading,
              onChange: () => setBaselineMode('limited'),
              title: t('modeLimited'),
              desc: t('modeLimitedDesc'),
            }),
            baselineMode === 'year' ? h('p', { style: S.cardHint }, formatMessage(t('baselineYearActiveHint'), { year: baselineYear || savedBaseline })) : null,
            h('div', { style: S.row },
              h(Button, {
                variant: 'primary',
                size: 'sm',
                onClick: saveBaseline,
                disabled: disabledForWrite || loading || !baselineDirty,
              }, t('baselineApply')),
            ),
          ) : h('p', { style: S.cardHint }, loading ? t('loadingState') : t('invalidConfig')),
        ),

        h('section', { style: { ...S.card, paddingTop: '14px', paddingBottom: '14px' } },
          h('details', null,
            h('summary', { style: S.detailsSummary },
              t('gatesTitle'),
              status && !configError && gatesEnabledCount > 0
                ? h('span', { style: { ...S.badge('amber'), marginLeft: '8px' } }, formatMessage(t('gatesOnCount'), { count: gatesEnabledCount }))
                : null,
            ),
            h('div', { style: S.detailsBody },
              h('p', { style: S.cardHint }, t('gatesHint')),
              status && !configError ? gateDefs.map((spec) => h(GateRow, {
                key: spec.id,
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
              })) : h('p', { style: S.cardHint }, loading ? t('loadingState') : t('invalidConfig')),
            ),
          ),
        ),

        h('section', { style: { ...S.card, paddingTop: '14px', paddingBottom: '14px' } },
          h('details', null,
            h('summary', { style: S.detailsSummary }, t('advancedTitle')),
            h('div', { style: S.detailsBody },
              status ? h('div', { style: S.metaRow },
                h('div', { style: S.metaItem },
                  h('span', { style: S.metaLabel }, t('infoProjectPath')),
                  h('span', { style: S.mono }, status.project.dir),
                ),
                h('div', { style: S.metaItem },
                  h('span', { style: S.metaLabel }, t('infoConfigPath')),
                  h('span', { style: S.mono }, `${status.project.configPath} · ${status.project.configExists ? t('infoConfigExists') : t('infoConfigMissing')}`),
                ),
                h('div', { style: S.metaItem },
                  h('span', { style: S.metaLabel }, t('infoVersion')),
                  h('span', { style: S.metaValue }, formatMessage(t('versionText'), { plugin: status.plugin.version, upstream: status.upstream.version })),
                ),
                h('div', { style: S.metaItem },
                  h('span', { style: S.metaLabel }, t('infoCatalog')),
                  h('span', { style: S.metaValue }, formatMessage(t('catalogText'), { guides: status.upstream.guideCount, categories: status.upstream.categoryCount })),
                ),
              ) : null,
              h('div', { style: S.divider }),
              h('h3', { style: S.subTitle }, t('yearTitle')),
              h('p', { style: S.cardHint }, t('yearHint')),
              h('div', { style: S.row },
                h('div', { style: { ...S.grow, maxWidth: '180px' } },
                  h('input', {
                    value: baselineYear,
                    onChange: onYearChange,
                    placeholder: t('yearPlaceholder'),
                    inputMode: 'numeric',
                    style: S.input,
                    disabled: disabledForWrite || loading,
                    'aria-label': t('yearTitle'),
                  }),
                ),
                h(Button, {
                  variant: 'outline',
                  size: 'sm',
                  onClick: saveYear,
                  disabled: disabledForWrite || loading || !yearDirty,
                }, t('yearApply')),
              ),
              h('div', { style: S.metaItem },
                h('span', { style: S.metaLabel }, t('rawConfigTitle')),
                h('pre', { style: S.pre }, rawConfigText),
              ),
            ),
          ),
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
