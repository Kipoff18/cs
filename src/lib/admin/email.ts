interface JobNotificationParams {
  to: string
  jobTitle: string
  company: string
  approved: boolean
  reason?: string
}

export async function sendJobStatusEmail(
  params: JobNotificationParams
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn("RESEND_API_KEY not set, skipping email notification")
    return false
  }

  const subject = params.approved
    ? `Your job posting "${params.jobTitle}" was approved`
    : `Your job posting "${params.jobTitle}" was not approved`

  const body = params.approved
    ? `Good news! Your job posting "${params.jobTitle}" at ${params.company} has been approved and is now live on DevTools Academy.`
    : `Your job posting "${params.jobTitle}" at ${params.company} was not approved.${params.reason ? ` Reason: ${params.reason}` : ""}`

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.RESEND_FROM_EMAIL ||
          "DevTools Academy <onboarding@resend.dev>",
        to: params.to,
        subject,
        text: body,
      }),
    })
    return response.ok
  } catch (error) {
    console.error("Failed to send email:", error)
    return false
  }
}
