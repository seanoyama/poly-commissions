import { useState } from "react";

import { useAuth } from "./SessionContext";
import PostsList from "./PostsList";
import PhotoUpload from "./photoUpload";
//import PayPal from "../paypal.";

<<<<<<< HEAD
import { API_URL } from "./constants";
// const API_URL =
//   import.meta.env.VITE_API_URL ?? "http://localhost:8000";
=======
import {API_URL} from "./constants"
>>>>>>> e85936eb9196fd0dc871feb6968a7475619c4900

const CATEGORIES = [
  "Furniture",
  "Electronics",
  "Clothing",
  "Books",
  "Other"
];

export default function Posts() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setMessage("");

    console.log("submit fired", { user, image });

    if (!user) {
      setError("You must be logged in to create a listing.");
      return;
    }

    if (!image) {
      setError("Please upload a photo first.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          price,
          category,
          location,
          images: [image],
          user_id: user.id
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.detail ?? "Could not create listing."
        );
      }

      setTitle("");
      setPrice("");
      setCategory("");
      setLocation("");
      setImage("");
      setMessage("Your listing was created!");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create listing."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="posts">
      <section className="make-post">
        <button
          type="button"
          className="open-button"
          onClick={() => setIsFormOpen(true)}>
          Make Post
        </button>
      </section>

      {isFormOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsFormOpen(false)}>
          <section
            className="postForm"
            onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create a listing</h2>
              <button
                type="button"
                className="close-button"
                onClick={() => setIsFormOpen(false)}>
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Title
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="PostEntry"
                />
              </label>

              <label>
                Price ($)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  className="PostEntry"
                />
              </label>

              <label>
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required>
                  <option value="" disabled>
                    Select a category
                  </option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Location
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  className="PostEntry"
                />
              </label>
              <PhotoUpload
                key={refreshKey}
                onUpload={setImage}
              />
              <button
                type="submit"
                disabled={submitting || !image}
                className="PostButton">
                {submitting ? "Creating..." : "Create listing"}
              </button>
            </form>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </section>
        </div>
      )}

      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}

      <PostsList refreshKey={refreshKey} />
    </section>
  );
}
