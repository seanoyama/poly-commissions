import {
  useCallback,
  useRef,
  useEffect,
  useState
} from "react";
import { useAuth } from "./authContext";
import { supabase } from "./supabase";
import { API_URL } from "./constants";

export type BarterRequest = {
  id: string;
  chat_id: string;
  requested_post_id: string;
  offered_post_id: string | null;
  proposer_id: string;
  recipient_id: string;
  status: "pending" | "accepted" | "declined";
  off_app_offer_text: string | null;
  note: string | null;
  requested_post: { title: string } | null;
  offered_post: { title: string } | null;
};

async function getAuthorizationHeader() {
  const {
    data: { session }
  } = await supabase.auth.getSession();
  return session
    ? { Authorization: `Bearer ${session.access_token}` }
    : null;
}

export default function BarterRequestsList({
  chatId,
  onRequestsLoaded
}: {
  chatId?: string;
  onRequestsLoaded: (requests: BarterRequest[]) => void;
}) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<BarterRequest[]>([]);
  const [error, setError] = useState("");

  const onRequestsLoadedRef = useRef(onRequestsLoaded);
  useEffect(() => {
    onRequestsLoadedRef.current = onRequestsLoaded;
  });

  const load = useCallback(async () => {
    if (!chatId) return;
    const authorization = await getAuthorizationHeader();
    if (!authorization) {
      setError(
        "Your session has expired. Please sign in again."
      );
      return;
    }
    fetch(
      `${API_URL}/exchange-requests?chat_id=${encodeURIComponent(chatId)}`,
      { headers: authorization }
    )
      .then((response) =>
        response.ok
          ? (response.json() as Promise<BarterRequest[]>)
          : Promise.reject(
              new Error("Could not load barter requests")
            )
      )
      .then((data) => {
        setRequests(data);
        onRequestsLoadedRef.current(data);
      })
      .catch((err: Error) => setError(err.message));
  }, [chatId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function respond(
    requestId: string,
    status: "accepted" | "declined"
  ) {
    if (!user) return;
    const authorization = await getAuthorizationHeader();
    if (!authorization) {
      setError(
        "Your session has expired. Please sign in again."
      );
      return;
    }
    const response = await fetch(
      `${API_URL}/exchange-requests/${requestId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authorization
        },
        body: JSON.stringify({ status })
      }
    );
    if (!response.ok) {
      setError("Could not update barter request.");
      return;
    }
    load();
  }

  if (!chatId || (requests.length === 0 && !error)) return null;

  return (
    <section
      className="barter-requests"
      aria-labelledby="barter-requests-title">
      <h2 id="barter-requests-title">Barter requests</h2>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {requests.map((request) => (
        <article
          className="barter-request-card"
          key={request.id}>
          <div className="barter-request-header">
            <span className="barter-request-heading">
              {request.proposer_id === user?.id
                ? "Your offer"
                : "Barter offer"}
            </span>
            <span
              className={`barter-status barter-status--${request.status}`}>
              {request.status}
            </span>
          </div>
          <div className="barter-exchange">
            <p>
              <span>For</span>
              {request.requested_post ? (
                <a href={`/posts/${request.requested_post_id}`}>
                  {request.requested_post.title}
                </a>
              ) : (
                "PolyCommission"
              )}
            </p>
            <p>
              <span>Offering</span>
              {request.offered_post &&
              request.offered_post_id ? (
                <a href={`/posts/${request.offered_post_id}`}>
                  {request.offered_post.title}
                </a>
              ) : (
                request.off_app_offer_text
              )}
            </p>
          </div>
          {request.note && (
            <p className="barter-note">
              <span>Note</span>
              {request.note}
            </p>
          )}
          {request.status === "pending" &&
            request.recipient_id === user?.id && (
              <div className="barter-actions">
                <button
                  type="button"
                  onClick={() =>
                    respond(request.id, "accepted")
                  }>
                  Accept
                </button>
                <button
                  type="button"
                  className="barter-button-secondary"
                  onClick={() =>
                    respond(request.id, "declined")
                  }>
                  Decline
                </button>
              </div>
            )}
        </article>
      ))}
    </section>
  );
}
