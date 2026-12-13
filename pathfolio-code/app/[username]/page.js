"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function Portfolio() {
  const { username } = useParams();
  const [state, setState] = useState("loading");
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("username", String(username).toLowerCase()).maybeSingle();
      if (!p) { setState("missing"); return; }
      const { data: pr } = await supabase.from("projects").select("*").eq("user_id", p.id).order("created_at", { ascending: false });
      const { data: us } = await supabase.from("user_skills").select("skills(name)").eq("user_id", p.id);
      setProfile(p);
      setProjects(pr || []);
      setSkills(us || []);
      setState("ready");
    })();
  }, [username]);

  if (state === "loading") return <p className="muted">Loading...</p>;
  if (state === "missing") return <section className="narrow"><h1>Page not found</h1><p>Nobody has this username yet.</p></section>;

  const initials = profile.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <section>
      <div className="who">
        <div className="avatar">{initials}</div>
        <div>
          <h1>{profile.full_name}</h1>
          {profile.headline && <p className="muted">{profile.headline}</p>}
        </div>
      </div>
      {profile.bio && <p className="bio">{profile.bio}</p>}
      {skills.length > 0 && (
        <div className="chips">
          {skills.map((s, i) => <span className="chip" key={i}>{s.skills?.name}</span>)}
        </div>
      )}
      <h2>Projects</h2>
      {projects.length === 0 && <p className="muted">No projects yet.</p>}
      <div className="grid">
        {projects.map((p) => (
          <div className="card" key={p.id}>
            <strong>{p.title}</strong>
            {p.description && <p>{p.description}</p>}
            {p.link && <p><a href={p.link} target="_blank" rel="noreferrer">View project</a></p>}
          </div>
        ))}
      </div>
    </section>
  );
}
