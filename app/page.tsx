'use client'
import { useState } from 'react'
import Sidebar from '@/components/Sidebar'
import Dashboard from '@/components/Dashboard'
import CreateInterview from '@/components/CreateInterview'
import SendInvites from '@/components/SendInvites'
import Results from '@/components/Results'
import Ranker from '@/components/Ranker'

export type Page = 'dashboard' | 'create' | 'send' | 'results' | 'ranker'

export default function Home() {
  const [page, setPage] = useState<Page>('dashboard')

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <Sidebar current={page} onChange={setPage} />
      <main className="flex-1 overflow-y-auto p-6">
        {page === 'dashboard' && <Dashboard onNavigate={setPage} />}
        {page === 'create' && <CreateInterview />}
        {page === 'send' && <SendInvites />}
        {page === 'results' && <Results />}
        {page === 'ranker' && <Ranker />}
      </main>
    </div>
  )
}
