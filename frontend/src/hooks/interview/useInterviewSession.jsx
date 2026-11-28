
import { useCallback, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { interviewService } from "../../services/interviewService";

export function useInterviewSession() {
  const { session: authSession } = useAuth();

  const [interviewSession, setInterviewSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getToken = () => {
    const token = authSession?.access_token;

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    return token;
  };

  const startInterview = useCallback(async ({
    targetRole = "",
    jobDescription = "",
    numberOfQuestions = 5,
    maxFollowUps = numberOfQuestions === 10 ? 5 : 3,
  } = {}) => {
    setLoading(true);
    setError(null);
    setQuestions([]);
    setCurrentQuestion(null);

    try {
      const token = getToken();

      // 1. Create the session.
      const created = await interviewService.createSession(
        {
          targetRole,
          jobDescription: jobDescription || null,
          configuration: {
            numberOfQuestions,
            followUpThreshold: 60,
            maxFollowUps,
          },
        },
        token
      );

      const sessionData = created.data;

      if (!sessionData?.id) {
        throw new Error("Could not create the interview session.");
      }

      setInterviewSession(sessionData);

      // 2. Generate and retrieve original questions.
      const started = await interviewService.startSession(
        sessionData.id,
        token
      );

      const generatedQuestions = started.data?.questions ?? [];

      if (!generatedQuestions.length) {
        throw new Error("No interview questions were generated.");
      }

      setInterviewSession(started.data.session ?? sessionData);
      setQuestions(generatedQuestions);
      setCurrentQuestion(generatedQuestions[0]);

      return {
        session: started.data.session ?? sessionData,
        questions: generatedQuestions,
      };
    } catch (err) {
      setError(err.message || "Could not start the interview.");
      throw err;
    } finally {
      setLoading(false);
    }
  }, [authSession]);

  const initializeInterview = useCallback((session, generatedQuestions) => {
  if (!session?.id || !generatedQuestions?.length) {
    throw new Error("Invalid interview session.");
  }

  setInterviewSession(session);
  setQuestions(generatedQuestions);
  setCurrentQuestion(generatedQuestions[0]);
  setError(null);
}, []);

  const getProcessingStatus = useCallback(async () => {
  if (!interviewSession?.id) {
    throw new Error("No active interview session was found.");
  }

  return interviewService.getProcessingStatus(
    interviewSession.id,
    getToken()
  );
}, [authSession, interviewSession]);

const startFollowUpPhase = useCallback((followUpQuestions) => {
  if (!followUpQuestions?.length) return;

  setQuestions((previous) => {
    const existingIds = new Set(previous.map((question) => question.id));

    const newQuestions = followUpQuestions.filter(
      (question) => !existingIds.has(question.id)
    );

    return [...previous, ...newQuestions];
  });

  setCurrentQuestion(followUpQuestions[0]);
}, []);

  const submitAnswer = useCallback(async (recording) => {
    if (!interviewSession?.id || !currentQuestion?.id) {
      throw new Error("No active interview question was found.");
    }

    setLoading(true);
    setError(null);

    // Capture the current question before advancing.
    const submittedQuestion = currentQuestion;

    try {
      // 1. Upload the answer. The backend returns 202
      // without waiting for AI evaluation.
      const result = await interviewService.submitAnswer({
        sessionId: interviewSession.id,
        questionId: submittedQuestion.id,
        recording,
        token: getToken(),
      });

      // 2. Find the next unanswered original question.
      const currentIndex = questions.findIndex(
        (question) => question.id === submittedQuestion.id
      );

      const nextQuestion =
          questions
            .slice(currentIndex + 1)
            .find(
              (question) =>
                Boolean(question.is_follow_up) ===
                Boolean(submittedQuestion.is_follow_up)
            ) ?? null;

        setCurrentQuestion(nextQuestion);

        return {
          ...result,
          nextQuestion,
          allOriginalQuestionsSubmitted:
            !submittedQuestion.is_follow_up && !nextQuestion,
        };
    } catch (err) {
      setError(err.message || "Could not submit your answer.");
      throw err;
    } finally {
      setLoading(false);
    }
  }, [authSession, interviewSession, currentQuestion, questions]);

  return {
    interviewSession,
    questions,
    currentQuestion,
    loading,
    error,
    startInterview,
    initializeInterview,
    submitAnswer,
    getProcessingStatus,
    startFollowUpPhase,
  };
}
