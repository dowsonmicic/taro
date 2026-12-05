<script setup>
import { ref, reactive, computed, onMounted, nextTick, watch } from 'vue'
import { cardMeanings } from './cardData.js'

/* ============================ 常量与工具函数 ============================ */

const now = new Date()
// 格式化日期为 YYYY-MM-DD
const dateISO = (d = now) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
// 生成唯一 ID
const genId = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
// 生成文件安全的 slug
const slug = (s) =>
  (String(s || '未命名').normalize('NFKC').replace(/[\\/:*?"<>|#^[\]]/g, '-').replace(/\s+/g, '-').slice(0, 48) || '记录')

const majors = ['愚者', '魔术师', '女祭司', '皇后', '皇帝', '教皇', '恋人', '战车', '力量', '隐者', '命运之轮', '正义', '倒吊人', '死神', '节制', '恶魔', '高塔', '星星', '月亮', '太阳', '审判', '世界']
const suits = ['权杖', '圣杯', '宝剑', '星币']
const ranks = ['Ace', '二', '三', '四', '五', '六', '七', '八', '九', '十', '侍从', '骑士', '王后', '国王']

// 牌意图标符号库（新增牌时可选择）
const cardSymbols = ['☼', '☽', '✧', '♧', '◇', '⚯', '♜', '♢', '♠', '♡', '☉', '☿', '♃', '♄', '⚸', '⚹']

// 内置 78 张牌的种子数据（仅当 vault 中无牌意数据时作为 fallback 使用）
const builtinCards = [
  ...majors.map((name, i) => ({
    id: `builtin-${name}`,
    name,
    group: '大阿卡纳',
    number: String(i).padStart(2, '0'),
    ...cardMeanings[name],
  })),
  ...suits.flatMap((s) => ranks.map((r) => {
    const name = `${s}${r === 'Ace' ? '一' : r}`
    return { id: `builtin-${name}`, name, group: s, number: '', ...cardMeanings[name] }
  })),
]

// 从 vault 加载的所有牌（内置 + 自定义，统一存储在 vault 牌意目录）
const vaultCards = ref([])

// 所有牌：优先使用 vault 中的数据，未连接 vault 时 fallback 到内置种子
const cards = computed(() => (vaultCards.value.length ? vaultCards.value : builtinCards))
// 自定义牌数量（排除内置牌）
const customCardCount = computed(() => cards.value.filter((c) => !String(c.id).startsWith('builtin-')).length)
const categories = ['工作', '感情', '学业', '运势', '生活']

// 示例客户数据
const demoClients = [
  { id: 'c-01', name: '林间月', code: 'KM-024', contact: '', notes: '偏好从关系模式与个人边界切入。', created: dateISO(new Date(now - 86400000 * 24)) },
  { id: 'c-02', name: '南枝', code: 'KM-023', contact: '', notes: '关注职业转型与长期规划。', created: dateISO(new Date(now - 86400000 * 19)) },
  { id: 'c-03', name: '晚风', code: 'KM-022', contact: '', notes: '近期在准备升学考试。', created: dateISO(new Date(now - 86400000 * 14)) },
]
// 示例案例数据
const demoCases = [
  { id: 'case-01', title: '接下来三个月的感情发展', date: dateISO(new Date(now - 86400000 * 2)), category: '感情', spread: '关系十字', clientId: 'c-01', question: '我和喜欢的人接下来三个月会如何发展？', background: '相识一年，线下见面机会较多，目前维持普通朋友关系。来访者想了解对方的看法，也希望看清自己真正期待的关系。', challenge: '容易把对方的友好理解成暧昧信号；解读时需要区分事实与投射。', cards: '倒吊人（正位）、权杖国王（正位）、审判（逆位）、宝剑一（逆位）、节制（逆位）', source: '', summary: '关系短期内仍以朋友互动为主。对方并无明显排斥，但双方还没有进入私密、深入的一对一交流。建议先增加真实沟通，再观察对方是否持续回应。', analysis: [{ position: '你的想法', card: '倒吊人 · 正位', property: '水元素、被动、容易停留在自己的情绪视角。', reading: '对对方抱有好感，但喜欢里夹杂着得不到回应的执念。', context: '看待对方时带有主观美化，实际相处多停留在表层。', avoid: '不是深情到非对方不可，也不只是单纯等待。' }, { position: '当前关系', card: '权杖国王 · 正位', property: '火元素，主动、直接、热情。', reading: '印象不错、相处自然，但不一定带着恋爱意图。', context: '含蓄示好可能被对方当成朋友间的礼貌。', avoid: '不是排斥，也不能据此断定对方已经动心。' }, { position: '主要阻碍', card: '审判 · 逆位', property: '群体场景、回应与觉察。', reading: '关系中的关键话题没有被说出来，双方状态不同频。', context: '交流经常发生在多人场合，缺少私下沟通。', avoid: '不是外界有人阻拦，更像是关系尚未被点明。' }, { position: '三个月走向', card: '宝剑一 · 逆位', property: '风元素，沟通、判断与清晰表达。', reading: '短期内不容易跨过朋友边界，理性和边界感仍在。', context: '如果期待关系迅速升级，可能会有落差；主动表达也不等于对方必然心动。', avoid: '不代表彻底断联，仍可以通过沟通观察。' }], created: dateISO(new Date(now - 86400000 * 2)) },
  { id: 'case-02', title: '是否适合接受新的工作机会', date: dateISO(new Date(now - 86400000 * 8)), category: '工作', spread: '三张牌 · 利弊建议', clientId: 'c-02', question: '我现在是否适合接受朋友推荐的新工作？', background: '当前工作稳定但成长有限，新机会节奏更快、职责更宽。来访者担心适应成本，也关注团队氛围。', challenge: '要区分对变化的焦虑和职位本身的风险。', cards: '星币八、战车、正义', source: '', summary: '新机会有成长空间，关键在于确认职责边界、汇报关系和试用期目标。建议先拿到明确条件，再做决定。', analysis: [], created: dateISO(new Date(now - 86400000 * 8)) },
  { id: 'case-03', title: '这学期的考试准备节奏', date: dateISO(new Date(now - 86400000 * 13)), category: '学业', spread: '学习规划牌阵', clientId: 'c-03', question: '怎样安排接下来两个月的复习更有效？', background: '几门课程同时备考，计划很多但执行不稳定，常在临近截止时集中赶进度。', challenge: '从空泛的"更自律"落到可操作的周计划。', cards: '隐者、星币三、节制', source: '', summary: '适合独立梳理薄弱点，再通过小组讨论检验理解。将复习拆成稳定短周期，比一次性冲刺更有效。', analysis: [], created: dateISO(new Date(now - 86400000 * 13)) },
  { id: 'case-04', title: '近期整体状态与需要留意的事', date: dateISO(new Date(now - 86400000 * 20)), category: '运势', spread: '月度指引', clientId: '', question: '接下来一个月有哪些值得留意的重点？', background: '近期事务较多，想做一次整体回顾，尤其关注精力分配与休息。', challenge: '运势提示需要落实为个人可控的行动。', cards: '星星、权杖四、宝剑九', source: '', summary: '整体有恢复与获得支持的机会。避免把尚未发生的担忧当成事实；为休息预留固定时间。', analysis: [], created: dateISO(new Date(now - 86400000 * 20)) },
  { id: 'case-05', title: '搬家选择与生活安排', date: dateISO(new Date(now - 86400000 * 26)), category: '生活', spread: '二选一牌阵', clientId: '', question: '继续住在现在的地方，还是搬到离公司更近的区域？', background: '现在的房子安静但通勤较长；新住处更方便，租金稍高。', challenge: '比较长期生活质量，而不只看通勤时间。', cards: '星币四、圣杯六、世界', source: '', summary: '搬家能带来阶段性的完整感，但预算需要提前留足。可以先实地体验通勤与周边环境，再做决定。', analysis: [], created: dateISO(new Date(now - 86400000 * 26)) },
]

/* ============================ 响应式状态 ============================ */

const data = reactive({ cases: [...demoCases], clients: [...demoClients], knowledge: [] })
const vault = ref(null)
const currentView = ref('overview')
const currentCategory = ref('')
const currentCase = ref(null) // 案例详情：案例 id
const currentClient = ref(null) // 客户详情：客户 id
const editing = reactive({ type: null, record: null })
const searchTerm = ref('')
const cardGroup = ref('全部')
const toastMsg = ref('')
const toastVisible = ref(false)
const isDark = ref(false)
const formData = reactive({})
const editorDialog = ref(null)
const cardDetailDialog = ref(null)
const cardEditorDialog = ref(null)
const searchInput = ref(null)
let toastTimer = null

/* ============================ Obsidian vault 文件系统操作 ============================ */

// 打开 IndexedDB，用于持久化文件夹句柄
const openDb = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open('moonphase-vault-handles', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('handles')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

// 保存文件夹句柄到 IndexedDB
const saveHandle = async (handle) => {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('handles', 'readwrite')
    tx.objectStore('handles').put(handle, 'vault')
    tx.oncomplete = resolve
    tx.onerror = () => reject(tx.error)
  })
}

// 从 IndexedDB 恢复文件夹句柄
const restoreHandle = async () => {
  try {
    const db = await openDb()
    const h = await new Promise((resolve, reject) => {
      const req = db.transaction('handles').objectStore('handles').get('vault')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    if (!h) return
    // 查询当前权限状态
    let p = await h.queryPermission({ mode: 'readwrite' })
    if (p !== 'granted') {
      // 权限未授予，尝试重新请求（若之前通过 showDirectoryPicker 授权过，浏览器可能静默同意）
      try {
        p = await h.requestPermission({ mode: 'readwrite' })
      } catch (permErr) {
        // requestPermission 可能因缺少用户手势而失败，此时忽略，等待用户首次交互后重试
        console.warn('请求 vault 权限失败，将在用户首次交互时重试', permErr)
        return
      }
    }
    if (p === 'granted') {
      vault.value = h
      await loadVault()
    }
  } catch (e) {
    console.warn(e)
  }
}

// 在用户首次交互时重试 vault 权限恢复（用于 onMounted 中因缺少用户手势而失败的场景）
const retryVaultOnFirstInteraction = () => {
  const handler = async () => {
    window.removeEventListener('pointerdown', handler)
    if (vault.value) return
    await restoreHandle()
  }
  window.addEventListener('pointerdown', handler)
}

// 选择 Obsidian vault 文件夹
const chooseVault = async () => {
  if (!window.showDirectoryPicker) {
    notify('请使用最新版 Edge / Chrome，并通过 localhost 或 HTTPS 打开')
    return
  }
  try {
    vault.value = await window.showDirectoryPicker({ mode: 'readwrite', id: 'moonphase-obsidian-vault' })
    let p = await vault.value.queryPermission({ mode: 'readwrite' })
    if (p !== 'granted') p = await vault.value.requestPermission({ mode: 'readwrite' })
    if (p !== 'granted') {
      vault.value = null
      notify('没有获得该 vault 的读写权限')
      return
    }
    await saveHandle(vault.value)
    await ensureFolders()
    await loadVault()
    notify(`已连接：${vault.value.name}`)
  } catch (e) {
    if (e.name !== 'AbortError') notify('连接失败：' + e.message)
  }
}

// 获取嵌套文件夹句柄
const getFolder = async (path, create = true) => {
  let d = vault.value
  for (const part of path.split('/')) d = await d.getDirectoryHandle(part, { create })
  return d
}

// 确保工作目录结构存在
const ensureFolders = async () => {
  for (const f of ['言心塔罗工作台/案例', '言心塔罗工作台/客户', '言心塔罗工作台/知识点', '言心塔罗工作台/牌意']) await getFolder(f, true)
  const root = await getFolder('言心塔罗工作台')
  const readme = await root.getFileHandle('README.md', { create: true })
  const file = await readme.getFile()
  if (!file.size) {
    await writeHandle(readme, '# 言心塔罗工作台\n\n由言心工作台管理的 Obsidian Markdown 数据。每条案例、客户和知识点各存一篇笔记，可直接用 Obsidian 搜索、链接和查看。\n\n- `案例/`：咨询案例\n- `客户/`：来访者档案\n- `知识点/`：解读方法和复盘摘要\n- `牌意/`：自定义塔罗牌意\n- 笔记保留 YAML 属性与可读 Markdown 正文。\n')
  }
}

// 写入文件句柄
const writeHandle = async (h, text) => {
  const w = await h.createWritable()
  await w.write(text)
  await w.close()
}

// 读取目录下所有 .md 文件
const allNotes = async (dir) => {
  const out = []
  for await (const [name, h] of dir.entries()) {
    if (h.kind === 'file' && name.toLowerCase().endsWith('.md')) {
      const f = await h.getFile()
      out.push({ name, text: await f.text() })
    }
  }
  return out
}

// 从 Markdown 笔记中提取 JSON 数据
const extractRecord = (text) => {
  const m = text.match(/<!--\s*moonphase:data\s*([\s\S]*?)\s*-->/)
  if (!m) return null
  try {
    return JSON.parse(m[1])
  } catch {
    return null
  }
}

// 从 vault 加载所有笔记数据
const loadVault = async () => {
  if (!vault.value) return
  try {
    await ensureFolders()
    const base = await getFolder('言心塔罗工作台', false)
    const [cases, clients, knowledge, cardNotes] = await Promise.all(
      ['案例', '客户', '知识点', '牌意'].map(async (f) =>
        (await allNotes(await base.getDirectoryHandle(f))).map((x) => extractRecord(x.text)).filter(Boolean)
      )
    )
    data.cases = cases.filter((c) => c.status !== 'archived')
    data.clients = clients.filter((c) => c.status !== 'archived')
    data.knowledge = knowledge.filter((c) => c.status !== 'archived')
    // 牌意数据统一从 vault 读取
    const loadedCards = cardNotes.filter((c) => c.name)
    if (loadedCards.length) {
      vaultCards.value = loadedCards
    } else {
      // 牌意目录为空：首次使用，把内置 78 张牌的种子数据写入 vault
      await seedBuiltinCardsToVault()
      vaultCards.value = builtinCards.map((c) => ({ ...c }))
    }
  } catch (e) {
    console.warn(e)
    notify('无法读取言心塔罗工作台目录：' + e.message)
  }
}

// 首次连接 vault 时，把内置 78 张牌的牌意写入 vault 的牌意目录
const seedBuiltinCardsToVault = async () => {
  const cardFolder = await getFolder('言心塔罗工作台/牌意', true)
  for (const c of builtinCards) {
    try {
      const filename = `${slug(c.name)}--${slug(c.id)}.md`
      const fileHandle = await cardFolder.getFileHandle(filename, { create: true })
      await writeHandle(fileHandle, cardNoteFor(c))
    } catch (e) {
      console.warn('写入内置牌意失败：', c.name, e)
    }
  }
}

// YAML 值转义
const yaml = (v) => JSON.stringify(String(v ?? ''))

// 根据类型生成 Markdown 笔记内容
const noteFor = (type, r) => {
  const marker = `<!-- moonphase:data ${JSON.stringify(r)} -->`
  if (type === '案例')
    return `---\ntype: tarot-case\nid: ${yaml(r.id)}\nstatus: ${yaml(r.status || 'active')}\ndate: ${yaml(r.date)}\ncategory: ${yaml(r.category)}\nclient: ${r.clientId ? `[[${clientName(r.clientId)}]]` : ''}\nspread: ${yaml(r.spread)}\ntags:\n  - tarot/case\n  - ${yaml(`tarot/${r.category || '未分类'}`)}\n---\n\n# ${r.title || '未命名案例'}\n\n> [!question] 咨询问题\n> ${r.question || ''}\n\n## 背景\n${r.background || ''}\n\n## 解读难点\n${r.challenge || ''}\n\n## 牌面\n${r.cards || ''}\n\n## 解读摘要\n${r.summary || ''}\n\n${(r.analysis || []).map((a) => `### ${a.position || ''} · ${a.card || ''}\n\n- 属性：${a.property || ''}\n- 解读：${a.reading || ''}\n- 结合背景：${a.context || ''}\n- 排除：${a.avoid || ''}\n`).join('\n')}${r.source ? `来源笔记：[[${r.source.replace(/\.md$/, '')}]]\n` : ''}${marker}\n`
  if (type === '客户')
    return `---\ntype: tarot-client\nid: ${yaml(r.id)}\nclient_code: ${yaml(r.code)}\ncreated: ${yaml(r.created)}\ntags:\n  - tarot/client\n---\n\n# ${r.name || '未命名客户'}\n\n${r.contact ? `联系方式：${r.contact}\n\n` : ''}## 备注\n${r.notes || ''}\n\n## 咨询记录\n${data.cases.filter((c) => c.clientId === r.id).map((c) => `- [[${c.title}]] · ${c.date}`).join('\n') || '暂无案例'}\n\n${marker}\n`
  return `---\ntype: tarot-knowledge\nid: ${yaml(r.id)}\ntags:\n  - tarot/knowledge\n---\n\n# ${r.title || '未命名知识点'}\n\n${r.content || ''}\n\n${marker}\n`
}

// 根据客户 id 获取客户名称
const clientName = (cid) => data.clients.find((c) => c.id === cid)?.name || '未关联客户'

// 保存笔记到 vault
const saveNote = async (type, r) => {
  if (!vault.value) return
  const folder = await getFolder(`言心塔罗工作台/${type}`)
  // 删除旧文件（文件名变更时）
  for await (const [name, h] of folder.entries()) {
    if (h.kind === 'file' && name.endsWith(`--${slug(r.id)}.md`) && name !== `${slug(type === '案例' ? r.title : type === '客户' ? r.name : r.title)}--${slug(r.id)}.md`) {
      await folder.removeEntry(name)
    }
  }
  const safe = slug(type === '案例' ? r.title : type === '客户' ? r.name : r.title)
  const h = await folder.getFileHandle(`${safe}--${slug(r.id)}.md`, { create: true })
  await writeHandle(h, noteFor(type, r))
}

/* ============================ UI 辅助 ============================ */

// 显示 toast 提示
const notify = (s) => {
  toastMsg.value = s
  toastVisible.value = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toastVisible.value = false), 2700)
}

// 切换深色/浅色主题
const toggleTheme = () => {
  isDark.value = !isDark.value
  localStorage.setItem('moonphase-theme', isDark.value ? 'dark' : 'light')
}

// 今天日期字符串
const todayStr = computed(() => now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }))

