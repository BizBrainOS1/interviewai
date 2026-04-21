'use client'
import { useState, useEffect } from 'react'
import { getSettings, saveSettings } from '@/lib/store'

const accents = [
  { key: 'purple', color: '#7c3aed', label: 'Purple' },
  { key: 'blue', color: '#2563eb', label: 'Blue' },
  { key: 'green', color: '#16a34a', label: 'Green' },
  { key: 'orange', color: '#ea580c', label: 'Orange' },
  { key: 'pink', color: '#db2777', label: 'Pink' },
]

export default function SettingsPage() {
  const [resendKey, setResendKey] = useState('')
  const [senderEmail, setSenderEmail] = useState('onboarding@resend.dev')
  const [theme, setTheme] = useState('light')
  const [accent, setAccent] = useState('purple')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const s = getSettings()
    if (s.resendKey) setResendKey(s.resendKey)
    if (s.senderEmail) setSenderEmail(s.senderEmail)
    setTheme(localStorage.getItem('theme') || 'light')
    setAccent(localStorage.getItem('accent') || 'purple')
  }, [])

  const applyTheme = (t: string) => { setTheme(t); (window as any).__setTheme?.(t) }
  const applyAccent = (a: string) => { setAccent(a); (window as any).__setAccent?.(a) }

  const save = () => {
    saveSettings({ resendKey, senderEmail })
    setSaved(true); setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">Settings</div>
        <div className="page-desc">Configure API keys, theme, and preferences</div>
      </div>

      <div className="card">
        <div className="card-title">Appearance</div>
        <div style={{marginBottom:16}}>
          <label style={{marginBottom:10}}>Theme</label>
          <div style={{display:'flex', gap:10}}>
            {['light','dark'].map(t => (
              <button key={t} className={`btn ${theme===t ? 'btn-primary' : ''}`} onClick={() => applyTheme(t)}>
                {t === 'light' ? '☀️ Light' : '🌙 Dark'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label style={{marginBottom:10}}>Accent color</label>
          <div style={{display:'flex', gap:10, alignItems:'center'}}>
            {accents.map(a => (
              <div key={a.key} title={a.label} onClick={() => applyAccent(a.key)}
                style={{width:28, height:28, borderRadius:'50%', background:a.color, cursor:'pointer',
                  border: accent===a.key ? '3px solid var(--text)' : '3px solid transparent',
                  transform: accent===a.key ? 'scale(1.2)' : 'scale(1)', transition:'all 0.15s'}} />
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Email delivery (Resend)</div>
        <div className="form-col">
          <label>Resend API key</label>
          <input type="password" value={resendKey} onChange={e => setResendKey(e.target.value)} placeholder="re_xxxxxxxxxxxx" />
        </div>
        <div className="form-col">
          <label>Default sender email</label>
          <input type="email" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} />
        </div>
        <div style={{fontSize:12, color:'var(--text2)', marginBottom:12, padding:'10px 12px', background:'var(--purple-light)', borderRadius:'var(--radius-sm)'}}>
          <strong>How to get a Resend key:</strong><br/>
          1. Go to <strong>resend.com</strong> → sign up free<br/>
          2. API Keys → Create API Key<br/>
          3. For testing: use <strong>onboarding@resend.dev</strong> as sender (no domain needed)<br/>
          4. For production: verify your own domain in Resend → Domains
        </div>
        <button className="btn btn-primary" onClick={save}>Save settings</button>
        {saved && <span style={{fontSize:12, color:'var(--success)', marginLeft:10}}>✓ Saved!</span>}
      </div>

      <div className="card" style={{background:'var(--bg2)'}}>
        <div className="card-title">🚀 Deploy this app live</div>
        <div style={{fontSize:13, lineHeight:1.8, color:'var(--text2)'}}>
          <strong style={{color:'var(--text)'}}>Step 1:</strong> Push to GitHub<br/>
          <code style={{background:'var(--bg3)', padding:'2px 6px', borderRadius:4, fontSize:12}}>git init && git add . && git commit -m "init" && git remote add origin YOUR_REPO && git push</code><br/><br/>
          <strong style={{color:'var(--text)'}}>Step 2:</strong> Go to <strong>vercel.com</strong> → New Project → Import your GitHub repo<br/><br/>
          <strong style={{color:'var(--text)'}}>Step 3:</strong> Add environment variables in Vercel:<br/>
          <code style={{background:'var(--bg3)', padding:'2px 6px', borderRadius:4, fontSize:12}}>ANTHROPIC_API_KEY=your_key</code><br/>
          <code style={{background:'var(--bg3)', padding:'2px 6px', borderRadius:4, fontSize:12}}>RESEND_API_KEY=your_key</code><br/>
          <code style={{background:'var(--bg3)', padding:'2px 6px', borderRadius:4, fontSize:12}}>NEXT_PUBLIC_BASE_URL=https://your-app.vercel.app</code><br/><br/>
          <strong style={{color:'var(--text)'}}>Step 4:</strong> Click Deploy. Done. ✓
        </div>
      </div>
    </div>
  )
}
