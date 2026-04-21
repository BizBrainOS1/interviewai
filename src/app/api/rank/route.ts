import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { candidates, interview } = await req.json()
  const summaries = candidates.map((c: any, i: number) => {
    const qa = interview.questions.map((q: string, j: number) => `Q: ${q}\nA: ${c.answers[j] || 'No answer'}`).join('\n')
    return `Candidate ${i+1} (${c.email}):\n${qa}`
  }).join('\n\n---\n\n')

  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: 'You are a senior HR evaluator. Rank candidates objectively. Return ONLY valid JSON.',
      messages: [{
        role: 'user',
        content: `Role: ${interview.title}\nCriteria: ${interview.rules}\n\n${summaries}\n\nRank all candidates best to worst. Return ONLY a JSON array:\n[{"rank":1,"email":"x@y.com","score":85,"verdict":"One line verdict","decision":"Strong Yes"}]`
      }]
    })
    const text = (msg.content[0] as any).text
    const ranked = JSON.parse(text.replace(/```json|```/g, '').trim())
    return NextResponse.json({ ranked })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
