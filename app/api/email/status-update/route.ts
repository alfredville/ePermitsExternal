import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { statusUpdateHtml } from "@/lib/emailTemplates";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const {
      to,
      fullName,
      referenceNo,
      applicationType,
      status,
      message,
    } = await req.json();

    if (!to || !fullName || !status) {
      return NextResponse.json(
        { error: "Missing required fields: to, fullName, status" },
        { status: 400 }
      );
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    const html = statusUpdateHtml({
      fullName,
      referenceNo,
      applicationType,
      status,
      message: message || `Your application status has been updated to "${status}".`,
      siteUrl,
    });

    const recipients = Array.isArray(to) ? to : [to];

    const { error: emailError } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "DHSUD eServices <noreply@resend.dev>",
      to: recipients,
      subject: `Application Update — ${status} | DHSUD ePermits`,
      html,
    });

    if (emailError) {
      console.error("[status-update] Resend error:", emailError);
      return NextResponse.json(
        { error: "Failed to send email. Please try again shortly." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("[status-update] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
