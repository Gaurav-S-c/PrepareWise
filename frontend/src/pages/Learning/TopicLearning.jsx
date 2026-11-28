
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  BrainCircuit,
  CheckCircle2,
  CirclePlay,
  LoaderCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { learningApi } from "../../services/LearningApi";
import { learningRepository } from "../../services/learningRepository";

export default function TopicLearning() {
  const { topicId } = useParams();
  const location = useLocation();
  const { state } = useLocation();
  const navigate = useNavigate();

  const topic = state?.topic || topicId?.replaceAll("-", " ") || "";
  const concept = state?.concept || {
    name: topic,
    description: "Explore this concept and build your understanding.",
  };
  const concepts = state?.concepts || [concept];

  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [loadingTranscript, setLoadingTranscript] = useState(false);
  const [error, setError] = useState("");
  const [transcriptError, setTranscriptError] = useState("");

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  const [learningSessionId, setLearningSessionId] = useState(null);
  const [sessionStatus, setSessionStatus] = useState(null);
  const [sessionError, setSessionError] = useState("");
  const [updatingSession, setUpdatingSession] = useState(false);

  const [bookmarks, setBookmarks] = useState([]);
  const [bookmarkLoading, setBookmarkLoading] = useState({});
  const [bookmarkError, setBookmarkError] = useState("");
  useEffect(() => {
    let cancelled = false;

    async function createLearningSession() {
      setLearningSessionId(null);
      setSessionError("");

      try {
        const session = await learningRepository.createSession({
          topic,
          concept: concept.name,
        });

        if (!cancelled) {
          setLearningSessionId(session.id);
          setSessionStatus(session.status);
        }
      } catch (err) {
        if (!cancelled) {
          setSessionError(
            err.message || "Could not save your learning session."
          );
        }
      }
    }

    createLearningSession();

    return () => {
      cancelled = true;
    };
  }, [topic, concept.name]);

  async function toggleSessionCompletion() {
  if (!learningSessionId || updatingSession) return;

  const nextStatus =
    sessionStatus === "completed" ? "in_progress" : "completed";

  setUpdatingSession(true);
  setSessionError("");

  try {
    const updatedSession = await learningRepository.updateSession(
      learningSessionId,
      {
        status: nextStatus,
        completedAt:
          nextStatus === "completed"
            ? new Date().toISOString()
            : null,
      }
    );

    setSessionStatus(updatedSession.status);
  } catch (err) {
    setSessionError(
      err.message || "Could not update your learning session."
    );
  } finally {
    setUpdatingSession(false);
  }
}


  useEffect(() => {
    let cancelled = false;

    async function loadVideos() {
      setLoadingVideos(true);
      setError("");
      setVideos([]);
      setSelectedVideo(null);
      setTranscript(null);

      try {
        const result = await learningApi.searchVideos(
          `${topic} ${concept.name}`,
          5
        );

        if (!cancelled) setVideos(result.videos || []);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load learning videos.");
        }
      } finally {
        if (!cancelled) setLoadingVideos(false);
      }
    }

    loadVideos();

    return () => {
      cancelled = true;
    };
  }, [topic, concept.name]);

  useEffect(() => {
  let cancelled = false;

  async function loadBookmarks() {
    try {
      const result = await learningRepository.getBookmarks();

      if (!cancelled) {
        setBookmarks(result || []);
      }
    } catch (err) {
      if (!cancelled) {
        setBookmarkError(
          err.message || "Could not load your bookmarks."
        );
      }
    }
  }

  loadBookmarks();

  return () => {
    cancelled = true;
  };
}, []);

  async function selectVideo(video) {
    setSelectedVideo(video);
    if (learningSessionId) {
      try {
        await learningRepository.updateSession(learningSessionId, {
          videoId: video.video_id,
          videoTitle: video.title,
          videoUrl: video.video_url || video.url || null,
        });
      } catch (err) {
        setSessionError(
          err.message || "Could not save the selected video."
        );
      }
    }
    setTranscript(null);
    setTranscriptError("");
    setMessages([]);

    setLoadingTranscript(true);

    try {
      const result = await learningApi.fetchTranscript(video.video_id);
      setTranscript(result);
    } catch (err) {
      setTranscriptError(
        err.message || "The transcript could not be loaded."
      );
    } finally {
      setLoadingTranscript(false);
    }
  }

  async function askTutor(event) {
    event.preventDefault();

    const cleanQuestion = question.trim();
    if (!cleanQuestion || sending) return;

    const history = messages.map(({ role, content }) => ({ role, content }));

    setMessages((previous) => [
      ...previous,
      { role: "user", content: cleanQuestion },
    ]);
    setQuestion("");
    setSending(true);

    try {
      const result = await learningApi.askTutor({
        topic,
        concepts,
        question: cleanQuestion,
        conversationHistory: history,
        videoTitle: selectedVideo?.title,
        transcript,
      });

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: result.answer },
      ]);
    } catch (err) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `I couldn't get a response: ${err.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function getBookmarkKey(resourceType, resourceId) {
  return `${resourceType}:${resourceId}`;
}

function isBookmarked(resourceType, resourceId) {
  return bookmarks.some(
    (bookmark) =>
      bookmark.resource_type === resourceType &&
      bookmark.resource_id === resourceId
  );
}

async function toggleBookmark({
  resourceType,
  resourceId,
  title,
  description = null,
  resourceUrl = null,
}) {
  const key = getBookmarkKey(resourceType, resourceId);

  if (bookmarkLoading[key]) return;

  setBookmarkLoading((previous) => ({
    ...previous,
    [key]: true,
  }));

  setBookmarkError("");

  try {
    const existing = bookmarks.find(
      (bookmark) =>
        bookmark.resource_type === resourceType &&
        bookmark.resource_id === resourceId
    );

    if (existing) {
      await learningRepository.removeBookmark(existing.id);

      setBookmarks((previous) =>
        previous.filter((bookmark) => bookmark.id !== existing.id)
      );
    } else {
      const saved = await learningRepository.addBookmark({
        resourceType,
        resourceId,
        title,
        description,
        resourceUrl,
      });

      setBookmarks((previous) => {
        const withoutDuplicate = previous.filter(
          (bookmark) =>
            !(
              bookmark.resource_type === resourceType &&
              bookmark.resource_id === resourceId
            )
        );

        return [saved, ...withoutDuplicate];
      });
    }
  } catch (err) {
    setBookmarkError(
      err.message || "Could not update your bookmark."
    );
  } finally {
    setBookmarkLoading((previous) => ({
      ...previous,
      [key]: false,
    }));
  }
}

 function startQuiz() {
  navigate(`/learning/${encodeURIComponent(topicId || concept.name)}/quiz`, {
    state: {
      topic,
      concept: concept.name,
      concepts,
      context: transcript?.full_text || "",
      sourceType: transcript?.full_text ? "transcript" : "generic",
      learningSessionId,
    },
  });
}
  function seekTo(seconds) {
    if (!selectedVideo) return;

    const separator = selectedVideo.embed_url.includes("?") ? "&" : "?";
    const embedUrl = `${selectedVideo.embed_url}${separator}start=${Math.floor(seconds)}`;

    setSelectedVideo((video) => ({ ...video, embed_url: embedUrl }));
  }

return (
  <main className="mx-auto w-full max-w-7xl space-y-9 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">

    {/* Error messages */}
    {bookmarkError && (
      <p role="alert" className="border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-ink">
        {bookmarkError}
      </p>
    )}

    {sessionError && (
      <p role="alert" className="border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-ink">
        {sessionError}
      </p>
    )}

    {/* Back navigation */}
    <Link
      to="/learning"
      state={{ topic, concepts }}
      className="inline-flex items-center gap-2 font-mono text-xs text-muted transition hover:text-sage"
    >
      <ArrowLeft size={15} />
      ALL LEARNING TOPICS
    </Link>

    {/* Topic header */}
    <header className="border-b border-line pb-8">
      <div className="mb-5 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-sage" />
        <p className="font-mono text-[10px] tracking-[0.16em] text-sage">
          LEARNING STUDIO / TOPIC
        </p>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-3xl">
          <h1 className="font-mono text-3xl leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
            {concept.name}
          </h1>

          <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
            {concept.description}
          </p>

          <p className="mt-4 font-mono text-xs text-muted">
            SUBJECT / <span className="text-ink">{topic}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            toggleBookmark({
              resourceType: "concept",
              resourceId: `${topic}:${concept.name}`,
              title: concept.name,
              description: concept.description,
            })
          }
          disabled={bookmarkLoading[`concept:${topic}:${concept.name}`]}
          className="inline-flex shrink-0 items-center gap-2 border border-line bg-white/70 px-4 py-3 text-sm text-ink transition hover:border-lavender hover:bg-lavender/10 disabled:opacity-50"
        >
          {isBookmarked("concept", `${topic}:${concept.name}`) ? (
            <BookmarkCheck size={17} className="text-lavender" />
          ) : (
            <Bookmark size={17} className="text-lavender" />
          )}
          {isBookmarked("concept", `${topic}:${concept.name}`) ? "Saved" : "Save concept"}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {sessionStatus === "completed" && (
          <span className="inline-flex items-center gap-2 border border-sage/30 bg-sage/10 px-3 py-2 font-mono text-[10px] text-sage">
            <CheckCircle2 size={15} />
            LEARNING COMPLETED
          </span>
        )}

        <button
          type="button"
          onClick={toggleSessionCompletion}
          disabled={!learningSessionId || !sessionStatus || updatingSession}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
            sessionStatus === "completed"
              ? "border border-line bg-white text-muted hover:border-sage hover:text-sage"
              : "bg-sage text-white hover:bg-[#476F59]"
          }`}
        >
          {updatingSession ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : sessionStatus === "completed" ? (
            <RotateCcw size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}

          {updatingSession
            ? "Updating..."
            : sessionStatus === "completed"
              ? "Reopen session"
              : "Mark as completed"}
        </button>
      </div>
    </header>

    {/* Video lessons */}
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-teal">
            RESOURCE / 01
          </p>
          <h2 className="mt-2 font-mono text-2xl tracking-tight text-ink">
            Video lessons
          </h2>
          <p className="mt-2 text-sm text-muted">
            Watch curated lessons to understand this concept.
          </p>
        </div>

        {selectedVideo && (
          <span className="border border-teal/25 bg-teal/10 px-3 py-2 font-mono text-[10px] text-teal">
            VIDEO SELECTED
          </span>
        )}
      </div>

      {error && (
        <p className="border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-ink">
          {error}
        </p>
      )}

      {loadingVideos ? (
        <div className="flex items-center gap-3 border border-line bg-white/60 px-5 py-10 text-sm text-muted">
          <LoaderCircle size={18} className="animate-spin text-teal" />
          Finding relevant videos...
        </div>
      ) : videos.length === 0 ? (
        <div className="border border-line bg-white/60 px-5 py-10 text-sm leading-6 text-muted">
          No videos were found for this concept. Try returning to the Learning
          Hub and selecting another concept.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">

          {/* Video player - independent height */}
          <div className="min-w-0 self-start">
            <div className="overflow-hidden border border-line bg-ink">
              {selectedVideo ? (
                <>
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      key={selectedVideo.embed_url}
                      src={selectedVideo.embed_url}
                      title={selectedVideo.title}
                      className="block h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>

                  <div className="border-t border-white/10 bg-white p-4 sm:p-5">
                    <p className="mb-2 font-mono text-[10px] tracking-wider text-teal">
                      NOW PLAYING
                    </p>
                    <h3 className="text-sm font-semibold leading-6 text-ink sm:text-base">
                      {selectedVideo.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      {selectedVideo.channel_title}
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center bg-ink px-6 text-center text-white">
                  <CirclePlay size={48} strokeWidth={1} className="text-teal" />
                  <h3 className="mt-4 font-mono text-lg">
                    Choose a video
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-white/60">
                    Select a lesson from the recommendations to start learning.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recommended videos */}
          <div className="min-w-0 space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="font-mono text-xs text-ink">
                RECOMMENDED VIDEOS
              </h3>
              <span className="font-mono text-[10px] text-muted">
                {videos.length} RESULTS
              </span>
            </div>

            <div className="space-y-2">
              {videos.map((video) => {
                const videoBookmarked = isBookmarked("video", video.video_id);
                const bookmarkKey = `video:${video.video_id}`;
                const isSelected = selectedVideo?.video_id === video.video_id;

                return (
                  <div
                    key={video.video_id}
                    className={`flex gap-2 border p-2 transition ${
                      isSelected
                        ? "border-[#526B80] bg-[#E0E7EB]"
                        : "border-line bg-[#FBF9F4] hover:border-teal/40"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectVideo(video)}
                      className="flex min-w-0 flex-1 gap-3 text-left"
                    >
                      <img
                        src={video.thumbnail_url}
                        alt=""
                        loading="lazy"
                        className="aspect-video w-24 shrink-0 bg-paper object-cover sm:w-32"
                      />

                      <span className="min-w-0 py-1">
                        <span className="line-clamp-2 block text-xs font-semibold leading-5 text-ink sm:text-sm">
                          {video.title}
                        </span>
                        <span className="mt-2 block truncate text-[11px] text-[#66685F]">
                          {video.channel_title}
                        </span>
                        {isSelected && (
                          <span className="mt-2 inline-block font-mono text-[11px] tracking-wider text-teal">
                            SELECTED
                          </span>
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-label={
                        videoBookmarked ? "Remove video bookmark" : "Bookmark video"
                      }
                      title={videoBookmarked ? "Remove bookmark" : "Save bookmark"}
                      disabled={bookmarkLoading[bookmarkKey]}
                      onClick={() =>
                        toggleBookmark({
                          resourceType: "video",
                          resourceId: video.video_id,
                          title: video.title,
                          description: video.channel_title || null,
                          resourceUrl:
                            video.video_url ||
                            video.url ||
                            `https://www.youtube.com/watch?v=${video.video_id}`,
                        })
                      }
                      className="self-start p-2 text-[#62546F] transition hover:bg-[#EAE4EE] disabled:opacity-50"
                    >
                      {videoBookmarked ? (
                        <BookmarkCheck size={17} />
                      ) : (
                        <Bookmark size={17} />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>

    {/* Transcript and AI tutor */}
    <div className="grid gap-5 lg:grid-cols-2">

      {/* Transcript */}
      <section className="flex min-w-0 min-h-[420px] flex-col border border-line bg-[#FBF9F4] p-5 sm:p-6">
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <div className="flex h-10 w-10 items-center justify-center bg-[#EFE5CA] text-[#78602F]">
            <BookOpen size={19} />
          </div>
          <div>
            <p className="font-mono text-[11px] tracking-wider text-[#78602F]">
              RESOURCE / 02
            </p>
            <h2 className="mt-1 font-mono text-xl text-ink">
              Video transcript
            </h2>
          </div>
        </div>

        {loadingTranscript ? (
          <p className="mt-5 flex items-center gap-2 text-sm text-[#66685F]">
            <LoaderCircle size={17} className="animate-spin text-[#78602F]" />
            Loading transcript...
          </p>
        ) : transcriptError ? (
          <p className="mt-5 border border-rose/25 bg-rose/10 p-3 text-sm leading-6 text-ink">
            {transcriptError}
          </p>
        ) : transcript ? (
          <>
            <p className="mt-4 font-mono text-[11px] text-[#66685F]">
              {transcript.language} ({transcript.language_code})
              {transcript.is_generated ? " · AUTO-GENERATED" : ""}
            </p>

            <div className="mt-4 max-h-96 space-y-1 overflow-y-auto pr-2">
              {transcript.segments.map((segment, index) => (
                <button
                  type="button"
                  key={`${segment.start}-${index}`}
                  onClick={() => seekTo(segment.start)}
                  className="flex w-full gap-3 p-2 text-left transition hover:bg-[#EFE5CA]"
                >
                  <span className="shrink-0 pt-0.5 font-mono text-[11px] text-[#78602F]">
                    {Math.floor(segment.start / 60)}:
                    {String(Math.floor(segment.start % 60)).padStart(2, "0")}
                  </span>
                  <span className="text-sm leading-6 text-ink/80">
                    {segment.text}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-5 text-sm leading-7 text-[#66685F]">
            Select a video to load its transcript. Some videos may not have
            an accessible transcript. You can click any transcript timestamp
            to jump to that point in the video.
          </p>
        )}
      </section>

      {/* AI Tutor */}
      <section className="flex min-w-0 min-h-[420px] flex-col border border-[#B7A8C5] bg-[#FBF9F4] p-5 sm:p-6">
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <div className="flex h-10 w-10 items-center justify-center bg-[#EAE4EE] text-[#62546F]">
            <Sparkles size={19} />
          </div>
          <div>
            <p className="font-mono text-[11px] tracking-wider text-[#62546F]">
              AI ASSISTANT / 01
            </p>
            <h2 className="mt-1 font-mono text-xl text-ink">
              Personal AI tutor
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm leading-6 text-[#66685F]">
          Ask questions about {concept.name}. When available, the selected
          video's transcript will provide additional context.
        </p>

        <div
          aria-live="polite"
          className="mt-4 max-h-[420px] min-w-0 flex-1 space-y-3 overflow-y-auto"
        >
          {messages.length === 0 && (
            <div className="border border-lavender/20 bg-[#EAE4EE] p-4 text-sm leading-6 text-ink">
              <p className="mb-2 font-mono text-[11px] tracking-wider text-[#62546F]">
                SUGGESTED QUESTION
              </p>
              Try asking: "Can you explain this concept with an example?"
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={`${index}-${message.role}`}
              className={`p-3 text-sm leading-6 ${
                message.role === "user"
                  ? "ml-6 bg-teal text-white"
                  : "mr-4 border border-lavender/20 bg-[#EAE4EE] text-ink"
              }`}
            >
              <p className="mb-1 font-mono text-[11px] uppercase tracking-wider opacity-70">
                {message.role === "user" ? "YOU" : "AI TUTOR"}
              </p>
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </div>
          ))}

          {sending && (
            <p className="flex items-center gap-2 text-sm text-[#66685F]">
              <LoaderCircle size={16} className="animate-spin text-[#62546F]" />
              Thinking...
            </p>
          )}
        </div>

        <form onSubmit={askTutor} className="mt-4 space-y-2">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question about this concept..."
            rows={3}
            className="w-full resize-y border border-line bg-paper p-3 text-sm text-ink outline-none transition placeholder:text-[#66685F] focus:border-[#62546F]"
          />

          <button
            type="submit"
            disabled={!question.trim() || sending}
            className="flex w-full items-center justify-center gap-2 bg-[#62546F] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#51445E] disabled:opacity-50"
          >
            {sending ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}
            Ask tutor
          </button>
        </form>
      </section>
    </div>

    {/* Quiz section */}
    <section className="border border-[#C6B17B] bg-[#E8E1D3] p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#C6B17B] bg-[#EFE5CA] text-[#78602F]">
            <BrainCircuit size={23} strokeWidth={1.5} />
          </div>

          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#78602F]">
              CHECK YOUR UNDERSTANDING / 03
            </p>
            <h2 className="mt-2 font-mono text-xl leading-snug text-ink">
              Ready to test what you learned?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#66685F]">
              Take a quiz about {concept.name} and review your answers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startQuiz}
          className="inline-flex shrink-0 items-center justify-center gap-2 bg-[#78602F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#654D23]"
        >
          Start quiz
          <ArrowRight size={16} />
        </button>
      </div>
    </section>

    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      <p className="font-mono text-[11px] tracking-[0.12em] text-[#66685F]">
        PREPAREWISE / LEARNING STUDIO
      </p>
      <p className="font-mono text-[11px] text-[#66685F]">
        UNDERSTAND · APPLY · IMPROVE
      </p>
    </footer>
  </main>
);

}
