'use client'
import { useState, useRef } from 'react'
import { saveInterview } from '@/lib/store'
import { v4 as uuid } from 'uuid'

export default function CreatePage() {
  const [title, setTitle] = useState('')
  const [timeLimit, setTimeLimit] = useState(20)
  const [rules, setRules] = useState('')
  const [questions, setQuestions] = useState<string[]>([])
  const [newQ, setNewQ] = useState('')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const recRef = useRef<any>(null)

  const toggleVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { alert('Use Chrome for voice input'); return }
    if (listening) {
      recRef.current?.stop(); setListening(false); return
    }
    const r = new SR(); r.continuous = true; r.interimResults = true; r.lang = 'en-IN'
    r.onresult = (e: any) => {
      let t = ''
      for (let i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript
      setTranscript(t)
      if (e.results[e.results.length - 1].isFinal) setTitle(prev => (prev + ' ' + t).trim())
    }
    r.onerror = () => setListening(false)
    r.start(); recRef.current = r; setListening(true)
  }

  const generateQuestions = async () => {
    if (!title.trim()) { alert('Enter a job role first'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/generate-questions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: title })
      })
      const data = await res.json()
      if (data.questions) setQuestions(data.questions)
      else alert('Error: ' + data.error)
    } catch (e: any) { alert(e.message) }
    setLoading(false)
  }

  const addQ = () => { if (newQ.trim()) { setQuestions([...questions, newQ.trim()]); setNewQ('') } }
  const removeQ = (i: number) => setQuestions(questions.filter((_, j) => j !== i))
  const updateQ = (i: number, val: string) => { const q = [...questions]; q[i] = val; setQuestions(q) }

  const handleSave = () => {
    if (!title.trim()) { alert('Enter a job title'); return }
    if (!questions.length) { alert('Add at least one question'); return }
    saveInterview({ id: uuid(), title, timeLimit, rules: rules || 'Evaluate on communication, clarity, and technical depth.', questions, createdAt: Date.now() })
    setSaved(true); setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Create interview</div>
        <div className="page-desc">Speak your job role or type it — AI generates professional questions instantly</div>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-col">
            <label>Job role / title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Senior React Developer" />
          </div>
          <div className="form-col" style={{maxWidth: 130}}>
            <label>Time limit (min)</label>
            <input type="number" value={timeLimit} onChange={e => setTimeLimit(parseInt(e.target.value))} min={5} max={120} />
          </div>
        </div>
        <div className="form-col">
          <label>AI evaluation criteria</label>
          <textarea value={rules} onChange={e => setRules(e.target.value)} placeholder="e.g. Score on communication clarity, technical accuracy, and confidence. Penalise vague answers." style={{minHeight: 64}} />
        </div>
        <div style={{display:'flex', gap:10, flexWrap:'wrap', marginTop:8}}>
          <button className={`voice-btn ${listening ? 'listening' : ''}`} onClick={toggleVoice}>
            <span className={`mic-dot ${listening ? 'pulse' : ''}`}></span>
            {listening ? 'Listening... (click to stop)' : 'Speak job role'}
          </button>
          <button className="btn btn-primary" onClick={generateQuestions} disabled={loading}>
            {loading ? 'Generating...' : '✦ Generate questions with AI'}
          </button>
        </div>
        {transcript && <div style={{fontSize:12, color:'var(--text2)', marginTop:6}}>"{transcript}"</div>}
      </div>

      <div className="card">
        <div className="card-title">Questions <span style={{fontWeight:400, color:'var(--text3)', fontSize:11}}>— click to edit any question</span></div>
        {questions.length === 0 && <div className="empty">No questions yet — generate or add manually</div>}
        {questions.map((q, i) => (
          <div key={i} className="q-item">
            <span className="q-num">{i+1}.</span>
            <span className="q-txt" contentEditable suppressContentEditableWarning onBlur={e => updateQ(i, e.currentTarget.textContent || q)}>{q}</span>
            <button className="q-del" onClick={() => removeQ(i)}>×</button>
          </div>
        ))}
        <div style={{display:'flex', gap:8, marginTop:10}}>
          <input type="text" value={newQ} onChange={e => setNewQ(e.target.value)} placeholder="Add a question manually..." style={{flex:1}} onKeyDown={e => e.key==='Enter' && addQ()} />
          <button className="btn btn-sm" onClick={addQ}>+ Add</button>
        </div>
      </div>

      <button className="btn btn-primary btn-full" onClick={handleSave}>Save interview</button>
      {saved && <div style={{fontSize:12, color:'var(--success)', marginTop:8}}>✓ Interview saved!</div>}
    </div>
  )
}
