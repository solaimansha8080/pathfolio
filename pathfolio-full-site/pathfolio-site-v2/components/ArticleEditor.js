"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { slugify, uploadImage } from "../lib/helpers";

export default function ArticleEditor({ id }) {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [cover, setCover] = useState("");
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState("draft");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const u = data.session?.user;
      if (!u) { router.push("/login"); return; }
      setMe(u);
      const { data: p } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
      if (!p) { router.push("/dashboard"); return; }
      setProfile(p);
      if (id) {
        const { data: post } = await supabase.from("posts").select("*").eq("id", id).eq("author_id", u.id).maybeSingle();
        if (!post) { setMsg("Article not found."); setReady(true); return; }
        setTitle(post.title || "");
        setBody(post.body || "");
        setCover(post.image_url || "");
        setSlug(post.slug || "");
        setStatus(post.status);
      }
      setReady(true);
    })();
  }, [id]);

  async function onCover(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setMsg("");
    try { setCover(await uploadImage(f, "post-images", me.id, 1600)); }
    catch (err) { setMsg(err.message || "Could not upload the picture."); }
  }

  async function save(next) {
    if (!title.trim() || !body.trim()) return setMsg("Add a title and some text first.");
    setBusy(true);
    setMsg("");
    const row = { title: title.trim(), body: body.trim(), image_url: cover || null, status: next, kind: "article" };
    if (next === "published" && status !== "published") row.published_at = new Date().toISOString();
    let finalSlug = slug;
    let error;
    if (id) {
      ({ error } = await supabase.from("posts").update(row).eq("id", id));
    } else {
      finalSlug = slugify(title) + "-" + Math.random().toString(36).slice(2, 6);
      row.slug = finalSlug;
      row.author_id = me.id;
      ({ error } = await supabase.from("posts").insert(row));
    }
    setBusy(false);
    if (error) return setMsg(error.message);
    router.push(next === "published" ? "/" + profile.username + "/" + finalSlug : "/dashboard");
  }

  if (!ready) return <p className="muted">Loading...</p>;

  return (
    <section className="narrow" style={{ maxWidth: 720 }}>
      <h1>{id ? "Edit article" : "Write an article"}</h1>
      <p className="muted">Articles appear on your portfolio page and in the feed once you publish them. A draft is visible only to you.</p>
      <div className="stack">
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} /></label>
        <label>Cover picture (optional)
          <input type="file" accept="image/*" onChange={onCover} />
        </label>
        {cover && <img src={cover} alt="Cover preview" className="cover" />}
        <label>Text
          <textarea rows={16} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your article. Leave a blank line between paragraphs." />
        </label>
        <div className="row">
          <button className="btn" disabled={busy} onClick={() => save("published")}>{status === "published" ? "Update" : "Publish"}</button>
          <button className="btn o" disabled={busy} onClick={() => save("draft")}>Save as draft</button>
        </div>
      </div>
      {msg && <p className="msg" role="status">{msg}</p>}
    </section>
  );
}
