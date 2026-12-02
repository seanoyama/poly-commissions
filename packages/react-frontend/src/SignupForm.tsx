import { useState, type FormEvent } from "react";
import { supabase } from "./supabase";
const CAL_POLY_EMAIL = /^[^\s@]+@calpoly\.edu$/i;

export default function SignupForm() {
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
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const form = event.currentTarget;

    if (!CAL_POLY_EMAIL.test(email)) {
      setError("Please use your @calpoly.edu email address.");
      setIsSubmitting(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.toLowerCase(),
        password,
        options: { data: { name } }
      });
      if (error) throw error;
      if (!data.user) throw new Error("Unable to create your account.");

      setMessage(
        data.session
          ? `Account created for ${name}.`
          : "Account created. Check your email to confirm your account."
      );
      form.reset();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="LoginForm" onSubmit={handleSubmit}>
      <label htmlFor="name">Name </label>
      <input
        id="name"
        name="name"
        type="text"
        autoComplete="name"
        required
        disabled={isSubmitting}
        className="LoginEntry"
        placeholder="e.g. Jeffrey Mustang"
      />

      <label htmlFor="email">Email </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        disabled={isSubmitting}
        className="LoginEntry"
        placeholder="e.g. jeffreym@calpoly.edu"
      />

      <label htmlFor="password">New password </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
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
        {isSubmitting ? "Creating account..." : "Sign up"}
      </button>
    </form>
  );
}
