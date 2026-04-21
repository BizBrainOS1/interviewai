import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic()

export async function POST(req: NextRequest) {
  const { role } = await req.json()
  if (!role) return NextResponse.json({ error: 'Role required' }, { status: 400 })

  const msg = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 800,
    system: 'You are an expert HR interviewer. Generate professional interview questions.',
    messages: [{
      role: 'user',
      content: `Generate exactly 7 professional interview questions for: "${role}". Return ONLY a JSON array of strings. No numbering, no intro, no markdown. Example: ["Question 1?","Question 2?"]`
    }]
  })

  const text = (msg.content[0] as { text: string }).text.replace(/```json|```/g, '').trim()
  const questions = JSON.parse(text)
  return NextResponse.json({ questions })
}
