export type Agent = 'codex' | 'claude' | 'gemini'
export type Activity = {
  key: string
  seed?: number
  title: string
  agent: string
  state: 'waiting' | 'blocked' | 'working' | 'done' | 'failed'
  since: number
}
export type Board = { id: string; name: string; agents: Activity[] }
export type Session = { sessionId: string; agent: Agent; title: string; updatedAt: number; running: boolean }
export type Start = { id: string; agent: Agent; prompt: string }
export type Resume = { id: string; agent: Agent; sessionId: string }

declare module 'orca' {
  interface PluginRequests {
    'pod.board': { output: Board | null }
    'pod.history': { input: { id: string }; output: Session[] }
    'pod.start': { input: Start; output: { started: boolean } }
    'pod.resume': { input: Resume; output: { started: boolean } }
  }
  interface PluginPanelEvents {
    'pod.changed': { workspace: boolean }
  }
}
