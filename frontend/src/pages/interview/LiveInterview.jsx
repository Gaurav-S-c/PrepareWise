
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Mic, CheckCircle2, LoaderCircle } from "lucide-react";

import InterviewCamera from "../../components/interview/InterviewCamera";
import useAnswerRecorder from "../../hooks/interview/useAnswerRecorder";
import { useInterviewSession } from "../../hooks/interview/useInterviewSession";

import { useLocation,useNavigate } from "react-router-dom";

export default function LiveInterview() {
  const navigate = useNavigate();
  const location = useLocation();

  const setupSession = location.state?.session;
  const setupQuestions = location.state?.questions;

  const [mediaStream, setMediaStream] = useState(null);
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [interviewCompleted, setInterviewCompleted] = useState(false);
  const [answerCount, setAnswerCount] = useState(0);
  const [processingAnswer, setProcessingAnswer] = useState(false);
  const [awaitingFollowUps, setAwaitingFollowUps] = useState(false);
  const [pageError, setPageError] = useState(null);

  const [terminationReason, setTerminationReason] = useState(null);

  const processedRecordingRef = useRef(null);

  const {
  interviewSession,
  questions,
  currentQuestion,
  loading,
  error: sessionError,
  initializeInterview,
  submitAnswer,
  getProcessingStatus,
  startFollowUpPhase,
} = useInterviewSession();

  const {
    isRecording,
    elapsedTime,
    canFinish,
    recording,
    error: recorderError,
    startRecording,
    finishRecording,
    resetRecording,
    discardRecording,
  } = useAnswerRecorder();

  const handleStreamReady = useCallback((stream) => {
    setMediaStream(stream);
  }, []);

  useEffect(() => {
  if (!setupSession?.id || !setupQuestions?.length) {
    navigate("/interview", { replace: true });
    return;
  }

  initializeInterview(setupSession, setupQuestions);
  }, [
    setupSession,
    setupQuestions,
    initializeInterview,
    navigate,
  ]);

  // Automatically end the interview if the user leaves this browser tab.
useEffect(() => {
  const handleVisibilityChange = () => {
    if (
      document.visibilityState === "hidden" &&
      interviewStarted &&
      !interviewCompleted
    ) {
      // Discard any unfinished recording.
      discardRecording();

      setTerminationReason(
        "Your interview was automatically ended because you switched tabs or minimized the browser."
      );

      setInterviewStarted(false);
      setAwaitingFollowUps(false);
      setInterviewCompleted(true);
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  };
}, [
  interviewStarted,
  interviewCompleted,
  discardRecording,
]);

  // Process each completed recording exactly once.
  // Submit each completed recording exactly once.
  useEffect(() => {
    if (!recording || recording === processedRecordingRef.current) return;

    processedRecordingRef.current = recording;

    let cancelled = false;

    async function submitRecordedAnswer() {
      setProcessingAnswer(true);
      setPageError(null);

      try {
        const result = await submitAnswer(recording.blob);

        if (cancelled) return;

        setAnswerCount((previous) => previous + 1);

        if (result.allOriginalQuestionsSubmitted) {
          // All original questions have been submitted.
          // Wait for their background evaluations and follow-up generation.
          setAwaitingFollowUps(true);
        } else if (!result.nextQuestion) {
          // The final follow-up answer has been submitted.
          setInterviewStarted(false);
          setInterviewCompleted(true);
        }
      } catch (err) {
        if (!cancelled) {
          setPageError(err.message || "Could not submit your answer.");
          // Allow another attempt if submission failed.
          processedRecordingRef.current = null;
        }
      } finally {
        resetRecording();

        if (!cancelled) {
          setProcessingAnswer(false);
        }
      }
    }

    void submitRecordedAnswer();

    return () => {
      cancelled = true;
    };
  }, [recording, submitAnswer, resetRecording]);

  // Wait for original answer evaluations and generated follow-up questions.
useEffect(() => {
  if (!awaitingFollowUps || !interviewSession?.id || pageError) {
    return;
  }

  let cancelled = false;
  let timeoutId;

  async function checkProcessingStatus() {
    try {
      const result = await getProcessingStatus();

      if (cancelled) return;

      const status = result.data;

      if (status.failedJobs > 0) {
        setPageError(
          "Some answers could not be evaluated. Please try again later."
        );
        return;
      }

      if (
        status.allOriginalAnswersProcessed &&
        status.processingJobs === 0
      ) {
        const followUps = status.followUpQuestions ?? [];

        if (followUps.length > 0) {
          startFollowUpPhase(followUps);
        } else {
          setInterviewStarted(false);
          setInterviewCompleted(true);
        }

        setAwaitingFollowUps(false);
        return;
      }

      // Check again while evaluations are still running.
      timeoutId = setTimeout(checkProcessingStatus, 1500);
    } catch (err) {
      if (!cancelled) {
        setPageError(
          err.message || "Could not check interview processing status."
        );
      }
    }
  }

  void checkProcessingStatus();

  return () => {
    cancelled = true;
    clearTimeout(timeoutId);
  };
}, [
  awaitingFollowUps,
  interviewSession?.id,
  pageError,
  getProcessingStatus,
  startFollowUpPhase,
]);

// Navigate to detailed results once the interview is completed.
  useEffect(() => {
    if (interviewCompleted && interviewSession?.id) {
      navigate(`/interview/${interviewSession.id}/results`, {
        replace: true,
        state: {
          warning: terminationReason,
        },
      });
    }
  }, [
    interviewCompleted,
    interviewSession?.id,
    terminationReason,
    navigate,
  ]);

  const startInterview = () => {
  if (!mediaStream || loading || !interviewSession?.id) return;

  const audioTracks = mediaStream.getAudioTracks();
  const videoTracks = mediaStream.getVideoTracks();

  const devicesReady =
    audioTracks.length > 0 &&
    videoTracks.length > 0 &&
    audioTracks.every(
      (track) => track.enabled && track.readyState === "live"
    ) &&
    videoTracks.every(
      (track) => track.enabled && track.readyState === "live"
    );

  if (!devicesReady) {
    alert("Please enable both your camera and microphone first.");
    return;
  }

  setTerminationReason(null);
  setPageError(null);
  setAnswerCount(0);
  setAwaitingFollowUps(false);
  processedRecordingRef.current = null;
  setInterviewCompleted(false);
  setInterviewStarted(true);
};

  const handleStartAnswer = () => {
    if (!interviewStarted || interviewCompleted || processingAnswer || loading) {
      return;
    }

    if (!mediaStream) return;

    startRecording(mediaStream);
  };

  const handleFinishAnswer = () => {
    if (!canFinish || processingAnswer) return;

    finishRecording();
  };

  const handleEndInterview = () => {
    if (isRecording || processingAnswer) return;

    setInterviewStarted(false);
    setInterviewCompleted(true);
  };

  const formatDuration = (milliseconds) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const videoReady =
    mediaStream?.getVideoTracks().some(
      (track) => track.enabled && track.readyState === "live"
    ) ?? false;

  const audioReady =
    mediaStream?.getAudioTracks().some(
      (track) => track.enabled && track.readyState === "live"
    ) ?? false;

  const currentQuestionIndex = questions.findIndex(
    (question) => question.id === currentQuestion?.id
  );

  const displayedQuestionNumber =
    currentQuestionIndex >= 0 ? currentQuestionIndex + 1 : answerCount + 1;

  const totalQuestions = questions.length;
  return (
    <main className="min-h-screen bg-paper px-4 py-6 text-ink sm:px-6 lg:py-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A45D45]">
              PREPAREWISE / INTERVIEW STUDIO
            </p>
            <h1 className="mt-2 font-mono text-2xl font-medium tracking-tight sm:text-4xl">
              {interviewCompleted ? "Interview Summary" : "Live Interview"}
              <span className="text-[#A45D45]">.</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
              SESSION / {interviewSession?.id?.slice(0, 8) || "PREPARING"}
            </span>

            {interviewStarted && (
              <span className="inline-flex items-center gap-2 border border-sage/25 bg-[#E3E8DB] px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-sage">
                <span className="h-1.5 w-1.5 animate-pulse bg-sage" />
                In progress
              </span>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]">

          {/* Camera workspace */}
          <section className="min-w-0 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#55584F]">
                01 / Camera workspace
              </p>
              <span className="text-[11px] text-[#66685F]">
                Live preview
              </span>
            </div>

            <div className="overflow-hidden border border-line bg-[#E8E1D3]">
              <InterviewCamera
                onStreamReady={handleStreamReady}
                locked={interviewStarted && !interviewCompleted}
              />
            </div>

            {/* Device status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 border border-line bg-[#E8E1D3]">
              <div className="flex items-center gap-3 px-4 py-3.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center ${
                    videoReady ? "bg-[#E3E8DB] text-sage" : "bg-[#F1DED6] text-rose"
                  }`}
                >
                  <Camera size={16} />
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#55584F]">
                    Camera
                  </p>
                  <p className={`mt-1 text-xs font-medium ${videoReady ? "text-sage" : "text-rose"}`}>
                    {videoReady ? "Ready" : "Unavailable"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-t sm:border-t-0 sm:border-l border-line px-4 py-3.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center ${
                    audioReady ? "bg-[#E3E8DB] text-sage" : "bg-[#F1DED6] text-rose"
                  }`}
                >
                  <Mic size={16} />
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#55584F]">
                    Microphone
                  </p>
                  <p className={`mt-1 text-xs font-medium ${audioReady ? "text-sage" : "text-rose"}`}>
                    {audioReady ? "Ready" : "Unavailable"}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] leading-5 text-[#66685F]">
              Keep your camera and microphone enabled throughout your interview.
            </p>
          </section>

          {/* Interview controls */}
          <section className="min-w-0 space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#55584F]">
                02 / Interview controls
              </p>
              {interviewStarted && (
                <span className="font-mono text-[11px] text-[#A45D45]">
                  ACTIVE SESSION
                </span>
              )}
            </div>

            {/* Before interview */}
            {!interviewStarted && !interviewCompleted && (
              <section className="border border-line border-t-2 border-t-[#A45D45] bg-[#FBF9F4]">
                <div className="border-b border-line px-5 py-5 sm:px-6">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#A45D45]">
                    <span className="h-1.5 w-1.5 bg-[#A45D45]" />
                    Ready to begin
                  </div>

                  <h2 className="mt-4 font-mono text-2xl font-medium leading-snug text-ink">
                    Your interview is ready.
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-[#55584F]">
                    Review the guidelines before starting your personalized
                    interview session.
                  </p>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                    Interview guidelines
                  </p>

                  <ul className="space-y-4">
                    <li className="flex gap-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage" />
                      <span className="text-sm leading-6 text-[#55584F]">
                        Ensure your camera and microphone remain enabled throughout the interview.
                      </span>
                    </li>

                    <li className="flex gap-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage" />
                      <span className="text-sm leading-6 text-[#55584F]">
                        Answer each question clearly and speak at a comfortable pace.
                      </span>
                    </li>

                    <li className="flex gap-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage" />
                      <span className="text-sm leading-6 text-[#55584F]">
                        Record for at least 3 seconds before finishing an answer.
                      </span>
                    </li>

                    <li className="flex gap-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-rose" />
                      <span className="text-sm leading-6 text-[#55584F]">
                        Do not switch browser tabs or minimize the window. Doing so will automatically end your interview.
                      </span>
                    </li>

                    <li className="flex gap-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#A45D45]" />
                      <span className="text-sm leading-6 text-[#55584F]">
                        Your answers are evaluated in the background while your next question is prepared.
                      </span>
                    </li>

                    <li className="flex gap-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage" />
                      <span className="text-sm leading-6 text-[#55584F]">
                        You can end the interview using the End Interview button whenever you wish.
                      </span>
                    </li>
                  </ul>

                  <div className="border-t border-line pt-5">
                    <button
                      type="button"
                      onClick={startInterview}
                      disabled={!videoReady || !audioReady || loading}
                      className="flex w-full items-center justify-center gap-2 bg-[#A45D45] px-5 py-4 font-mono text-xs font-medium uppercase tracking-wider text-paper transition hover:bg-[#884A36] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {loading && <LoaderCircle size={17} className="animate-spin" />}
                      {loading ? "Preparing interview..." : "Start interview"}
                    </button>

                    {(!videoReady || !audioReady) && (
                      <p className="mt-3 text-center text-[11px] text-rose">
                        Enable both devices to start your interview.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Active interview */}
            {interviewStarted && currentQuestion && (
              <section className="space-y-5 border border-line border-t-2 border-t-[#A45D45] bg-[#FBF9F4] p-5 sm:p-6">

                {/* Progress */}
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#A45D45]">
                    Interview in progress
                  </p>

                  <p className="font-mono text-xs tabular-nums text-[#55584F]">
                    {String(displayedQuestionNumber).padStart(2, "0")} /{" "}
                    {String(totalQuestions).padStart(2, "0")}
                  </p>
                </div>

                <div className="h-1.5 bg-line">
                  <div
                    className="h-full bg-[#A45D45] transition-all duration-500"
                    style={{
                      width: `${totalQuestions ? (displayedQuestionNumber / totalQuestions) * 100 : 0}%`,
                    }}
                  />
                </div>

                {/* Question */}
                <div className="min-h-[145px] border-b border-line pb-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                      Question {displayedQuestionNumber}
                    </span>

                    {currentQuestion.is_follow_up && (
                      <span className="border border-[#B7A8C5] bg-[#DDD5E5] px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-[#62546F]">
                        Follow-up
                      </span>
                    )}
                  </div>

                  <h2 className="mt-5 text-xl font-medium leading-relaxed text-ink sm:text-2xl">
                    {currentQuestion.question}
                  </h2>
                </div>

                {/* Answer controls */}
                <div className="border border-line bg-[#E8E1D3]/60 p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#55584F]">
                      Your answer
                    </span>

                    <span className="font-mono text-xl tabular-nums text-ink">
                      {formatDuration(elapsedTime)}
                    </span>
                  </div>

                  {isRecording ? (
                    <>
                      <div className="mt-4 flex items-center gap-2 text-xs font-medium text-rose">
                        <span className="h-2 w-2 animate-pulse bg-rose" />
                        Recording in progress
                      </div>

                      <button
                        type="button"
                        onClick={handleFinishAnswer}
                        disabled={!canFinish || processingAnswer}
                        className="mt-4 w-full bg-[#53664C] px-4 py-3.5 font-mono text-sm font-medium uppercase tracking-wider text-white transition hover:bg-[#43543D] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Finish answer
                      </button>

                      {!canFinish && (
                        <p className="mt-3 text-center text-[11px] text-[#66685F]">
                          Take your time. You can finish your answer shortly.
                        </p>
                      )}
                    </>
                  ) : processingAnswer || loading ? (
                    <div className="flex flex-col items-center gap-3 bg-[#DCCB9E]/30 py-7 text-center">
                      <LoaderCircle size={26} className="animate-spin text-[#78602F]" />
                      <div>
                        <p className="text-sm font-medium text-ink">
                          Evaluating your answer
                        </p>
                        <p className="mt-1 text-xs text-[#66685F]">
                          Preparing your next question...
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="mt-3 text-xs leading-6 text-[#55584F]">
                        Take a moment to collect your thoughts. Start recording when you're ready.
                      </p>

                      <button
                        type="button"
                        onClick={handleStartAnswer}
                        className="mt-4 flex w-full items-center justify-center gap-2 bg-[#A45D45] px-4 py-3.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition hover:bg-[#884A36]"
                      >
                        <Mic size={16} />
                        Start answer
                      </button>
                    </>
                  )}

                  {(recorderError || sessionError || pageError) && (
                    <p className="mt-3 border-l-2 border-rose bg-rose/5 px-3 py-2 text-sm leading-6 text-rose">
                      {pageError || sessionError || recorderError}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleEndInterview}
                  disabled={isRecording || processingAnswer || loading}
                  className="w-full border border-[#A45D45] px-4 py-3 font-mono text-[11px] uppercase tracking-wider text-[#A45D45] transition hover:border-rose hover:bg-rose/5 hover:text-rose disabled:cursor-not-allowed disabled:opacity-40"
                >
                  End interview
                </button>
              </section>
            )}

            {/* Waiting for follow-up questions */}
            {interviewStarted && awaitingFollowUps && !currentQuestion && (
              <section className="flex min-h-[330px] flex-col items-center justify-center border border-line border-t-2 border-t-[#A45D45] bg-[#FBF9F4] p-6 text-center">
                {pageError ? (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center bg-[#F1DED6] text-rose">
                      <span className="text-xl">!</span>
                    </div>

                    <h2 className="mt-5 font-mono text-lg font-medium text-rose">
                      Evaluation encountered a problem
                    </h2>

                    <p className="mt-3 max-w-sm text-sm leading-6 text-[#55584F]">
                      {pageError}
                    </p>
                  </>
                ) : (
                  <>
                    <LoaderCircle size={32} className="animate-spin text-[#78602F]" />

                    <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-[#A45D45]">
                      Processing answers
                    </p>

                    <h2 className="mt-3 font-mono text-xl font-medium text-ink">
                      Preparing follow-up questions
                    </h2>

                    <p className="mt-3 max-w-sm text-sm leading-6 text-[#55584F]">
                      We're reviewing your answers and preparing personalized
                      follow-up questions. This may take a moment.
                    </p>

                    <div className="mt-6 h-1 w-40 overflow-hidden bg-line">
                      <div className="h-full w-1/2 animate-pulse bg-[#78602F]" />
                    </div>
                  </>
                )}
              </section>
            )}

            {/* Completion */}
            {interviewCompleted && (
              <section className="border border-sage/25 bg-[#FBF9F4] p-6 sm:p-7">
                <div className="flex h-12 w-12 items-center justify-center bg-[#E3E8DB] text-sage">
                  <CheckCircle2 size={25} />
                </div>

                <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-sage">
                  Session completed
                </p>

                <h2 className="mt-2 font-mono text-2xl font-medium text-ink">
                  Interview completed.
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#55584F]">
                  You have completed your interview. Your answers have been
                  submitted for evaluation.
                </p>

                <div className="mt-6 grid grid-cols-2 border-y border-line py-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                      Questions answered
                    </p>
                    <p className="mt-2 font-mono text-3xl text-ink">
                      {answerCount}
                    </p>
                  </div>

                  <div className="border-l border-line pl-5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                      Total questions
                    </p>
                    <p className="mt-2 font-mono text-3xl text-ink">
                      {totalQuestions}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-[#66685F]">
                  Your detailed interview results are being opened.
                </p>
              </section>
            )}
          </section>
        </div>

        <footer className="mt-9 border-t border-line pt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#66685F]">
            PREPAREWISE / INTERVIEW STUDIO / LIVE SESSION
          </p>
        </footer>
      </div>
    </main>
  );

}
