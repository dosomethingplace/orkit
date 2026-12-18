export type Activity = {
  key: string
  seed?: number
  title: string
  agent: string
  state: 'waiting' | 'blocked' | 'working' | 'done' | 'failed'
  since: number
}
export type Board = { id: string; name: string; agents: Activity[] }
