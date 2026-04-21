import fs from 'fs'
import path from 'path'
import { Interview, Candidate } from '@/types'

const DATA_DIR = path.join(process.cwd(), '.data')

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
}

function readJSON<T>(file: string, fallback: T): T {
  ensureDir()
  const fp = path.join(DATA_DIR, file)
  if (!fs.existsSync(fp)) return fallback
  return JSON.parse(fs.readFileSync(fp, 'utf-8'))
}

function writeJSON(file: string, data: unknown) {
  ensureDir()
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2))
}

export const db = {
  getInterviews: (): Interview[] => readJSON('interviews.json', []),
  saveInterview: (iv: Interview) => {
    const all = db.getInterviews()
    const idx = all.findIndex(i => i.id === iv.id)
    if (idx >= 0) all[idx] = iv; else all.push(iv)
    writeJSON('interviews.json', all)
  },
  deleteInterview: (id: string) => {
    writeJSON('interviews.json', db.getInterviews().filter(i => i.id !== id))
  },

  getCandidates: (): Candidate[] => readJSON('candidates.json', []),
  saveCandidate: (c: Candidate) => {
    const all = db.getCandidates()
    const idx = all.findIndex(x => x.id === c.id)
    if (idx >= 0) all[idx] = c; else all.push(c)
    writeJSON('candidates.json', all)
  },
  getCandidate: (id: string): Candidate | null =>
    db.getCandidates().find(c => c.id === id) ?? null,
  getInterview: (id: string): Interview | null =>
    db.getInterviews().find(i => i.id === id) ?? null,
}
