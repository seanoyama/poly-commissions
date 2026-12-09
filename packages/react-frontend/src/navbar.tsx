import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./authContext";
import { supabase } from "./supabase";

export default function Navbar() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        const { data, error: sessionError } =
          await supabase.auth.getSession();
        if (!sessionError && !data.session) {
          setLogoutError(
            "Signed out on this device, but the server could not confirm logout."
          );
          navigate("/");
          return;
        }
        throw error;
      }
      navigate("/");
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <nav className="navbar">
      <h1 className="logo">
        <a href="/">PolyComms</a>
      </h1>
      <ul className="nav-list">
        <li>
          <a href={`/`}>About</a>
        </li>
        <li>
          {session ? (
            <button
              className="nav-logout"
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}>
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          ) : (
            <a href="/login">Login</a>
          )}
          {logoutError && (
            <span role="alert">{logoutError}</span>
          )}
        </li>
        <li>
          <a href={`/signup`}>Sign Up</a>
        </li>
      </ul>
    </nav>
  );
}
