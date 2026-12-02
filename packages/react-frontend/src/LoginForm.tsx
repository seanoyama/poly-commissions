import { useState, type FormEvent } from "react";
import { supabase } from "./supabase";

//import {API_URL} from "./constants"

// type LoginResponse = {
//   error?: string;
//   user?: {
//     email?: string | null;
//   };
// };

export default function LoginForm() {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error || !data.user || !data.session) {
        throw new Error(error?.message ?? "Unable to log in.");
      }

      setMessage(`Logged in as ${data.user.email ?? email}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to log in."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="LoginForm" onSubmit={handleSubmit}>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        disabled={isSubmitting}
        className="LoginEntry"
      />

      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        disabled={isSubmitting}
        className="LoginEntry"
      />

      {error && <p role="alert">{error}</p>}
      {message && <p>{message}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="LoginButton">
        {isSubmitting ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
