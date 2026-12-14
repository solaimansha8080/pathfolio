"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ago, uploadImage } from "../../lib/helpers";
import Avatar from "../../components/Avatar";

const FIELDS = "id, body, title, kind, image_url, slug, created_at, published_at, author_id, profiles(username, full_name, headline, avatar_url)";

export default function Feed() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState("discover");
  const [posts, setPosts] = useState(null);
  const [open, setOpen] = useState({});
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function loadPosts(t, uid) {
    let q = supabase.from("posts").select(FIELDS).eq("status", "published").order("published_at", { ascending: false }).limit(50);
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

  function pick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) { setMsg("Please choose an image."); return; }
    setPhoto({ file: f, preview: URL.createObjectURL(f) });
  }

  async function publish(e) {
    e.preventDefault();
    const form = e.target;
    const body = String(new FormData(form).get("body")).trim();
    if (!body && !photo) return;
    setBusy(true);
    setMsg("");
    try {
      const image_url = photo ? await uploadImage(photo.file, "post-images", me.id, 1600) : null;
      const { error } = await supabase.from("posts").insert({ author_id: me.id, body, kind: photo ? "photo" : "update", image_url });
      if (error) throw error;
      form.reset();
      setPhoto(null);
      loadPosts(tab, me.id);
    } catch (err) {
      setMsg(err.message || "Could not post.");
    }
    setBusy(false);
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
          <Avatar profile={profile} />
          <strong>{profile.full_name}</strong>
        </div>
        <form onSubmit={publish} className="stack" style={{ marginBottom: 0 }}>
          <textarea name="body" rows={3} maxLength={3000} aria-label="Write a post" placeholder="Share an update, a photo or an opportunity" />
          {photo && <img src={photo.preview} alt="Chosen photo" className="cover" />}
          <div className="row">
            <button className="btn" type="submit" disabled={busy}>{busy ? "Posting..." : "Post"}</button>
            <label className="btn o filebtn">
              Add photo
              <input className="sr" type="file" accept="image/*" onChange={pick} />
            </label>
            <Link className="btn o" href="/write">Write an article</Link>
          </div>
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

      {posts && posts.map((p) => {
        const author = p.profiles;
        return (
          <article className="card" key={p.id}>
            <div className="post-head">
              <Avatar profile={author} />
              <div>
                <Link href={"/" + author?.username} style={{ fontWeight: 700, textDecoration: "none", color: "inherit" }}>{author?.full_name}</Link>
                <div className="muted" style={{ fontSize: 14 }}>
                  {author?.headline ? author.headline + " · " : ""}{ago(p.published_at || p.created_at)}
                </div>
              </div>
            </div>

            {p.kind === "article" ? (
              <div style={{ marginTop: 12 }}>
                {p.image_url && <img src={p.image_url} alt="" className="cover" />}
                <h2 style={{ margin: "12px 0 6px", fontSize: 21 }}>
                  <Link href={"/" + author?.username + "/" + p.slug} style={{ color: "inherit", textDecoration: "none" }}>{p.title}</Link>
                </h2>
                <p className="muted" style={{ margin: 0 }}>{p.body.slice(0, 220)}{p.body.length > 220 ? "..." : ""}</p>
                <p style={{ margin: "10px 0 0" }}><Link href={"/" + author?.username + "/" + p.slug}>Read article</Link></p>
              </div>
            ) : (
              <>
                {p.body && <p className="post-body">{p.body}</p>}
                {p.image_url && <img src={p.image_url} alt="" className="cover" style={{ marginTop: 12 }} />}
              </>
            )}

            <div className="acts">
              <button className="btn o s" onClick={() => toggleComments(p.id)}>{open[p.id] ? "Hide comments" : "Comments"}</button>
              {p.author_id !== me.id && <Link className="btn o s" href={"/messages/" + author?.username}>Message</Link>}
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
        );
      })}
    </section>
  );
}
