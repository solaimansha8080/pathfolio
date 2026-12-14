"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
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
    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      username: String(f.get("username")).trim().toLowerCase(),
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
    }).eq("id", user.id);
    setMsg(error ? error.message : "Saved.");
    if (!error) loadAll(user.id);
  }

  async function addProject(e) {
    e.preventDefault();
    const form = e.target;
    const f = new FormData(form);
    const { error } = await supabase.from("projects").insert({
      user_id: user.id,
      title: String(f.get("title")).trim(),
      description: String(f.get("description")).trim(),
      link: String(f.get("link")).trim(),
    });
    if (error) { setMsg(error.message); return; }
    form.reset();
    loadAll(user.id);
  }

  async function deleteProject(id) {
    await supabase.from("projects").delete().eq("id", id);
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

      <h2>About you</h2>
      <form onSubmit={saveProfile} className="stack" key={profile.id + (profile.bio || "")}>
        <label>Full name<input name="full_name" defaultValue={profile.full_name} required /></label>
        <label>Headline<input name="headline" defaultValue={profile.headline || ""} placeholder="Diplomat and policy adviser" /></label>
        <label>Bio<textarea name="bio" rows={4} defaultValue={profile.bio || ""} /></label>
        <button className="btn" type="submit">Save</button>
      </form>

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
          {p.link && <p><a href={p.link} target="_blank" rel="noreferrer">{p.link}</a></p>}
          <button className="link" onClick={() => deleteProject(p.id)}>Delete</button>
        </div>
      ))}
      <form onSubmit={addProject} className="stack">
        <label>Project title<input name="title" required /></label>
        <label>What did you do?<textarea name="description" rows={3} /></label>
        <label>Link (optional)<input name="link" type="url" placeholder="https://" /></label>
        <button className="btn" type="submit">Add project</button>
      </form>
    </section>
  );
}
