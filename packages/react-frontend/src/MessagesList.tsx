import { useEffect, useState } from "react";
import "./App.css";

import { UserName } from "./services/userData";
import { DateWithTime } from "./services/dateConverter";
import { API_URL } from "./constants";
import type { BarterRequest } from "./BarterRequestsList";
import { useAuth } from "./authContext";

type Message = {
  id: string;
  chat_id: string;

  user_id: string;
  body: string;
  images: string;
  reply_to: string;
  created_at: string;
};

interface MessageListProps {
  chat_id?: string | number;
  refreshKey?: number;
  barterRequests?: BarterRequest[];
}

export default function MessagesList(props: MessageListProps) {
  const { session } = useAuth();
  const chat_id = props.chat_id;
  const refreshKey = props.refreshKey;
  const barterRequests: BarterRequest[] =
    props.barterRequests ?? [];

  function messageBody(message: Message) {
    const matches = barterRequests.filter(
      (request) =>
        request.chat_id === chat_id &&
        request.proposer_id === message.user_id &&
        request.requested_post &&
        message.body ===
          `New barter request for ${request.requested_post.title}.`
    );
    const postIds = new Set(
      matches.map((request) => request.requested_post_id)
    );
    if (postIds.size !== 1 || !matches[0]?.requested_post)
      return message.body;
    return (
      <>
        New barter request for{" "}
        <a href={`/posts/${matches[0].requested_post_id}`}>
          {matches[0].requested_post.title}
        </a>
        .
      </>
    );
  }

  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.access_token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessages([]);
      setLoading(false);
      return;
    }
    let url = `${API_URL}/messages`;
    if (chat_id) {
      url += "?chat_id=" + chat_id;
    }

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
  }, [chat_id, refreshKey, session?.access_token]);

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
            <div className="message-body">
              {messageBody(message)}
            </div>
          </div>
        ))}
      </section>
    </section>
  );
}
