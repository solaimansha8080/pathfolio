import Link from "next/link";

export default function Home() {
  return (
    <section className="hero">
      <h1>Show your work. Find your next role.</h1>
      <p className="lead">
        Pathfolio gives you a personal portfolio page and, soon, a job market built around your real skills.
      </p>
      <Link className="btn" href="/login">Create your portfolio</Link>
    </section>
  );
}
