"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function Nav() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <header>
      <div className="wrap bar">
        <Link href={session ? "/feed" : "/"} className="logo">
          <span className="mark" aria-hidden="true">P</span>
          Pathfolio
        </Link>
        <nav aria-label="Main">
          {session ? (
            <>
              <Link href="/feed">Home</Link>
              <Link href="/dashboard">My portfolio</Link>
              <button className="link" onClick={logout}>Log out</button>
            </>
          ) : (
            <Link href="/login">Log in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
