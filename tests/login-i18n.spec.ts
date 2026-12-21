import vm from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { LOGIN_I18N_SCRIPT } from '../src/http/login-i18n.ts'

/** Execute the actual inline locale-switching script against a tiny DOM stub. */
function makeBrowser(initial: 'zh' | 'en' | 'ru') {
  const select = {
    value: initial,
    listener: undefined as undefined | (() => void),
    addEventListener(type: string, listener: () => void) {
      if (type === 'change') this.listener = listener
    },
  }
  const text = { nodeValue: 'Sign in', parentElement: { tagName: 'BUTTON' } }
  const placeholder = {
    value: 'Username',
    getAttribute(name: string) { return name === 'placeholder' ? this.value : null },
    setAttribute(name: string, value: string) { if (name === 'placeholder') this.value = value },
  }
  const document = {
    title: { zh: 'DSH 登录', en: 'DSH sign-in', ru: 'Вход в DSH' }[initial],
    documentElement: { lang: initial, dataset: { locale: initial } },
    body: {},
    getElementById: (id: string) => id === 'locale' ? select : null,
    createTreeWalker: () => {
      let seen = false
      return {
        currentNode: text,
        nextNode() {
          if (seen) return false
          seen = true
          return true
        },
      }
    },
    querySelectorAll: (_selector: string) => [placeholder],
  }
  const localStorage = {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
  }
  const history = { replaceState: vi.fn() }
  const context = {
    window: {} as { dshLoginTranslate?: (source: string) => string },
    document,
    localStorage,
    history,
    URL,
    URLSearchParams,
    location: new URL(`https://dsh.example/login?lang=${initial}`),
    NodeFilter: { SHOW_TEXT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 0 },
  }
  vm.runInNewContext(LOGIN_I18N_SCRIPT, context)
  return { context, select, text, placeholder, document, localStorage, history }
}

describe('live login-page locale switching', () => {
  it('translates text, placeholders, status messages and persists Russian', () => {
    const { context, select, text, placeholder, document, localStorage, history } = makeBrowser('en')
    const translate = context.window.dshLoginTranslate!
    expect(translate('Incorrect username or password')).toBe('Incorrect username or password')

    select.value = 'ru'
    select.listener!()

    expect(text.nodeValue).toBe('Войти')
    expect(placeholder.value).toBe('Имя пользователя')
    expect(document.title).toBe('Вход в DSH')
    expect(document.documentElement.lang).toBe('ru')
    expect(translate('Incorrect username or password')).toBe('Неверное имя пользователя или пароль')
    expect(localStorage.setItem).toHaveBeenCalledWith('dsh-login.locale', 'ru')
    const url = history.replaceState.mock.calls[0]![2] as URL
    expect(url.searchParams.get('lang')).toBe('ru')
  })

  it('switches from Russian back to Chinese and English without losing the source text', () => {
    const { context, select, text, placeholder, document } = makeBrowser('ru')
    const translate = context.window.dshLoginTranslate!
    expect(translate('Incorrect username or password')).toBe('Неверное имя пользователя или пароль')

    select.value = 'zh'
    select.listener!()
    expect(text.nodeValue).toBe('登录')
    expect(placeholder.value).toBe('用户名')
    expect(translate('Incorrect username or password')).toBe('用户名或密码错误')
    expect(document.title).toBe('DSH 登录')

    select.value = 'en'
    select.listener!()
    expect(text.nodeValue).toBe('Sign in')
    expect(placeholder.value).toBe('Username')
    expect(translate('Incorrect username or password')).toBe('Incorrect username or password')
  })

  it('keeps every English and Russian translation value unique', () => {
    const dictionaries = JSON.parse(
      LOGIN_I18N_SCRIPT.match(/var dictionaries = (\{.*?\});/s)![1]!,
    ) as Record<string, { en: string; ru: string }>
    for (const lang of ['en', 'ru'] as const) {
      const values = Object.values(dictionaries).map(entry => entry[lang])
      expect(new Set(values).size).toBe(values.length)
    }
  })
})