/* ============================ 视图切换 ============================ */

// 设置当前视图
const setView = (view, cat = '') => {
  currentView.value = view
  currentCategory.value = cat
  currentCase.value = null
  currentClient.value = null
}

// 面包屑计算
const breadcrumbParts = computed(() => {
  if (searchTerm.value.trim()) return ['搜索', `“${searchTerm.value.trim()}”`]
  if (currentCase.value) return ['案例库', '案例详情']
  if (currentClient.value) return ['来访者', '客户档案']
  const map = {
    overview: ['工作台', '总览'],
    cases: ['案例库', currentCategory.value ? `${currentCategory.value}类` : '全部案例'],
    clients: ['来访者', '客户档案'],
    cards: ['知识库', '牌意索引'],
    knowledge: ['知识库', '知识点总结'],
  }
  return map[currentView.value] || ['工作台', '总览']
})

/* ============================ 编辑器 ============================ */

// 各类型的字段定义：[key, label, type, width?]
const fields = {
  case: [
    ['title', '案例标题', 'text', 'full'],
    ['date', '咨询日期', 'date'],
    ['category', '咨询主题', 'select'],
    ['spread', '牌阵', 'text'],
    ['clientId', '关联客户', 'client'],
    ['question', '咨询问题', 'textarea', 'full'],
    ['background', '背景信息', 'textarea', 'full'],
    ['challenge', '解读难点', 'textarea', 'full'],
    ['cards', '牌面记录', 'text', 'full'],
    ['analysisText', '逐牌分析（每组之间空一行，按"位置｜牌名｜属性｜解读｜结合背景｜排除"填写）', 'textarea', 'full'],
    ['summary', '解读结论 / 复盘', 'textarea', 'full'],
    ['source', '来源笔记（可填 Obsidian 笔记名）', 'text', 'full'],
  ],
  client: [
    ['name', '客户称呼', 'text'],
    ['code', '客户编号', 'text'],
    ['contact', '联系方式（可选）', 'text'],
    ['created', '首次记录日期', 'date'],
    ['notes', '个人背景与备注', 'textarea', 'full'],
  ],
  knowledge: [
    ['title', '知识点标题', 'text', 'full'],
    ['content', '总结内容', 'textarea', 'full'],
  ],
}

