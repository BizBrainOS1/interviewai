export interface Interview {
  id: string
  title: string
  timeLimit: number
  rules: string
  questions: string[]
  createdAt: number
}

export interface Candidate {
  id: string
  email: string
  interviewId: string
  interviewTitle: string
  status: 'sent' | 'done'
  answers: string[]
  score: number | null
  evalText: string
  videoUrl?: string
  sentAt: number
  completedAt?: number
}

const INTERVIEWS_KEY = 'iai_interviews'
const CANDIDATES_KEY = 'iai_candidates'

export function getInterviews(): Interview[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(INTERVIEWS_KEY) || '[]') } catch { return [] }
}

export function saveInterview(iv: Interview) {
  const list = getInterviews()
  const idx = list.findIndex(i => i.id === iv.id)
  if (idx >= 0) list[idx] = iv; else list.push(iv)
  localStorage.setItem(INTERVIEWS_KEY, JSON.stringify(list))
}

export function deleteInterview(id: string) {
  localStorage.setItem(INTERVIEWS_KEY, JSON.stringify(getInterviews().filter(i => i.id !== id)))
}

export function getCandidates(): Candidate[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(CANDIDATES_KEY) || '[]') } catch { return [] }
}

export function saveCandidate(c: Candidate) {
  const list = getCandidates()
  const idx = list.findIndex(x => x.id === c.id)
  if (idx >= 0) list[idx] = c; else list.push(c)
  localStorage.setItem(CANDIDATES_KEY, JSON.stringify(list))
}

export function getSettings() {
  if (typeof window === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem('iai_settings') || '{}') } catch { return {} }
}

export function saveSettings(s: Record<string, string>) {
  localStorage.setItem('iai_settings', JSON.stringify(s))
}
