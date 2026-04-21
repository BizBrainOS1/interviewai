import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { role } = await req.json()
  if (!role) return NextResponse.json({ error: 'No role provided' }, { status: 400 })
  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      system: 'You are an expert HR interviewer. Generate professional interview questions. Return ONLY a valid JSON array of strings, no markdown, no intro.',
      messages: [{ role: 'user', content: `Generate 7 sharp, professional interview questions for: "${role}". Return only: ["Q1?","Q2?",...]` }]
    })
    const text = (msg.content[0] as any).text
    const questions = JSON.parse(text.replace(/```json|```/g, '').trim())
    return NextResponse.json({ questions })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
