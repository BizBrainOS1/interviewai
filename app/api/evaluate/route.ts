import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const client = new Anthropic()

export async function POST(req: NextRequest) {
  const { candidateId } = await req.json()
  const candidate = db.getCandidate(candidateId)
  if (!candidate) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 })

  const iv = db.getInterview(candidate.interviewId)
  if (!iv) return NextResponse.json({ error: 'Interview not found' }, { status: 404 })

  const qa = iv.questions.map((q, i) =>
    `Q${i + 1}: ${q}\nAnswer: ${candidate.answers[i] || 'No answer provided'}`
  ).join('\n\n')

  const msg = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 800,
    system: 'You are a senior HR evaluator. Be structured, fair, and concise.',
    messages: [{
      role: 'user',
      content: `Evaluate this interview candidate for the role: ${iv.title}

Evaluation criteria: ${iv.rules}

Interview Q&A:
${qa}

Respond in exactly this format:
Overall score: X/100

Strengths:
- point
- point
- point

Areas to improve:
- point
- point

Hiring recommendation: [Strong Yes / Yes / Maybe / No]

Summary: One paragraph overall assessment.`
    }]
  })

  const evalText = (msg.content[0] as { text: string }).text
  const score = parseInt(evalText.match(/(\d+)\/100/)?.[1] || '0') || 65

  const updated = { ...candidate, evalText, score }
  db.saveCandidate(updated)

  return NextResponse.json({ evalText, score })
}
