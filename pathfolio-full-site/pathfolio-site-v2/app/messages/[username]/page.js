"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import { ago } from "../../../lib/helpers";
import Avatar from "../../../components/Avatar";

export default function Thread() {
  const { username } = useParams();
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [other, setOther] = useState(null);
  const [items, setItems] = useState([]);
  const [state, setState] = useState("loading");
  const [msg, setMsg] = useState("");
  const timer = useRef(null);

  async function load(meId, otherId) {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .or(`and(sender_id.eq.${meId},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${meId})`)
      .order("created_at", { ascending: true })
      .limit(200);
    setItems(data || []);
    await supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("receiver_id", meId).eq("sender_id", otherId).is("read_at", null);
  }

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const u = data.session?.user;
      if (!u) { router.push("/login"); return; }
      const { data: p } = await supabase.from("profiles").select("id, username, full_name, headline, avatar_url").eq("username", String(username).toLowerCase()).maybeSingle();
      if (!p) { setState("missing"); return; }
      if (p.id === u.id) { setState("self"); return; }
      setMe(u);
      setOther(p);
      await load(u.id, p.id);
      setState("ready");
      timer.current = setInterval(() => load(u.id, p.id), 8000);
    })();
    return () => clearInterval(timer.current);
  }, [username]);

  async function send(e) {
    e.preventDefault();
    const form = e.target;
    const body = String(new FormData(form).get("body")).trim();
    if (!body) return;
    const { error } = await supabase.from("messages").insert({ sender_id: me.id, receiver_id: other.id, body });
    if (error) { setMsg(error.message); return; }
    setMsg("");
    form.reset();
    load(me.id, other.id);
  }

  if (state === "loading") return <p className="muted">Loading...</p>;
  if (state === "missing") return <section className="narrow"><h1>Person not found</h1><p><Link href="/messages">Back to messages</Link></p></section>;
  if (state === "self") return <section className="narrow"><h1>That is you</h1><p><Link href="/messages">Back to messages</Link></p></section>;

  return (
    <section className="feed">
      <p style={{ margin: "0 0 8px" }}><Link href="/messages">Back to messages</Link></p>
      <div className="post-head">
        <Avatar profile={other} />
        <div>
          <Link href={"/" + other.username} style={{ fontWeight: 700, textDecoration: "none", color: "inherit" }}>{other.full_name}</Link>
          {other.headline && <div className="muted" style={{ fontSize: 14 }}>{other.headline}</div>}
        </div>
      </div>
      <div className="thread">
        {items.length === 0 && <p className="muted">No messages yet. Say hello.</p>}
        {items.map((m) => (
          <div key={m.id} className={"bubble" + (m.sender_id === me.id ? " me" : "")}>
            {m.body}
            <div className="when">{ago(m.created_at)}</div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="inline">
        <input name="body" maxLength={2000} aria-label="Write a message" placeholder="Write a message" autoComplete="off" />
        <button className="btn" type="submit">Send</button>
      </form>
      {msg && <p className="msg" role="status">{msg}</p>}
    </section>
  );
}