// 当前编辑器的字段列表
const currentFields = computed(() => (editing.type ? fields[editing.type] : []))

// 弹窗标题
const modalTitle = computed(() => {
  if (!editing.type) return ''
  const map = { case: '整理一次新的解读', client: '建立来访者档案', knowledge: '沉淀一个新的知识点' }
  const editMap = { case: '案例', client: '客户档案', knowledge: '知识点' }
  return editing.record ? `编辑${editMap[editing.type]}` : map[editing.type]
})

// 打开编辑器
const openEditor = (type, record = null) => {
  editing.type = type
  editing.record = record
  // 初始化表单数据
  Object.keys(formData).forEach((k) => delete formData[k])
  for (const f of fields[type]) {
    const key = f[0]
    let val = record?.[key] ?? (key === 'date' || key === 'created' ? dateISO() : '')
    // 逐牌分析：从 analysis 数组转换为文本
    if (key === 'analysisText' && record?.analysis?.length) {
      val = record.analysis.map((a) => [a.position, a.card, a.property, a.reading, a.context, a.avoid].join('｜')).join('\n\n')
    }
    formData[key] = val
  }
  nextTick(() => editorDialog.value?.showModal())
}

// 关闭编辑器
const closeEditor = () => {
  editorDialog.value?.close()
  editing.type = null
  editing.record = null
}

// 提交编辑器表单
const commitEditor = async () => {
  if (!editing.type) return
  if (!vault.value) {
    notify('请先连接 Obsidian vault，记录才能保存')
    return
  }
  const incoming = { ...formData }
  const old = editing.record
  // 逐牌分析：文本转换为数组
  if (editing.type === 'case' && incoming.analysisText !== undefined) {
    incoming.analysis = incoming.analysisText
      .split(/\n\s*\n/)
      .map((block) => {
        const [position = '', card = '', property = '', reading = '', context = '', avoid = ''] = block.split('｜')
        return { position, card, property, reading, context, avoid }
      })
      .filter((a) => a.position || a.card || a.reading)
    delete incoming.analysisText
  }
  const common = { ...old, ...incoming, id: old?.id || genId(), created: old?.created || dateISO(), updated: dateISO() }
  try {
    await saveNote(editing.type === 'case' ? '案例' : editing.type === 'client' ? '客户' : '知识点', common)
  } catch (e) {
    notify('保存到 vault 失败：' + e.message)
    return
  }
  if (editing.type === 'case') {
    data.cases = old ? data.cases.map((c) => (c.id === old.id ? common : c)) : [common, ...data.cases]
  } else if (editing.type === 'client') {
    data.clients = old ? data.clients.map((c) => (c.id === old.id ? common : c)) : [common, ...data.clients]
  } else {
    data.knowledge = old ? data.knowledge.map((c) => (c.id === old.id ? common : c)) : [common, ...data.knowledge]
  }
  closeEditor()
  notify('已保存到 Obsidian vault')
}

