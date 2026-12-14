"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ago } from "../../lib/helpers";
import Avatar from "../../components/Avatar";

export default function Inbox() {
  const router = useRouter();
  const [convos, setConvos] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const me = data.session?.user?.id;
      if (!me) { router.push("/login"); return; }
      const { data: ms } = await supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(300);
      const byPartner = new Map();
      for (const m of ms || []) {
        const other = m.sender_id === me ? m.receiver_id : m.sender_id;
        if (!byPartner.has(other)) byPartner.set(other, { last: m, unread: 0 });
        if (m.receiver_id === me && !m.read_at) byPartner.get(other).unread += 1;
      }
      const ids = [...byPartner.keys()];
      let profiles = [];
      if (ids.length) {
        const { data: ps } = await supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", ids);
        profiles = ps || [];
      }
      setConvos(ids.map((id) => ({ ...byPartner.get(id), profile: profiles.find((p) => p.id === id) })).filter((c) => c.profile));
    })();
  }, []);

  function start(e) {
    e.preventDefault();
    const name = String(new FormData(e.target).get("username")).trim().toLowerCase().replace(/^@/, "");
    if (!name) return;
    router.push("/messages/" + name);
  }

  return (
    <section className="feed">
      <h1 style={{ fontSize: 34 }}>Messages</h1>
      <form onSubmit={start} className="inline">
        <input name="username" aria-label="Username" placeholder="Start a conversation: type a username" />
        <button className="btn" type="submit">Open</button>
      </form>
      {msg && <p className="msg">{msg}</p>}
      {convos === null && <p className="muted">Loading...</p>}
      {convos && convos.length === 0 && (
        <div className="card"><p className="muted" style={{ margin: 0 }}>No conversations yet. Open a portfolio and press Message, or type a username above.</p></div>
      )}
      {convos && convos.map((c) => (
        <Link key={c.profile.id} href={"/messages/" + c.profile.username} className="card convo">
          <Avatar profile={c.profile} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong>{c.profile.full_name}</strong>
            <div className="muted" style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.last.body}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="muted" style={{ fontSize: 13 }}>{ago(c.last.created_at)}</div>
            {c.unread > 0 && <span className="badge">{c.unread}</span>}
          </div>
        </Link>
      ))}
    </section>
  );
}
