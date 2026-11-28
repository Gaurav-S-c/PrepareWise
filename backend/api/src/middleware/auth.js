
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

const supabaseAuth = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  }
);

export async function requireAuth(req, res, next) {
  const authorization = req.get("authorization");
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "A bearer token is required."
      }
    });
  }

  try {
    const { data, error } = await supabaseAuth.auth.getUser(match[1]);

    if (error || !data.user) {
      return res.status(401).json({
        error: {
          code: "INVALID_TOKEN",
          message: "Your session is invalid or expired."
        }
      });
    }

    req.user = {
      id: data.user.id,
      email: data.user.email
    };
    req.accessToken = match[1];

    return next();
  } catch (error) {
    return next(error);
  }
}
