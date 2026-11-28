
const API_BASE_URL =
  import.meta.env.VITE_AI_API_URL || "http://127.0.0.1:8000";

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to the AI service. Make sure FastAPI is running."
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;

    try {
      const data = await response.json();
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail)) {
        message = data.detail
          .map((item) => item.msg)
          .filter(Boolean)
          .join(" ");
      }
    } catch {
      // Keep the HTTP status message if the response isn't JSON.
    }

    throw new Error(message);
  }

  return response.json();
}

function post(path, body) {
  return request(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export const learningApi = {
  extractConcepts(topic) {
    // Backend expects a JSON body containing "topic".
    return post("/learning/concepts", { topic });
  },

  searchVideos(query, maxResults = 5) {
    const params = new URLSearchParams({
      query,
      max_results: String(maxResults),
    });

    return request(`/learning/youtube/search?${params}`);
  },

  fetchTranscript(videoId, languages) {
    return post("/learning/transcript", {
      video_id: videoId,
      ...(languages?.length ? { languages } : {}),
    });
  },

  fetchTranscriptSection(videoId, startTime, endTime, languages) {
    return post("/learning/transcript/section", {
      video_id: videoId,
      start_time: startTime,
      end_time: endTime,
      ...(languages?.length ? { languages } : {}),
    });
  },

  askTutor({
    topic,
    concepts = [],
    question,
    conversationHistory = [],
    videoTitle,
    transcript,
  }) {
    return post("/learning/tutor", {
      topic,
      concepts,
      question,
      conversation_history: conversationHistory,
      ...(videoTitle ? { video_title: videoTitle } : {}),
      ...(transcript ? { transcript } : {}),
    });
  },

  generateQuiz({
    topic,
    concept,
    context,
    sourceType = "generic",
    numberOfQuestions = 5,
  }) {
    return post("/learning/quiz", {
      topic,
      concept: concept || null,
      context: context || null,
      source_type: sourceType,
      number_of_questions: numberOfQuestions,
    });
  },

  evaluateQuiz(quiz, answers) {
    return post("/learning/quiz/evaluate", {
      quiz,
      answers: answers.map((selectedAnswer, questionIndex) => ({
        question_index: questionIndex,
        selected_answer: selectedAnswer ?? "",
      })),
    });
  },
};
