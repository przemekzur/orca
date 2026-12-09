import React from 'react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { cn } from '@/lib/class-names'
import type { ProviderAppChatRow as ProviderAppChatRowModel } from '../../../../../../shared/sidebar-list/row-types'
import { openProviderAppChat } from './provider-app-chat-open'

/** One chat the Claude or Codex app lists for this project; click opens it in Orca. */
export function ProviderAppChatRow({ row }: { row: ProviderAppChatRowModel }): React.JSX.Element {
  const { chat, repo } = row
  return (
    <button
      type="button"
      title={chat.title}
      onClick={() => void openProviderAppChat(chat, repo)}
      className={cn(
        'flex h-7 w-full items-center gap-2 rounded-md pr-2 text-left text-[13px] text-sidebar-foreground',
        'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
        row.depth > 0 ? 'pl-7' : 'pl-2'
      )}
    >
      <AgentIcon agent={chat.agent} size={12} />
      <span className="min-w-0 flex-1 truncate">{chat.title}</span>
    </button>
  )
}
