import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { emails, interview, sender, apiKey } = await req.json()
  const key = apiKey || process.env.RESEND_API_KEY
  if (!key) return NextResponse.json({ error: 'No Resend API key' }, { status: 400 })

  const resend = new Resend(key)
  const results: Record<string, string> = {}

  for (const { email, candidateId } of emails) {
    const link = `${process.env.NEXT_PUBLIC_BASE_URL}/interview?id=${interview.id}&cid=${candidateId}`
    try {
      const { data, error } = await resend.emails.send({
        from: sender || 'onboarding@resend.dev',
        to: email,
        subject: `Interview invitation: ${interview.title}`,
        html: `
<div style="font-family:-apple-system,sans-serif;max-width:520px;margin:auto;padding:40px 32px;background:#ffffff;">
  <div style="background:linear-gradient(135deg,#7c3aed,#6d28d9);border-radius:12px;padding:28px;text-align:center;margin-bottom:28px;">
    <h1 style="color:white;font-size:22px;margin:0 0 6px;">Interview Invitation</h1>
    <p style="color:#e9d5ff;font-size:14px;margin:0;">${interview.title}</p>
  </div>
  <p style="font-size:14px;color:#374151;line-height:1.7;margin-bottom:20px;">
    You've been invited to complete an AI-powered async interview. This interview is entirely on your own time — no scheduling required.
  </p>
  <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
    <tr><td style="padding:8px 0;font-size:13px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Questions</td><td style="padding:8px 0;font-size:13px;font-weight:600;text-align:right;border-bottom:1px solid #e5e7eb;">${interview.questions.length}</td></tr>
    <tr><td style="padding:8px 0;font-size:13px;color:#6b7280;">Time limit</td><td style="padding:8px 0;font-size:13px;font-weight:600;text-align:right;">${interview.timeLimit} minutes</td></tr>
  </table>
  <div style="text-align:center;margin-bottom:28px;">
    <a href="${link}" style="background:#7c3aed;color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:700;display:inline-block;">Start Interview →</a>
  </div>
  <p style="font-size:12px;color:#9ca3af;text-align:center;">Your interview will be recorded. Ensure you are in a quiet location with a working camera and microphone.</p>
  <div style="border-top:1px solid #e5e7eb;margin-top:24px;padding-top:16px;text-align:center;">
    <p style="font-size:11px;color:#d1d5db;margin:0;">Powered by InterviewAI</p>
  </div>
</div>`
      })
      if (error) results[email] = 'failed: ' + error.message
      else results[email] = 'sent'
    } catch (e: any) {
      results[email] = 'error: ' + e.message
    }
  }
  return NextResponse.json({ results })
}
