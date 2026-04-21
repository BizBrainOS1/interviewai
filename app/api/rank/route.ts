import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const client = new Anthropic()

export async function POST(req: NextRequest) {
  const { interviewId } = await req.json()
  const iv = db.getInterview(interviewId)
  if (!iv) return NextResponse.json({ error: 'Interview not found' }, { status: 404 })

  const candidates = db.getCandidates().filter(
    c => c.interviewId === interviewId && c.status === 'done'
  )
  if (!candidates.length) return NextResponse.json({ error: 'No completed candidates' }, { status: 400 })

  const summaries = candidates.map((c, i) => {
    const qa = iv.questions.map((q, j) =>
      `Q: ${q}\nA: ${c.answers[j] || 'No answer'}`
    ).join('\n')
    return `Candidate ${i + 1} (${c.email}):\n${qa}`
  }).join('\n\n---\n\n')

  const msg = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 1000,
    system: 'You are a senior HR evaluator. Rank candidates objectively and fairly.',
    messages: [{
      role: 'user',
      content: `Role: ${iv.title}
Criteria: ${iv.rules}

Candidates:
${summaries}

Rank all candidates best to worst. Return ONLY valid JSON array:
[{"rank":1,"email":"x@y.com","score":85,"verdict":"One line verdict","decision":"Strong Yes","strengths":"Key strength","weakness":"Key gap"}]

Decisions must be one of: Strong Yes, Yes, Maybe, No`
    }]
  })

  const text = (msg.content[0] as { text: string }).text.replace(/```json|```/g, '').trim()
  const ranked = JSON.parse(text)
  return NextResponse.json({ ranked })
}
