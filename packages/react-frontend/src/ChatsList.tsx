import { useEffect, useState } from "react";
import "./App.css";
import { useAuth } from "./useAuth";
import {UserName} from "./services/userData";
import { supabase } from "./supabase";

type Chat = {
  id: string;
  user_one: string;
  user_two: string;
  post_id: string;
  created_at: string;
};
type ChatsListProps = {
  chat_id?: string;
  refreshKey?: number;
};

export default function ChatsList({ chat_id, refreshKey }: ChatsListProps) {
  const { session, user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadChats = async () => {
      try {
        if (!user) return;
        const { data, error } = await supabase
          .from("chats")
          .select("*")
          .or(`user_one.eq.${user.id},user_two.eq.${user.id}`);
        if (error) throw error;
        if (active) {
          setChats(data as Chat[]);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load chats."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadChats();
    return () => {
      active = false;
    };
  }, [user, chat_id, refreshKey]);

  if (!session || !user)
    return <div>Please log in to view your messages.</div>;

  return (
    <div>
      {error && <p className="error-message">{error}</p>}
      {loading && chats.length === 0 && <p>Loading...</p>}
      {!loading && !error && chats.length === 0 && (
        <p>No chats yet.</p>
      )}

      <section className="posts-list-grid">
        {chats.map((chat) => (
          <div>
            <a
              href={`/messages/${chat.id}`}>
              Chat with <UserName uuid={chat.user_one}/> and <UserName uuid={chat.user_two}/> <br></br>
            </a>
            <br></br>
          </div>
        ))}
      </section>
    </div>
  );
}
