import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Layout
import Layout from './layouts/Layout';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PlayOnline from './pages/PlayOnline';
import PlayAI from './pages/PlayAI';
import PlayFriend from './pages/PlayFriend';
import GameRoom from './pages/GameRoom';
import Profile from './pages/Profile';
import Leaderboard from './pages/Leaderboard';
import MatchHistory from './pages/MatchHistory';
import Settings from './pages/Settings';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';
import PuzzlePage from './pages/PuzzlePage';
import GameAnalysis from './pages/GameAnalysis';

// Protected Route Component
import ProtectedRoute from './components/ProtectedRoute';

/**
 * ProtectedLayout wraps children in both ProtectedRoute and the Layout shell.
 */
const ProtectedLayout = ({ children }) => (
  <ProtectedRoute>
    <Layout>{children}</Layout>
  </ProtectedRoute>
);

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <Routes>
            {/* ── Public Routes ── */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Play AI is publicly accessible (guests can play vs computer) */}
            <Route path="/play-ai" element={<PlayAI />} />

            {/* ── Authenticated Routes with Sidebar Layout ── */}
            <Route
              path="/dashboard"
              element={<ProtectedLayout><Dashboard /></ProtectedLayout>}
            />
            <Route
              path="/play-online"
              element={<ProtectedLayout><PlayOnline /></ProtectedLayout>}
            />
            <Route
              path="/play-friend"
              element={<ProtectedLayout><PlayFriend /></ProtectedLayout>}
            />
            <Route
              path="/game/:roomCode"
              element={<ProtectedLayout><GameRoom /></ProtectedLayout>}
            />
            <Route
              path="/profile"
              element={<ProtectedLayout><Profile /></ProtectedLayout>}
            />
            <Route
              path="/profile/:username"
              element={<ProtectedLayout><Profile /></ProtectedLayout>}
            />
            <Route
              path="/history"
              element={<ProtectedLayout><MatchHistory /></ProtectedLayout>}
            />
            <Route
              path="/match-history"
              element={<ProtectedLayout><MatchHistory /></ProtectedLayout>}
            />
            <Route
              path="/leaderboard"
              element={<ProtectedLayout><Leaderboard /></ProtectedLayout>}
            />
            <Route
              path="/settings"
              element={<ProtectedLayout><Settings /></ProtectedLayout>}
            />
            <Route
              path="/puzzle"
              element={<ProtectedLayout><PuzzlePage /></ProtectedLayout>}
            />
            <Route
              path="/analysis"
              element={<ProtectedLayout><GameAnalysis /></ProtectedLayout>}
            />

            {/* ── 404 Fallback ── */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
