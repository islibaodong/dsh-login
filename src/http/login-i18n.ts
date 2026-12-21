/** Localizable texts for the standalone login/setup pages. */
export const LOGIN_LOCALES = ['zh', 'en', 'ru'] as const
export type LoginLocale = typeof LOGIN_LOCALES[number]

const TEXT = {
  '多用户登录网关，而这道门本身也是一个插件。': {
    en: 'A multi-user login gateway, and this gate is itself a plugin.',
    ru: 'Многопользовательский вход, и эта дверь сама является плагином.',
  },
  'DSH 的 Web GUI 按「单用户、localhost」设计——一旦暴露到网络，任何人都能打开它。dsh-login 加一道登录墙，把它变成安全的多用户部署。': {
    en: 'The DSH Web GUI was designed for a single user on localhost. Once exposed to the network, anyone could open it. dsh-login adds a login wall and turns it into a secure multi-user deployment.',
    ru: 'Web GUI DSH создан для одного пользователя на localhost. После публикации в сети его мог открыть кто угодно. dsh-login добавляет стену авторизации и превращает его в безопасное многопользовательское развёртывание.',
  },
  '登录墙': { en: 'Login wall', ru: 'Стена авторизации' },
  '页面、静态资源、API 与 WebSocket 全部要求有效会话，未登录一律回到这道门': {
    en: 'Pages, static resources, the API and WebSockets all require a valid session; unauthenticated visitors return to this gate',
    ru: 'Страницы, статические ресурсы, API и WebSocket требуют действительную сессию; без неё все возвращаются сюда',
  },
  '会话隔离': { en: 'Session isolation', ru: 'Изоляция сессий' },
  '普通用户只看到自己的对话、子代理与工作区；凭据、宿主设置等管理域整体禁用': {
    en: 'Regular users see only their own conversations, subagents and workspaces; credentials, host settings and other admin areas are disabled',
    ru: 'Обычные пользователи видят только свои диалоги, субагентов и рабочие пространства; учётные данные, настройки хоста и другие административные области запрещены',
  },
  '用户管理': { en: 'User management', ru: 'Управление пользователями' },
  '管理员在 设置 → 用户管理 新建、重置密码、禁用、删除，操作立即吊销该用户的会话': {
    en: 'Administrators create users, reset passwords, disable and remove accounts in Settings → User management; changes immediately revoke that user\'s sessions',
    ru: 'Администратор создаёт пользователей, сбрасывает пароли, отключает и удаляет аккаунты в разделе «Настройки → Управление пользователями»; изменения немедленно отзывают их сессии',
  },
  '远程友好': { en: 'Remote friendly', ru: 'Удалённый доступ' },
  'frp、隧道或局域网访问，登录一次即自动信任主机，无需手动改配置': {
    en: 'frp, tunnels or LAN access: one successful login automatically trusts the host, with no manual configuration',
    ru: 'Доступ через frp, туннели или локальную сеть: после первого входа хост автоматически становится доверенным, настройка вручную не требуется',
  },
  '密码以 scrypt 哈希存储，会话 Cookie 为 HttpOnly，重启后登录依然有效。': {
    en: 'Passwords are stored as scrypt hashes, session cookies are HttpOnly, and sign-in persists across restarts.',
    ru: 'Пароли хранятся в виде scrypt-хешей, cookie сессий — HttpOnly, вход сохраняется после перезапуска.',
  },
  'dsh-login 已加载': { en: 'dsh-login loaded', ru: 'dsh-login загружен' },
  'DSH 登录': { en: 'DSH sign-in', ru: 'Вход в DSH' },
  '登录 DSH': { en: 'Sign in to DSH', ru: 'Войти в DSH' },
  '多用户网关：每人独立会话，权限各归其位。': {
    en: 'A multi-user gateway: separate sessions and permissions for everyone.',
    ru: 'Многопользовательский шлюз: отдельные сессии и разрешения для каждого.',
  },
  '用户名': { en: 'Username', ru: 'Имя пользователя' },
  '密码': { en: 'Password', ru: 'Пароль' },
  '登录': { en: 'Sign in', ru: 'Войти' },
  '验证中…': { en: 'Signing in…', ru: 'Вход…' },
  '用户名或密码错误': { en: 'Incorrect username or password', ru: 'Неверное имя пользователя или пароль' },
  '请求无效': { en: 'Invalid request', ru: 'Некорректный запрос' },
  '尚未创建任何用户，请刷新页面完成初始化': {
    en: 'No users have been created yet. Refresh the page to complete setup',
    ru: 'Пользователи ещё не созданы. Обновите страницу, чтобы завершить первоначальную настройку',
  },
  '未知错误': { en: 'Unknown error', ru: 'Неизвестная ошибка' },
  '网络错误，请重试': { en: 'Network error, please try again', ru: 'Ошибка сети, попробуйте ещё раз' },
  'DSH 初始化': { en: 'DSH setup', ru: 'Настройка DSH' },
  '初始化 DSH': { en: 'Set up DSH', ru: 'Настроить DSH' },
  '创建第一个账户，它将自动成为管理员。': {
    en: 'Create the first account; it will automatically become the administrator.',
    ru: 'Создайте первый аккаунт — он автоматически станет администратором.',
  },
  '设置密码': { en: 'Set a password', ru: 'Задайте пароль' },
  '确认密码': { en: 'Confirm password', ru: 'Подтвердите пароль' },
  '创建账户': { en: 'Create account', ru: 'Создать аккаунт' },
  '创建中…': { en: 'Creating…', ru: 'Создание…' },
  '用户名不能为空': { en: 'Username is required', ru: 'Введите имя пользователя' },
  '密码不能为空': { en: 'Password is required', ru: 'Введите пароль' },
  '两次输入的密码不一致': { en: 'The passwords do not match', ru: 'Пароли не совпадают' },
  '初始化已完成，请直接登录': { en: 'Setup is already complete. Please sign in', ru: 'Настройка уже завершена. Войдите' },
  '请求无效（用户名限字母、数字、下划线和连字符，最长 32 位，或有效邮箱地址）': {
    en: 'Invalid request (usernames may contain letters, digits, underscores and hyphens, up to 32 characters, or be a valid email address)',
    ru: 'Некорректный запрос (имя пользователя может содержать буквы, цифры, подчёркивания и дефисы, максимум 32 символа, или быть корректным адресом электронной почты)',
  },
} as const satisfies Record<string, { en: string; ru: string }>

