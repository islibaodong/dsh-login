import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { CredentialProvider, CredentialRef } from '@deepseek-ai/dsh-credentials'

export interface UserRecord {
  username: string
  hash: string
  salt: string
  isAdmin: boolean
  createdAt: number
  /** Epoch ms of the user's most recent successful login; absent = never. */
  lastLoginAt?: number
  /** Disabled accounts cannot log in; absent on legacy records (= false). */
  disabled?: boolean
}

const USERNAME_PATTERN = /^(?:[a-zA-Z0-9_-]{1,32}|[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,64})$/
const CREDENTIAL_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/
const KEY_LEN = 64

/**
 * Build the `_USERS` credential ref locally without importing any host
 * runtime module (`credentialRef` from dsh-credentials lives in a host package
 * we must not import at runtime). Non-identifier config values are mapped
 * deterministically to a valid `U_<sha256>` ref instead of throwing during
 * plugin startup (which would abort apply after cordis.patch.yml disabled
 * nothing — keeping native runtime alive — or fail the row).
 */
export function usersCredentialRef(password: string): CredentialRef {
  const raw = `${password}_USERS`
  if (CREDENTIAL_REF_PATTERN.test(raw)) return raw as CredentialRef
  const digest = createHash('sha256').update(raw, 'utf8').digest('hex').slice(0, 32)
  return `U_${digest}` as CredentialRef
}

/**
 * Fail-closed signal: the user store could not be read or parsed. Callers must
 * NEVER treat this as "no users yet" (which would expose unauthenticated
 * first-time admin setup over an existing or unreadable account list).
 */
export class CredentialStorageError extends Error {
  override readonly name = 'CredentialStorageError'
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
  }
}

/** Raised by createFirstAdmin when users already exist (race-safe gate). */
export class UsersAlreadyExistError extends Error {
  override readonly name = 'UsersAlreadyExistError'
  constructor() {
    super('users already exist')
  }
}

function hashPassword(password: string, saltHex: string): string {
  return scryptSync(password, Buffer.from(saltHex, 'hex'), KEY_LEN).toString('hex')
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
}

function parseStoredUsers(value: string): UserRecord[] {
  if (value.trim() === '') throw new CredentialStorageError('stored user list is blank')
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch (cause) {
    throw new CredentialStorageError('stored user list is not valid JSON', { cause })
  }
  if (!Array.isArray(parsed)) throw new CredentialStorageError('stored user list is not an array')
  for (const item of parsed) {
    if (item === null || typeof item !== 'object') throw new CredentialStorageError('stored user entry is not an object')
    const record = item as Record<string, unknown>
    if (typeof record.username !== 'string' || record.username.length === 0
      || typeof record.salt !== 'string' || record.salt.length === 0
      || typeof record.hash !== 'string' || record.hash.length === 0
      || typeof record.isAdmin !== 'boolean') {
      throw new CredentialStorageError('stored user entry has invalid fields')
    }
  }
  return parsed as UserRecord[]
}