// 删除（归档）案例
const deleteCase = async (caseId) => {
  const c = data.cases.find((x) => x.id === caseId)
  if (!c || !confirm(`将"${c.title}"从工作台归档？笔记会保留在 Obsidian 中并标记为 archived。`)) return
  const archived = { ...c, status: 'archived', updated: dateISO() }
  try {
    await saveNote('案例', archived)
  } catch (e) {
    notify('归档到 vault 失败：' + e.message)
    return
  }
  data.cases = data.cases.filter((x) => x.id !== caseId)
  currentCase.value = null
  notify('案例已归档，Obsidian 笔记已保留')
}

// 从案例提炼知识点
const addKnowledgeFromCase = (caseId) => {
  const c = data.cases.find((x) => x.id === caseId)
  openEditor('knowledge')
  formData.title = `案例复盘：${c.title}`
  formData.content = `来源案例：[[${c.title}]]\n\n值得记录的判断：\n\n下次可以尝试：`
}

// 为指定客户新建案例
const newCaseForClient = (clientId) => {
  openEditor('case')
  formData.clientId = clientId
}

/* ============================ 数据计算属性 ============================ */

// 当前案例详情数据
const currentCaseData = computed(() => data.cases.find((c) => c.id === currentCase.value))
// 当前客户详情数据
const currentClientData = computed(() => data.clients.find((c) => c.id === currentClient.value))

// 概览页：按主题统计
const categoryTotals = computed(() =>
  categories.map((name) => [name, data.cases.filter((c) => c.category === name).length])
)
const categoryMax = computed(() => Math.max(1, ...categoryTotals.value.map((x) => x[1])))

// 概览页：最近来访者（按咨询次数排序）
const frequentClients = computed(() =>
  data.clients
    .map((c) => ({ ...c, count: data.cases.filter((k) => k.clientId === c.id).length }))
    .filter((c) => c.count)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
)

// 案例列表（按日期倒序）
const sortedCases = computed(() =>
  data.cases
    .filter((c) => !currentCategory.value || c.category === currentCategory.value)
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
)

// 最近案例（概览页）
const recentCases = computed(() => data.cases.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 4))

// 搜索结果
const searchResults = computed(() => {
  const q = searchTerm.value.trim().toLowerCase()
  return {
    cases: data.cases.filter((c) => JSON.stringify(c).toLowerCase().includes(q)),
    clients: data.clients.filter((c) => JSON.stringify(c).toLowerCase().includes(q)),
    knowledge: data.knowledge.filter((c) => JSON.stringify(c).toLowerCase().includes(q)),
    // 搜索牌名、正位/逆位关键词、元素、解读文本
    cards: cards.value.filter((c) => {
      const text = [c.name, c.group, c.element, c.reading, ...(c.upright || []), ...(c.reversed || [])].join(' ').toLowerCase()
      return text.includes(q)
    }),
  }
})

// 牌意索引：按分组过滤
const filteredCards = computed(() => cards.value.filter((c) => cardGroup.value === '全部' || c.group === cardGroup.value))

// 牌意详情弹窗
const currentCard = ref(null)
const cardDetailOpen = ref(false)

// 点击牌卡：打开牌意详情
const onCardClick = (cardName) => {
  const c = cards.value.find((x) => x.name === cardName)
  if (!c) return
  currentCard.value = c
  cardDetailOpen.value = true
}

// 切换牌组筛选
const setCardGroup = (g) => {
  cardGroup.value = g
  setView('cards')
}

/* ===== 新增/编辑牌 ===== */
const cardEditor = reactive({
  open: false,
  isNew: true,
  record: null,
})
// 新增牌表单
const cardForm = reactive({
  name: '',
  group: '大阿卡纳',
  number: '',
  symbol: '☼',
  upright: '',
  reversed: '',
  element: '',
  reading: '',
})

// 监听牌意详情弹窗开关
watch(cardDetailOpen, (v) => {
  if (v) nextTick(() => cardDetailDialog.value?.showModal())
  else cardDetailDialog.value?.close()
})
// 监听牌编辑器弹窗开关
watch(() => cardEditor.open, (v) => {
  if (v) nextTick(() => cardEditorDialog.value?.showModal())
  else cardEditorDialog.value?.close()
})

// 打开新增/编辑牌弹窗
const openCardEditor = (card = null) => {
  cardEditor.isNew = !card
  cardEditor.record = card
  if (card) {
    cardForm.name = card.name
    cardForm.group = card.group
    cardForm.number = card.number || ''
    cardForm.symbol = card.symbol || '☼'
    cardForm.upright = (card.upright || []).join('、')
    cardForm.reversed = (card.reversed || []).join('、')
    cardForm.element = card.element || ''
    cardForm.reading = card.reading || ''
  } else {
    Object.assign(cardForm, { name: '', group: '大阿卡纳', number: '', symbol: '☼', upright: '', reversed: '', element: '', reading: '' })
  }
  cardEditor.open = true
}

// 关闭牌编辑器
const closeCardEditor = () => {
  cardEditor.open = false
}

// 生成牌意笔记的 Markdown
const cardNoteFor = (c) => {
  const upright = (c.upright || []).join('、')
  const reversed = (c.reversed || []).join('、')
  const fm = [
    '---',
    `type: card`,
    `name: ${c.name}`,
    `group: ${c.group}`,
    `symbol: ${c.symbol || ''}`,
    `element: ${c.element || ''}`,
    `tags: [牌意, ${c.group}]`,
    '---',
    '',
    `# ${c.name}`,
    '',
    `- 分组：${c.group}`,
    `- 元素：${c.element || '—'}`,
    `- 图标：${c.symbol || '—'}`,
    '',
    `## 正位关键词`,
    '',
    upright || '—',
    '',
    `## 逆位关键词`,
    '',
    reversed || '—',
    '',
    `## 解读`,
    '',
    c.reading || '（待补充）',
    '',
    `<!-- moonphase:data ${JSON.stringify(c)} -->`,
  ].join('\n')
  return fm
}

// 保存牌（持久化到 vault；未连接 vault 时仅更新内存）
const saveCard = async (c) => {
  // 若 vaultCards 为空（未连接 vault），先用内置种子初始化，确保新增牌能与内置牌合并
  if (!vaultCards.value.length) {
    vaultCards.value = builtinCards.map((x) => ({ ...x }))
  }
  vaultCards.value = vaultCards.value.filter((x) => x.id !== c.id)
  vaultCards.value.push(c)
  if (vault.value) {
    try {
      // 牌意笔记统一存放在「言心塔罗工作台/牌意」目录下
      const cardFolder = await getFolder('言心塔罗工作台/牌意', true)
      const filename = `${slug(c.name)}--${slug(c.id)}.md`
      const fileHandle = await cardFolder.getFileHandle(filename, { create: true })
      await writeHandle(fileHandle, cardNoteFor(c))
    } catch (e) {
      console.warn('保存牌意笔记失败', e)
    }
  }
}

