"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { RESERVED, cleanUrl, safeUrl, uploadImage } from "../../lib/helpers";
import Avatar from "../../components/Avatar";

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  async function loadAll(uid) {
    const { data: p } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
    setProfile(p);
    if (p) {
      const { data: pr } = await supabase.from("projects").select("*").eq("user_id", uid).order("created_at", { ascending: false });
      setProjects(pr || []);
      const { data: us } = await supabase.from("user_skills").select("skill_id, skills(name)").eq("user_id", uid);
      setSkills(us || []);
      const { data: ar } = await supabase.from("posts").select("id, title, slug, status, created_at").eq("author_id", uid).eq("kind", "article").order("created_at", { ascending: false });
      setArticles(ar || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { router.push("/login"); return; }
      setUser(data.session.user);
      loadAll(data.session.user.id);
    });
  }, []);

  async function createProfile(e) {
    e.preventDefault();
    setMsg("");
    const f = new FormData(e.target);
    const username = String(f.get("username")).trim().toLowerCase();
    if (RESERVED.includes(username)) return setMsg("That username is reserved. Try another.");
    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      username,
      full_name: String(f.get("full_name")).trim(),
      kind: f.get("kind"),
    });
    if (error) {
      setMsg(error.code === "23505" ? "That username is taken. Try another."
        : error.code === "23514" ? "The username must be 3 to 30 characters: lowercase letters, numbers or hyphens."
        : error.message);
      return;
    }
    loadAll(user.id);
  }

  async function saveProfile(e) {
    e.preventDefault();
    setMsg("");
    const f = new FormData(e.target);
    const { error } = await supabase.from("profiles").update({
      full_name: String(f.get("full_name")).trim(),
      headline: String(f.get("headline")).trim(),
      bio: String(f.get("bio")).trim(),
      location: String(f.get("location")).trim() || null,
      website: cleanUrl(String(f.get("website"))),
    }).eq("id", user.id);
    setMsg(error ? error.message : "Saved.");
    if (!error) loadAll(user.id);
  }

  async function onAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg("Uploading...");
    try {
      const url = await uploadImage(file, "avatars", user.id, 512);
      const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
      if (error) throw error;
      setMsg("Profile photo updated.");
      loadAll(user.id);
    } catch (err) {
      setMsg(err.message || "Could not upload the photo.");
    }
  }

  async function addProject(e) {
    e.preventDefault();
    const form = e.target;
    const f = new FormData(form);
    const { error } = await supabase.from("projects").insert({
      user_id: user.id,
      title: String(f.get("title")).trim(),
      description: String(f.get("description")).trim(),
      link: cleanUrl(String(f.get("link"))),
    });
    if (error) { setMsg(error.message); return; }
    form.reset();
    loadAll(user.id);
  }

  async function deleteProject(id) {
    await supabase.from("projects").delete().eq("id", id);
    loadAll(user.id);
  }

  async function deleteArticle(id) {
    await supabase.from("posts").delete().eq("id", id);
    loadAll(user.id);
  }

  async function addSkill(e) {
    e.preventDefault();
    const form = e.target;
    const name = String(new FormData(form).get("name")).trim();
    if (!name) return;
    await supabase.from("skills").upsert({ name }, { onConflict: "name", ignoreDuplicates: true });
    const { data: s } = await supabase.from("skills").select("id").eq("name", name).maybeSingle();
    if (s) await supabase.from("user_skills").insert({ user_id: user.id, skill_id: s.id });
    form.reset();
    loadAll(user.id);
  }

  async function removeSkill(skillId) {
    await supabase.from("user_skills").delete().eq("user_id", user.id).eq("skill_id", skillId);
    loadAll(user.id);
  }

  if (loading) return <p className="muted">Loading...</p>;

  if (!profile) {
    return (
      <section className="narrow">
        <h1>Set up your portfolio</h1>
        <form onSubmit={createProfile} className="stack">
          <label>Full name<input name="full_name" required /></label>
          <label>Username (this becomes your web address)
            <input name="username" required pattern="[a-z0-9\-]{3,30}" placeholder="amina-rahman" />
          </label>
          <label>I am a
            <select name="kind" defaultValue="job_seeker">
              <option value="job_seeker">Job seeker</option>
              <option value="public_figure">Public figure</option>
              <option value="company_admin">Company representative</option>
            </select>
          </label>
          <button className="btn" type="submit">Create my portfolio</button>
        </form>
        {msg && <p className="msg" role="status">{msg}</p>}
      </section>
    );
  }

  return (
    <section>
      <h1>My portfolio</h1>
      <p>Your public page: <Link href={"/" + profile.username}>/{profile.username}</Link></p>
      {msg && <p className="msg" role="status">{msg}</p>}

      <h2>Profile photo</h2>
      <div className="who" style={{ margin: "8px 0" }}>
        <Avatar profile={profile} size={80} />
        <div>
          <label className="btn o s filebtn">
            Change photo
            <input className="sr" type="file" accept="image/*" onChange={onAvatar} />
          </label>
          <div className="muted" style={{ fontSize: 14, marginTop: 6 }}>The photo is resized automatically.</div>
        </div>
      </div>

      <h2>About you</h2>
      <form onSubmit={saveProfile} className="stack" key={profile.id + (profile.bio || "") + (profile.website || "") + (profile.location || "")}>
        <label>Full name<input name="full_name" defaultValue={profile.full_name} required /></label>
        <label>Headline<input name="headline" defaultValue={profile.headline || ""} placeholder="Diplomat and policy adviser" /></label>
        <label>Location<input name="location" defaultValue={profile.location || ""} placeholder="Chattogram, Bangladesh" /></label>
        <label>Website or link<input name="website" defaultValue={profile.website || ""} placeholder="https://" /></label>
        <label>Bio<textarea name="bio" rows={4} defaultValue={profile.bio || ""} /></label>
        <button className="btn" type="submit">Save</button>
      </form>

      <h2>Articles</h2>
      <p><Link className="btn" href="/write">Write an article</Link></p>
      {articles.map((a) => (
        <div className="card" key={a.id}>
          <strong>{a.title}</strong>{" "}
          <span className={"chip" + (a.status === "published" ? " hit" : "")}>{a.status === "published" ? "Published" : "Draft"}</span>
          <div className="row" style={{ marginTop: 10 }}>
            <Link className="btn o s" href={"/write/" + a.id}>Edit</Link>
            {a.status === "published" && <Link className="btn o s" href={"/" + profile.username + "/" + a.slug}>View</Link>}
            <button className="btn o s" onClick={() => deleteArticle(a.id)}>Delete</button>
          </div>
        </div>
      ))}
      {articles.length === 0 && <p className="muted">No articles yet.</p>}

      <h2>Skills</h2>
      <div className="chips">
        {skills.map((s) => (
          <span className="chip" key={s.skill_id}>
            {s.skills?.name}
            <button className="x" aria-label={"Remove " + s.skills?.name} onClick={() => removeSkill(s.skill_id)}>x</button>
          </span>
        ))}
        {skills.length === 0 && <span className="muted">No skills yet.</span>}
      </div>
      <form onSubmit={addSkill} className="inline">
        <input name="name" placeholder="Add a skill, for example Negotiation" />
        <button className="btn" type="submit">Add skill</button>
      </form>

      <h2>Projects</h2>
      {projects.map((p) => (
        <div className="card" key={p.id}>
          <strong>{p.title}</strong>
          {p.description && <p>{p.description}</p>}
          {safeUrl(p.link) && <p><a href={safeUrl(p.link)} target="_blank" rel="noreferrer noopener">{p.link}</a></p>}
          <button className="link" onClick={() => deleteProject(p.id)}>Delete</button>
        </div>
      ))}
      <form onSubmit={addProject} className="stack">
        <label>Project title<input name="title" required /></label>
        <label>What did you do?<textarea name="description" rows={3} /></label>
        <label>Link (optional)<input name="link" placeholder="https://" /></label>
        <button className="btn" type="submit">Add project</button>
      </form>
    </section>
  );
}
