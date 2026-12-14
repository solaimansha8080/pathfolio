"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const checkStyle = { flexDirection: "row", alignItems: "center", gap: 8, fontWeight: 400 };
const boxStyle = { width: 20, height: 20, minHeight: 0, padding: 0 };

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signup");
  const [email, setEmail] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    const f = new FormData(e.target);
    const password = String(f.get("password"));
    const cleanEmail = email.trim();

    if (mode === "signup") {
      if (password !== String(f.get("confirm"))) return setMsg("The two passwords do not match.");
      setBusy(true);
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { emailRedirectTo: window.location.origin + "/feed" },
      });
      setBusy(false);
      if (error) return setMsg(error.message);
      if (data.session) router.push("/feed");
      else setMsg("We sent a confirmation link to " + cleanEmail + ". Open it to finish. Check your spam folder too.");
    } else {
      setBusy(true);
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      setBusy(false);
      if (error) return setMsg(error.message);
      router.push("/feed");
    }
  }

  async function forgot() {
    setMsg("");
    if (!email.trim()) return setMsg("Type your email above first, then press Forgot password.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/reset",
    });
    setMsg(error ? error.message : "We sent a reset link to " + email.trim() + ".");
  }

  return (
    <section className="narrow">
      <h1>{mode === "signup" ? "Create your account" : "Log in"}</h1>
      <form onSubmit={submit} className="stack">
        <label>Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Password
          <input name="password" type={show ? "text" : "password"} required minLength={6}
            autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        </label>
        {mode === "signup" && (
          <label>Confirm password
            <input name="confirm" type={show ? "text" : "password"} required minLength={6} autoComplete="new-password" />
          </label>
        )}
        <label style={checkStyle}>
          <input type="checkbox" style={boxStyle} checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show password
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}
        </button>
      </form>
      {msg && <p className="msg" role="status">{msg}</p>}
      {mode === "login" && (
        <p><button className="link" onClick={forgot}>Forgot password?</button></p>
      )}
      <p className="muted">
        {mode === "signup" ? "Already have an account? " : "New here? "}
        <button className="link" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMsg(""); }}>
          {mode === "signup" ? "Log in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
