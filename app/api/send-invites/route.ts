import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { db } from '@/lib/db'
import { Candidate } from '@/types'
import { v4 as uuid } from 'uuid'

export async function POST(req: NextRequest) {
  const { interviewId, emails, senderEmail } = await req.json()
  const resend = new Resend(process.env.RESEND_API_KEY)
  const iv = db.getInterview(interviewId)
  if (!iv) return NextResponse.json({ error: 'Interview not found' }, { status: 404 })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const results = []

  for (const email of emails) {
    const candidateId = uuid()
    const link = `${appUrl}/interview/${interviewId}?candidate=${candidateId}`

    try {
      const { data, error } = await resend.emails.send({
        from: senderEmail || 'onboarding@resend.dev',
        to: email,
        subject: `Interview invitation: ${iv.title}`,
        html: `
          <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:40px 32px;border:1px solid #e5e5e5;border-radius:12px;">
            <h2 style="font-size:22px;font-weight:600;margin:0 0 8px;">You're invited to interview</h2>
            <p style="color:#666;margin:0 0 24px;">You have been selected to complete an AI-powered async interview for the role of <strong>${iv.title}</strong>.</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:28px;">
              <tr><td style="padding:6px 0;color:#888;font-size:14px;">Questions</td><td style="font-size:14px;font-weight:500;">${iv.questions.length}</td></tr>
              <tr><td style="padding:6px 0;color:#888;font-size:14px;">Time limit</td><td style="font-size:14px;font-weight:500;">${iv.timeLimit} minutes</td></tr>
            </table>
            <a href="${link}" style="display:inline-block;background:#000;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:500;font-size:15px;">Start Interview →</a>
            <p style="margin-top:28px;font-size:12px;color:#aaa;">Powered by InterviewAI &middot; Do not share this link</p>
          </div>
        `,
      })

      if (error) {
        results.push({ email, success: false, error: error.message })
        continue
      }

      const candidate: Candidate = {
        id: candidateId,
        email,
        interviewId,
        interviewTitle: iv.title,
        status: 'sent',
        answers: [],
        score: null,
        evalText: '',
        sentAt: new Date().toISOString(),
      }
      db.saveCandidate(candidate)
      results.push({ email, success: true, emailId: data?.id })
    } catch (e: unknown) {
      results.push({ email, success: false, error: e instanceof Error ? e.message : 'Unknown error' })
    }
  }

  return NextResponse.json({ results })
}
