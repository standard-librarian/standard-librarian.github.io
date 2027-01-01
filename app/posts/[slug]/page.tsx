import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getPostBySlug, getPostSummaries } from "@/lib/posts";
import { renderMdx } from "@/lib/mdx";
import { site } from "@/lib/site";
import { buildPostMetadata } from "@/lib/post-metadata";
import { getReactionsForPost } from "@/lib/db";
import { PostPrompt } from "@/components/PostPrompt";
import { ShareButtons } from "@/components/ShareButtons";
import { PostReactions } from "@/components/PostReactions";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const post = await getPostBySlug(params.slug);

  if (!post) {
    return {};
  }

  return buildPostMetadata(post);
}

export default async function PostPage({
  params,
}: {
  params: { slug: string };
}) {
  const post = await getPostBySlug(params.slug);

  if (!post) {
    notFound();
  }

  const [content, reactions, summaries] = await Promise.all([
    renderMdx(post.content),
    getReactionsForPost(post.slug).catch(() => []),
    post.isUnlisted ? Promise.resolve([]) : getPostSummaries().catch(() => []),
  ]);
  const postUrl = `${site.url}/posts/${post.slug}`;
  const currentIdx = summaries.findIndex((p) => p.slug === post.slug);
  const newerPost = currentIdx > 0 ? summaries[currentIdx - 1] : null;
  const olderPost =
    currentIdx >= 0 && currentIdx < summaries.length - 1 ? summaries[currentIdx + 1] : null;

  return (
    <section className="post-shell">
      <div className="container">
        <header className="post-header reveal">
          <p className="post-meta">
            {new Date(post.date).toLocaleDateString("en-US", {
              month: "long",
              day: "2-digit",
              year: "numeric",
            })}
            {` • ${post.readingTime}`}
          </p>
          <h1 className="post-title">{post.title}</h1>
          <div className="tag-row">
            {post.tags.map((tag) => (
              <Link key={tag} href={`/posts?tag=${tag}`} className="tag">
                #{tag}
              </Link>
            ))}
          </div>
        </header>
        <ShareButtons title={post.title} url={postUrl} />
        <PostReactions slug={post.slug} initialReactions={reactions}>
          <PostPrompt post={post} />
          <article className="reveal delay-1">{content}</article>
        </PostReactions>
        {(newerPost || olderPost) && (
          <nav
            aria-label="Adjacent posts"
            style={{
              marginTop: 48,
              paddingTop: 24,
              borderTop: "1px solid var(--line)",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
            }}
          >
            {olderPost ? (
              <Link
                href={`/posts/${olderPost.slug}`}
                style={{
                  padding: "14px 16px",
                  borderRadius: 10,
                  border: "1px solid var(--line)",
                  background: "var(--surface)",
                }}
              >
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginBottom: 4 }}>← Earlier</div>
                <div style={{ fontWeight: 600 }}>{olderPost.title}</div>
              </Link>
            ) : <div />}
            {newerPost ? (
              <Link
                href={`/posts/${newerPost.slug}`}
                style={{
                  padding: "14px 16px",
                  borderRadius: 10,
                  border: "1px solid var(--line)",
                  background: "var(--surface)",
                  textAlign: "right",
                }}
              >
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginBottom: 4 }}>Newer →</div>
                <div style={{ fontWeight: 600 }}>{newerPost.title}</div>
              </Link>
            ) : null}
          </nav>
        )}
      </div>
    </section>
  );
}
