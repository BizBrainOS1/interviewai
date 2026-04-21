import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { Interview } from '@/types'
import { v4 as uuid } from 'uuid'

export async function GET() {
  return NextResponse.json(db.getInterviews())
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const iv: Interview = {
    id: body.id || uuid(),
    title: body.title,
    timeLimit: body.timeLimit || 20,
    rules: body.rules || 'Evaluate on clarity, depth, and communication.',
    questions: body.questions,
    createdAt: new Date().toISOString(),
  }
  db.saveInterview(iv)
  return NextResponse.json(iv)
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json()
  db.deleteInterview(id)
  return NextResponse.json({ ok: true })
}
