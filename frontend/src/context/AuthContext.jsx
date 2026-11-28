
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let validationId = 0;

    async function validateSession(currentSession) {
      const id = ++validationId;

      if (!currentSession) {
        if (mounted) {
          setSession(null);
          setLoading(false);
        }
        return;
      }

      if (mounted) setLoading(true);

      try {
        // Ask Supabase Auth to validate the user, rather than
        // trusting only the session stored in this browser.
        const { data, error } = await supabase.auth.getUser(
          currentSession.access_token
        );

        if (!mounted || id !== validationId) return;

        if (error || !data?.user) {
          await supabase.auth.signOut({ scope: "local" });

          if (mounted && id === validationId) {
            setSession(null);
            setLoading(false);
          }
          return;
        }

        setSession(currentSession);
        setLoading(false);
      } catch (error) {
        if (!mounted || id !== validationId) return;

        console.error("Session validation failed:", error);

        setSession(null);
        setLoading(false);
      }
    }

    // Validate the existing browser session on startup.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error("Could not retrieve session:", error.message);
        setSession(null);
        setLoading(false);
        return;
      }

      void validateSession(data?.session ?? null);
    });

    // Respond to login, logout and session-refresh events.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === "SIGNED_OUT") {
        validationId++;
        setSession(null);
        setLoading(false);
        return;
      }

      // Defer Auth API calls until after the callback returns.
      Promise.resolve().then(() => {
        if (mounted) void validateSession(newSession);
      });
    });

    return () => {
      mounted = false;
      validationId++;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
