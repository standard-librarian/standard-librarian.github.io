import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { listRecentInquiries, saveInquiry } from "@/lib/inquiries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const inquiries = await listRecentInquiries(50);
  return NextResponse.json({ ok: true, count: inquiries.length, inquiries });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  // Honeypot field for basic spam bot filtering
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, id: "accepted" }, { status: 201 });
  }

  try {
    const saved = await saveInquiry({
      name: String(body.name ?? ""),
      contact: String(body.contact ?? ""),
      track: typeof body.track === "string" ? body.track : "general",
      timeline: typeof body.timeline === "string" ? body.timeline : "",
      budget: typeof body.budget === "string" ? body.budget : "",
      details: String(body.details ?? ""),
      source: "web",
    });
    return NextResponse.json({ ok: true, id: saved.id, inquiry: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save inquiry.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