// 提交牌编辑器
const commitCardEditor = async () => {
  if (!cardForm.name.trim()) {
    notify('请填写牌名')
    return
  }
  const rec = {
    id: cardEditor.record?.id || genId(),
    name: cardForm.name.trim(),
    group: cardForm.group,
    number: cardForm.number.trim(),
    symbol: cardForm.symbol,
    upright: cardForm.upright.split(/[、,，；;\s]+/).map((s) => s.trim()).filter(Boolean),
    reversed: cardForm.reversed.split(/[、,，；;\s]+/).map((s) => s.trim()).filter(Boolean),
    element: cardForm.element.trim(),
    reading: cardForm.reading.trim(),
    updated: dateISO(),
  }
  await saveCard(rec)
  notify(cardEditor.isNew ? `已新增牌「${rec.name}」` : `已更新牌「${rec.name}」`)
  closeCardEditor()
}

// 删除自定义牌（内置牌不允许删除）
const deleteCard = async (card) => {
  if (String(card.id).startsWith('builtin-')) {
    notify('内置牌不可删除')
    return
  }
  if (!vaultCards.value.find((x) => x.id === card.id)) return
  if (!confirm(`确定删除自定义牌「${card.name}」吗？`)) return
  vaultCards.value = vaultCards.value.filter((x) => x.id !== card.id)
  if (vault.value) {
    try {
      const cardFolder = await getFolder('言心塔罗工作台/牌意', false)
      const filename = `${slug(card.name)}--${slug(card.id)}.md`
      await cardFolder.removeEntry(filename).catch(() => { })
    } catch (e) {
      console.warn('删除牌意笔记失败', e)
    }
  }
  cardDetailOpen.value = false
  notify(`已删除「${card.name}」`)
}

/* ============================ 初始化 ============================ */

onMounted(async () => {
  if (localStorage.getItem('moonphase-theme') === 'dark') isDark.value = true
  await restoreHandle()
  // 若自动恢复因缺少用户手势失败，在用户首次点击页面时重试
  retryVaultOnFirstInteraction()
})
</script>

