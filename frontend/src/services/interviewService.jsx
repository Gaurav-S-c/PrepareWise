
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

async function request(endpoint, { token, ...options } = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
      data?.error ||
      data?.message ||
      "Something went wrong."
    );
  }

  return data;
}

function createRecordingForm(recording) {
  const formData = new FormData();

  const webmRecording = new Blob([recording], {
    type: "video/webm",
  });

  formData.append("recording", webmRecording, "answer.webm");

  return formData;
}

export const interviewService = {
  // Create a new interview session.
  async createSession(payload, token) {
    return request("/interview/sessions", {
      method: "POST",
      token,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  // Generate and save interview questions.
  async startSession(sessionId, token) {
    return request(`/interview/sessions/${sessionId}/start`, {
      method: "POST",
      token,
    });
  },

  // Fetch existing interview sessions.
  async getSessions(token, limit = 10) {
    return request(`/interview/sessions?limit=${limit}`, {
      method: "GET",
      token,
    });
  },

    // Fetch the completed interview results and individual evaluations.
  async getInterviewResults(sessionId, token) {
    return request(`/interview/sessions/${sessionId}/results`, {
      method: "GET",
      token,
    });
  },


  // Check background answer evaluation status.
  async getProcessingStatus(sessionId, token) {
    return request(
      `/interview/sessions/${sessionId}/processing-status`,
      {
        method: "GET",
        token,
      }
    );
  },


  // Submit an answer for background evaluation.
  async submitAnswer({ sessionId, questionId, recording, token }) {
    const formData = createRecordingForm(recording);

    return request(
      `/interview/sessions/${sessionId}/questions/${questionId}/submit`,
      {
        method: "POST",
        token,
        body: formData,
      }
    );
  },

  // Original synchronous evaluation endpoint (kept as fallback).
  async evaluateAnswer({ sessionId, questionId, recording, token }) {
    const formData = createRecordingForm(recording);

    return request(
      `/interview/sessions/${sessionId}/questions/${questionId}/evaluate`,
      {
        method: "POST",
        token,
        body: formData,
      }
    );
  },

    async deleteInterview(sessionId, token) {
    return request(`/interview/sessions/${sessionId}`, {
      method: "DELETE",
      token,
    });
  },

  async deleteAllInterviews(token) {
    return request("/interview/sessions", {
      method: "DELETE",
      token,
    });
  },
};
