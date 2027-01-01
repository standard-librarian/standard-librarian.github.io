import type { APIRoute } from "astro";
import { isAdmin } from "@/lib/auth";
import { listRecentInquiries, saveInquiry } from "@/lib/inquiries";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export const GET: APIRoute = async ({ request }) => {
  if (!(await isAdmin(request))) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }
  const inquiries = await listRecentInquiries(50);
  return json({ ok: true, count: inquiries.length, inquiries });
};

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "Invalid JSON body." }, 400);
  }

  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return json({ ok: true, id: "accepted" }, 201);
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
    return json({ ok: true, id: saved.id, inquiry: saved }, 201);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save inquiry.";
    return json({ ok: false, error: message }, 400);
  }
};