<template>
  <div class="app-shell" :class="{ 'theme-dark': isDark }">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <a class="brand" href="#overview" @click.prevent="setView('overview')">
        <span class="brand-mark">☾</span>
        <span><b>言心</b><small>TAROT ATELIER</small></span>
      </a>
      <label class="search">
        <span>⌕</span>
        <input v-model="searchTerm" placeholder="搜索案例、客户、牌意…" ref="searchInput" />
        <kbd>⌘ K</kbd>
      </label>
      <nav>
        <button class="nav-item"
          :class="{ active: currentView === 'overview' && !currentCase && !currentClient && !searchTerm.trim() }"
          @click="setView('overview')">
          <span>⌂</span> 工作台总览
        </button>
        <div class="nav-label">案例库 <button class="tiny-add" @click="openEditor('case')" aria-label="新建案例">＋</button>
        </div>
        <button class="nav-item"
          :class="{ active: currentView === 'cases' && !currentCategory && !currentCase && !searchTerm.trim() }"
          @click="setView('cases')">
          <span>▤</span> 全部案例 <em>{{ data.cases.length }}</em>
        </button>
        <button v-for="cat in categories" :key="cat" class="nav-item sub" :class="{ active: currentCategory === cat }"
          @click="setView('cases', cat)">
          ◦ {{ cat }}
        </button>
        <div class="nav-label">知识库</div>
        <button class="nav-item" :class="{ active: currentView === 'cards' && !searchTerm.trim() }"
          @click="setView('cards')">
          <span>✧</span> 牌意索引 <em>{{ cards.length }}</em>
        </button>
        <button class="nav-item" :class="{ active: currentView === 'knowledge' && !searchTerm.trim() }"
          @click="setView('knowledge')">
          <span>✎</span> 知识点总结 <em>{{ data.knowledge.length }}</em>
        </button>
        <div class="nav-label">来访者</div>
        <button class="nav-item"
          :class="{ active: currentView === 'clients' && !currentCase && !currentClient && !searchTerm.trim() }"
          @click="setView('clients')">
          <span>♙</span> 客户档案 <em>{{ data.clients.length }}</em>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <div class="vault-status">
          <span class="status-dot" :class="{ connected: !!vault }"></span>
          <div>
            <b>{{ vault ? vault.name : '尚未连接 vault' }}</b>
            <small>{{ vault ? '已连接 · Markdown 双向读写' : '数据将保存在 Obsidian' }}</small>
          </div>
        </div>
        <button class="vault-button" @click="chooseVault">选择 Obsidian vault <span>↗</span></button>
      </div>
    </aside>

    <!-- 主内容区 -->
    <main class="main">
      <header class="topbar">
        <div class="breadcrumbs">
          {{ breadcrumbParts[0] }}
          <template v-if="breadcrumbParts[1]"> <span>/</span> {{ breadcrumbParts[1] }}</template>
        </div>
        <div class="top-actions">
          <span class="today">{{ todayStr }}</span>
          <button class="icon-button" @click="toggleTheme" title="切换外观">◐</button>
          <button class="button button-soft" @click="openEditor('client')">＋ 新客户</button>
          <button class="button button-dark" @click="openEditor('case')">＋ 新建案例</button>
        </div>
      </header>

      <div class="vault-banner" v-if="!vault">
        <span class="banner-icon">◈</span>
        <div>
          <b>连接你的 Obsidian vault</b>
          <p>选择一个 vault 文件夹，案例和客户会以 Markdown 笔记保存在其中。</p>
        </div>
        <button class="button button-dark" @click="chooseVault">选择文件夹</button>
      </div>

      <section class="content">
        <!-- 搜索结果 -->
        <template v-if="searchTerm.trim()">
          <div class="page-heading">
            <div>
              <span class="eyebrow">SEARCH RESULTS</span>
              <h1>搜索结果</h1>
              <p>找到 {{ searchResults.cases.length + searchResults.clients.length + searchResults.knowledge.length +
                searchResults.cards.length }}
                条相关记录</p>
            </div>
          </div>
          <section class="panel" v-if="searchResults.cases.length">
            <div class="panel-header">
              <h2>案例 · {{ searchResults.cases.length }}</h2>
            </div>
            <table class="data-table">
              <tbody>
                <tr v-for="c in searchResults.cases" :key="c.id" @click="currentCase = c.id">
                  <td>
                    <div class="case-name">{{ c.title }}</div>
                    <div class="recent-meta">{{ c.spread || '未记录牌阵' }}</div>
                  </td>
                  <td>{{ c.date || '' }}</td>
                  <td><span class="tag" :class="c.category">{{ c.category || '未分类' }}</span></td>
                  <td>{{ c.clientId ? clientName(c.clientId) : '—' }}</td>
                  <td>{{ c.cards || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </section>
          <section class="panel" v-if="searchResults.clients.length">
            <div class="panel-header">
              <h2>客户 · {{ searchResults.clients.length }}</h2>
            </div>
            <div class="client-strip">
              <div v-for="c in searchResults.clients" :key="c.id" class="client-mini" @click="currentClient = c.id">
                <span class="avatar">{{ c.name[0] }}</span>
                <span><b>{{ c.name }}</b><small>{{ c.code || '客户档案' }}</small></span>
              </div>
            </div>
          </section>
          <section class="panel" v-if="searchResults.knowledge.length">
            <div class="panel-header">
              <h2>知识点 · {{ searchResults.knowledge.length }}</h2>
            </div>
            <div class="knowledge-grid">
              <article v-for="k in searchResults.knowledge" :key="k.id" class="panel knowledge-card"
                @click="openEditor('knowledge', k)">
                <h3>{{ k.title }}</h3>
                <p>{{ (k.content || '').slice(0, 130) }}</p>
                <small>{{ k.updated || '' }}</small>
              </article>
            </div>
          </section>
          <section class="panel" v-if="searchResults.cards.length">
            <div class="panel-header">
              <h2>牌意 · {{ searchResults.cards.length }}</h2>
            </div>
            <div class="cards-grid" style="padding:0 17px 17px">
              <button v-for="c in searchResults.cards" :key="c.name" class="tarot-card" @click="onCardClick(c.name)">
                <span class="tarot-illustration">{{ c.symbol || '✧' }}</span>
                <b>{{ c.name }}</b>
                <small>{{ c.group }}{{ c.number ? ` · ${c.number}` : '' }}</small>
              </button>
            </div>
          </section>
          <div class="empty-state"
            v-if="!searchResults.cases.length && !searchResults.clients.length && !searchResults.knowledge.length && !searchResults.cards.length">
            <div class="empty-icon">☾</div>
            <h3>没有找到匹配记录</h3>
            <p>换个关键词试试。</p>
          </div>
        </template>

        <!-- 案例详情 -->
        <template v-else-if="currentCase && currentCaseData">
          <button class="detail-back" @click="setView('cases')">← 返回案例库</button>
          <div class="page-heading">
            <div>
              <span class="eyebrow">{{ currentCaseData.date || '未记录日期' }} · TAROT CASE</span>
              <h1 class="detail-title">{{ currentCaseData.title }}</h1>
              <div class="detail-meta">
                <span class="tag" :class="currentCaseData.category">{{ currentCaseData.category }}</span>
                <span>{{ currentCaseData.spread || '未记录牌阵' }}</span>
                <span>·</span>
                <span>{{ currentCaseData.clientId ? clientName(currentCaseData.clientId) : '未关联客户' }}</span>
              </div>
            </div>
            <div class="heading-actions">
              <button class="button button-soft" @click="openEditor('case', currentCaseData)">编辑案例</button>
              <button class="button button-soft" @click="addKnowledgeFromCase(currentCaseData.id)">提炼知识点</button>
            </div>
          </div>
          <div class="detail-grid">
            <div>
              <section class="panel detail-section">
                <h2>问题与背景</h2>
                <div class="detail-label">咨询问题</div>
                <p>{{ currentCaseData.question || '—' }}</p>
                <div class="detail-label">背景信息</div>
                <p>{{ currentCaseData.background || '—' }}</p>
                <template v-if="currentCaseData.challenge">
                  <div class="detail-label">解读难点</div>
                  <p>{{ currentCaseData.challenge }}</p>
                </template>
              </section>
              <section class="panel detail-section">
                <h2>牌面</h2>
                <div class="card-chips">
                  <span v-for="(card, i) in (currentCaseData.cards || '未记录').split(/[、,，；;]/).filter(Boolean)" :key="i"
                    class="card-chip">{{ card.trim() }}</span>
                </div>
              </section>
              <section class="panel detail-section">
                <h2>解读过程</h2>
                <template v-if="currentCaseData.analysis?.length">
                  <div v-for="(a, i) in currentCaseData.analysis" :key="i" class="reading-card">
                    <h3>{{ a.position }}　<span style="color:#858d7f">{{ a.card }}</span></h3>
                    <p><b>属性</b> · {{ a.property || '—' }}</p>
                    <p><b>解读</b> · {{ a.reading || '—' }}</p>
                    <p><b>结合背景</b> · {{ a.context || '—' }}</p>
                    <p v-if="a.avoid"><b>排除</b> · {{ a.avoid }}</p>
                  </div>
                </template>
                <p v-else>{{ currentCaseData.summary || '尚未添加逐牌解读。编辑案例来补充解读过程。' }}</p>
              </section>
              <section class="panel detail-section">
                <h2>本次结论</h2>
                <p>{{ currentCaseData.summary || '—' }}</p>
              </section>
            </div>
            <aside class="detail-side">
              <section class="panel">
                <div class="panel-header">
                  <h2>关联客户</h2>
                </div>
                <div v-if="currentCaseData.clientId" class="client-mini"
                  @click="currentClient = currentCaseData.clientId">
                  <span class="avatar">{{ clientName(currentCaseData.clientId)[0] }}</span>
                  <span><b>{{ clientName(currentCaseData.clientId) }}</b><small>查看客户档案 ↗</small></span>
                </div>
                <div v-else class="side-line">暂无关联客户</div>
              </section>
              <section class="panel">
                <div class="panel-header">
                  <h2>案例信息</h2>
                </div>
                <div class="side-line">日期　{{ currentCaseData.date || '—' }}</div>
                <div class="side-line">来源　{{ currentCaseData.source || '未填写' }}</div>
                <div class="side-line">牌阵　{{ currentCaseData.spread || '未填写' }}</div>
              </section>
              <section class="panel">
                <div class="panel-header">
                  <h2>操作</h2>
                </div>
                <button class="text-action" @click="deleteCase(currentCaseData.id)">删除这条案例</button>
              </section>
            </aside>
          </div>
        </template>

        <!-- 客户详情 -->
        <template v-else-if="currentClient && currentClientData">
          <button class="detail-back" @click="setView('clients')">← 返回客户档案</button>
          <div class="page-heading">
            <div>
              <span class="eyebrow">CLIENT PROFILE · {{ currentClientData.code || 'NO CODE' }}</span>
              <h1>{{ currentClientData.name }}</h1>
              <p>{{ currentClientData.notes || '暂无备注' }}</p>
            </div>
            <div class="heading-actions">
              <button class="button button-soft" @click="openEditor('client', currentClientData)">编辑档案</button>
              <button class="button button-dark" @click="newCaseForClient(currentClientData.id)">＋ 记录咨询</button>
            </div>
          </div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-top">咨询次数<span class="stat-symbol">▤</span></div>
              <div class="stat-value">{{data.cases.filter((x) => x.clientId === currentClientData.id).length
              }}<small>次</small></div>
            </div>
            <div class="stat-card">
              <div class="stat-top">首次记录<span class="stat-symbol">◷</span></div>
              <div class="stat-value" style="font-size:18px">{{ currentClientData.created || '—' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-top">联系方式<span class="stat-symbol">⌕</span></div>
              <div class="stat-value" style="font-size:18px">{{ currentClientData.contact || '未填写' }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-top">关联知识<span class="stat-symbol">✧</span></div>
              <div class="stat-value">{{ data.knowledge.length }}<small>条总结</small></div>
            </div>
          </div>
          <div class="wide-panel">
            <section class="panel">
              <div class="panel-header">
                <h2>咨询记录</h2>
              </div>
              <table v-if="data.cases.filter((x) => x.clientId === currentClientData.id).length" class="data-table">
                <thead>
                  <tr>
                    <th>案例</th>
                    <th>日期</th>
                    <th>主题</th>
                    <th>牌面</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="ca in data.cases.filter((x) => x.clientId === currentClientData.id)" :key="ca.id"
                    @click="currentCase = ca.id">
                    <td class="case-name">{{ ca.title }}</td>
                    <td>{{ ca.date || '—' }}</td>
                    <td><span class="tag" :class="ca.category">{{ ca.category }}</span></td>
                    <td>{{ ca.cards || '—' }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="empty-state">
                <div class="empty-icon">☾</div>
                <h3>还没有关联案例</h3>
                <p>为这位来访者创建第一次咨询记录。</p>
                <button class="button button-dark" @click="newCaseForClient(currentClientData.id)">＋ 开始记录</button>
              </div>
            </section>
          </div>
        </template>

        <!-- 工作台总览 -->
        <template v-else-if="currentView === 'overview'">
          <div class="page-heading">
            <div>
              <span class="eyebrow">{{ dateISO().replaceAll('-', ' · ') }}</span>
              <h1>让每一次解读，都留下线索。</h1>
              <p>把案例、牌意和复盘整理好，慢慢看见自己的成长。</p>
            </div>
            <div class="heading-actions">
              <button class="button button-soft" @click="setView('cases')">查看案例库 ↗</button>
            </div>
          </div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-top">咨询案例 <span class="stat-symbol">▤</span></div>
              <div class="stat-value">{{ data.cases.length }}<small>条记录</small></div>
              <div class="stat-foot">持续积累你的解读档案</div>
            </div>
            <div class="stat-card">
              <div class="stat-top">来访者 <span class="stat-symbol">♙</span></div>
              <div class="stat-value">{{ data.clients.length }}<small>份档案</small></div>
              <div class="stat-foot">案例与客户保持关联</div>
            </div>
            <div class="stat-card">
              <div class="stat-top">牌意索引 <span class="stat-symbol">✧</span></div>
              <div class="stat-value">{{ cards.length }}<small>张牌</small></div>
              <div class="stat-foot">大阿卡纳与四组小阿卡纳</div>
            </div>
            <div class="stat-card">
              <div class="stat-top">知识总结 <span class="stat-symbol">✎</span></div>
              <div class="stat-value">{{ data.knowledge.length }}<small>条笔记</small></div>
              <div class="stat-foot">从案例提炼可复用经验</div>
            </div>
          </div>
          <div class="dashboard-grid">
            <section class="panel">
              <div class="panel-header">
                <h2>按咨询主题</h2>
              </div>
              <div class="category-list">
                <div v-for="([name, count], i) in categoryTotals" :key="name" class="category-row"
                  @click="setView('cases', name)">
                  <span class="cat-dot"></span>
                  <span class="cat-label">{{ name }}类</span>
                  <div class="cat-bar"><i :style="{ width: (count / categoryMax * 100) + '%' }"></i></div>
                  <span class="cat-total">{{ count }} 例</span>
                </div>
              </div>
            </section>
            <section class="panel">
              <div class="panel-header">
                <h2>最近记录</h2><button class="text-action" @click="setView('cases')">全部案例 ↗</button>
              </div>
              <div class="recent-list">
                <template v-if="recentCases.length">
                  <div v-for="c in recentCases" :key="c.id" class="recent-item" @click="currentCase = c.id">
                    <div class="recent-date">
                      <b>{{ (c.date || '').slice(5).split('-')[1] || '—' }}</b>
                      {{ (c.date || '').slice(5).split('-')[0] || '' }}月
                    </div>
                    <div>
                      <div class="recent-title">{{ c.title }}</div>
                      <div class="recent-meta">{{ c.category }} · {{ c.spread || '单张牌' }}</div>
                    </div>
                    <span class="recent-arrow">↗</span>
                  </div>
                </template>
                <div v-else class="empty-state">
                  <div class="empty-icon">☾</div>
                  <h3>还没有咨询案例</h3>
                  <p>新建一条记录，开始整理你的解读。</p>
                  <button class="button button-dark" @click="openEditor('case')">＋ 开始记录</button>
                </div>
              </div>
            </section>
          </div>
          <div class="wide-panel">
            <section class="panel">
              <div class="panel-header">
                <h2>最近来访者</h2>
              </div>
              <div v-if="frequentClients.length" class="client-strip">
                <div v-for="c in frequentClients" :key="c.id" class="client-mini" @click="currentClient = c.id">
                  <span class="avatar">{{ c.name[0] }}</span>
                  <span><b>{{ c.name }}</b><small>{{ c.count }} 次咨询 · {{ c.code || '暂无编号' }}</small></span>
                </div>
              </div>
              <div v-else class="empty-state">
                <h3>客户档案会出现在这里</h3>
                <p>创建客户并关联案例，逐步建立连续的咨询记录。</p>
              </div>
            </section>
          </div>
        </template>

        <!-- 案例列表 -->
        <template v-else-if="currentView === 'cases'">
          <div class="page-heading">
            <div>
              <span class="eyebrow">CASE LIBRARY</span>
              <h1>{{ currentCategory ? `${currentCategory}类案例` : '案例库' }}</h1>
              <p>{{ sortedCases.length }} 条解读记录 · 点击一条查看完整复盘</p>
            </div>
            <div class="heading-actions">
              <button class="button button-dark" @click="openEditor('case')">＋ 新建案例</button>
            </div>
          </div>
          <section class="panel" v-if="sortedCases.length">
            <table class="data-table">
              <thead>
                <tr>
                  <th>案例</th>
                  <th>日期</th>
                  <th>主题</th>
                  <th>客户</th>
                  <th>牌面</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in sortedCases" :key="c.id" @click="currentCase = c.id">
                  <td>
                    <div class="case-name">{{ c.title }}</div>
                    <div class="recent-meta">{{ c.spread || '未记录牌阵' }}</div>
                  </td>
                  <td>{{ c.date || '' }}</td>
                  <td><span class="tag" :class="c.category">{{ c.category || '未分类' }}</span></td>
                  <td>{{ c.clientId ? clientName(c.clientId) : '—' }}</td>
                  <td>{{ c.cards || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </section>
          <div v-else class="empty-state">
            <div class="empty-icon">☾</div>
            <h3>还没有这类案例</h3>
            <p>新建一条案例，记录问题、牌面与解读过程。</p>
            <button class="button button-dark" @click="openEditor('case')">＋ 开始记录</button>
          </div>
        </template>

        <!-- 客户档案 -->
        <template v-else-if="currentView === 'clients'">
          <div class="page-heading">
            <div>
              <span class="eyebrow">CLIENT PROFILES</span>
              <h1>来访者档案</h1>
              <p>{{ data.clients.length }} 位来访者 · 关联咨询记录，延续每一次对话</p>
            </div>
            <div class="heading-actions">
              <button class="button button-dark" @click="openEditor('client')">＋ 新客户</button>
            </div>
          </div>
          <section class="panel" v-if="data.clients.length">
            <table class="data-table">
              <thead>
                <tr>
                  <th>客户</th>
                  <th>编号</th>
                  <th>咨询次数</th>
                  <th>首次记录</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in data.clients.slice().sort((a, b) => (b.created || '').localeCompare(a.created || ''))"
                  :key="c.id" @click="currentClient = c.id">
                  <td>
                    <div class="case-name">{{ c.name }}</div>
                  </td>
                  <td>{{ c.code || '—' }}</td>
                  <td>{{data.cases.filter((x) => x.clientId === c.id).length}} 次</td>
                  <td>{{ c.created || '—' }}</td>
                  <td>{{ (c.notes || '—').slice(0, 60) }}</td>
                </tr>
              </tbody>
            </table>
          </section>
          <div v-else class="empty-state">
            <div class="empty-icon">☾</div>
            <h3>还没有客户档案</h3>
            <p>建立来访者档案，再把案例与他们关联。</p>
            <button class="button button-dark" @click="openEditor('client')">＋ 开始记录</button>
          </div>
        </template>

        <!-- 牌意索引 -->
        <template v-else-if="currentView === 'cards'">
          <div class="page-heading">
            <div>
              <span class="eyebrow">CARD INDEX</span>
              <h1>牌意索引</h1>
              <p>{{ cards.length }} 张牌{{ customCardCount ? ` · ${customCardCount} 张自定义` : '' }} ·
                点击牌卡查看基础关键词</p>
            </div>
            <div class="heading-actions">
              <button class="button button-dark" @click="openCardEditor()">＋ 新增牌</button>
            </div>
          </div>
          <div class="filter-row">
            <button v-for="g in ['全部', '大阿卡纳', ...suits]" :key="g" class="filter-pill"
              :class="{ active: cardGroup === g }" @click="setCardGroup(g)">
              {{ g }}
            </button>
          </div>
          <div class="cards-grid">
            <button v-for="c in filteredCards" :key="c.name" class="tarot-card" @click="onCardClick(c.name)">
              <span class="tarot-illustration">{{ c.symbol || '✧' }}</span>
              <b>{{ c.name }}</b>
              <small>{{ c.group }}{{ c.number ? ` · ${c.number}` : '' }}</small>
            </button>
          </div>
        </template>

        <!-- 知识点总结 -->
        <template v-else-if="currentView === 'knowledge'">
          <div class="page-heading">
            <div>
              <span class="eyebrow">KNOWLEDGE NOTES</span>
              <h1>知识点总结</h1>
              <p>把反复出现的观察沉淀下来，变成下一次解读的参考。</p>
            </div>
            <div class="heading-actions">
              <button class="button button-dark" @click="openEditor('knowledge')">＋ 新知识点</button>
            </div>
          </div>
          <div v-if="data.knowledge.length" class="knowledge-grid">
            <article v-for="k in data.knowledge" :key="k.id" class="panel knowledge-card"
              @click="openEditor('knowledge', k)">
              <h3>{{ k.title }}</h3>
              <p>{{ (k.content || '').slice(0, 130) }}</p>
              <small>{{ k.updated || '' }}</small>
            </article>
          </div>
          <div v-else class="empty-state">
            <div class="empty-icon">☾</div>
            <h3>还没有知识点总结</h3>
            <p>从一次案例复盘中提炼判断方法、常见误区或可复用的问题。</p>
            <button class="button button-dark" @click="openEditor('knowledge')">＋ 开始记录</button>
          </div>
        </template>
      </section>

      <footer>
        <span>言心 · 为每一次解读留一份清晰的记录</span>
        <span>本地优先 · Obsidian Markdown</span>
      </footer>
    </main>

    <!-- 编辑器弹窗 -->
    <dialog ref="editorDialog">
      <form @submit.prevent="commitEditor">
        <div class="modal-head">
          <div>
            <span class="eyebrow">{{ editing.record ? '编辑记录' : '新建记录' }}</span>
            <h2>{{ modalTitle }}</h2>
          </div>
          <button type="button" class="icon-button close-button" @click="closeEditor" aria-label="关闭">×</button>
        </div>
        <div class="modal-fields">
          <div v-for="f in currentFields" :key="f[0]" class="field" :class="{ full: f[3] === 'full' }">
            <label>{{ f[1] }}</label>
            <!-- 多行文本 -->
            <textarea v-if="f[2] === 'textarea'" v-model="formData[f[0]]" placeholder="写下值得保留的观察…"></textarea>
            <!-- 主题下拉 -->
            <select v-else-if="f[2] === 'select'" v-model="formData[f[0]]">
              <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
            <!-- 关联客户下拉 -->
            <select v-else-if="f[2] === 'client'" v-model="formData[f[0]]">
              <option value="">暂不关联</option>
              <option v-for="c in data.clients" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
            <!-- 普通输入 -->
            <input v-else v-model="formData[f[0]]" :type="f[2]"
              :max="f[0] === 'date' || f[0] === 'created' ? dateISO() : undefined" />
          </div>
        </div>
        <div class="modal-actions">
          <span>{{ vault ? '保存后会写入当前 Obsidian vault' : '先连接 vault 才能将记录保存为 Markdown' }}</span>
          <button type="button" class="button button-soft" @click="closeEditor">取消</button>
          <button type="submit" class="button button-dark">保存记录 <span>↗</span></button>
        </div>
      </form>
    </dialog>

    <!-- 牌意详情弹窗 -->
    <dialog ref="cardDetailDialog">
      <form>
        <div class="modal-head">
          <div>
            <span class="eyebrow">{{ currentCard?.group }}{{ currentCard?.number ? ` · ${currentCard.number}` : ''
              }}</span>
            <h2>{{ currentCard?.name }}</h2>
          </div>
          <button type="button" class="icon-button close-button" @click="cardDetailOpen = false"
            aria-label="关闭">×</button>
        </div>
        <div class="card-detail-body" v-if="currentCard">
          <div class="card-detail-symbol">{{ currentCard.symbol || '✧' }}</div>
          <div class="card-detail-meta">
            <span v-if="currentCard.element">元素：{{ currentCard.element }}</span>
          </div>
          <div class="card-detail-section">
            <h3>正位关键词</h3>
            <div class="keyword-list">
              <span v-for="(k, i) in currentCard.upright" :key="i" class="keyword upright">{{ k }}</span>
            </div>
          </div>
          <div class="card-detail-section">
            <h3>逆位关键词</h3>
            <div class="keyword-list">
              <span v-for="(k, i) in currentCard.reversed" :key="i" class="keyword reversed">{{ k }}</span>
            </div>
          </div>
          <div class="card-detail-section" v-if="currentCard.reading">
            <h3>解读</h3>
            <p class="card-reading">{{ currentCard.reading }}</p>
          </div>
        </div>
        <div class="modal-actions" v-if="currentCard">
          <span v-if="!String(currentCard.id).startsWith('builtin-')">自定义牌</span>
          <template v-if="!String(currentCard.id).startsWith('builtin-')">
            <button type="button" class="button button-soft" @click="deleteCard(currentCard)">删除</button>
            <button type="button" class="button button-dark"
              @click="cardDetailOpen = false; openCardEditor(currentCard)">编辑 ↗</button>
          </template>
          <button v-else type="button" class="button button-soft" @click="cardDetailOpen = false">关闭</button>
        </div>
      </form>
    </dialog>

    <!-- 新增/编辑牌弹窗 -->
    <dialog ref="cardEditorDialog">
      <form @submit.prevent="commitCardEditor">
        <div class="modal-head">
          <div>
            <span class="eyebrow">{{ cardEditor.isNew ? '新增牌' : '编辑牌' }}</span>
            <h2>{{ cardEditor.isNew ? '添加一张自定义牌' : '编辑牌意' }}</h2>
          </div>
          <button type="button" class="icon-button close-button" @click="closeCardEditor" aria-label="关闭">×</button>
        </div>
        <div class="modal-fields">
          <!-- 牌名 -->
          <div class="field">
            <label>牌名</label>
            <input v-model="cardForm.name" placeholder="例如：月亮之影" />
          </div>
          <!-- 分组 -->
          <div class="field">
            <label>分组</label>
            <select v-model="cardForm.group">
              <option>大阿卡纳</option>
              <option v-for="s in suits" :key="s">{{ s }}</option>
            </select>
          </div>
          <!-- 编号 -->
          <div class="field">
            <label>编号（可选）</label>
            <input v-model="cardForm.number" placeholder="如 00" />
          </div>
          <!-- 元素 -->
          <div class="field">
            <label>元素（可选）</label>
            <input v-model="cardForm.element" placeholder="如 风、火、水、土" />
          </div>
          <!-- 图标选择 -->
          <div class="field full">
            <label>选择图标</label>
            <div class="symbol-picker">
              <button type="button" v-for="s in cardSymbols" :key="s" class="symbol-option"
                :class="{ active: cardForm.symbol === s }" @click="cardForm.symbol = s">
                {{ s }}
              </button>
            </div>
          </div>
          <!-- 正位关键词 -->
          <div class="field full">
            <label>正位关键词（用顿号或逗号分隔）</label>
            <input v-model="cardForm.upright" placeholder="如：新开始、冒险、自由" />
          </div>
          <!-- 逆位关键词 -->
          <div class="field full">
            <label>逆位关键词（用顿号或逗号分隔）</label>
            <input v-model="cardForm.reversed" placeholder="如：鲁莽、不切实际" />
          </div>
          <!-- 解读 -->
          <div class="field full">
            <label>解读</label>
            <textarea v-model="cardForm.reading" placeholder="写下这张牌的详细解读…" rows="5"></textarea>
          </div>
        </div>
        <div class="modal-actions">
          <span>{{ vault ? '保存后会写入 Obsidian vault 的牌意目录' : '先连接 vault 才能持久保存' }}</span>
          <button type="button" class="button button-soft" @click="closeCardEditor">取消</button>
          <button type="submit" class="button button-dark">保存 <span>↗</span></button>
        </div>
      </form>
    </dialog>

    <!-- Toast 提示 -->
    <div class="toast" :class="{ show: toastVisible }">{{ toastMsg }}</div>
  </div>
</template>
