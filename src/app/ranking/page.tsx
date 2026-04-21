'use client'
import { useState, useEffect } from 'react'
import { getCandidates, getInterviews, Interview, Candidate } from '@/lib/store'

export default function RankingPage() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [ranked, setRanked] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => { setInterviews(getInterviews()) }, [])

  const run = async () => {
    if (!selectedId) { alert('Select an interview'); return }
    const iv = interviews.find(i => i.id === selectedId)!
    const cands = getCandidates().filter(c => c.interviewId === selectedId && c.status === 'done')
    if (!cands.length) { alert('No completed candidates for this interview yet'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/rank', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidates: cands, interview: iv })
      })
      const data = await res.json()
      if (data.ranked) setRanked(data.ranked)
      else alert('Error: ' + data.error)
    } catch (e: any) { alert(e.message) }
    setLoading(false)
  }

  const medals = ['rank-gold','rank-silver','rank-bronze']
  const decisionBadge = (d: string) => d.includes('Strong') ? 'badge-done' : d === 'Yes' ? 'badge-sent' : 'badge-pending'

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">AI ranker</div>
        <div className="page-desc">Instantly rank all candidates by your criteria</div>
      </div>
      <div className="card" style={{background:'var(--purple-light)'}}>
        <div className="form-col">
          <label>Select interview to rank</label>
          <select value={selectedId} onChange={e => setSelectedId(e.target.value)}>
            <option value="">— choose —</option>
            {interviews.map(iv => <option key={iv.id} value={iv.id}>{iv.title}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" onClick={run} disabled={loading}>
          {loading ? 'Ranking candidates...' : '✦ Rank all candidates with AI'}
        </button>
      </div>
      {ranked.length > 0 && ranked.map((c, i) => (
        <div key={i} className="rank-card">
          <div className={`rank-num ${medals[i] || ''}`}>#{c.rank}</div>
          <div style={{flex:1}}>
            <div style={{fontSize:13, fontWeight:600}}>{c.email}</div>
            <div style={{fontSize:12, color:'var(--text2)', marginTop:2}}>{c.verdict}</div>
            <div className="score-bar"><div className="score-fill" style={{width:c.score+'%'}}></div></div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:18, fontWeight:700}}>{c.score}%</div>
            <span className={`badge ${decisionBadge(c.decision)}`}>{c.decision}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
