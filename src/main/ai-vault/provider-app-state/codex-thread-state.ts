import { readdir } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import type { AiVaultSessionProviderApp } from '../../../shared/ai-vault/contracts/ai-vault-types'
import type {
  CodexThreadStatesQuery,
  CodexThreadStatesRead
} from '../../foreign-sqlite-readers/codex-thread-states-result'
import { readCodexThreadStatesInWorker } from '../../foreign-sqlite-readers/foreign-sqlite-reader-spawn'

const STATE_DB_FILE = /^state_(\d+)\.sqlite$/
const SESSION_DIRS = new Set(['sessions', 'archived_sessions'])
const AUTOMATION_CACHE_MAX_DATABASES = 16

// A thread's source never changes, so later reads ask the worker only for new ids and archived ones.
const automationByDatabase = new Map<string, Map<string, boolean>>()

/** The Codex home a rollout lives under, live or archived. */
export function codexHomeOfRollout(rolloutPath: string): string | null {
  let dir = dirname(rolloutPath)
  while (dir && dirname(dir) !== dir) {
    if (SESSION_DIRS.has(basename(dir))) {
      return dirname(dir)
    }
    dir = dirname(dir)
  }
  return null
}

/** Codex's own thread state database, newest schema version first. */
export async function codexStateDatabasePath(codexHome: string): Promise<string | null> {
  const names = await readdir(codexHome).catch(() => [])
  let best: { version: number; name: string } | null = null
  for (const name of names) {
    const match = STATE_DB_FILE.exec(name)
    const version = match ? Number(match[1]) : Number.NaN
    if (Number.isFinite(version) && (!best || version > best.version)) {
      best = { version, name }
    }
  }
  return best ? join(codexHome, best.name) : null
}

/** Thread id -> Codex's view of it, for the ids asked; empty when the database is unreadable. */
export async function readCodexThreadStates(
  codexHome: string,
  threadIds: readonly string[],
  readInWorker: (query: CodexThreadStatesQuery) => Promise<CodexThreadStatesRead> = (query) =>
    readCodexThreadStatesInWorker(query)
): Promise<Map<string, AiVaultSessionProviderApp>> {
  const states = new Map<string, AiVaultSessionProviderApp>()
  const dbPath = threadIds.length === 0 ? null : await codexStateDatabasePath(codexHome)
  if (!dbPath) {
    return states
  }
  const automation = automationCacheFor(dbPath)
  const read = await readInWorker({
    dbPath,
    threadIds: threadIds.filter((id) => !automation.has(id))
  })
  if (!read.ok) {
    return states
  }
  for (const [id, isAutomation] of read.automation) {
    automation.set(id, isAutomation)
  }
  const archived = new Set(read.archived)
  for (const id of threadIds) {
    const isAutomation = automation.get(id)
    if (isAutomation !== undefined) {
      states.set(id, { automation: isAutomation, archived: archived.has(id) })
    }
  }
  return states
}

function automationCacheFor(dbPath: string): Map<string, boolean> {
  let cache = automationByDatabase.get(dbPath)
  if (!cache) {
    if (automationByDatabase.size >= AUTOMATION_CACHE_MAX_DATABASES) {
      automationByDatabase.clear()
    }
    cache = new Map()
    automationByDatabase.set(dbPath, cache)
  }
  return cache
}
