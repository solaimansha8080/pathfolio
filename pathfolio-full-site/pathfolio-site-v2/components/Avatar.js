import { initials } from "../lib/helpers";

export default function Avatar({ profile, size = 44 }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (profile?.avatar_url) {
    return <img className="pav" style={style} src={profile.avatar_url} alt="" />;
  }
  return <div className="pav" style={style} aria-hidden="true">{initials(profile?.full_name)}</div>;
}
