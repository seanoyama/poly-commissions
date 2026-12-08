import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "./SessionContext";
import { supabase } from "./supabase";
import { API_URL } from "./constants";

type OwnPost = { id: string; title: string };
const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

export default function BarterOfferForm({
  postId,
  postTitle
}: {
  postId: string;
  postTitle: string;
}) {
  const { user } = useAuth();
  const [ownPosts, setOwnPosts] = useState<OwnPost[]>([]);
  const [offerKind, setOfferKind] = useState<
    "post" | "off_app"
  >("post");
  const [offeredPostId, setOfferedPostId] = useState("");
  const [offAppOffer, setOffAppOffer] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch(
      `${API_URL}/posts?user_id=${encodeURIComponent(user.id)}`
    )
      .then((response) =>
        response.ok
          ? (response.json() as Promise<OwnPost[]>)
          : Promise.reject()
      )
      .then(setOwnPosts)
      .catch(() =>
        setError("Could not load your PolyCommissions.")
      );
  }, [user]);

  if (!user) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !isUuid(postId) ||
      (offerKind === "post" && !isUuid(offeredPostId))
    ) {
      setError(
        "Choose a valid PolyCommission before sending a barter request."
      );
      return;
    }
    const {
      data: { session }
    } = await supabase.auth.getSession();
    if (!session) {
      setError(
        "Your session has expired. Please sign in again."
      );
      return;
    }
    setError("");
    const response = await fetch(
      `${API_URL}/exchange-requests`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          requested_post_id: postId,
          offered_post_id:
            offerKind === "post" ? offeredPostId : undefined,
          off_app_offer_text:
            offerKind === "off_app" ? offAppOffer : undefined,
          note
        })
      }
    );
    const data = (await response.json().catch(() => null)) as {
      chat_id?: string;
      error?: string;
    } | null;
    if (!response.ok || !data?.chat_id) {
      setError(data?.error ?? "Could not send barter request.");
      return;
    }
    window.location.href = `/messages/${data.chat_id}`;
  }

  return (
    <details className="barter-offer">
      <summary>Propose a barter</summary>
      <form className="barter-offer-form" onSubmit={submit}>
        <p>Offer something for {postTitle}.</p>
        <label className="barter-offer-choice">
          <input
            type="radio"
            checked={offerKind === "post"}
            onChange={() => setOfferKind("post")}
          />{" "}
          My PolyCommission
        </label>
        <label className="barter-offer-choice">
          <input
            type="radio"
            checked={offerKind === "off_app"}
            onChange={() => setOfferKind("off_app")}
          />{" "}
          Something off-app
        </label>
        {offerKind === "post" ? (
          <select
            aria-label="PolyCommission to offer"
            value={offeredPostId}
            onChange={(event) =>
              setOfferedPostId(event.target.value)
            }
            required>
            <option value="">Choose a PolyCommission</option>
            {ownPosts.map((post) => (
              <option key={post.id} value={post.id}>
                {post.title}
              </option>
            ))}
          </select>
        ) : (
          <textarea
            aria-label="Describe your offer"
            value={offAppOffer}
            onChange={(event) =>
              setOffAppOffer(event.target.value)
            }
            placeholder="Describe your offer"
            required
          />
        )}
        <textarea
          aria-label="Optional note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Optional note"
        />
        <button type="submit">Send barter request</button>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </details>
  );
}
