
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { createUserSupabaseClient } from "../lib/supabase.js";
import { env } from "../config/env.js";
import upload from "../middleware/upload.js";
import { Agent, fetch as undiciFetch, FormData } from "undici";

const router = Router();

const fastApiAgent = new Agent({
  headersTimeout: 10 * 60 * 1000,
  bodyTimeout: 10 * 60 * 1000,
});


async function updateAnswerJob(supabase, jobId, status, errorMessage = null) {
  const { error } = await supabase
    .from("interview_answer_jobs")
    .update({
      status,
      error_message: errorMessage,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);

  if (error) {
    console.error("Answer job status update failed:", error);
    throw error;
  }
}


const followUpInsertQueues = new Map();

async function insertFollowUpAtEnd(
  supabase,
  sessionId,
  questionId,
  followUpQuestion
) {
  // Serialize follow-up inserts for the same session.
  const previous = followUpInsertQueues.get(sessionId) ?? Promise.resolve();

  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });

  const queued = previous.then(() => current);
  followUpInsertQueues.set(sessionId, queued);

  await previous;

  try {
    const { data: lastQuestion, error: orderError } = await supabase
      .from("interview_questions")
      .select("question_order")
      .eq("session_id", sessionId)
      .order("question_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (orderError) throw orderError;

    const nextOrder = (lastQuestion?.question_order ?? 0) + 1;

    const { data, error } = await supabase
      .from("interview_questions")
      .insert({
        session_id: sessionId,
        question: followUpQuestion.question,
        category: followUpQuestion.category,
        topic: followUpQuestion.topic,
        difficulty: followUpQuestion.difficulty,
        source: followUpQuestion.source,
        based_on: followUpQuestion.based_on,
        question_order: nextOrder,
        is_follow_up: true,
        parent_question_id: questionId,
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  } finally {
    release();

    if (followUpInsertQueues.get(sessionId) === queued) {
      followUpInsertQueues.delete(sessionId);
    }
  }
}

async function processAnswerJob({
  supabase,
  jobId,
  sessionId,
  questionId,
  session,
  question,
  recording,
}) {
  try {
    await updateAnswerJob(supabase, jobId, "processing");

    // 1. Send the recording to FastAPI.
    const formData = new FormData();

    formData.append(
      "question_json",
      JSON.stringify({
        question: question.question,
        category: question.category,
        topic: question.topic,
        difficulty: question.difficulty,
        source: question.source,
        based_on: question.based_on,
      })
    );

    formData.append(
      "recording",
      new Blob([recording.buffer], {
        type: recording.mimetype,
      }),
      recording.originalname || "answer.webm"
    );

    const fastApiResponse = await undiciFetch(
      `${env.FASTAPI_BASE_URL.replace(/\/$/, "")}/interview/evaluate-upload`,
      {
        method: "POST",
        body: formData,
        dispatcher: fastApiAgent,
      }
    );

    const responseText = await fastApiResponse.text();

    let evaluation;

    try {
      evaluation = JSON.parse(responseText);
    } catch {
      throw new Error("The AI service returned an invalid response.");
    }

    if (!fastApiResponse.ok) {
      throw new Error(
        evaluation.detail || "Could not evaluate the interview answer."
      );
    }

    // 2. Save the transcript and evaluation.
    const answerRow = {
      session_id: sessionId,
      question_id: questionId,
      transcript: evaluation.transcript,
      overall_score: evaluation.overall_score,
      substance_score: null,
      communication_score: evaluation.communication_score,
      delivery_score: evaluation.overall_delivery_score,
      strengths: evaluation.substance.strengths,
      areas_for_improvement:
        evaluation.substance.areas_for_improvement,
      feedback: evaluation.substance.feedback,
      evaluation,
    };

    const { error: saveError } = await supabase
      .from("interview_answers")
      .insert(answerRow);

    if (saveError) {
      throw new Error(
        saveError.code === "23505"
          ? "This question has already been evaluated."
          : "The answer could not be saved."
      );
    }

    // 3. Apply the existing follow-up eligibility rules.
    const configuration = session.configuration ?? {};

    const configuredThreshold = Number(configuration.followUpThreshold);
    const configuredMaxFollowUps = Number(configuration.maxFollowUps);

    const followUpThreshold =
      Number.isFinite(configuredThreshold) &&
      configuredThreshold >= 0 &&
      configuredThreshold <= 100
        ? configuredThreshold
        : 60;

    const maxFollowUps =
      Number.isInteger(configuredMaxFollowUps) &&
      configuredMaxFollowUps >= 0
        ? configuredMaxFollowUps
        : 3;

    const { count: existingFollowUpCount, error: countError } =
      await supabase
        .from("interview_questions")
        .select("id", { count: "exact", head: true })
        .eq("session_id", sessionId)
        .eq("is_follow_up", true);

    if (countError) throw countError;

    const shouldGenerateFollowUp =
      !question.is_follow_up &&
      evaluation.overall_score < followUpThreshold &&
      (existingFollowUpCount ?? 0) < maxFollowUps;

    // 4. Generate and save an eligible follow-up.
    if (shouldGenerateFollowUp) {
      try {
        const followUpResponse = await fetch(
          `${env.FASTAPI_BASE_URL.replace(/\/$/, "")}/interview/follow-up`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              question: {
                question: question.question,
                category: question.category,
                topic: question.topic,
                difficulty: question.difficulty,
                source: question.source,
                based_on: question.based_on,
              },
              transcript: evaluation.transcript,
              evaluation: evaluation.substance,
            }),
          }
        );

        const followUpData = await followUpResponse
          .json()
          .catch(() => null);

        if (!followUpResponse.ok) {
          console.error(
            "FastAPI follow-up generation failed:",
            followUpData
          );
        } else {
          const parsedFollowUp = z
            .object({
              question: z.object({
                question: z.string().min(1),
                category: z.literal("follow_up"),
                topic: z.string(),
                difficulty: z.enum(["easy", "medium", "hard"]),
                source: z.enum(["jd", "role_based"]),
                based_on: z.string(),
              }),
            })
            .safeParse(followUpData);

          if (parsedFollowUp.success) {
            await insertFollowUpAtEnd(
              supabase,
              sessionId,
              questionId,
              parsedFollowUp.data.question
            );
          } else {
            console.error(
              "Invalid FastAPI follow-up response:",
              z.treeifyError(parsedFollowUp.error)
            );
          }
        }
      } catch (error) {
        // Follow-up generation failure should not discard a saved evaluation.
        console.error("Follow-up generation failed:", error);
      }
    }

    // 5. Mark the job completed only after evaluation and follow-up
    // generation have finished.
    await updateAnswerJob(supabase, jobId, "completed");

    console.log(`Answer job ${jobId} completed.`);
  } catch (error) {
    console.error(`Answer job ${jobId} failed:`, error);

    try {
      await updateAnswerJob(
        supabase,
        jobId,
        "failed",
        error.message || "Answer evaluation failed."
      );
    } catch (statusError) {
      console.error("Could not mark answer job as failed:", statusError);
    }
  }
}



