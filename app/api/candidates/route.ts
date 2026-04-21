import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const interviewId = searchParams.get('interviewId')
  const candidateId = searchParams.get('id')

  if (candidateId) return NextResponse.json(db.getCandidate(candidateId))

  const all = db.getCandidates()
  if (interviewId) return NextResponse.json(all.filter(c => c.interviewId === interviewId))
  return NextResponse.json(all)
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const c = db.getCandidate(body.id)
  if (!c) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const updated = { ...c, ...body }
  db.saveCandidate(updated)
  return NextResponse.json(updated)
}
