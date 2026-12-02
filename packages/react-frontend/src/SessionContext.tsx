import {
  useEffect,
  useState,
  type ReactNode
} from "react";

import "./App.css";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { AuthContext } from "./authContext";

export function AuthProvider({
  children
}: {
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    let active = true;
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (active) setSession(data.session);
      })
      .catch((error: Error) => {
        console.error("Could not load the Supabase session:", error);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null
      }}>
      {children}
    </AuthContext.Provider>
  );
}
