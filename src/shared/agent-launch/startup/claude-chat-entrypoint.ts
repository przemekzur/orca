import { overlayEnvironmentVariables } from '../../shell/launch/environment-overlay'

export const CLAUDE_ENTRYPOINT_ENV = 'CLAUDE_CODE_ENTRYPOINT'
const ORCA_CLAUDE_CHAT_ENTRYPOINT = 'orca'
/** Claude Code's default for `claude -p` and Agent SDK runs; transcripts record it per turn. */
export const CLAUDE_HEADLESS_ENTRYPOINT = 'sdk-cli'

/** Only structured chats own this identity; other Claude processes retain their CLI default. */
export function withOrcaClaudeChatEntrypoint(
  env: Readonly<Record<string, string>>,
  platform: NodeJS.Platform
): Record<string, string> {
  return overlayEnvironmentVariables(
    env,
    { [CLAUDE_ENTRYPOINT_ENV]: ORCA_CLAUDE_CHAT_ENTRYPOINT },
    platform
  )
}

/** Null until a turn names its entrypoint; false once any turn came from an interactive client. */
export function stillHeadless(headless: boolean | null, entrypoint: unknown): boolean | null {
  return typeof entrypoint === 'string'
    ? (headless ?? true) && entrypoint === CLAUDE_HEADLESS_ENTRYPOINT
    : headless
}
