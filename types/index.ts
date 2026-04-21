export interface Interview {
  id: string
  title: string
  timeLimit: number
  rules: string
  questions: string[]
  createdAt: string
}

export interface Candidate {
  id: string
  email: string
  interviewId: string
  interviewTitle: string
  status: 'sent' | 'started' | 'done'
  answers: string[]
  score: number | null
  evalText: string
  sentAt: string
  completedAt?: string
}
