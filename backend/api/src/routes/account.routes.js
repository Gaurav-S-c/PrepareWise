
import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/auth.js";
import {
  createUserSupabaseClient,
  createAdminSupabaseClient,
} from "../lib/supabase.js";

const router = Router();

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Current password is required."),
}).strict();

// DELETE /api/account
// Permanently delete the authenticated user's account and application data.
router.delete("/", requireAuth, async (req, res) => {
  const parsed = deleteAccountSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Please provide your current password.",
      },
    });
  }

  try {
    const userSupabase = createUserSupabaseClient(req.accessToken);
    const adminSupabase = createAdminSupabaseClient();

    // Verify the user's current password before allowing deletion.
    const { error: verifyError } =
      await userSupabase.auth.signInWithPassword({
        email: req.user.email,
        password: parsed.data.password,
      });

    if (verifyError) {
      return res.status(401).json({
        success: false,
        error: {
          code: "INVALID_PASSWORD",
          message: "Your current password is incorrect.",
        },
      });
    }

    // Delete interview history using the existing user-scoped SQL function.
    const { error: interviewError } = await userSupabase.rpc(
      "delete_interview_history",
      { p_session_id: null }
    );

    if (interviewError) {
      console.error("Account deletion: interview cleanup failed:", interviewError.message);
      throw new Error("Could not delete interview history.");
    }

    // Delete quiz attempts before learning sessions.
    const { error: quizError } = await userSupabase
      .from("quiz_attempts")
      .delete()
      .eq("user_id", req.user.id);

    if (quizError) {
      console.error("Account deletion: quiz cleanup failed:", quizError.message);
      throw new Error("Could not delete quiz history.");
    }

    const { error: learningError } = await userSupabase
      .from("learning_sessions")
      .delete()
      .eq("user_id", req.user.id);

    if (learningError) {
      console.error("Account deletion: learning cleanup failed:", learningError.message);
      throw new Error("Could not delete learning history.");
    }

    const { error: bookmarkError } = await userSupabase
      .from("bookmarks")
      .delete()
      .eq("user_id", req.user.id);

    if (bookmarkError) {
      console.error("Account deletion: bookmark cleanup failed:", bookmarkError.message);
      throw new Error("Could not delete bookmarks.");
    }

    const { error: profileError } = await userSupabase
      .from("profiles")
      .delete()
      .eq("id", req.user.id);

    if (profileError) {
      console.error("Account deletion: profile cleanup failed:", profileError.message);
      throw new Error("Could not delete profile information.");
    }

    // Delete the Supabase Auth account last.
    const { error: deleteUserError } =
      await adminSupabase.auth.admin.deleteUser(req.user.id);

    if (deleteUserError) {
      console.error("Account deletion: Auth deletion failed:", deleteUserError.message);
      throw new Error("Could not delete the authentication account.");
    }

    return res.status(200).json({
      success: true,
      message: "Your account and associated data have been deleted.",
    });
  } catch (error) {
    console.error("Delete account error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "ACCOUNT_DELETION_FAILED",
        message: error.message || "Could not delete your account.",
      },
    });
  }
});

export default router;
