"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import Avatar from "../../../components/Avatar";

export default function Article() {
  const { username, slug } = useParams();
  const [state, setState] = useState("loading");
  const [author, setAuthor] = useState(null);
  const [post, setPost] = useState(null);
  const [isMine, setIsMine] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("username", String(username).toLowerCase()).maybeSingle();
      if (!p) { setState("missing"); return; }
      const { data: a } = await supabase.from("posts").select("*").eq("author_id", p.id).eq("slug", slug).eq("kind", "article").maybeSingle();
      if (!a) { setState("missing"); return; }
      const { data: sess } = await supabase.auth.getSession();
      setIsMine(sess.session?.user?.id === p.id);
      setAuthor(p);
      setPost(a);
      setState("ready");
    })();
  }, [username, slug]);

  if (state === "loading") return <p className="muted">Loading...</p>;
  if (state === "missing") return <section className="narrow"><h1>Article not found</h1><p><Link href={"/" + username}>Back to the portfolio</Link></p></section>;

  const paragraphs = post.body.split(/\n{2,}/);

  return (
    <article className="article">
      {post.image_url && <img src={post.image_url} alt="" className="cover" />}
      <h1 style={{ marginTop: 20 }}>{post.title}</h1>
      <div className="post-head" style={{ margin: "12px 0 24px" }}>
        <Avatar profile={author} />
        <div>
          <Link href={"/" + author.username} style={{ fontWeight: 700, textDecoration: "none", color: "inherit" }}>{author.full_name}</Link>
          <div className="muted" style={{ fontSize: 14 }}>
            {new Date(post.published_at || post.created_at).toLocaleDateString()}
            {post.status === "draft" ? " · Draft, only you can see this" : ""}
          </div>
        </div>
      </div>
      {paragraphs.map((t, i) => <p key={i} className="post-body" style={{ marginTop: 0, marginBottom: 18 }}>{t}</p>)}
      {isMine && <p><Link className="btn o" href={"/write/" + post.id}>Edit this article</Link></p>}
    </article>
  );
}
