'use client'
import { useState, useEffect } from 'react'
import { getInterviews, getCandidates, saveCandidate, getSettings, Interview } from '@/lib/store'
import { v4 as uuid } from 'uuid'

export default function SendPage() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [emailsRaw, setEmailsRaw] = useState('')
  const [sender, setSender] = useState('onboarding@resend.dev')
  const [apiKey, setApiKey] = useState('')
  const [log, setLog] = useState<{email:string, status:string}[]>([])
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setInterviews(getInterviews())
    const s = getSettings()
    if (s.resendKey) setApiKey(s.resendKey)
    if (s.senderEmail) setSender(s.senderEmail)
  }, [])

  const send = async () => {
    if (!selectedId) { alert('Select an interview'); return }
    if (!apiKey.trim()) { alert('Enter your Resend API key (or save it in Settings)'); return }
    const iv = interviews.find(i => i.id === selectedId)!
    const emails = emailsRaw.split(/[\n,]+/).map(e => e.trim()).filter(e => e.includes('@'))
    if (!emails.length) { alert('Add at least one email'); return }

    setSending(true); setLog([])
    const payload = emails.map(email => ({ email, candidateId: uuid() }))

    // Save candidates as "sent"
    payload.forEach(({ email, candidateId }) => {
      if (!getCandidates().find(c => c.email === email && c.interviewId === selectedId)) {
        saveCandidate({ id: candidateId, email, interviewId: selectedId, interviewTitle: iv.title, status: 'sent', answers: [], score: null, evalText: '', sentAt: Date.now() })
      }
    })

    try {
      const res = await fetch('/api/send-invite', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: payload, interview: iv, sender, apiKey })
      })
      const data = await res.json()
      const results = Object.entries(data.results || {}).map(([email, status]) => ({ email, status: status as string }))
      setLog(results)
    } catch (e: any) {
      setLog(emails.map(email => ({ email, status: 'error: ' + e.message })))
    }
    setSending(false)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Send invites</div>
        <div className="page-desc">Candidates get a real email with their personal interview link</div>
      </div>

      <div className="card" style={{background:'var(--purple-light)', border:'1px solid var(--border)'}}>
        <div className="card-title">📧 Resend setup</div>
        <div className="form-col">
          <label>Resend API key</label>
          <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="re_xxxxxxxxxxxx" />
        </div>
        <div className="form-col">
          <label>Sender email (use onboarding@resend.dev for testing)</label>
          <input type="email" value={sender} onChange={e => setSender(e.target.value)} />
        </div>
        <div style={{fontSize:12, color:'var(--text2)', marginTop:4}}>
          Get free key: <strong>resend.com</strong> → API Keys → Create. Save it permanently in Settings.
        </div>
      </div>

      <div className="card">
        <div className="form-col">
          <label>Select interview</label>
          <select value={selectedId} onChange={e => setSelectedId(e.target.value)}>
            <option value="">— choose an interview —</option>
            {interviews.map(iv => <option key={iv.id} value={iv.id}>{iv.title}</option>)}
          </select>
        </div>
        <div className="form-col">
          <label>Candidate emails — one per line, no limit</label>
          <textarea value={emailsRaw} onChange={e => setEmailsRaw(e.target.value)} placeholder={"ravi@example.com\npriya@startup.in\namir@company.com"} style={{minHeight:100}} />
        </div>
        <button className="btn btn-primary btn-full" onClick={send} disabled={sending}>
          {sending ? 'Sending...' : `Send invites via email`}
        </button>
      </div>

      {log.length > 0 && (
        <div className="card">
          <div className="card-title">Send results</div>
          {log.map((l, i) => (
            <div key={i} style={{display:'flex', alignItems:'center', gap:10, padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:13}}>
              <span style={{color: l.status === 'sent' ? 'var(--success)' : 'var(--danger)'}}>{l.status === 'sent' ? '✓' : '✗'}</span>
              <span>{l.email}</span>
              <span style={{marginLeft:'auto', fontSize:11, color:'var(--text3)'}}>{l.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