// Validation schema for creating an interview session
const createInterviewSessionSchema = z.object({
  targetRole: z.string().trim().min(1).max(200),
  jobDescription: z.string().trim().max(10000).nullable().optional(),
  configuration: z.record(z.string(), z.unknown()).optional(),
}).strict();

const generatedQuestionsSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string().min(1),
      category: z.enum([
        "technical",
        "project",
        "behavioral",
        "problem_solving",
        "role_specific",
        "follow_up",
      ]),
      topic: z.string(),
      difficulty: z.enum(["easy", "medium", "hard"]),
      source: z.enum(["jd", "role_based"]),
      based_on: z.string(),
    })
  ),
});

// POST /api/interview/sessions
// Create a new interview session
router.post("/sessions", requireAuth, async (req, res) => {
  const parsed = createInterviewSessionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid interview session data.",
        details: z.treeifyError(parsed.error),
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const {
      targetRole,
      jobDescription,
      configuration,
    } = parsed.data;

    const { data, error } = await supabase
      .from("interview_sessions")
      .insert({
        user_id: req.user.id,
        target_role: targetRole,
        job_description: jobDescription ?? null,
        configuration: {
          followUpThreshold: 60,
          maxFollowUps: 3,
          ...(configuration ?? {}),
        },
        status: "draft",
      })
      .select()
      .single();

    if (error) {
      console.error("Interview session creation failed:", error.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "INTERVIEW_SESSION_CREATE_FAILED",
          message: "Could not create the interview session.",
        },
      });
    }

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Interview session creation error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});

// GET /api/interview/sessions
// Retrieve the authenticated user's interview sessions