export function normalizeLoginLocale(value?: string | null): LoginLocale | undefined {
  if (!value) return undefined
  const base = value.trim().toLowerCase().split(/[-_]/, 1)[0]
  return LOGIN_LOCALES.find(locale => locale === base)
}

/** Pick the best supported language from an Accept-Language header (respecting q-weights). */
export function negotiateLoginLocale(header?: string): LoginLocale {
  const ranked = (header ?? '')
    .split(',')
    .map((candidate, index) => {
      const [tag, ...params] = candidate.split(';')
      let quality = 1
      for (const param of params) {
        const [name, value] = param.split('=')
        if (name?.trim().toLowerCase() !== 'q') continue
        const parsed = Number(value)
        if (Number.isFinite(parsed)) quality = parsed
      }
      return { tag: tag ?? '', quality, index }
    })
    .filter(candidate => candidate.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
  for (const candidate of ranked) {
    const locale = normalizeLoginLocale(candidate.tag)
    if (locale) return locale
  }
  return 'zh'
}

function localized(source: string, locale: LoginLocale): string {
  const entry = TEXT[source as keyof typeof TEXT]
  return locale === 'zh' ? source : entry?.[locale] ?? entry?.en ?? source
}

/** Localize a complete server-rendered page, including its inline scripts. */
export function localizeLoginPage(html: string, locale: LoginLocale): string {
  let out = html
  const sources = Object.keys(TEXT).sort((a, b) => b.length - a.length)
  for (const source of sources) out = out.replaceAll(source, localized(source, locale))
  return out.replace('<html lang="zh-CN">', `<html lang="${locale === 'zh' ? 'zh-CN' : locale}" data-locale="${locale}">`)
}

/** Client-side locale switching without a reload or external resources. */
export const LOGIN_I18N_SCRIPT = `
(function () {
  var dictionaries = ${JSON.stringify(TEXT)};
  var reverse = {};
  Object.keys(dictionaries).forEach(function (source) {
    reverse[source] = source;
    reverse[dictionaries[source].en] = source;
    reverse[dictionaries[source].ru] = source;
  });
  var select = document.getElementById('locale');
  var lang = document.documentElement.dataset.locale || 'zh';
  try {
    var saved = localStorage.getItem('dsh-login.locale');
    var fromUrl = new URLSearchParams(location.search).get('lang');
    if (fromUrl === 'zh' || fromUrl === 'en' || fromUrl === 'ru') lang = fromUrl;
    else if (saved === 'zh' || saved === 'en' || saved === 'ru') lang = saved;
  } catch (_) {}

  function translate(source) {
    source = reverse[source] || source;
    var entry = dictionaries[source];
    if (!entry) return source;
    return lang === 'zh' ? source : entry[lang] || entry.en || source;
  }

  function applyLocale(next, persist) {
    lang = next;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    document.documentElement.dataset.locale = lang;
    if (select) select.value = lang;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var tag = node.parentElement && node.parentElement.tagName;
        return tag === 'SCRIPT' || tag === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) {
      var node = walker.currentNode;
      var source = reverse[node.nodeValue.trim()];
      if (source) node.nodeValue = translate(source);
    }
    document.querySelectorAll('[placeholder]').forEach(function (el) {
      var source = reverse[el.getAttribute('placeholder')];
      if (source) el.setAttribute('placeholder', translate(source));
    });
    var titleSource = reverse[document.title];
    if (titleSource) document.title = translate(titleSource);
    if (persist) {
      try { localStorage.setItem('dsh-login.locale', lang); } catch (_) {}
      var url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    }
  }

  window.dshLoginTranslate = translate;
  if (select) select.addEventListener('change', function () { applyLocale(select.value, true); });
  applyLocale(lang, false);
})();
`

/** Language selector embedded next to the credentials form. */
export const LOGIN_LOCALE_SELECT = `
        <div class="field">
          <select id="locale" aria-label="Language" style="width:100%;padding:12px 14px;border:1px solid var(--lt-line);border-radius:10px;background:var(--lt-inset);color:var(--lt-text);font:inherit;margin-bottom:12px">
            <option value="zh">中文</option>
            <option value="en">English</option>
            <option value="ru">Русский</option>
          </select>
        </div>`
