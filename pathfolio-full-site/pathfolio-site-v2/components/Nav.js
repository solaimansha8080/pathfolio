"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const icons = {
  home: <><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
};

function Item({ href, label, icon, count, path }) {
  const on = path === href || (href !== "/feed" && path.startsWith(href));
  return (
    <Link href={href} className={"navi" + (on ? " on" : "")} aria-current={on ? "page" : undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[icon]}</svg>
      <span>{label}</span>
      {count > 0 && <span className="count" aria-label={count + " new"}>{count}</span>}
    </Link>
  );
}

export default function Nav() {
  const path = usePathname() || "";
  const [session, setSession] = useState(null);
  const [counts, setCounts] = useState({ msg: 0, alert: 0 });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    const uid = session.user.id;
    async function load() {
      const m = await supabase.from("messages").select("id", { count: "exact", head: true }).eq("receiver_id", uid).is("read_at", null);
      const a = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", uid).is("read_at", null);
      setCounts({ msg: m.count || 0, alert: a.count || 0 });
    }
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [session, path]);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <header>
      <div className="wrap bar">
        <Link href={session ? "/feed" : "/"} className="logo">
          <span className="mark" aria-hidden="true">P</span>
          <span className="logotext">Pathfolio</span>
        </Link>
        <nav aria-label="Main">
          {session ? (
            <>
              <Item href="/feed" label="Home" icon="home" path={path} />
              <Item href="/messages" label="Messages" icon="mail" count={counts.msg} path={path} />
              <Item href="/alerts" label="Alerts" icon="bell" count={counts.alert} path={path} />
              <Item href="/dashboard" label="Me" icon="user" path={path} />
              <button className="link" style={{ marginLeft: 8 }} onClick={logout}>Log out</button>
            </>
          ) : (
            <Link href="/login" className="navi">Log in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