router.get("/sessions", requireAuth, async (req, res) => {
  const parsedLimit = z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10)
    .safeParse(req.query.limit ?? 10);

  if (!parsedLimit.success) {
    return res.status(400).json({
      success: false,
      error: "Invalid limit. It must be between 1 and 50.",
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    // Fetch the user's interview sessions.
    const { data: sessions, error: sessionsError } = await supabase
      .from("interview_sessions")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false })
      .limit(parsedLimit.data);

    if (sessionsError) {
      throw sessionsError;
    }

    if (!sessions || sessions.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    const sessionIds = sessions.map((session) => session.id);

    // Fetch all questions belonging to these sessions.
    const { data: questions, error: questionsError } = await supabase
      .from("interview_questions")
      .select("id, session_id, is_follow_up")
      .in("session_id", sessionIds);

    if (questionsError) {
      throw questionsError;
    }

    // Fetch all evaluated answers belonging to these sessions.
    const { data: answers, error: answersError } = await supabase
      .from("interview_answers")
      .select("session_id, overall_score")
      .in("session_id", sessionIds);

    if (answersError) {
      throw answersError;
    }

    // Initialize statistics for every session.
    const stats = new Map(
      sessions.map((session) => [
        session.id,
        {
          totalQuestions: 0,
          questionsAnswered: 0,
          followUpQuestions: 0,
          scoreTotal: 0,
          scoredAnswers: 0,
        },
      ])
    );

    // Calculate question counts.
    for (const question of questions ?? []) {
      const sessionStats = stats.get(question.session_id);

      if (!sessionStats) continue;

      sessionStats.totalQuestions += 1;

      if (question.is_follow_up) {
        sessionStats.followUpQuestions += 1;
      }
    }

    // Calculate answer counts and average-score inputs.
    for (const answer of answers ?? []) {
      const sessionStats = stats.get(answer.session_id);

      if (!sessionStats) continue;

      sessionStats.questionsAnswered += 1;

      const score = Number(answer.overall_score);

      if (Number.isFinite(score)) {
        sessionStats.scoreTotal += score;
        sessionStats.scoredAnswers += 1;
      }
    }

    // Attach calculated statistics to each session.
    const history = sessions.map((session) => {
      const sessionStats = stats.get(session.id);

      const averageScore =
        sessionStats.scoredAnswers > 0
          ? Math.round(
              sessionStats.scoreTotal / sessionStats.scoredAnswers
            )
          : null;

      // Derive completion without changing the existing interview workflow.
      const displayStatus =
        session.status === "draft"
          ? "draft"
          : sessionStats.totalQuestions > 0 &&
              sessionStats.questionsAnswered >= sessionStats.totalQuestions
            ? "completed"
            : session.status;

      return {
        ...session,
        totalQuestions: sessionStats.totalQuestions,
        questionsAnswered: sessionStats.questionsAnswered,
        followUpQuestions: sessionStats.followUpQuestions,
        averageScore,
        displayStatus,
      };
    });

    return res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    console.error("Error fetching interview history:", error);

    return res.status(500).json({
      success: false,
      error: "Failed to fetch interview history.",
    });
  }
});


// Delete one interview session.
router.delete("/sessions/:sessionId", requireAuth, async (req, res) => {
  const parsedId = z.string().uuid().safeParse(req.params.sessionId);

  if (!parsedId.success) {
    return res.status(400).json({
      success: false,
      error: "Invalid interview session ID.",
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase.rpc(
      "delete_interview_history",
      {
        p_session_id: parsedId.data,
      }
    );

    if (error) throw error;

    if (data === 0) {
      return res.status(404).json({
        success: false,
        error: "Interview session not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Interview deleted successfully.",
      data: {
        deletedCount: data,
      },
    });
  } catch (error) {
    console.error("Error deleting interview:", error);

    return res.status(500).json({
      success: false,
      error: "Failed to delete interview.",
    });
  }
});


// Delete all interview sessions belonging to the logged-in user.
router.delete("/sessions", requireAuth, async (req, res) => {
  try {
    const supabase = createUserSupabaseClient(req.accessToken);

    const { data, error } = await supabase.rpc(
      "delete_interview_history",
      {
        p_session_id: null,
      }
    );

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: "Interview history deleted successfully.",
      data: {
        deletedCount: data,
      },
    });
  } catch (error) {
    console.error("Error deleting interview history:", error);

    return res.status(500).json({
      success: false,
      error: "Failed to delete interview history.",
    });
  }
});



// GET /api/interview/sessions/:sessionId/results
// Retrieve an interview session with individual question evaluations.
router.get(
  "/sessions/:sessionId/results",
  requireAuth,
  async (req, res) => {
    const parsedSessionId = z.string().uuid().safeParse(
      req.params.sessionId
    );

    if (!parsedSessionId.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid interview session ID.",
      });
    }

    try {
      const supabase = createUserSupabaseClient(req.accessToken);
      const sessionId = parsedSessionId.data;

      // 1. Retrieve the session and verify ownership.
      const { data: session, error: sessionError } = await supabase
        .from("interview_sessions")
        .select("*")
        .eq("id", sessionId)
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (sessionError) throw sessionError;

      if (!session) {
        return res.status(404).json({
          success: false,
          error: "Interview session not found.",
        });
      }

      // 2. Retrieve all questions in their original order.
      const { data: questions, error: questionsError } = await supabase
        .from("interview_questions")
        .select("*")
        .eq("session_id", sessionId)
        .order("question_order", { ascending: true });

      if (questionsError) throw questionsError;

      // 3. Retrieve all saved evaluations for this session.
      const { data: answers, error: answersError } = await supabase
        .from("interview_answers")
        .select("*")
        .eq("session_id", sessionId);

      if (answersError) throw answersError;

      // 4. Match each evaluation with its question.
      const answersByQuestion = new Map(
        answers.map((answer) => [answer.question_id, answer])
      );

      const questionResults = questions.map((question) => ({
        ...question,
        answer: answersByQuestion.get(question.id) ?? null,
      }));

      // 5. Calculate the overall interview summary.
      const evaluatedAnswers = answers.filter(
        (answer) => typeof answer.overall_score === "number"
      );

      const averageScore =
        evaluatedAnswers.length > 0
          ? Math.round(
              evaluatedAnswers.reduce(
                (total, answer) => total + answer.overall_score,
                0
              ) / evaluatedAnswers.length
            )
          : null;

      return res.status(200).json({
        success: true,
        data: {
          session,
          summary: {
            totalQuestions: questions.length,
            questionsAnswered: answers.length,
            followUpQuestions: questions.filter(
              (question) => question.is_follow_up
            ).length,
            averageScore,
          },
          questions: questionResults,
        },
      });
    } catch (error) {
      console.error("Interview results retrieval failed:", error);

      return res.status(500).json({
        success: false,
        error: "Could not retrieve interview results.",
      });
    }
  }
);