export class UserStore {
  /**
   * Serialize all read-modify-write mutations so concurrent requests (two
   * first-time setups, or login `touchLastLogin` overlapping `create` /
   * `setPassword`) never overwrite each other's credential snapshot.
   */
  private writeChain: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly credentials: CredentialProvider,
    private readonly ref: CredentialRef,
  ) {}

  private runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.writeChain.then(fn, fn)
    this.writeChain = run.then(() => undefined, () => undefined)
    return run
  }

  private async readRecords(): Promise<UserRecord[]> {
    let resolved
    try {
      resolved = await this.credentials.resolve(this.ref)
    } catch (cause) {
      throw new CredentialStorageError('credential backend read failed', { cause })
    }
    if (resolved === undefined) return []
    return parseStoredUsers(resolved.value)
  }

  private async writeRecords(records: UserRecord[]): Promise<void> {
    try {
      await this.credentials.set(this.ref, JSON.stringify(records))
    } catch (cause) {
      throw new CredentialStorageError('credential backend write failed', { cause })
    }
  }

  async list(): Promise<UserRecord[]> {
    return this.readRecords()
  }

  async isEmpty(): Promise<boolean> {
    return (await this.readRecords()).length === 0
  }

  async create(username: string, password: string, isAdmin: boolean): Promise<UserRecord> {
    return this.runExclusive(async () => {
      if (!USERNAME_PATTERN.test(username)) throw new Error('invalid username')
      if (password.length === 0) throw new Error('password must not be empty')
      const records = await this.readRecords()
      if (records.some(u => u.username === username)) throw new Error(`user "${username}" already exists`)
      const salt = randomBytes(16).toString('hex')
      const record: UserRecord = {
        username, salt, hash: hashPassword(password, salt),
        isAdmin: records.length === 0 ? true : isAdmin,
        createdAt: Date.now(),
      }
      await this.writeRecords([...records, record])
      return record
    })
  }

  /**
   * Atomic first-time admin creation. Re-checks emptiness INSIDE the write
   * lock so two concurrent POST /api/auth/setup calls cannot both create an
   * admin (or the second clobber the first). Throws UsersAlreadyExistError
   * when any user already exists and CredentialStorageError on store failure.
   */
  async createFirstAdmin(username: string, password: string): Promise<UserRecord> {
    return this.runExclusive(async () => {
      if (!USERNAME_PATTERN.test(username)) throw new Error('invalid username')
      if (password.length === 0) throw new Error('password must not be empty')
      const records = await this.readRecords()
      if (records.length !== 0) throw new UsersAlreadyExistError()
      const salt = randomBytes(16).toString('hex')
      const record: UserRecord = {
        username, salt, hash: hashPassword(password, salt),
        isAdmin: true,
        createdAt: Date.now(),
      }
      await this.writeRecords([record])
      return record
    })
  }

  async verify(username: string, password: string): Promise<UserRecord | undefined> {
    const record = (await this.readRecords()).find(u => u.username === username)
    if (record === undefined) return undefined
    // Disabled accounts fail closed with the same generic miss as unknown
    // users — no signal that the account exists.
    if (record.disabled === true) return undefined
    return constantTimeEqualHex(hashPassword(password, record.salt), record.hash) ? record : undefined
  }

  /**
   * Set or clear the disabled flag for `username`. The caller (admin API)
   * owns the last-enabled-admin guard and session revocation.
   */
  async setDisabled(username: string, disabled: boolean): Promise<void> {
    return this.runExclusive(async () => {
      const records = await this.readRecords()
      const record = records.find(u => u.username === username)
      if (record === undefined) throw new Error(`unknown user "${username}"`)
      if (disabled) record.disabled = true
      else delete record.disabled
      await this.writeRecords(records)
    })
  }

  /**
   * Stamp `lastLoginAt` for a verified login. Best-effort audit field:
   * unknown users are a silent no-op so this can never fail a login.
   */
  async touchLastLogin(username: string): Promise<void> {
    return this.runExclusive(async () => {
      const records = await this.readRecords()
      const record = records.find(u => u.username === username)
      if (record === undefined) return
      record.lastLoginAt = Date.now()
      await this.writeRecords(records)
    })
  }

  async setPassword(username: string, password: string): Promise<void> {
    return this.runExclusive(async () => {
      if (password.length === 0) throw new Error('password must not be empty')
      const records = await this.readRecords()
      const record = records.find(u => u.username === username)
      if (record === undefined) throw new Error(`unknown user "${username}"`)
      record.salt = randomBytes(16).toString('hex')
      record.hash = hashPassword(password, record.salt)
      await this.writeRecords(records)
    })
  }

  async remove(username: string): Promise<void> {
    return this.runExclusive(async () => {
      const records = await this.readRecords()
      const next = records.filter(u => u.username !== username)
      if (next.length === records.length) throw new Error(`unknown user "${username}"`)
      await this.writeRecords(next)
    })
  }
}
