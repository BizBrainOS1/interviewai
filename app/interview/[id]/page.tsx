'use client'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState, useRef, Suspense } from 'react'
import { Interview, Candidate } from '@/types'

function InterviewApp() {
  const params = useSearchParams()
  const interviewId = params.get('interview') || ''
  const candidateId = params.get('candidate') || ''

  const [interview, setInterview] = useState<Interview | null>(null)
  const [candidate, setCandidate] = useState<Candidate | null>(null)
  const [screen, setScreen] = useState<'loading' | 'start' | 'interview' | 'done'>('loading')
  const [qIdx, setQIdx] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [listening, setListening] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const [aiSpeaking, setAiSpeaking] = useState(false)
  const recogRef = useRef<SpeechRecognition | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!interviewId || !candidateId) { setScreen('start'); return }
    Promise.all([
      fetch(`/api/interviews`).then(r => r.json()),
      fetch(`/api/candidates?id=${candidateId}`).then(r => r.json()),
    ]).then(([ivs, cand]) => {
      const iv = ivs.find((i: Interview) => i.id === interviewId)
      if (iv) { setInterview(iv); setTimeLeft(iv.timeLimit * 60); setAnswers(new Array(iv.questions.length).fill('')) }
      if (cand) setCandidate(cand)
      setScreen('start')
    })
  }, [interviewId, candidateId])

  useEffect(() => {
    if (screen === 'interview') {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => { if (t <= 1) { submitInterview(); return 0 } return t - 1 })
      }, 1000)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [screen])

  function speak(text: string) {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.rate = 0.95; utt.pitch = 1; utt.lang = 'en-US'
    const voices = window.speechSynthesis.getVoices()
    const v = voices.find(v => v.name.includes('Google') || v.name.includes('Samantha'))
    if (v) utt.voice = v
    setAiSpeaking(true)
    utt.onend = () => setAiSpeaking(false)
    window.speechSynthesis.speak(utt)
  }

  function startInterview() {
    setScreen('interview')
    setQIdx(0)
    setTimeout(() => speak(interview!.questions[0]), 500)
    fetch('/api/candidates', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: candidateId, status: 'started' }) })
  }

  function toggleMic() {
    const SR = window.SpeechRecognition || (window as unknown as { webkitSpeechRecognition: typeof SpeechRecognition }).webkitSpeechRecognition
    if (!SR) { alert('Use Chrome for speech recognition'); return }
    if (listening) { recogRef.current?.stop(); setListening(false); return }
    const r = new SR()
    r.continuous = true; r.interimResults = true; r.lang = 'en-IN'
    r.onresult = (e: SpeechRecognitionEvent) => {
      let t = ''
      for (let i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript
      setCurrentAnswer(prev => prev + ' ' + t)
    }
    r.onerror = () => setListening(false)
    recogRef.current = r
    r.start()
    setListening(true)
  }

  function nextQuestion() {
    if (listening) { recogRef.current?.stop(); setListening(false) }
    const newAnswers = [...answers]
    newAnswers[qIdx] = currentAnswer.trim()
    setAnswers(newAnswers)
    setCurrentAnswer('')
    if (qIdx < interview!.questions.length - 1) {
      const next = qIdx + 1
      setQIdx(next)
      setTimeout(() => speak(interview!.questions[next]), 300)
    } else {
      submitInterview(newAnswers)
    }
  }

  async function submitInterview(finalAnswers?: string[]) {
    if (timerRef.current) clearInterval(timerRef.current)
    window.speechSynthesis?.cancel()
    const ans = finalAnswers || answers
    await fetch('/api/candidates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: candidateId, status: 'done', answers: ans, completedAt: new Date().toISOString() })
    })
    // Auto evaluate
    fetch('/api/evaluate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId }) })
    setScreen('done')
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  if (screen === 'loading') return <div className="flex items-center justify-center h-screen text-gray-400 text-sm">Loading...</div>

  if (screen === 'start') return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-2xl p-8 max-w-md w-full text-center">
        <div className="text-2xl font-semibold mb-2">{interview?.title || 'Interview'}</div>
        <p className="text-gray-500 text-sm mb-6">The AI interviewer will ask each question aloud. Answer by speaking into your microphone.</p>
        <div className="flex justify-center gap-8 mb-8">
          <div><div className="text-xl font-semibold">{interview?.questions.length || 0}</div><div className="text-xs text-gray-400">questions</div></div>
          <div><div className="text-xl font-semibold">{interview?.timeLimit || 0}</div><div className="text-xs text-gray-400">minutes</div></div>
        </div>
        <button onClick={startInterview} className="bg-black text-white px-8 py-3 rounded-lg text-sm font-medium hover:bg-gray-800 transition w-full">
          Start interview
        </button>
        <p className="text-xs text-gray-400 mt-4">Use Chrome for best experience. Allow microphone access when prompted.</p>
      </div>
    </div>
  )

  if (screen === 'done') return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-2xl p-8 max-w-md w-full text-center">
        <div className="text-4xl mb-4">✓</div>
        <div className="text-xl font-semibold mb-2">Interview submitted!</div>
        <p className="text-gray-500 text-sm">Your answers have been recorded and the AI is evaluating your responses. The interviewer will be notified.</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 max-w-lg w-full">
        <div className="flex justify-between items-center mb-4 text-sm">
          <span className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full text-xs">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse inline-block"></span>
            {fmt(timeLeft)} remaining
          </span>
          <span className="text-gray-400 text-xs">Q {qIdx + 1} / {interview!.questions.length}</span>
        </div>

        <div className="h-1 bg-gray-100 rounded mb-4 overflow-hidden">
          <div className="h-full bg-black rounded transition-all" style={{ width: `${((qIdx + 1) / interview!.questions.length) * 100}%` }} />
        </div>

        {aiSpeaking && (
          <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3 mb-4">
            <div className="flex gap-1 items-center h-5">
              {[0,1,2,3,4].map(i => (
                <span key={i} className="block w-1 bg-gray-400 rounded-sm animate-pulse" style={{ height: `${8 + i * 3}px`, animationDelay: `${i * 0.1}s` }} />
              ))}
            </div>
            <span className="text-xs text-gray-500">AI is speaking...</span>
          </div>
        )}

        <div className="text-base font-medium mb-4 leading-relaxed">{interview!.questions[qIdx]}</div>

        <div className="min-h-[80px] bg-gray-50 rounded-lg p-3 text-sm text-gray-700 mb-4 border border-gray-100">
          {currentAnswer || <span className="text-gray-300">Your answer appears here as you speak...</span>}
        </div>

        <div className="flex gap-3">
          <button
            onClick={toggleMic}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition ${listening ? 'border-red-300 bg-red-50 text-red-600' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            <span className={`w-2 h-2 rounded-full ${listening ? 'bg-red-500 animate-pulse' : 'bg-gray-400'}`}></span>
            {listening ? 'Stop recording' : 'Start speaking'}
          </button>
          <button onClick={nextQuestion} className="ml-auto bg-black text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition">
            {qIdx === interview!.questions.length - 1 ? 'Submit ✓' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function InterviewPage() {
  return <Suspense fallback={<div className="flex items-center justify-center h-screen text-gray-400 text-sm">Loading...</div>}><InterviewApp /></Suspense>
}
