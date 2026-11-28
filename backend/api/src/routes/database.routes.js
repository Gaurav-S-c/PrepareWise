import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { createUserSupabaseClient } from "../lib/supabase.js";

const router = Router();

router.get("/learning-sessions/check", requireAuth, async (req, res) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { count, error } = await supabase
      .from("learning_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", req.user.id);

    if (error) {
      console.error("Database test failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_QUERY_FAILED",
          message: "Could not retrieve learning session records.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Supabase database connection successful.",
      userId: req.user.id,
      learningSessionsCount: count,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: {
        code: "DATABASE_CONNECTION_FAILED",
        message: "Could not connect to the database.",
      },
    });
  }
});

export default router;