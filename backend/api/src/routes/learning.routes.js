import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/auth.js";
import { createUserSupabaseClient } from "../lib/supabase.js";

const router = Router();

// Validation for creating a learning session
const createSessionSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  concept: z.string().trim().max(200).nullable().optional(),
  videoId: z.string().trim().max(100).nullable().optional(),
  videoTitle: z.string().trim().max(500).nullable().optional(),
  videoUrl: z.string().trim().max(2000).nullable().optional(),
});

const updateSessionSchema = z
  .object({
    concept: z.string().trim().max(200).nullable().optional(),
    videoId: z.string().trim().max(100).nullable().optional(),
    videoTitle: z.string().trim().max(500).nullable().optional(),
    videoUrl: z.string().trim().max(2000).nullable().optional(),
    status: z.enum(["in_progress", "completed"]).optional(),
    completedAt: z.string().datetime({ offset: true }).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

  const saveQuizAttemptSchema = z.object({
  learningSessionId: z.string().uuid().nullable().optional(),
  topic: z.string().trim().min(1).max(200),
  concept: z.string().trim().max(200).nullable().optional(),
  questions: z.array(z.unknown()),
  answers: z.array(z.unknown()),
  score: z.number().int().min(0),
  totalQuestions: z.number().int().positive(),
  percentage: z.number().min(0).max(100),
}).strict().refine(
  (data) => data.score <= data.totalQuestions,
  { message: "Score cannot exceed total questions." }
);

const addBookmarkSchema = z.object({
  resourceType: z.enum(["concept", "video", "article", "other"]),
  resourceId: z.string().trim().min(1).max(255),
  title: z.string().trim().min(1).max(500),
  description: z.string().trim().max(2000).nullable().optional(),
  resourceUrl: z.string().url().max(2000).nullable().optional(),
}).strict();

// GET /api/learning/sessions
// Retrieve the authenticated user's recent learning sessions.
router.get("/sessions", requireAuth, async (req, res) => {
  const limitSchema = z.coerce.number().int().min(1).max(50).default(10);

  const parsedLimit = limitSchema.safeParse(req.query.limit ?? 10);

  if (!parsedLimit.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_LIMIT",
        message: "Limit must be an integer between 1 and 50.",
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase
      .from("learning_sessions")
      .select("*")
      .eq("user_id", req.user.id)
      .order("started_at", { ascending: false })
      .limit(parsedLimit.data);

    if (error) {
      console.error("Get learning sessions failed:", error.message);
      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_QUERY_FAILED",
          message: "Could not retrieve learning sessions.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get learning sessions error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

// POST /api/learning/sessions
// Create a learning session for the authenticated user.
router.post("/sessions", requireAuth, async (req, res) => {
  const parsed = createSessionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid learning session details.",
        details: z.treeifyError(parsed.error),
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const {
      topic,
      concept = null,
      videoId = null,
      videoTitle = null,
      videoUrl = null,
    } = parsed.data;

    const { data, error } = await supabase
      .from("learning_sessions")
      .insert({
        user_id: req.user.id,
        topic,
        concept,
        video_id: videoId,
        video_title: videoTitle,
        video_url: videoUrl,
        status: "in_progress",
      })
      .select()
      .single();

    if (error) {
      console.error("Create learning session failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_INSERT_FAILED",
          message: "Could not create the learning session.",
        },
      });
    }

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Create learning session error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

// PATCH /api/learning/sessions/:sessionId
// Update a learning session owned by the authenticated user.
router.patch("/sessions/:sessionId", requireAuth, async (req, res) => {
  const sessionIdSchema = z.string().uuid();

  const parsedId = sessionIdSchema.safeParse(req.params.sessionId);

  if (!parsedId.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_SESSION_ID",
        message: "A valid learning session ID is required.",
      },
    });
  }

  const parsed = updateSessionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid learning session updates.",
        details: z.treeifyError(parsed.error),
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const columnMap = {
      concept: "concept",
      videoId: "video_id",
      videoTitle: "video_title",
      videoUrl: "video_url",
      status: "status",
      completedAt: "completed_at",
    };

    const safeUpdates = Object.fromEntries(
      Object.entries(parsed.data).map(([key, value]) => [
        columnMap[key],
        value,
      ])
    );

    const { data, error } = await supabase
      .from("learning_sessions")
      .update({
        ...safeUpdates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsedId.data)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return res.status(404).json({
          success: false,
          error: {
            code: "SESSION_NOT_FOUND",
            message: "Learning session not found.",
          },
        });
      }

      console.error("Update learning session failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_UPDATE_FAILED",
          message: "Could not update the learning session.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Update learning session error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});


// DELETE /api/learning/sessions/:sessionId
// Delete a learning session while preserving its quiz attempts.
router.delete("/sessions/:sessionId", requireAuth, async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.sessionId);

  if (!parsedId.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_SESSION_ID",
        message: "A valid learning session ID is required.",
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    // Preserve quiz attempts by disconnecting them from this session.
    const { error: detachError } = await supabase
      .from("quiz_attempts")
      .update({ learning_session_id: null })
      .eq("learning_session_id", parsedId.data)
      .eq("user_id", req.user.id);

    if (detachError) {
      console.error("Detach quiz attempts failed:", detachError.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_UPDATE_FAILED",
          message: "Could not preserve linked quiz attempts.",
        },
      });
    }

    const { data, error } = await supabase
      .from("learning_sessions")
      .delete()
      .eq("id", parsedId.data)
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Delete learning session failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_DELETE_FAILED",
          message: "Could not delete the learning session.",
        },
      });
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        error: {
          code: "SESSION_NOT_FOUND",
          message: "Learning session not found.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Learning session deleted successfully.",
      data,
    });
  } catch (error) {
    console.error("Delete learning session error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});


// POST /api/learning/quiz-attempts
// Save a quiz attempt for the authenticated user.
router.post("/quiz-attempts", requireAuth, async (req, res) => {
  const parsed = saveQuizAttemptSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid quiz attempt details.",
        details: z.treeifyError(parsed.error),
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const {
      learningSessionId = null,
      topic,
      concept = null,
      questions,
      answers,
      score,
      totalQuestions,
      percentage,
    } = parsed.data;

    const { data, error } = await supabase
      .from("quiz_attempts")
      .insert({
        user_id: req.user.id,
        learning_session_id: learningSessionId,
        topic,
        concept,
        questions,
        answers,
        score,
        total_questions: totalQuestions,
        percentage,
      })
      .select()
      .single();

    if (error) {
      console.error("Save quiz attempt failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_INSERT_FAILED",
          message: "Could not save the quiz attempt.",
        },
      });
    }

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Save quiz attempt error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

// GET /api/learning/quiz-attempts
// Retrieve recent quiz attempts for the authenticated user.
router.get("/quiz-attempts", requireAuth, async (req, res) => {
  const limitSchema = z.coerce.number().int().min(1).max(50).default(10);

  const parsedLimit = limitSchema.safeParse(req.query.limit ?? 10);

  if (!parsedLimit.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_LIMIT",
        message: "Limit must be an integer between 1 and 50.",
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", req.user.id)
      .order("completed_at", { ascending: false })
      .limit(parsedLimit.data);

    if (error) {
      console.error("Get quiz attempts failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_QUERY_FAILED",
          message: "Could not retrieve quiz attempts.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get quiz attempts error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});


// DELETE /api/learning/quiz-attempts/:attemptId
// Delete one quiz attempt owned by the authenticated user.
router.delete("/quiz-attempts/:attemptId", requireAuth, async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.attemptId);

  if (!parsedId.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_ATTEMPT_ID",
        message: "A valid quiz attempt ID is required.",
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase
      .from("quiz_attempts")
      .delete()
      .eq("id", parsedId.data)
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Delete quiz attempt failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_DELETE_FAILED",
          message: "Could not delete the quiz attempt.",
        },
      });
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        error: {
          code: "ATTEMPT_NOT_FOUND",
          message: "Quiz attempt not found.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz attempt deleted successfully.",
      data,
    });
  } catch (error) {
    console.error("Delete quiz attempt error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});


// DELETE /api/learning/progress
// Delete all learning sessions and quiz attempts for the authenticated user.
router.delete("/progress", requireAuth, async (req, res) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    // Delete quiz attempts first to avoid foreign-key conflicts.
    const { data: deletedAttempts, error: attemptsError } = await supabase
      .from("quiz_attempts")
      .delete()
      .eq("user_id", req.user.id)
      .select("id");

    if (attemptsError) {
      console.error("Delete all quiz attempts failed:", attemptsError.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_DELETE_FAILED",
          message: "Could not delete quiz history.",
        },
      });
    }

    const { data: deletedSessions, error: sessionsError } = await supabase
      .from("learning_sessions")
      .delete()
      .eq("user_id", req.user.id)
      .select("id");

    if (sessionsError) {
      console.error("Delete all learning sessions failed:", sessionsError.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_DELETE_FAILED",
          message: "Could not delete learning sessions.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "All learning progress deleted successfully.",
      data: {
        deletedSessions: deletedSessions?.length || 0,
        deletedQuizAttempts: deletedAttempts?.length || 0,
      },
    });
  } catch (error) {
    console.error("Delete all learning progress error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});


// POST /api/learning/bookmarks
// Add a bookmark or update an existing matching bookmark.
router.post("/bookmarks", requireAuth, async (req, res) => {
  const parsed = addBookmarkSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid bookmark details.",
        details: z.treeifyError(parsed.error),
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const {
      resourceType,
      resourceId,
      title,
      description = null,
      resourceUrl = null,
    } = parsed.data;

    const { data, error } = await supabase
      .from("bookmarks")
      .upsert(
        {
          user_id: req.user.id,
          resource_type: resourceType,
          resource_id: resourceId,
          title,
          description,
          resource_url: resourceUrl,
        },
        {
          onConflict: "user_id,resource_type,resource_id",
        }
      )
      .select()
      .single();

    if (error) {
      console.error("Add bookmark failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_UPSERT_FAILED",
          message: "Could not save the bookmark.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Add bookmark error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

// GET /api/learning/bookmarks
// Retrieve the authenticated user's bookmarks.
router.get("/bookmarks", requireAuth, async (req, res) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Get bookmarks failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_QUERY_FAILED",
          message: "Could not retrieve bookmarks.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get bookmarks error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

// DELETE /api/learning/bookmarks/:bookmarkId
// Remove a bookmark owned by the authenticated user.
router.delete("/bookmarks/:bookmarkId", requireAuth, async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.bookmarkId);

  if (!parsedId.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_BOOKMARK_ID",
        message: "A valid bookmark ID is required.",
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", parsedId.data)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return res.status(404).json({
          success: false,
          error: {
            code: "BOOKMARK_NOT_FOUND",
            message: "Bookmark not found.",
          },
        });
      }

      console.error("Remove bookmark failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "DATABASE_DELETE_FAILED",
          message: "Could not remove the bookmark.",
        },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Remove bookmark error:", error.message);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

export default router;