import { useEffect, useMemo, useState } from 'react'
import type { ProviderAppChat } from '../../../../../../shared/ai-vault/contracts/provider-app-chat-types'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import {
  groupProviderAppChatsByRepo,
  type ProviderAppChatEntry
} from '../../../../../../shared/sidebar-list/provider-app-chat-rows'

const NO_CHATS: readonly ProviderAppChat[] = []
const NO_ENTRIES: ReadonlyMap<string, readonly ProviderAppChatEntry[]> = new Map()

function sameChats(a: readonly ProviderAppChat[], b: readonly ProviderAppChat[]): boolean {
  return a.length === b.length && JSON.stringify(a) === JSON.stringify(b)
}

/** The Claude and Codex apps' own chat lists, filed under projects; re-read whenever Orca regains focus. */
export function useProviderAppChatsByRepo(
  repos: readonly Repo[],
  defaultHostId: ExecutionHostId,
  enabled: boolean
): ReadonlyMap<string, readonly ProviderAppChatEntry[]> {
  const [chats, setChats] = useState<readonly ProviderAppChat[]>(NO_CHATS)
  useEffect(() => {
    if (!enabled) {
      return
    }
    let disposed = false
    const load = (): void => {
      if (document.visibilityState !== 'visible') {
        return
      }
      void window.api.aiVault
        .listProviderAppChats?.()
        .then((list) => {
          if (!disposed) {
            setChats((current) => (sameChats(current, list.chats) ? current : list.chats))
          }
        })
        .catch(() => {})
    }
    load()
    const unsubscribeWindowFocus = window.api.aiVault.onWindowFocused?.(load)
    document.addEventListener('visibilitychange', load)
    return () => {
      disposed = true
      unsubscribeWindowFocus?.()
      document.removeEventListener('visibilitychange', load)
    }
  }, [enabled])
  return useMemo(
    () =>
      enabled && chats.length > 0
        ? groupProviderAppChatsByRepo(chats, repos, defaultHostId)
        : NO_ENTRIES,
    [chats, defaultHostId, enabled, repos]
  )
}
