'use client'
import { useState, useEffect, useRef } from 'react'
import { getInterviews, getCandidates, saveCandidate, Interview } from '@/lib/store'

type Phase = 'warning' | 'start' | 'interview' | 'done'

export default function InterviewPage() {
  const [phase, setPhase] = useState<Phase>('warning')
  const [interview, setInterview] = useState<Interview | null>(null)
  const [answers, setAnswers] = useState<string[]>([])
  const [qIdx, setQIdx] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [listening, setListening] = useState(false)
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [cheatToast, setCheatToast] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [savedVideos, setSavedVideos] = useState<{url:string,title:string,date:string}[]>([])
  const [activeTab, setActiveTab] = useState<'test'|'saved'>('test')

  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<any>(null)
  const recRef = useRef<any>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    const ivs = getInterviews()
    if (ivs.length) setInterview(ivs[ivs.length - 1])
    const saved = JSON.parse(localStorage.getItem('iai_videos') || '[]')
    setSavedVideos(saved)
  }, [])

  // Cheat detection — tab switch / visibility change
  useEffect(() => {
    if (phase !== 'interview') return
    const handleVisibility = () => {
      if (document.hidden) showCheatWarning('⚠️ Tab switch detected! This has been recorded.')
    }
    const handleBlur = () => showCheatWarning('⚠️ Window focus lost! Stay on the interview screen.')
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('blur', handleBlur)
    return () => { document.removeEventListener('visibilitychange', handleVisibility); window.removeEventListener('blur', handleBlur) }
  }, [phase])

  const showCheatWarning = (msg: string) => {
    setCheatToast(msg)
    setTimeout(() => setCheatToast(''), 4000)
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      chunksRef.current = []
      const mr = new MediaRecorder(stream, { mimeType: 'video/webm' })
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' })
        const url = URL.createObjectURL(blob)
        setVideoUrl(url)
        // Save to list
        const entry = { url, title: interview?.title || 'Interview', date: new Date().toLocaleString() }
        const existing = JSON.parse(localStorage.getItem('iai_videos') || '[]')
        existing.unshift(entry)
        localStorage.setItem('iai_videos', JSON.stringify(existing.slice(0, 20)))
        setSavedVideos(existing.slice(0, 20))
      }
      mr.start(1000)
      mediaRecRef.current = mr
    } catch (e) { alert('Camera/mic access required for the interview.') }
  }

  const stopRecording = () => {
    mediaRecRef.current?.stop()
    streamRef.current?.getTracks().forEach(t => t.stop())
    clearInterval(timerRef.current)
  }

  const startInterview = async () => {
    if (!interview) { alert('No interview found. Create one first.'); return }
    await startCamera()
    setAnswers(new Array(interview.questions.length).fill(''))
    setQIdx(0); setCurrentAnswer('')
    setTimeLeft(interview.timeLimit * 60)
    setPhase('interview')
    timerRef.current = setInterval(() => setTimeLeft(t => { if (t <= 1) { clearInterval(timerRef.current); finish(); return 0 } return t - 1 }), 1000)
    speakQuestion(interview.questions[0])
  }

  const speakQuestion = (text: string) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.rate = 0.95; u.pitch = 1; u.lang = 'en-US'
    const voices = window.speechSynthesis.getVoices()
    const pref = voices.find(v => v.name.includes('Google') || v.name.includes('Samantha'))
    if (pref) u.voice = pref
    window.speechSynthesis.speak(u)
  }

  const toggleMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { alert('Use Chrome for voice answers'); return }
    if (listening) { recRef.current?.stop(); setListening(false); return }
    const r = new SR(); r.continuous = true; r.interimResults = true; r.lang = 'en-IN'
    r.onresult = (e: any) => {
      let t = ''
      for (let i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript
      setCurrentAnswer(prev => (prev + ' ' + t).trim())
    }
    r.onerror = () => setListening(false)
    r.start(); recRef.current = r; setListening(true)
  }

  const nextQuestion = () => {
    if (recRef.current) { recRef.current.stop(); setListening(false) }
    const updated = [...answers]; updated[qIdx] = currentAnswer
    setAnswers(updated)
    if (qIdx >= interview!.questions.length - 1) { finish(updated); return }
    const next = qIdx + 1
    setQIdx(next); setCurrentAnswer(updated[next] || '')
    speakQuestion(interview!.questions[next])
  }

  const finish = (finalAnswers?: string[]) => {
    const ans = finalAnswers || answers
    stopRecording()
    window.speechSynthesis?.cancel()
    // Save to first 'sent' candidate
    const cands = getCandidates()
    const c = cands.find(x => x.status === 'sent')
    if (c) { saveCandidate({ ...c, status: 'done', answers: ans, completedAt: Date.now() }) }
    setPhase('done')
  }

  const fmtTime = (s: number) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`
  const progress = interview ? ((qIdx+1)/interview.questions.length*100) : 0

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Candidate view</div>
        <div className="page-desc">Test the interview experience + view saved recordings</div>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab==='test'?'active':''}`} onClick={() => setActiveTab('test')}>Test Interview</button>
        <button className={`tab ${activeTab==='saved'?'active':''}`} onClick={() => setActiveTab('saved')}>Saved Recordings ({savedVideos.length})</button>
      </div>

      {/* TAB: TEST */}
      <div className={`tab-panel ${activeTab==='test'?'active':''}`}>

        {/* CHEAT TOAST */}
        {cheatToast && <div className="cheat-toast">{cheatToast}</div>}

        {/* WARNING PHASE */}
        {phase === 'warning' && (
          <div className="warning-overlay" style={{position:'relative', background:'rgba(0,0,0,0.05)', borderRadius:'var(--radius)', padding:'0', minHeight:400, display:'flex', alignItems:'center', justifyContent:'center'}}>
            <div className="warning-box" style={{position:'relative'}}>
              <div className="warning-icon">⚠️</div>
              <div className="warning-title">Important: Anti-Cheat Notice</div>
              <div className="warning-text">
                <strong>This interview is monitored by AI.</strong> The following actions will be <strong>automatically detected and flagged</strong>:
                <br /><br />
                • Switching tabs or opening another window<br />
                • Losing focus from this screen<br />
                • Using AI tools or search engines<br />
                • Leaving the interview page<br /><br />
                Your camera and microphone will be recorded for the full duration. By starting, you agree to these terms.
              </div>
              <button className="btn btn-primary btn-full" onClick={() => setPhase('start')}>I Understand — Continue</button>
            </div>
          </div>
        )}

        {/* START PHASE */}
        {phase === 'start' && (
          <div className="card" style={{textAlign:'center', padding:'40px 28px'}}>
            <div style={{fontSize:20, fontWeight:700, marginBottom:8}}>{interview?.title || 'No interview loaded'}</div>
            <div style={{fontSize:13, color:'var(--text2)', marginBottom:24}}>The AI will ask each question aloud. Answer by speaking into your mic. Your full video is recorded.</div>
            <div style={{display:'flex', justifyContent:'center', gap:32, marginBottom:28}}>
              <div><div style={{fontSize:20, fontWeight:700}}>{interview?.questions.length || 0}</div><div style={{fontSize:11, color:'var(--text3)'}}>questions</div></div>
              <div><div style={{fontSize:20, fontWeight:700}}>{interview?.timeLimit || 0}</div><div style={{fontSize:11, color:'var(--text3)'}}>minutes</div></div>
            </div>
            {!interview && <div style={{fontSize:12, color:'var(--danger)', marginBottom:16}}>Create and save an interview first in "Create Interview"</div>}
            <button className="btn btn-primary" onClick={startInterview} disabled={!interview}>Start interview + begin recording</button>
          </div>
        )}

        {/* INTERVIEW PHASE */}
        {phase === 'interview' && interview && (
          <div>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10}}>
              <div className="timer-badge"><span className="rec-dot"></span>{fmtTime(timeLeft)} remaining</div>
              <div style={{fontSize:12, color:'var(--text2)'}}>Q {qIdx+1}/{interview.questions.length}</div>
            </div>
            <div className="progress-bar"><div className="progress-fill" style={{width:progress+'%'}}></div></div>

            <div style={{display:'grid', gridTemplateColumns:'1fr 240px', gap:16}}>
              <div>
                <div className="ai-speaking">
                  <div className="wave"><span/><span/><span/><span/><span/></div>
                  <div style={{fontSize:12}}>AI interviewer is asking...</div>
                </div>
                <div style={{fontSize:15, fontWeight:600, lineHeight:1.5, marginBottom:12}}>{interview.questions[qIdx]}</div>
                <div className="answer-bubble">{currentAnswer || 'Your answer will appear here as you speak...'}</div>
                <div style={{display:'flex', gap:10, marginTop:10}}>
                  <button className={`voice-btn ${listening?'listening':''}`} onClick={toggleMic}>
                    <span className={`mic-dot ${listening?'pulse':''}`}></span>
                    {listening ? 'Recording... click to stop' : 'Click to answer'}
                  </button>
                  <button className="btn btn-primary btn-sm" style={{marginLeft:'auto'}} onClick={nextQuestion}>
                    {qIdx === interview.questions.length-1 ? 'Submit ✓' : 'Next →'}
                  </button>
                </div>
              </div>
              <div>
                <div className="video-container">
                  <video ref={videoRef} autoPlay muted playsInline style={{width:'100%', borderRadius:'var(--radius)', border:'1px solid var(--border)'}} />
                  <div className="video-label">● REC</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DONE PHASE */}
        {phase === 'done' && (
          <div className="card" style={{textAlign:'center', padding:'40px 28px'}}>
            <div style={{fontSize:36, marginBottom:12}}>✓</div>
            <div style={{fontSize:18, fontWeight:700, marginBottom:8}}>Interview complete!</div>
            <div style={{fontSize:13, color:'var(--text2)', marginBottom:24}}>Your answers have been transcribed and saved. The recruiter will receive your evaluation shortly.</div>
            {videoUrl && (
              <div style={{textAlign:'left', marginBottom:20}}>
                <div style={{fontSize:12, fontWeight:600, marginBottom:8, color:'var(--text2)'}}>Your interview recording:</div>
                <video src={videoUrl} controls style={{width:'100%', borderRadius:'var(--radius)', border:'1px solid var(--border)'}} />
                <div style={{display:'flex', gap:8, marginTop:10}}>
                  <a href={videoUrl} download="interview-recording.webm" className="btn btn-sm">⬇ Download</a>
                  <button className="btn btn-sm" onClick={() => { navigator.clipboard.writeText(videoUrl); alert('Link copied (local session only)') }}>🔗 Copy link</button>
                </div>
              </div>
            )}
            <button className="btn btn-sm" onClick={() => { setPhase('warning'); setVideoUrl('') }}>Retake interview</button>
          </div>
        )}
      </div>

      {/* TAB: SAVED RECORDINGS */}
      <div className={`tab-panel ${activeTab==='saved'?'active':''}`}>
        {savedVideos.length === 0 && <div className="empty">No saved recordings yet. Complete an interview to see it here.</div>}
        {savedVideos.map((v, i) => (
          <div key={i} className="card">
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10}}>
              <div>
                <div style={{fontSize:13, fontWeight:600}}>{v.title}</div>
                <div style={{fontSize:11, color:'var(--text3)'}}>{v.date}</div>
              </div>
              <div style={{display:'flex', gap:8}}>
                <a href={v.url} download={`interview-${i+1}.webm`} className="btn btn-sm">⬇ Download</a>
                <button className="btn btn-sm btn-danger" onClick={() => {
                  const updated = savedVideos.filter((_, j) => j !== i)
                  setSavedVideos(updated)
                  localStorage.setItem('iai_videos', JSON.stringify(updated))
                }}>Delete</button>
              </div>
            </div>
            <video src={v.url} controls style={{width:'100%', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)'}} />
          </div>
        ))}
      </div>
    </div>
  )
}
