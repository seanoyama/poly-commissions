import { useEffect, useState } from "react";
import { useAuth } from "./SessionContext";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

type Request = {
  id: string;
  proposer_id: string;
  recipient_id: string;
  status: "pending" | "accepted" | "declined";
  off_app_offer_text: string | null;
  note: string | null;
  requested_post: { title: string } | null;
  offered_post: { title: string } | null;
};

export default function BarterRequestsList({ chatId }: { chatId?: string }) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<Request[]>([]);
  const [error, setError] = useState("");

  function load() {
    if (!chatId) return;
    fetch(`${API_URL}/exchange-requests?chat_id=${encodeURIComponent(chatId)}`)
      .then((response) => response.ok ? response.json() as Promise<Request[]> : Promise.reject(new Error("Could not load barter requests")))
      .then(setRequests)
      .catch((err: Error) => setError(err.message));
  }

  useEffect(() => { load(); }, [chatId]);

  async function respond(requestId: string, status: "accepted" | "declined") {
    if (!user) return;
    const response = await fetch(`${API_URL}/exchange-requests/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id, status }),
    });
    if (!response.ok) {
      setError("Could not update barter request.");
      return;
    }
    load();
  }

  if (!chatId || requests.length === 0) return null;

  return (
    <section>
      <h2>Barter requests</h2>
      {error && <p role="alert">{error}</p>}
      {requests.map((request) => (
        <article key={request.id}>
          <p>For: {request.requested_post?.title ?? "PolyCommission"}</p>
          <p>Offering: {request.offered_post?.title ?? request.off_app_offer_text}</p>
          {request.note && <p>Note: {request.note}</p>}
          <p>Status: {request.status}</p>
          {request.status === "pending" && request.recipient_id === user?.id && <>
            <button onClick={() => respond(request.id, "accepted")}>Accept</button>
            <button onClick={() => respond(request.id, "declined")}>Decline</button>
          </>}
        </article>
      ))}
    </section>
  );
}
