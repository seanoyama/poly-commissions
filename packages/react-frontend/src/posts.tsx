import { useState } from "react";

import { useAuth } from "./SessionContext";
import PostsList from "./PostsList";
import PhotoUpload from "./photoUpload";
//import PayPal from "../paypal.";

import {API_URL} from "./constants"
// const API_URL =
//   import.meta.env.VITE_API_URL ?? "http://localhost:8000";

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

    console.log("submit fired", {user, image });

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
    user_id: user.id,
  }),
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
      <section className="loginForm">
        <h2>Create a listing</h2>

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
          <br></br>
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
          <br></br>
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
          <br></br>
          <label>
            Location
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              className="PostEntry"
            />
          </label>
          <PhotoUpload key={refreshKey} onUpload={setImage} />
          <button
            type="submit"
            disabled={submitting || !image}
            className="PostButton">
            {submitting ? "Creating..." : "Create listing"}
          </button>
        </form>
        <br></br>

        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </section>

      <PostsList refreshKey={refreshKey} />
    </section>
  );
}
