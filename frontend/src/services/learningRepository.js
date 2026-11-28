
import { supabase } from "../lib/supabase";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

async function backendRequest(path, options = {}) {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (!session?.access_token) {
    throw new Error("Please sign in to continue.");
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${session.access_token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to the PrepareWise backend. Make sure Express is running."
    );
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message || `Backend request failed (${response.status}).`
    );
  }

  return result.data;
}


export const learningRepository = {
  async createSession({
  topic,
  concept = null,
  videoId = null,
  videoTitle = null,
  videoUrl = null,
}) {
  return backendRequest("/learning/sessions", {
    method: "POST",
    body: JSON.stringify({
      topic,
      concept,
      videoId,
      videoTitle,
      videoUrl,
    }),
  });
},


async updateSession(sessionId, updates) {
  return backendRequest(
    `/learning/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    }
  );
},


  async getRecentSessions(limit = 10) {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  return backendRequest(`/learning/sessions?${params}`);
},


  async deleteSession(sessionId) {
    return backendRequest(
      `/learning/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "DELETE",
      }
    );
  },

  async deleteQuizAttempt(attemptId) {
    return backendRequest(
      `/learning/quiz-attempts/${encodeURIComponent(attemptId)}`,
      {
        method: "DELETE",
      }
    );
  },

  async deleteAllProgress() {
    return backendRequest("/learning/progress", {
      method: "DELETE",
    });
  },


  async saveQuizAttempt({
  learningSessionId = null,
  topic,
  concept = null,
  questions,
  answers,
  score,
  totalQuestions,
  percentage,
}) {
  return backendRequest("/learning/quiz-attempts", {
    method: "POST",
    body: JSON.stringify({
      learningSessionId,
      topic,
      concept,
      questions,
      answers,
      score,
      totalQuestions,
      percentage,
    }),
  });
},
  async getRecentQuizAttempts(limit = 10) {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  return backendRequest(`/learning/quiz-attempts?${params}`);
},

  async addBookmark({
  resourceType,
  resourceId,
  title,
  description = null,
  resourceUrl = null,
}) {
  return backendRequest("/learning/bookmarks", {
    method: "POST",
    body: JSON.stringify({
      resourceType,
      resourceId,
      title,
      description,
      resourceUrl,
    }),
  });
},

 async getBookmarks() {
  return backendRequest("/learning/bookmarks");
},

 async removeBookmark(bookmarkId) {
  return backendRequest(
    `/learning/bookmarks/${encodeURIComponent(bookmarkId)}`,
    {
      method: "DELETE",
    }
  );
},
};
