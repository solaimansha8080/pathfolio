"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ago } from "../../lib/helpers";
import Avatar from "../../components/Avatar";

export default function Alerts() {
  const router = useRouter();
  const [items, setItems] = useState(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const me = data.session?.user?.id;
      if (!me) { router.push("/login"); return; }
      const { data: ns } = await supabase.from("notifications").select("*").eq("user_id", me).order("created_at", { ascending: false }).limit(50);
      const ids = [...new Set((ns || []).map((n) => n.actor_id))];
      let profiles = [];
      if (ids.length) {
        const { data: ps } = await supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", ids);
        profiles = ps || [];
      }
      setItems((ns || []).map((n) => ({ ...n, actor: profiles.find((p) => p.id === n.actor_id) })));
      await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", me).is("read_at", null);
    })();
  }, []);

  return (
    <section className="feed">
      <h1 style={{ fontSize: 34 }}>Alerts</h1>
      {items === null && <p className="muted">Loading...</p>}
      {items && items.length === 0 && <div className="card"><p className="muted" style={{ margin: 0 }}>Nothing new yet. You will see new followers and comments here.</p></div>}
      {items && items.map((n) => (
        <Link key={n.id} href={n.kind === "follow" ? "/" + (n.actor?.username || "") : "/feed"} className={"card convo" + (n.read_at ? "" : " fresh")}>
          <Avatar profile={n.actor} />
          <div style={{ flex: 1 }}>
            <strong>{n.actor?.full_name || "Someone"}</strong>{" "}
            {n.kind === "follow" ? "started following you." : "commented on your post."}
          </div>
          <span className="muted" style={{ fontSize: 13 }}>{ago(n.created_at)}</span>
        </Link>
      ))}
    </section>
  );
}
