import { useAuth } from "./SessionContext";
// import {react_url} from "./constants"

export default function Sidebar() {
  const { user } = useAuth(); //add session
  const user_url = `/users/` + user?.id;
  return (
    <section className="sidebar">
      <a href={user_url}>Profile</a>
      <a href={`/posts`}>Posts</a>
      <a href={`/messages`}>Messages</a>
      <a href={`/settings`}>Settings</a>
    </section>
  );
}
