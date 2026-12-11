import { useState, useEffect, type FormEvent } from "react";
import { API_URL } from "./constants";
import { useAuth } from "./authContext";

type Chat = {
  id: string;
  user_one: string;
  user_two: string;
  post_id: string;
  created_at: string;
};

type NewChat = Pick<Chat, "user_one" | "user_two" | "post_id">;

type ChatFormProps = {
  user_one?: string;
  user_two?: string;
  post_id?: string;
  onChatCreate: () => void;
};

const url = `${API_URL}/chats`;

export default function ChatForm({
  user_one,
  user_two,
  post_id,
  onChatCreate
}: ChatFormProps) {
  const { session } = useAuth();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chatCheck, setChatCheck] = useState<{
    userOne: string;
    userTwo: string;
    exists: boolean;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!user_one || !user_two) {
      return;
    }

    let active = true;
    const filteredUrl = `${url}?user=${user_one}&user_two=${user_two}`;

    fetch(filteredUrl, {
      headers: {
        Authorization: `Bearer ${session?.access_token}`
      }
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            "Could not check for an existing chat."
          );
        }
        return response.json() as Promise<Chat[]>;
      })
      .then((chats) => {
        if (active) {
          const exists = chats.length > 0;
          setChatCheck({
            userOne: user_one,
            userTwo: user_two,
            exists
          });
        }
      })
      .catch(() => {
        if (active) {
          setChatCheck({
            userOne: user_one,
            userTwo: user_two,
            exists: false,
            error: "Could not check for an existing chat."
          });
        }
      });

    return () => {
      active = false;
    };
  }, [user_one, user_two]);

  const currentChatCheck =
    chatCheck &&
    chatCheck.userOne === user_one &&
    chatCheck.userTwo === user_two
      ? chatCheck
      : null;
  const chatExists = currentChatCheck?.exists ?? false;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!user_one || !user_two || !post_id) {
      // this case should be impossible since someone not logged in wouldn't see the message form I think
      setError(
        "User one, User two, or post id does not exist."
      );
      return;
    }

    const chat: NewChat = { user_one, user_two, post_id };

    setIsSubmitting(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(chat)
      });
      const data = (await response
        .json()
        .catch(() => null)) as {
        id?: string;
        error?: string;
      } | null;
      if (!response.ok || !data?.id) {
        const details = await response.text();
        throw new Error(details || "Unable to create chat.");
      }
      window.location.href = `/messages/${data.id}`;

      onChatCreate();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create chat."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <p className="error-message">{error}</p>}
      <button
        type="submit"
        disabled={
          isSubmitting ||
          !user_one ||
          !user_two ||
          !post_id ||
          chatExists
        }>
        {isSubmitting ? "Creating..." : "Create"}
      </button>
    </form>
  );
}
