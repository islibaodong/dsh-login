import { describe, expect, it } from 'vitest'
import { renderLoginPage, renderSetupPage } from '../src/http/login-page.ts'

describe('renderLoginPage', () => {
  const html = renderLoginPage()

  it('returns a complete HTML document', () => {
    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('</html>')
  })

  it('contains username and password input fields', () => {
    expect(html).toContain('name="username"')
    expect(html).toContain('autocomplete="username"')
    expect(html).toContain('type="password"')
    expect(html).toContain('id="password"')
  })

  it('contains a submit button', () => {
    expect(html).toContain('type="submit"')
  })

  it('sends {username, password} to the login endpoint', () => {
    expect(html).toContain('/api/auth/login')
    expect(html).toMatch(/JSON\.stringify\(\{\s*username/)
  })

  it('is self-contained with no external resources', () => {
    expect(html).not.toContain('src="http')
    expect(html).not.toContain('href="http')
    expect(html).not.toContain('<link')
  })

  it('uses a dark background color', () => {
    expect(html).toContain('background')
    expect(html).toMatch(/dark|#1|#0|#2[0-9a-f]/i)
  })
})

describe('renderSetupPage', () => {
  const html = renderSetupPage()

  it('returns a complete HTML document with a username field', () => {
    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('name="username"')
    expect(html).toContain('autocomplete="username"')
  })

  it('POSTs {username, password} to the setup endpoint', () => {
    expect(html).toContain('/api/auth/setup')
    expect(html).toMatch(/JSON\.stringify\(\{\s*username/)
  })

  it('keeps the password confirmation flow', () => {
    expect(html).toContain('id="confirm"')
  })
})

import { negotiateLoginLocale } from '../src/http/login-i18n.ts'

describe('login page localization', () => {
  it('renders the English page and selector', () => {
    const html = renderLoginPage('en')
    expect(html).toContain('lang="en"')
    expect(html).toContain('Sign in to DSH')
    expect(html).toContain('Username')
    expect(html).toContain('Password')
    expect(html).toContain('value="zh"')
    expect(html).toContain('value="en"')
    expect(html).toContain('value="ru"')
    expect(html).toContain('localStorage.setItem')
  })

  it('renders the Russian page and selector', () => {
    const html = renderLoginPage('ru')
    expect(html).toContain('lang="ru"')
    expect(html).toContain('Войти в DSH')
    expect(html).toContain('Имя пользователя')
    expect(html).toContain('Пароль')
    expect(html).toContain('Русский')
  })

  it('resolves translated strings back to the source for live locale switches', () => {
    const html = renderLoginPage('en')
    expect(html).toContain('source = reverse[source] || source;')
    expect(html).toContain('window.dshLoginTranslate')
  })

  it('localizes the setup page', () => {
    const html = renderSetupPage('ru')
    expect(html).toContain('Настройка DSH')
    expect(html).toContain('Создать аккаунт')
  })

  it('honours the browser language', () => {
    expect(negotiateLoginLocale('ru-RU,ru;q=0.9,en;q=0.8')).toBe('ru')
    expect(negotiateLoginLocale('en-US,en;q=0.9')).toBe('en')
    expect(negotiateLoginLocale('fr-FR,fr;q=0.9')).toBe('zh')
    expect(negotiateLoginLocale('en;q=0.5, zh-CN;q=0.9')).toBe('zh')
    expect(negotiateLoginLocale('fr;q=0.9, en;q=0.1, ru;q=0.5')).toBe('ru')
    expect(negotiateLoginLocale('en;q=0, ru;q=0.8')).toBe('ru')
  })
})
