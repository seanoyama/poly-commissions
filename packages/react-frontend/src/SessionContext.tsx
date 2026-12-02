import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";

import "./App.css";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
//import {API_URL} from "./constants"

type AuthContextValue = {
  session: Session | undefined;
  user: User | null;
};

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({
  children
}: {
  children: ReactNode;
}) {
  //type SessionResponse = { session: Session };

  //const url = `${API_URL}/auth/`;
  const [session, setSession] = useState<Session>();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session ?? undefined);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session ?? undefined)
    );

    return () => subscription.unsubscribe();
  }, []);
  return (
    <AuthContext.Provider
      value={{
        session: session,
        user: session?.user ?? null
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
