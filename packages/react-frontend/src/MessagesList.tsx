import { useEffect, useState } from "react";
import "./App.css";

import { UserName } from "./services/userData";
import { DateWithTime } from "./services/dateConverter";
import { API_URL } from "./constants";

type Message = {
  id: string;
  chat_id: string;

  user_id: number;
  body: string;
  images: string;
  reply_to: string;
  created_at: string;
};

export default function MessagesList(props: any) {
  const chat_id = props.chat_id;
  const refreshKey = props.refreshKey;
  // url variable in case we go #public
  // let API_URL = "http://localhost:8000";

  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let url = `${API_URL}/messages`;
    if (chat_id) {
      url += "?chat_id=" + chat_id;
    }

    setLoading(true);
    setError("");

    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load messages");
        }
        return response.json() as Promise<Message[]>;
      })
      .then((data) => {
        setMessages(data);
      })
      .catch((err: Error) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [chat_id, refreshKey]);

  return (
    <section className="messages">
      {error && <p className="error-message">{error}</p>}
      {loading && messages.length === 0 && <p>Loading...</p>}
      {!loading && !error && messages.length === 0 && (
        <p>No messages yet.</p>
      )}

      <section className="message-list">
        {messages.map((message) => (
          <div key={message.id} className="message-card">
            <div className="message-header">
              <span className="message-author">
                <UserName uuid={message.user_id} />
              </span>
              <span className="message-timestamp">
                <DateWithTime iso_string={message.created_at} />
              </span>
            </div>
            <div className="message-body">{message.body}</div>
          </div>
        ))}
      </section>
    </section>
  );
}
