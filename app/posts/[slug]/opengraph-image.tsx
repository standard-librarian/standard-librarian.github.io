import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/lib/posts";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PostOpenGraphImage({
  params,
}: {
  params: { slug: string };
}) {
  const post = await getPostBySlug(params.slug).catch(() => null);
  const title = post && !post.isUnlisted ? post.title : "Mdht — Engineering Notes";
  const summary =
    post && !post.isUnlisted
      ? post.summary
      : "Interactive explainers on backend systems, Go, AI agents, and distributed architecture.";
  const meta =
    post && !post.isUnlisted
      ? `${new Date(post.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })} · ${post.readingTime || "Interactive note"}`
      : "mdht.me/posts";
  const tags = post && !post.isUnlisted ? post.tags.slice(0, 4) : ["systems", "ai"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: "linear-gradient(145deg, #050507 0%, #0f1117 65%, #161822 100%)",
          color: "#f5f5f5",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 22, color: "#a3a3a3", letterSpacing: "0.06em" }}>
            MDHT.ME / POSTS
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#a3a3a3" }}>{meta}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              fontSize: title.length > 46 ? 54 : 66,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
            }}
          >
            {title}
          </div>
          {summary ? (
            <div style={{ fontSize: 26, color: "#a3a3a3", lineHeight: 1.4, maxWidth: 980 }}>
              {summary.slice(0, 170)}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: 8,
                background: "rgba(255,229,0,0.1)",
                border: "1px solid rgba(255,229,0,0.3)",
                color: "#fde047",
                fontSize: 20,
              }}
            >
              #{tag}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
