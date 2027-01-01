import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { db, ensureSchema } from "@/lib/db";
import { listRecentInquiries } from "@/lib/inquiries";

export const dynamic = "force-dynamic";

async function deletePost(slug: string) {
  "use server";
  await ensureSchema();
  await db.execute({ sql: "DELETE FROM posts WHERE slug = ?", args: [slug] });
}

export default async function AdminPage() {
  const [posts, inquiries] = await Promise.all([
    getAllPosts({ includeUnlisted: true }),
    listRecentInquiries(20),
  ]);

  return (
    <section className="section">
      <div className="container">
        <div className="admin-header">
          <h1 className="section-title">Posts</h1>
          <div style={{ display: "flex", gap: "8px" }}>
            <Link href="/admin/docs" className="btn ghost">Docs</Link>
            <Link href="/admin/widgets" className="btn ghost">Widgets</Link>
            <Link href="/admin/new" className="btn primary">New Post</Link>
          </div>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Visibility</th>
              <th>Date</th>
              <th>Tags</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.slug}>
                <td>
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </td>
                <td>{post.isUnlisted ? "Unlisted" : "Public"}</td>
                <td>{post.date}</td>
                <td>{post.tags.join(", ")}</td>
                <td className="admin-actions">
                  <Link href={`/admin/edit/${post.slug}`} className="admin-action-btn">
                    Edit
                  </Link>
                  <form
                    action={deletePost.bind(null, post.slug)}
                    style={{ display: "inline" }}
                  >
                    <button type="submit" className="admin-action-btn admin-action-danger">
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ marginTop: 48 }}>
          <h2 className="section-title">Recent Inquiries ({inquiries.length})</h2>
          {inquiries.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
              No project inquiries yet. Submissions from <code>/hire</code> and <code>/api/mcp</code> appear here.
            </p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>From</th>
                  <th>Track</th>
                  <th>Source</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td>{inq.created_at.slice(0, 10)}</td>
                    <td>
                      <div>{inq.name}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{inq.contact}</div>
                    </td>
                    <td>{inq.track}</td>
                    <td>{inq.source}</td>
                    <td style={{ maxWidth: 420 }}>{inq.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
