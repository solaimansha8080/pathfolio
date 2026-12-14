"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

function initials(name) {
  return (name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function ago(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " h ago";
  return new Date(iso).toLocaleDateString();
}

export default function Feed() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState("discover");
  const [posts, setPosts] = useState(null);
  const [open, setOpen] = useState({});
  const [msg, setMsg] = useState("");

  async function loadPosts(t, uid) {
    let q = supabase
      .from("posts")
      .select("id, body, created_at, author_id, profiles(username, full_name, headline)")
      .order("created_at", { ascending: false })
      .limit(50);
    if (t === "following") {
      const { data: f } = await supabase.from("follows").select("followed_id").eq("follower_id", uid);
      q = q.in("author_id", [uid, ...(f || []).map((x) => x.followed_id)]);
    }
    const { data, error } = await q;
    if (error) setMsg(error.message);
    setPosts(data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) { router.push("/login"); return; }
      setMe(u);
      const { data: p } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
      if (!p) { router.push("/dashboard"); return; }
      setProfile(p);
      loadPosts("discover", u.id);
    });
  }, []);

  function switchTab(t) {
    setTab(t);
    setPosts(null);
    loadPosts(t, me.id);
  }

  async function publish(e) {
    e.preventDefault();
    const form = e.target;
    const body = String(new FormData(form).get("body")).trim();
    if (!body) return;
    const { error } = await supabase.from("posts").insert({ author_id: me.id, body });
    if (error) { setMsg(error.message); return; }
    setMsg("");
    form.reset();
    loadPosts(tab, me.id);
  }

  async function removePost(id) {
    await supabase.from("posts").delete().eq("id", id);
    loadPosts(tab, me.id);
  }

  async function loadComments(id) {
    const { data } = await supabase
      .from("comments")
      .select("id, body, created_at, profiles(username, full_name)")
      .eq("post_id", id)
      .order("created_at", { ascending: true });
    setOpen((o) => ({ ...o, [id]: data || [] }));
  }

  function toggleComments(id) {
    if (open[id]) setOpen((o) => ({ ...o, [id]: null }));
    else loadComments(id);
  }

  async function addComment(id, e) {
    e.preventDefault();
    const form = e.target;
    const body = String(new FormData(form).get("body")).trim();
    if (!body) return;
    const { error } = await supabase.from("comments").insert({ post_id: id, author_id: me.id, body });
    if (error) { setMsg(error.message); return; }
    form.reset();
    loadComments(id);
  }

  if (!profile) return <p className="muted">Loading...</p>;

  return (
    <section className="feed">
      <div className="card">
        <div className="post-head">
          <div className="pav">{initials(profile.full_name)}</div>
          <strong>{profile.full_name}</strong>
        </div>
        <form onSubmit={publish} className="stack" style={{ marginBottom: 0 }}>
          <textarea name="body" rows={3} maxLength={3000} aria-label="Write a post" placeholder="Share an update, a project or an opportunity" />
          <div><button className="btn" type="submit">Post</button></div>
        </form>
      </div>

      <div className="tabs" role="group" aria-label="Feed">
        <button className="tab" aria-pressed={tab === "discover"} onClick={() => switchTab("discover")}>Discover</button>
        <button className="tab" aria-pressed={tab === "following"} onClick={() => switchTab("following")}>Following</button>
        <span className="muted" style={{ marginLeft: "auto", alignSelf: "center", fontSize: 14 }}>Newest first</span>
      </div>

      {msg && <p className="msg" role="status">{msg}</p>}
      {posts === null && <p className="muted">Loading...</p>}
      {posts && posts.length === 0 && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            {tab === "following"
              ? "Nothing here yet. Open someone's portfolio and press Follow to see their posts here."
              : "No posts yet. Write the first one."}
          </p>
        </div>
      )}

      {posts && posts.map((p) => (
        <article className="card" key={p.id}>
          <div className="post-head">
            <div className="pav">{initials(p.profiles?.full_name)}</div>
            <div>
              <Link href={"/" + p.profiles?.username} style={{ fontWeight: 700, textDecoration: "none", color: "inherit" }}>{p.profiles?.full_name}</Link>
              <div className="muted" style={{ fontSize: 14 }}>
                {p.profiles?.headline ? p.profiles.headline + " · " : ""}{ago(p.created_at)}
              </div>
            </div>
          </div>
          <p className="post-body">{p.body}</p>
          <div className="acts">
            <button className="btn o s" onClick={() => toggleComments(p.id)}>{open[p.id] ? "Hide comments" : "Comments"}</button>
            {p.author_id === me.id && <button className="btn o s" onClick={() => removePost(p.id)}>Delete</button>}
          </div>
          {open[p.id] && (
            <div>
              {open[p.id].map((c) => (
                <div className="cm" key={c.id}>
                  <strong>{c.profiles?.full_name}</strong> <span className="muted" style={{ fontSize: 14 }}>{ago(c.created_at)}</span>
                  <div className="post-body" style={{ marginTop: 4 }}>{c.body}</div>
                </div>
              ))}
              <form onSubmit={(e) => addComment(p.id, e)} className="inline">
                <input name="body" maxLength={1500} aria-label="Write a comment" placeholder="Write a comment" />
                <button className="btn s" type="submit">Reply</button>
              </form>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
