import { useEffect, useState } from "react";
import "./App.css";
import { useAuth } from "./authContext";
import { UserName } from "./services/userData";

import { API_URL } from "./constants";

type Chat = {
  id: string;
  user_one: string;
  user_two: string;
  post_id: string;
  created_at: string;
};

interface ChatsListProps {
  chat_id?: string | number;
  refreshKey?: number;
}

export default function ChatsList(props: ChatsListProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const { session, user } = useAuth();
  const chat_id = props.chat_id;
  const refreshKey = props.refreshKey;

  useEffect(() => {
    if (!session || !user) return;

    const url = `${API_URL}/chats?user=${encodeURIComponent(user.id)}`;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");

    fetch(url, {
      headers: {
        Authorization: `Bearer ${session?.access_token}`
      }
    })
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
  }, [chat_id, refreshKey, session, user]);

  if (!session || !user) {
    return <div>Please log in to view your messages.</div>;
  }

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
