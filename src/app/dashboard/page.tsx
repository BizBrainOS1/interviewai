'use client'
import { useState, useEffect } from 'react'
import { getCandidates, getInterviews } from '@/lib/store'
import Link from 'next/link'

export default function DashboardPage() {
  const [candidates, setCandidates] = useState<any[]>([])
  const [interviews, setInterviews] = useState<any[]>([])

  useEffect(() => { setCandidates(getCandidates()); setInterviews(getInterviews()) }, [])

  const done = candidates.filter(c => c.status === 'done')
  const scored = done.filter(c => c.score !== null)
  const avg = scored.length ? Math.round(scored.reduce((a, c) => a + c.score, 0) / scored.length) : null

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Dashboard</div>
        <div className="page-desc">Overview of all your interviews and candidates</div>
      </div>
      <div className="metrics-grid">
        <div className="metric-card"><div className="metric-val">{interviews.length}</div><div className="metric-label">Interviews</div></div>
        <div className="metric-card"><div className="metric-val">{candidates.length}</div><div className="metric-label">Candidates sent</div></div>
        <div className="metric-card"><div className="metric-val">{avg !== null ? avg+'%' : '—'}</div><div className="metric-label">Avg AI score</div></div>
      </div>
      <div className="card">
        <div className="card-title">Recent candidates</div>
        {candidates.length === 0 && <div className="empty">No candidates yet. <Link href="/create" style={{color:'var(--purple)'}}>Create an interview</Link> to get started.</div>}
        {candidates.slice(-6).reverse().map(c => (
          <Link key={c.id} href="/results">
            <div className="cand-row">
              <div className="avatar">{c.email.slice(0,2).toUpperCase()}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:13, fontWeight:600}}>{c.email}</div>
                <div style={{fontSize:12, color:'var(--text2)'}}>{c.interviewTitle}</div>
              </div>
              <span className={`badge badge-${c.status}`}>{c.status}{c.score !== null ? ` · ${c.score}%` : ''}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
