import { useEffect, useState } from "react";
import "./App.css";
import {UserName} from "./services/userData";
import {DateWithTime} from "./services/dateConverter";
import { supabase } from "./supabase";

type Message = {
  id: string;
  chat_id: string;
  user_id: number;
  body: string;
  images: string;
  reply_to: string;
  created_at: string;
};

type MessagesListProps = {
  chat_id?: string;
  refreshKey?: number;
};

export default function MessagesList({
  chat_id,
  refreshKey
}: MessagesListProps) {
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      try {
        let query = supabase.from("messages").select("*");
        if (chat_id) query = query.eq("chat_id", chat_id);

        const { data, error } = await query;
        if (error) throw error;
        if (active) {
          setMessages(data as Message[]);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load messages."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadMessages();
    return () => {
      active = false;
    };
  }, [chat_id, refreshKey]);

  return (
    <div>
      {error && <p className="error-message">{error}</p>}
      {loading && messages.length === 0 && <p>Loading...</p>}
      {!loading && !error && messages.length === 0 && (
        <p>No messages yet.</p>
      )}

      <section className="posts-list-grid">
        {messages.map((message) => (
          <div>
            <DateWithTime iso_string={(message.created_at)}/> <br></br>
            <UserName uuid={(message.user_id)} /> :
            <br></br>
             {message.body}
          <br></br>
          <br></br>
          </div>
                    
        ))}
      </section>
    </div>
  );
}
