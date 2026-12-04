import { useEffect, useState } from "react";
import "./App.css";
import { useAuth } from "./SessionContext";
import { UserName } from "./services/userData";

import { API_URL } from "./constants";

type Chat = {
  id: string;
  user_one: string;
  user_two: string;
  post_id: string;
  created_at: string;
};
export default function ChatsList(props: any) {
  const { session, user } = useAuth();
  const chat_id = props.chat_id;
  const refreshKey = props.refreshKey;
  // url variable in case we go #public
  // let API_URL = "http://localhost:8000";
  if (!session || !user)
    return <div>Please log in to view your messages.</div>;
  let url = `${API_URL}/chats?user=${encodeURIComponent(user?.id)}`;
  // if (user) {
  //   url += `?user=${encodeURIComponent(user?.id)}`;
  // }
  console.log(url);

  const [chats, setChats] = useState<Chat[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError("");

    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load chats");
        }
        return response.json() as Promise<Chat[]>;
      })
      .then((data) => {
        setChats(data);
      })
      .catch((err: Error) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [chat_id, refreshKey]);

  return (
    <div>
      {error && <p className="error-message">{error}</p>}
      {loading && chats.length === 0 && <p>Loading...</p>}
      {!loading && !error && chats.length === 0 && (
        <p>No chats yet.</p>
      )}

      <section className="chat-sidebar">
        {chats.map((chat) => (
          <section key={chat.id} className="chat-options">
            <a href={`/messages/${chat.id}`}>
              Chat with <UserName uuid={chat.user_one} /> and{" "}
              <UserName uuid={chat.user_two} />
            </a>
          </section>
        ))}
      </section>
    </div>
  );
}
