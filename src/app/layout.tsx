'use client'
import '../styles/globals.css'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '▦' },
  { href: '/create', label: 'Create Interview', icon: '+' },
  { href: '/send', label: 'Send Invites', icon: '✉' },
  { href: '/results', label: 'Results', icon: '◈' },
  { href: '/ranking', label: 'AI Ranker', icon: '★' },
  { href: '/interview', label: 'Candidate View', icon: '▶' },
  { href: '/settings', label: 'Settings', icon: '⚙' },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [theme, setTheme] = useState('light')
  const [accent, setAccent] = useState('purple')

  useEffect(() => {
    const t = localStorage.getItem('theme') || 'light'
    const a = localStorage.getItem('accent') || 'purple'
    setTheme(t); setAccent(a)
    document.documentElement.setAttribute('data-theme', t)
    document.documentElement.setAttribute('data-accent', a)
  }, [])

  // expose setters globally for settings page
  useEffect(() => {
    (window as any).__setTheme = (t: string) => {
      setTheme(t); localStorage.setItem('theme', t)
      document.documentElement.setAttribute('data-theme', t)
    };
    (window as any).__setAccent = (a: string) => {
      setAccent(a); localStorage.setItem('accent', a)
      document.documentElement.setAttribute('data-accent', a)
    }
  }, [])

  return (
    <html lang="en">
      <head><title>InterviewAI</title><meta name="viewport" content="width=device-width, initial-scale=1"/></head>
      <body>
        <div className="app-layout">
          <aside className="sidebar">
            <div className="sidebar-logo">
              <div className="sidebar-logo-name">InterviewAI</div>
              <div className="sidebar-logo-sub">Async hiring platform</div>
            </div>
            <nav className="sidebar-nav">
              {navItems.map(item => (
                <Link key={item.href} href={item.href}>
                  <button className={`nav-item ${pathname === item.href ? 'active' : ''}`}>
                    <span style={{fontSize:'14px'}}>{item.icon}</span>
                    {item.label}
                  </button>
                </Link>
              ))}
            </nav>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  )
}
