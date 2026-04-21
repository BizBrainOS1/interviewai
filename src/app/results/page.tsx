'use client'
import { useState, useEffect } from 'react'
import { getCandidates, getInterviews, saveCandidate, Candidate, Interview } from '@/lib/store'

export default function ResultsPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [selected, setSelected] = useState<Candidate | null>(null)
  const [evaluating, setEvaluating] = useState(false)

  const load = () => { setCandidates(getCandidates()); setInterviews(getInterviews()) }
  useEffect(() => { load() }, [])

  const getIv = (id: string) => interviews.find(i => i.id === id)

  const runEval = async (c: Candidate) => {
    const iv = getIv(c.interviewId)
    if (!iv) return
    setEvaluating(true)
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: iv.questions, answers: c.answers, rules: iv.rules, email: c.email })
      })
      const data = await res.json()
      if (data.text) {
        const updated = { ...c, evalText: data.text, score: data.score }
        saveCandidate(updated); setSelected(updated); load()
      }
    } catch (e: any) { alert(e.message) }
    setEvaluating(false)
  }

  if (selected) {
    const iv = getIv(selected.interviewId)
    return (
      <div className="page">
        <button className="btn btn-sm" onClick={() => { setSelected(null); load() }} style={{marginBottom:16}}>← Back to all results</button>
        <div className="card">
          <div style={{display:'flex', alignItems:'center', gap:12, marginBottom:16}}>
            <div className="avatar" style={{width:40, height:40, fontSize:14}}>{selected.email.slice(0,2).toUpperCase()}</div>
            <div>
              <div style={{fontSize:15, fontWeight:700}}>{selected.email}</div>
              <div style={{fontSize:12, color:'var(--text2)'}}>{selected.interviewTitle}</div>
            </div>
            <span className={`badge badge-${selected.status}`} style={{marginLeft:'auto'}}>{selected.status}{selected.score !== null ? ` · ${selected.score}%` : ''}</span>
          </div>

          {selected.answers.length > 0 && iv && (
            <>
              <div className="divider"/>
              <div style={{fontSize:12, fontWeight:700, marginBottom:12, color:'var(--text2)'}}>ANSWERS & TRANSCRIPTS</div>
              {iv.questions.map((q, i) => (
                <div key={i} style={{marginBottom:16}}>
                  <div style={{fontSize:12, fontWeight:600, color:'var(--text2)', marginBottom:4}}>Q{i+1}: {q}</div>
                  <div style={{fontSize:13, lineHeight:1.6, padding:'10px 12px', background:'var(--bg2)', borderRadius:'var(--radius-sm)'}}>
                    {selected.answers[i] || <em style={{color:'var(--text3)'}}>No answer</em>}
                  </div>
                </div>
              ))}
            </>
          )}

          {selected.evalText ? (
            <div className="ai-box">
              <div className="ai-label">AI evaluation</div>
              <div className="ai-text" dangerouslySetInnerHTML={{__html: selected.evalText.replace(/\n/g,'<br/>')}} />
            </div>
          ) : selected.status === 'done' ? (
            <button className="btn btn-primary btn-sm" onClick={() => runEval(selected)} disabled={evaluating} style={{marginTop:12}}>
              {evaluating ? 'Evaluating...' : '✦ Run AI evaluation'}
            </button>
          ) : (
            <div style={{fontSize:12, color:'var(--text3)', marginTop:12}}>Candidate hasn't completed the interview yet.</div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Results</div>
        <div className="page-desc">Click any candidate to view transcripts and AI evaluation</div>
      </div>
      {candidates.length === 0 && <div className="empty">No candidates yet. Send invites to get started.</div>}
      {candidates.map(c => (
        <div key={c.id} className="cand-row" onClick={() => setSelected(c)}>
          <div className="avatar">{c.email.slice(0,2).toUpperCase()}</div>
          <div style={{flex:1}}>
            <div style={{fontSize:13, fontWeight:600}}>{c.email}</div>
            <div style={{fontSize:12, color:'var(--text2)'}}>{c.interviewTitle}</div>
            {c.score !== null && <div className="score-bar"><div className="score-fill" style={{width:c.score+'%'}}></div></div>}
          </div>
          <span className={`badge badge-${c.status}`}>{c.status}{c.score !== null ? ` · ${c.score}%` : ''}</span>
        </div>
      ))}
    </div>
  )
}