// GET /api/interview/sessions/:sessionId/processing-status
// Check background answer evaluation and follow-up readiness
router.get(
  "/sessions/:sessionId/processing-status",
  requireAuth,
  async (req, res) => {
    const parsedSessionId = z.string().uuid().safeParse(
      req.params.sessionId
    );

    if (!parsedSessionId.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid interview session ID.",
      });
    }

    try {
      const supabase = createUserSupabaseClient(req.accessToken);
      const sessionId = parsedSessionId.data;

      // Verify session ownership.
      const { data: session, error: sessionError } = await supabase
        .from("interview_sessions")
        .select("id, status")
        .eq("id", sessionId)
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (sessionError || !session) {
        return res.status(404).json({
          success: false,
          error: "Interview session not found.",
        });
      }

      // Retrieve all answer-processing jobs.
      const { data: jobs, error: jobsError } = await supabase
        .from("interview_answer_jobs")
        .select("id, question_id, status, error_message")
        .eq("session_id", sessionId);

      if (jobsError) {
        console.error("Processing jobs lookup failed:", jobsError);

        return res.status(500).json({
          success: false,
          error: "Could not retrieve answer-processing status.",
        });
      }

      // Retrieve original questions and generated follow-ups.
      const { data: questions, error: questionsError } = await supabase
        .from("interview_questions")
        .select("id, question, question_order, is_follow_up, parent_question_id")
        .eq("session_id", sessionId)
        .order("question_order", { ascending: true });

      if (questionsError) {
        console.error("Interview questions lookup failed:", questionsError);

        return res.status(500).json({
          success: false,
          error: "Could not retrieve interview questions.",
        });
      }

      const originalQuestions = questions.filter(
        (question) => !question.is_follow_up
      );

      const followUpQuestions = questions.filter(
        (question) => question.is_follow_up
      );

      const completedJobs = jobs.filter(
        (job) => job.status === "completed"
      ).length;

      const failedJobs = jobs.filter(
        (job) => job.status === "failed"
      ).length;

      const processingJobs = jobs.filter(
        (job) =>
          job.status === "queued" ||
          job.status === "processing"
      ).length;

      const allOriginalAnswersProcessed =
        jobs.length === originalQuestions.length &&
        processingJobs === 0;

      return res.status(200).json({
        success: true,
        data: {
          originalQuestionCount: originalQuestions.length,
          completedJobs,
          failedJobs,
          processingJobs,
          allOriginalAnswersProcessed,
          followUpQuestions,
          jobs,
        },
      });
    } catch (error) {
      console.error("Processing status lookup failed:", error);

      return res.status(500).json({
        success: false,
        error: "An unexpected error occurred.",
      });
    }
  }
);



