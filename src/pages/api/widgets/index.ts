import type { APIRoute } from "astro";
import { getAllWidgets, getWidgetById, createWidget } from "@/lib/widget-queries";

const WIDGET_ID_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/;
const MAX_DEFINITION_BYTES = 32_768;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export const GET: APIRoute = async () => {
  const components = await getAllWidgets();
  return json(components);
};

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const id = typeof body.id === "string" ? body.id.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";
  const definition = body.definition;

  if (!id || !name || !definition) {
    return json({ error: "id, name, and definition are required" }, 400);
  }
  if (!WIDGET_ID_RE.test(id)) {
    return json({ error: "id must be 2–64 lowercase letters, numbers, hyphens, or underscores" }, 400);
  }
  if (name.length > 100 || description.length > 400 || author.length > 80) {
    return json({ error: "Field exceeds maximum length" }, 400);
  }

  let serialized: string;
  try {
    serialized = typeof definition === "string" ? definition : JSON.stringify(definition);
    JSON.parse(serialized);
  } catch {
    return json({ error: "definition must be valid JSON" }, 400);
  }
  if (serialized.length > MAX_DEFINITION_BYTES) {
    return json({ error: "definition exceeds 32 KB limit" }, 413);
  }

  const existing = await getWidgetById(id);
  if (existing) {
    return json({ error: "A widget with this id already exists" }, 409);
  }

  await createWidget({ id, name, description, definition: serialized, author, status: "pending" });
  return json({ ok: true }, 201);
};
