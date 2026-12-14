import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Show your work. Find your next role.</h1>
        <p className="lead">
          Pathfolio is your personal portfolio and a job market built around real skills. No ads. No sponsored posts.
        </p>
        <div className="row">
          <Link className="btn" href="/login">Create your portfolio</Link>
          <Link className="btn o" href="/login">Log in</Link>
        </div>
      </section>

      <section className="grid">
        <div className="card">
          <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>Your own page</h2>
          <p className="muted">Share your projects, skills and story at one web address that you control.</p>
          <span className="chip hit">Available now</span>
        </div>
        <div className="card">
          <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>Jobs matched by skills</h2>
          <p className="muted">Companies post roles and choose the skills they need. You see where you fit.</p>
          <span className="chip">Coming soon</span>
        </div>
        <div className="card">
          <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>Open conversations</h2>
          <p className="muted">A feed, a forum and an inbox, so you can talk to anyone, not only to people you know.</p>
          <span className="chip">Coming soon</span>
        </div>
      </section>
    </>
  );
}
