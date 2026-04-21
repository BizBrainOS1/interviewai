import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { questions, answers, rules, email } = await req.json()
  const qa = questions.map((q: string, i: number) => `Q${i+1}: ${q}\nA: ${answers[i] || 'No answer'}`).join('\n\n')
  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      system: 'You are a senior HR evaluator. Be structured, fair, and concise.',
      messages: [{
        role: 'user',
        content: `Evaluate this interview for ${email}.\n\nEvaluation criteria: "${rules}"\n\nQ&A:\n${qa}\n\nRespond in this EXACT format:\nOverall score: X/100\n\nStrengths:\n- point\n- point\n\nAreas to improve:\n- point\n- point\n\nHiring recommendation: [Strong Yes / Yes / Maybe / No]\n\nSummary: One sentence verdict.`
      }]
    })
    const text = (msg.content[0] as any).text
    const score = parseInt(text.match(/(\d+)\/100/)?.[1] || '0')
    return NextResponse.json({ text, score })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
