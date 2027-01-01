import { NextRequest, NextResponse } from "next/server";
import { getAllWidgets, getWidgetById, createWidget } from "@/lib/widget-queries";

const WIDGET_ID_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/;
const MAX_DEFINITION_BYTES = 32_768;

export async function GET() {
  const components = await getAllWidgets();
  return NextResponse.json(components);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";
  const definition = body.definition;

  if (!id || !name || !definition) {
    return NextResponse.json({ error: "id, name, and definition are required" }, { status: 400 });
  }
  if (!WIDGET_ID_RE.test(id)) {
    return NextResponse.json(
      { error: "id must be 2–64 lowercase letters, numbers, hyphens, or underscores" },
      { status: 400 }
    );
  }
  if (name.length > 100 || description.length > 400 || author.length > 80) {
    return NextResponse.json({ error: "Field exceeds maximum length" }, { status: 400 });
  }

  let serialized: string;
  try {
    serialized = typeof definition === "string" ? definition : JSON.stringify(definition);
    JSON.parse(serialized);
  } catch {
    return NextResponse.json({ error: "definition must be valid JSON" }, { status: 400 });
  }
  if (serialized.length > MAX_DEFINITION_BYTES) {
    return NextResponse.json({ error: "definition exceeds 32 KB limit" }, { status: 413 });
  }

  const existing = await getWidgetById(id);
  if (existing) {
    return NextResponse.json({ error: "A widget with this id already exists" }, { status: 409 });
  }

  await createWidget({
    id,
    name,
    description,
    definition: serialized,
    author,
    status: "pending",
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
