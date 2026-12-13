"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signup");
  const [msg, setMsg] = useState("");

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    const f = new FormData(e.target);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setMsg(error.message);
      if (data.session) router.push("/dashboard");
      else setMsg("Check your email and click the confirmation link, then log in.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setMsg(error.message);
      router.push("/dashboard");
    }
  }

  return (
    <section className="narrow">
      <h1>{mode === "signup" ? "Create your account" : "Log in"}</h1>
      <form onSubmit={submit} className="stack">
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Password<input name="password" type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} /></label>
        <button className="btn" type="submit">{mode === "signup" ? "Create account" : "Log in"}</button>
      </form>
      {msg && <p className="msg" role="status">{msg}</p>}
      <p className="muted">
        {mode === "signup" ? "Already have an account? " : "New here? "}
        <button className="link" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMsg(""); }}>
          {mode === "signup" ? "Log in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
