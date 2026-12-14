"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { safeUrl } from "../../lib/helpers";
import Avatar from "../../components/Avatar";

export default function Portfolio() {
  const { username } = useParams();
  const [state, setState] = useState("loading");
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [articles, setArticles] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [meId, setMeId] = useState(null);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("username", String(username).toLowerCase()).maybeSingle();
      if (!p) { setState("missing"); return; }
      const { data: pr } = await supabase.from("projects").select("*").eq("user_id", p.id).order("created_at", { ascending: false });
      const { data: us } = await supabase.from("user_skills").select("skills(name)").eq("user_id", p.id);
      const { data: ar } = await supabase.from("posts").select("id, title, slug, image_url, body, published_at").eq("author_id", p.id).eq("kind", "article").eq("status", "published").order("published_at", { ascending: false });
      const { data: ph } = await supabase.from("posts").select("id, image_url, body").eq("author_id", p.id).eq("kind", "photo").eq("status", "published").order("published_at", { ascending: false }).limit(60);
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess.session?.user?.id || null;
      if (uid && uid !== p.id) {
        const { data: f } = await supabase.from("follows").select("followed_id").eq("follower_id", uid).eq("followed_id", p.id).maybeSingle();
        setFollowing(!!f);
      }
      setMeId(uid);
      setProfile(p);
      setProjects(pr || []);
      setSkills(us || []);
      setArticles(ar || []);
      setPhotos(ph || []);
      setState("ready");
    })();
  }, [username]);

  async function toggleFollow() {
    if (following) {
      await supabase.from("follows").delete().eq("follower_id", meId).eq("followed_id", profile.id);
      setFollowing(false);
    } else {
      await supabase.from("follows").insert({ follower_id: meId, followed_id: profile.id });
      setFollowing(true);
    }
  }

  if (state === "loading") return <p className="muted">Loading...</p>;
  if (state === "missing") return <section className="narrow"><h1>Page not found</h1><p>Nobody has this username yet.</p></section>;

  const site = safeUrl(profile.website);

  return (
    <section>
      <div className="who">
        <Avatar profile={profile} size={96} />
        <div>
          <h1>{profile.full_name}</h1>
          {profile.headline && <p className="muted" style={{ margin: 0 }}>{profile.headline}</p>}
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 15 }}>
            {profile.location}
            {profile.location && site ? " · " : ""}
            {site && <a href={site} target="_blank" rel="noreferrer noopener">{site.replace(/^https?:\/\//i, "")}</a>}
          </p>
        </div>
      </div>

      {meId && meId !== profile.id && (
        <div className="row">
          <button className={following ? "btn o" : "btn"} onClick={toggleFollow}>{following ? "Following" : "Follow"}</button>
          <Link className="btn o" href={"/messages/" + profile.username}>Message</Link>
        </div>
      )}
      {!meId && <p><Link className="btn" href="/login">Log in to follow or message</Link></p>}

      {profile.bio && <p className="bio">{profile.bio}</p>}
      {skills.length > 0 && (
        <div className="chips">
          {skills.map((s, i) => <span className="chip" key={i}>{s.skills?.name}</span>)}
        </div>
      )}

      {articles.length > 0 && (
        <>
          <h2>Articles</h2>
          <div className="grid">
            {articles.map((a) => (
              <Link className="card artcard" key={a.id} href={"/" + profile.username + "/" + a.slug}>
                {a.image_url && <img src={a.image_url} alt="" className="cover" style={{ marginBottom: 10 }} />}
                <strong>{a.title}</strong>
                <p className="muted">{a.body.slice(0, 120)}{a.body.length > 120 ? "..." : ""}</p>
              </Link>
            ))}
          </div>
        </>
      )}

      {photos.length > 0 && (
        <>
          <h2>Photography</h2>
          <div className="gallery">
            {photos.map((ph) => (
              <img key={ph.id} src={ph.image_url} alt={ph.body ? ph.body.slice(0, 80) : "Photo"} loading="lazy" />
            ))}
          </div>
        </>
      )}

      <h2>Projects</h2>
      {projects.length === 0 && <p className="muted">No projects yet.</p>}
      <div className="grid">
        {projects.map((p) => (
          <div className="card" key={p.id}>
            <strong>{p.title}</strong>
            {p.description && <p>{p.description}</p>}
            {safeUrl(p.link) && <p><a href={safeUrl(p.link)} target="_blank" rel="noreferrer noopener">View project</a></p>}
          </div>
        ))}
      </div>
    </section>
  );
}
