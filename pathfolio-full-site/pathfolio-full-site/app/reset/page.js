"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function Reset() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState("");

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    const f = new FormData(e.target);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return setMsg("The two passwords do not match.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setMsg(error.message);
    router.push("/feed");
  }

  return (
    <section className="narrow">
      <h1>Choose a new password</h1>
      <form onSubmit={submit} className="stack">
        <label>New password
          <input name="password" type={show ? "text" : "password"} required minLength={6} autoComplete="new-password" />
        </label>
        <label>Confirm new password
          <input name="confirm" type={show ? "text" : "password"} required minLength={6} autoComplete="new-password" />
        </label>
        <label style={{ flexDirection: "row", alignItems: "center", gap: 8, fontWeight: 400 }}>
          <input type="checkbox" style={{ width: 20, height: 20, minHeight: 0, padding: 0 }} checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show password
        </label>
        <button className="btn" type="submit">Save password</button>
      </form>
      {msg && <p className="msg" role="status">{msg}</p>}
    </section>
  );
}