// POST /api/interview/sessions/:sessionId/start
// Generate and save interview questions
router.post("/sessions/:sessionId/start", requireAuth, async (req, res) => {
  const parsedSessionId = z.string().uuid().safeParse(req.params.sessionId);

  if (!parsedSessionId.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_SESSION_ID",
        message: "A valid interview session ID is required.",
      },
    });
  }

  try {
    const supabase = createUserSupabaseClient(req.accessToken);
    const sessionId = parsedSessionId.data;

    // 1. Retrieve the session and verify ownership
    const { data: session, error: sessionError } = await supabase
      .from("interview_sessions")
      .select("*")
      .eq("id", sessionId)
      .eq("user_id", req.user.id)
      .single();

    if (sessionError || !session) {
      return res.status(404).json({
        success: false,
        error: {
          code: "INTERVIEW_SESSION_NOT_FOUND",
          message: "Interview session not found.",
        },
      });
    }

    // 2. Only draft sessions can be started
    if (session.status !== "draft") {
      return res.status(409).json({
        success: false,
        error: {
          code: "INTERVIEW_SESSION_ALREADY_STARTED",
          message: "This interview session has already been started.",
        },
      });
    }

    // 3. Read the number of questions from session configuration
    const parsedQuestionCount = z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .safeParse(session.configuration?.numberOfQuestions ?? 10);

    if (!parsedQuestionCount.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_QUESTION_COUNT",
          message: "The configured number of questions must be between 1 and 50.",
        },
      });
    }

    const jobDescription =
      session.job_description?.trim() ||
      `Interview for the role of ${session.target_role}.`;

    // 4. Call the FastAPI question-generation endpoint
    let aiResponse;

    try {
      const response = await fetch(
        `${env.FASTAPI_BASE_URL.replace(/\/$/, "")}/interview/questions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            job_description: jobDescription,
            number_of_questions: parsedQuestionCount.data,
          }),
        }
      );

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        console.error("FastAPI question generation failed:", responseData);

        return res.status(502).json({
          success: false,
          error: {
            code: "AI_QUESTION_GENERATION_FAILED",
            message: "The AI service could not generate interview questions.",
          },
        });
      }

      aiResponse = responseData;
    } catch (error) {
      console.error("FastAPI connection failed:", error.message);

      return res.status(502).json({
        success: false,
        error: {
          code: "AI_SERVICE_UNAVAILABLE",
          message: "Could not connect to the AI service.",
        },
      });
    }

    // 5. Validate the generated questions
    const parsedQuestions = generatedQuestionsSchema.safeParse(aiResponse);

    if (!parsedQuestions.success) {
      console.error(
        "Invalid FastAPI question response:",
        z.treeifyError(parsedQuestions.error)
      );

      return res.status(502).json({
        success: false,
        error: {
          code: "INVALID_AI_RESPONSE",
          message: "The AI service returned an unexpected response.",
        },
      });
    }

    if (parsedQuestions.data.questions.length === 0) {
      return res.status(502).json({
        success: false,
        error: {
          code: "EMPTY_AI_RESPONSE",
          message: "The AI service did not generate any questions.",
        },
      });
    }

    // 6. Prepare questions for Supabase
    const questionsToInsert = parsedQuestions.data.questions.map(
      (question, index) => ({
        session_id: sessionId,
        question: question.question,
        category: question.category,
        topic: question.topic,
        difficulty: question.difficulty,
        source: question.source,
        based_on: question.based_on,
        question_order: index + 1,
        is_follow_up: false,
        parent_question_id: null,
      })
    );

    // 7. Save generated questions
    const { data: savedQuestions, error: insertError } = await supabase
      .from("interview_questions")
      .insert(questionsToInsert)
      .select();

    if (insertError) {
      console.error("Interview questions insertion failed:", insertError.message);

      return res.status(500).json({
        success: false,
        error: {
          code: "INTERVIEW_QUESTIONS_SAVE_FAILED",
          message: "Could not save the generated interview questions.",
        },
      });
    }

    // 8. Update session status
    const { data: updatedSession, error: updateError } = await supabase
      .from("interview_sessions")
      .update({
        status: "in_progress",
        started_at: new Date().toISOString(),
      })
      .eq("id", sessionId)
      .eq("user_id", req.user.id)
      .select()
      .single();

    if (updateError) {
      console.error("Interview session update failed:", updateError.message);

      // Roll back the questions if the session update fails
      await supabase
        .from("interview_questions")
        .delete()
        .eq("session_id", sessionId);

      return res.status(500).json({
        success: false,
        error: {
          code: "INTERVIEW_SESSION_UPDATE_FAILED",
          message: "Could not update the interview session.",
        },
      });
    }

    // 9. Return the session and generated questions
    return res.status(200).json({
      success: true,
      message: "Interview started successfully.",
      data: {
        session: updatedSession,
        questions: savedQuestions,
      },
    });
  } catch (error) {
    console.error("Interview start error:", error);

    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  }
});


router.post(
  "/sessions/:sessionId/questions/:questionId/submit",
  requireAuth,
  upload.single("recording"),
  async (req, res) => {
    try {
      const sessionIdResult = z.string().uuid().safeParse(
        req.params.sessionId
      );

      const questionIdResult = z.string().uuid().safeParse(
        req.params.questionId
      );

      if (!sessionIdResult.success || !questionIdResult.success) {
        return res.status(400).json({
          error: "Invalid session or question ID.",
        });
      }

      const { sessionId, questionId } = {
        sessionId: sessionIdResult.data,
        questionId: questionIdResult.data,
      };

      if (!req.file) {
        return res.status(400).json({
          error: "An interview recording is required.",
        });
      }

      const supabase = createUserSupabaseClient(req.accessToken);

      // 1. Verify session ownership.
      const { data: session, error: sessionError } = await supabase
        .from("interview_sessions")
        .select("id, status, configuration")
        .eq("id", sessionId)
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (sessionError) throw sessionError;

      if (!session) {
        return res.status(404).json({
          error: "Interview session not found.",
        });
      }

      if (session.status !== "in_progress") {
        return res.status(409).json({
          error: "This interview session is not in progress.",
        });
      }

      // 2. Retrieve the question from this session.
      const { data: question, error: questionError } = await supabase
        .from("interview_questions")
        .select(
          "id, question, category, topic, difficulty, source, based_on, question_order, is_follow_up"
        )
        .eq("id", questionId)
        .eq("session_id", sessionId)
        .maybeSingle();

      if (questionError) throw questionError;

      if (!question) {
        return res.status(404).json({
          error: "Interview question not found.",
        });
      }

      // 3. Prevent duplicate submissions.
      const { data: existingJob, error: jobLookupError } = await supabase
        .from("interview_answer_jobs")
        .select("id")
        .eq("question_id", questionId)
        .maybeSingle();

      if (jobLookupError) throw jobLookupError;

      if (existingJob) {
        return res.status(409).json({
          error: "This question has already been submitted.",
        });
      }

      const { data: existingAnswer, error: answerLookupError } =
        await supabase
          .from("interview_answers")
          .select("id")
          .eq("question_id", questionId)
          .maybeSingle();

      if (answerLookupError) throw answerLookupError;

      if (existingAnswer) {
        return res.status(409).json({
          error: "This question has already been evaluated.",
        });
      }

      // 4. Create a queued processing job.
      const { data: job, error: insertJobError } = await supabase
        .from("interview_answer_jobs")
        .insert({
          session_id: sessionId,
          question_id: questionId,
          user_id: req.user.id,
          status: "queued",
        })
        .select()
        .single();

      if (insertJobError) {
        if (insertJobError.code === "23505") {
          return res.status(409).json({
            error: "This question has already been submitted.",
          });
        }

        throw insertJobError;
      }

      // Keep the uploaded recording in memory for background processing.
      const recording = {
        buffer: Buffer.from(req.file.buffer),
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
      };

      // 5. Respond immediately. AI evaluation continues in the background.
      res.status(202).json({
        success: true,
        message: "Answer submitted for evaluation.",
        data: {
          jobId: job.id,
          status: job.status,
        },
      });

      void processAnswerJob({
        supabase,
        jobId: job.id,
        sessionId,
        questionId,
        session,
        question,
        recording,
      });
    } catch (error) {
      console.error("Answer submission failed:", error);

      if (!res.headersSent) {
        return res.status(500).json({
          error: "Could not submit the interview answer.",
        });
      }
    }
  }
);



router.post(
  "/sessions/:sessionId/questions/:questionId/evaluate",
  requireAuth,
  upload.single("recording"),
  async (req, res) => {
    try {
      // 1. Validate route parameters.
      const sessionIdResult = z.string().uuid().safeParse(
        req.params.sessionId
      );

      const questionIdResult = z.string().uuid().safeParse(
        req.params.questionId
      );

      if (!sessionIdResult.success || !questionIdResult.success) {
        return res.status(400).json({
          error: "Invalid session or question ID.",
        });
      }

      const { sessionId, questionId } = {
        sessionId: sessionIdResult.data,
        questionId: questionIdResult.data,
      };

      // 2. Ensure a recording was uploaded.
      if (!req.file) {
        return res.status(400).json({
          error: "An interview recording is required.",
        });
      }

      const supabase = createUserSupabaseClient(req.accessToken);

      // 3. Verify that this session belongs to the authenticated user.
      const { data: session, error: sessionError } = await supabase
        .from("interview_sessions")
        .select("id, status, configuration")
        .eq("id", sessionId)
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (sessionError) {
        console.error("Session lookup failed:", sessionError);

        return res.status(500).json({
          error: "Could not verify the interview session.",
        });
      }

      if (!session) {
        return res.status(404).json({
          error: "Interview session not found.",
        });
      }

      if (session.status !== "in_progress") {
        return res.status(409).json({
          error: "This interview session is not in progress.",
        });
      }

      // 4. Retrieve the question from Supabase.
      // Never trust question metadata supplied by the frontend.
      const { data: question, error: questionError } = await supabase
        .from("interview_questions")
        .select(
          "id, question, category, topic, difficulty, source, based_on, question_order, is_follow_up"
        )
        .eq("id", questionId)
        .eq("session_id", sessionId)
        .maybeSingle();

      if (questionError) {
        console.error("Question lookup failed:", questionError);

        return res.status(500).json({
          error: "Could not retrieve the interview question.",
        });
      }

      if (!question) {
        return res.status(404).json({
          error: "Interview question not found.",
        });
      }

      // 5. Prevent evaluating the same question twice.
      const { data: existingAnswer, error: existingAnswerError } =
        await supabase
          .from("interview_answers")
          .select("id")
          .eq("question_id", questionId)
          .maybeSingle();

      if (existingAnswerError) {
        console.error(
          "Existing answer lookup failed:",
          existingAnswerError
        );

        return res.status(500).json({
          error: "Could not verify the existing answer.",
        });
      }

      if (existingAnswer) {
        return res.status(409).json({
          error: "This question has already been evaluated.",
        });
      }

      // 6. Prepare the multipart request for FastAPI.
      const formData = new FormData();

      formData.append(
        "question_json",
        JSON.stringify({
          question: question.question,
          category: question.category,
          topic: question.topic,
          difficulty: question.difficulty,
          source: question.source,
          based_on: question.based_on,
        })
      );

      formData.append(
        "recording",
        new Blob([req.file.buffer], {
          type: req.file.mimetype,
        }),
        req.file.originalname || "answer.webm"
      );

      // 7. Send the recording to FastAPI.
      const fastApiResponse = await fetch(
        `${env.FASTAPI_BASE_URL}/interview/evaluate-upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const responseText = await fastApiResponse.text();

      let evaluation;

      try {
        evaluation = JSON.parse(responseText);
      } catch {
        console.error("FastAPI returned an invalid response.");

        return res.status(502).json({
          error: "The AI service returned an invalid response.",
        });
      }

      if (!fastApiResponse.ok) {
        console.error("FastAPI evaluation failed:", evaluation);

        return res.status(
          fastApiResponse.status >= 400 &&
          fastApiResponse.status < 500
            ? fastApiResponse.status
            : 502
        ).json({
          error:
            evaluation.detail ||
            "Could not evaluate the interview answer.",
        });
      }

      // 8. Save the transcript and evaluation in Supabase.
      const answerRow = {
        session_id: sessionId,
        question_id: questionId,

        transcript: evaluation.transcript,

        overall_score: evaluation.overall_score,
        substance_score: null,
        communication_score: evaluation.communication_score,
        delivery_score: evaluation.overall_delivery_score,

        strengths: evaluation.substance.strengths,
        areas_for_improvement:
          evaluation.substance.areas_for_improvement,

        feedback: evaluation.substance.feedback,

        // Preserve the complete FastAPI evaluation.
        evaluation,
      };

      const { data: savedAnswer, error: saveError } = await supabase
        .from("interview_answers")
        .insert(answerRow)
        .select("*")
        .single();

      if (saveError) {
        console.error("Answer persistence failed:", saveError);

        if (saveError.code === "23505") {
          return res.status(409).json({
            error: "This question has already been evaluated.",
          });
        }

        return res.status(500).json({
          error: "The answer was evaluated but could not be saved.",
        });
      }

      // 9. Determine whether this answer qualifies for a follow-up.
      const configuration = session.configuration ?? {};

      const configuredThreshold = Number(configuration.followUpThreshold);
      const configuredMaxFollowUps = Number(configuration.maxFollowUps);

      const followUpThreshold =
        Number.isFinite(configuredThreshold) &&
        configuredThreshold >= 0 &&
        configuredThreshold <= 100
          ? configuredThreshold
          : 60;

      const maxFollowUps =
        Number.isInteger(configuredMaxFollowUps) &&
        configuredMaxFollowUps >= 0
          ? configuredMaxFollowUps
          : 3;

      // Count follow-ups already generated in this session.
      const { count: existingFollowUpCount, error: followUpCountError } =
        await supabase
          .from("interview_questions")
          .select("id", { count: "exact", head: true })
          .eq("session_id", sessionId)
          .eq("is_follow_up", true);

      if (followUpCountError) {
        console.error("Follow-up count lookup failed:", followUpCountError);

        return res.status(500).json({
          error: "Could not determine follow-up eligibility.",
        });
      }

      const shouldGenerateFollowUp =
        !question.is_follow_up &&
        evaluation.overall_score < followUpThreshold &&
        (existingFollowUpCount ?? 0) < maxFollowUps;

      let followUpQuestion = null;

      if (shouldGenerateFollowUp) {
        try {
          const followUpResponse = await fetch(
            `${env.FASTAPI_BASE_URL.replace(/\/$/, "")}/interview/follow-up`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                question: {
                  question: question.question,
                  category: question.category,
                  topic: question.topic,
                  difficulty: question.difficulty,
                  source: question.source,
                  based_on: question.based_on,
                },
                transcript: evaluation.transcript,
                evaluation: evaluation.substance,
              }),
            }
          );

          const followUpData = await followUpResponse.json().catch(() => null);

          if (!followUpResponse.ok) {
            console.error("FastAPI follow-up generation failed:", followUpData);
          } else {
            const parsedFollowUp = z.object({
              question: z.object({
                question: z.string().min(1),
                category: z.literal("follow_up"),
                topic: z.string(),
                difficulty: z.enum(["easy", "medium", "hard"]),
                source: z.enum(["jd", "role_based"]),
                based_on: z.string(),
              }),
            }).safeParse(followUpData);

            if (parsedFollowUp.success) {
              followUpQuestion = parsedFollowUp.data.question;
            } else {
              console.error(
                "Invalid FastAPI follow-up response:",
                z.treeifyError(parsedFollowUp.error)
              );
            }
          }
        } catch (error) {
          console.error("FastAPI follow-up request failed:", error);
        }
      }


      let savedFollowUp = null;

      if (followUpQuestion) {
        // 1. Get all questions that come after the current question.
        const { data: laterQuestions, error: laterQuestionsError } =
          await supabase
            .from("interview_questions")
            .select("id, question_order")
            .eq("session_id", sessionId)
            .gt("question_order", question.question_order)
            .order("question_order", { ascending: true });

        if (laterQuestionsError) {
          console.error("Could not retrieve subsequent questions:", laterQuestionsError);

          return res.status(500).json({
            error: "Could not prepare the follow-up question order.",
          });
        }

        // 2. Temporarily move subsequent questions to negative positions.
        const movedQuestions = [];

        for (const item of laterQuestions) {
          const { error } = await supabase
            .from("interview_questions")
            .update({ question_order: -item.question_order })
            .eq("id", item.id);

          if (error) {
            console.error("Question order staging failed:", error);

            // Restore any questions already moved.
            for (const moved of movedQuestions) {
              await supabase
                .from("interview_questions")
                .update({ question_order: moved.question_order })
                .eq("id", moved.id);
            }

            return res.status(500).json({
              error: "Could not arrange the follow-up question.",
            });
          }

          movedQuestions.push(item);
        }

        // 3. Move subsequent questions one position forward.
        let orderUpdateFailed = false;

        for (const item of movedQuestions) {
          const { error } = await supabase
            .from("interview_questions")
            .update({ question_order: item.question_order + 1 })
            .eq("id", item.id);

          if (error) {
            console.error("Question order update failed:", error);
            orderUpdateFailed = true;
            break;
          }
        }

        if (orderUpdateFailed) {
          return res.status(500).json({
            error: "Could not finalize the follow-up question order.",
          });
        }

        // 4. Save the follow-up immediately after its parent.
        const { data: insertedFollowUp, error: insertFollowUpError } =
          await supabase
            .from("interview_questions")
            .insert({
              session_id: sessionId,
              question: followUpQuestion.question,
              category: followUpQuestion.category,
              topic: followUpQuestion.topic,
              difficulty: followUpQuestion.difficulty,
              source: followUpQuestion.source,
              based_on: followUpQuestion.based_on,
              question_order: question.question_order + 1,
              is_follow_up: true,
              parent_question_id: questionId,
            })
            .select()
            .single();

        if (insertFollowUpError) {
          console.error("Follow-up persistence failed:", insertFollowUpError);

          // Restore the original question positions if insertion failed.
          for (const item of movedQuestions) {
            await supabase
              .from("interview_questions")
              .update({ question_order: item.question_order })
              .eq("id", item.id);
          }

          return res.status(500).json({
            error: "The follow-up was generated but could not be saved.",
          });
        }

        savedFollowUp = insertedFollowUp;
      }

      // 10. Retrieve the next question in the interview sequence.
      const { data: nextQuestion, error: nextQuestionError } =
        await supabase
          .from("interview_questions")
          .select("*")
          .eq("session_id", sessionId)
          .gt("question_order", question.question_order)
          .order("question_order", { ascending: true })
          .limit(1)
          .maybeSingle();

      if (nextQuestionError) {
        console.error("Next question lookup failed:", nextQuestionError);

        return res.status(500).json({
          error: "Answer saved, but could not retrieve the next question.",
        });
      }

      // 11. Return the saved evaluation to React.
      return res.status(200).json({
        answer: savedAnswer,
        evaluation,
        followUp: {
          generated: Boolean(savedFollowUp),
          question: savedFollowUp,
        },
        nextQuestion,
      });
    } catch (error) {
      console.error("Interview answer evaluation failed:", error);

      return res.status(500).json({
        error: "An unexpected error occurred while evaluating the answer.",
      });
    }
  }
);



export default router;
