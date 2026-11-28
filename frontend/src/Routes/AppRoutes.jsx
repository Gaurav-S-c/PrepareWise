
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

import AppLayout from "../components/AppLayout";
import Dashboard from "../pages/DashBoard";
import Onboarding from "../pages/OnBoarding";

import LearningHub from "../pages/Learning/LearningHub";
import Quiz from "../pages/Learning/Quiz";
import QuizResults from "../pages/Learning/QuizResults";
import TopicLearning from "../pages/Learning/TopicLearning";
import SavedBookmarks from "../pages/Learning/savedBookmarks";
import LearningProgress from "../pages/Learning/LearningProgress";

import InterviewSetup from "../pages/interview/InterviewSetup";
import LiveInterview from "../pages/interview/LiveInterview";
import InterviewResults from "../pages/interview/InterviewResults";
import InterviewHistory from "../pages/interview/InterviewHistory";

import Settings from "../pages/settings/Settings";

import Login from "../pages/Auth/Login";
import Signup from "../pages/Auth/SignUp";
import ForgotPassword from "../pages/Auth/ForgotPassword";

import ProtectedRoute from "./ProtectedRoutes";

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper text-ink">
      <p className="font-mono text-6xl">404</p>
      <p className="mt-3 text-sm text-ink/60">
        We couldn't find that page.
      </p>
      <Link
        to="/"
        className="mt-6 font-mono text-xs text-sage hover:text-teal"
      >
        Return to PrepareWise
      </Link>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Onboarding />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Protected application routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Learning */}
            <Route path="/learning" element={<LearningHub />} />
            <Route path="/learning/:topicId" element={<TopicLearning />} />
            <Route path="/learning/:topicId/quiz" element={<Quiz />} />
            <Route
              path="/learning/:topicId/quiz/results"
              element={<QuizResults />}
            />

            {/* Interviews */}
            <Route path="/interview" element={<InterviewSetup />} />
            <Route path="/interview/:sessionId" element={<LiveInterview />} />
            <Route
              path="/interview/:sessionId/results"
              element={<InterviewResults />}
            />

            {/* Progress and account */}
            <Route path="/progress/learning" element={<LearningProgress />} />
            <Route path="/progress/interviews" element={<InterviewHistory />} />
            <Route path="/bookmarks" element={<SavedBookmarks />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
