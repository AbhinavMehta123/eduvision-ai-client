'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Users,
  Award,
  AlertTriangle,
  ArrowLeft,
  Clock,
  CheckCircle2,
  TrendingUp,
  Activity,
  RefreshCw,
  ShieldAlert,
  MessageSquare,
  Globe,
  Unlock
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { AppLoader } from '@/components/app-loader';
import { AdminPasskeyInput } from '@/components/admin-passkey-input';

interface AdminStats {
  totalStudents: number;
  totalChatSessions: number;
  totalQuestionsAsked: number;
  totalQuizzesTaken: number;
  averageClassScore: number;
  activeLearningHours: number;
  topicBreakdown: Array<{
    topic: string;
    attempts: number;
    averagePct: number;
    lastAttemptAt?: string;
  }>;
  weakAreas: string[];
  weakAreaDetails?: Array<{ area: string; count: number }>;
  languageBreakdown?: Array<{ language: string; count: number; percentage: number }>;
  recentDiscussions?: Array<{
    id: string;
    title: string;
    subject: string;
    language: string;
    studentName: string;
    messageCount: number;
    updatedAt: string;
  }>;
  studentRoster?: Array<{
    id: string;
    name: string;
    email: string;
    gradeLevel: string;
    sessionsCount: number;
    quizzesTaken: number;
    avgScorePct: number | null;
    lastActive: string;
  }>;
  recentAttempts: Array<{
    _id?: string;
    studentName?: string;
    topic: string;
    score: number;
    totalQuestions: number;
    createdAt?: string;
  }>;
  lastUpdated?: string;
}

const LANG_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  hinglish: 'Hinglish',
  es: 'Spanish'
};

export default function TeacherDashboard() {
  const { user, isLoading: isAuthLoading, elevateToFaculty } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Faculty Passkey Gate State (for logged-in students wanting to authorize via passkey)
  const [unlockPasskey, setUnlockPasskey] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  // Authentication Guard
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push('/login');
    }
  }, [user, isAuthLoading, router]);

  const fetchTeacherStats = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await api.get('/teacher/overview');
      if (res.data?.success && res.data.stats) {
        setStats(res.data.stats);
      }
    } catch (e: any) {
      console.warn('Failed to load teacher stats:', e);
      setError(
        e.response?.data?.error ||
          'Unable to fetch live analytics from the backend. Please verify connectivity and retry.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthLoading && user && (user.role === 'teacher' || user.role === 'admin')) {
      fetchTeacherStats();
    }
  }, [user, isAuthLoading, fetchTeacherStats]);

  // Dynamic polling every 30 seconds while auto-refresh is enabled
  useEffect(() => {
    if (!autoRefresh || !user || (user.role !== 'teacher' && user.role !== 'admin')) return;
    const interval = setInterval(() => {
      fetchTeacherStats(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, user, fetchTeacherStats]);

  const handleUnlockPortal = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    if (!unlockPasskey.trim()) {
      setUnlockError('Please enter or upload your Faculty Security Passkey.');
      return;
    }
    setUnlocking(true);
    try {
      await elevateToFaculty(unlockPasskey.trim());
    } catch (err: any) {
      setUnlockError(
        err.response?.data?.error || 'Passkey verification failed. Access remains restricted.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  const formatTime = (iso?: string) => {
    if (!iso) return 'Just now';
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Recently';
    }
  };

  // Loading state
  if (isAuthLoading) {
    return (
      <AppLoader
        title="Faculty & Admin Portal"
        subtitle="EduVision AI Institutional Dashboard"
        statusMessage="Validating faculty credentials..."
      />
    );
  }

  if (!user) return null;

  // Strict Student Gate with Direct Multi-Method Passkey Unlock
  if (user.role !== 'teacher' && user.role !== 'admin') {
    return (
      <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#f7f7f8] flex flex-col items-center justify-center p-4 py-8">
        <div className="w-full max-w-md bg-white border border-neutral-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5 animate-in fade-in">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-neutral-900">Faculty Portal Access Restricted</h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Signed in as <strong>{user.name}</strong> (Student). Authorize below with a valid Faculty Passkey or return to Student Chat.
            </p>
          </div>

          {unlockError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {unlockError}
            </div>
          )}

          <form onSubmit={handleUnlockPortal} className="space-y-3">
            <AdminPasskeyInput
              value={unlockPasskey}
              onChange={setUnlockPasskey}
              compact
            />
            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>{unlocking ? 'Verifying Passkey...' : 'Verify & Unlock Faculty Portal'}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-neutral-200 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2 text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Student Chat</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#f7f7f8] text-neutral-900 flex flex-col">
      {/* Sticky Responsive Top Navbar */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-neutral-200 px-3 sm:px-6 flex items-center justify-between bg-white/95 backdrop-blur-sm shadow-xs shrink-0">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-neutral-100 transition-colors font-semibold border border-neutral-200 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Chat</span>
          </Link>
          <div className="h-4 w-px bg-neutral-300 hidden sm:block" />
          <div className="min-w-0">
            <h1 className="text-xs sm:text-base font-extrabold text-neutral-900 flex items-center gap-2 truncate">
              <span className="truncate">Admin &amp; Teacher Analytics</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200 font-bold hidden md:inline-flex items-center gap-1 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Data
              </span>
            </h1>
            {stats?.lastUpdated && (
              <p className="text-[10px] text-neutral-400 hidden sm:block truncate">
                Synced: {formatTime(stats.lastUpdated)}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
              autoRefresh
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-neutral-100 border-neutral-200 text-neutral-500'
            }`}
            title="Toggle 30s live auto-refresh"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${autoRefresh ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`} />
            <span>Auto-Sync</span>
          </button>

          <button
            onClick={() => fetchTeacherStats()}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-xl text-xs text-neutral-700 hover:text-neutral-900 transition-colors font-semibold shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 md:p-8 space-y-5 sm:space-y-6">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-800 font-medium">
            <span>{error}</span>
            <button
              onClick={() => fetchTeacherStats()}
              className="px-3 py-1.5 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700 transition-colors"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Dynamic Metric Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-neutral-500 font-medium mb-1 truncate">Registered Students</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-neutral-900">
                {loading && !stats ? '—' : stats?.totalStudents ?? 0}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1 truncate">
                <TrendingUp className="w-3 h-3 shrink-0" />
                <span className="truncate">{stats?.totalChatSessions ?? 0} sessions</span>
              </p>
            </div>
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <Users className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-neutral-500 font-medium mb-1 truncate">Quizzes Completed</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-neutral-900">
                {loading && !stats ? '—' : stats?.totalQuizzesTaken ?? 0}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1 truncate">
                <Activity className="w-3 h-3 shrink-0" />
                <span className="truncate">{stats?.totalQuestionsAsked ?? 0} AI queries</span>
              </p>
            </div>
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
              <Award className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-neutral-500 font-medium mb-1 truncate">Class Mastery</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-neutral-900">
                {loading && !stats ? '—' : `${stats?.averageClassScore ?? 0}%`}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-indigo-600 font-medium mt-1 truncate">
                From live quiz scores
              </p>
            </div>
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
              <BarChart3 className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-neutral-500 font-medium mb-1 truncate">Study Time</p>
              <h3 className="text-lg sm:text-2xl font-extrabold text-neutral-900">
                {loading && !stats ? '—' : `${stats?.activeLearningHours ?? 0} hrs`}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-neutral-500 mt-1 truncate">
                Tracked usage
              </p>
            </div>
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
              <Clock className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          </div>
        </div>

        {/* 2-Column Section: Topic Mastery & AI Concept Diagnostic */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Topic Performance Progress */}
          <div className="p-4 sm:p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs">
            <h3 className="text-sm sm:text-base font-extrabold text-neutral-900 mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Curriculum Topic Mastery</span>
            </h3>
            {stats?.topicBreakdown && stats.topicBreakdown.length > 0 ? (
              <div className="space-y-4">
                {stats.topicBreakdown.map((item, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="font-bold text-neutral-800 truncate">{item.topic}</span>
                      <span className="text-neutral-500 shrink-0">
                        {item.attempts} {item.attempts === 1 ? 'attempt' : 'attempts'} &bull;{' '}
                        <span className="text-emerald-700 font-bold">{item.averagePct}%</span>
                      </span>
                    </div>
                    <div className="w-full bg-neutral-100 h-2.5 rounded-full overflow-hidden border border-neutral-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.averagePct >= 80
                            ? 'bg-emerald-600'
                            : item.averagePct >= 65
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${item.averagePct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-neutral-50 border border-dashed border-neutral-200 text-center text-xs text-neutral-500">
                No quiz attempts recorded yet. Topic mastery bars will populate dynamically as students complete quizzes.
              </div>
            )}
          </div>

          {/* AI Weak Area Diagnostic */}
          <div className="p-4 sm:p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-neutral-900 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>AI Concept Diagnostic</span>
              </h3>
              <p className="text-xs text-neutral-500 mb-4">
                Extracted dynamically from incorrect answers during student practice quizzes:
              </p>
              <div className="space-y-2.5">
                {stats?.weakAreaDetails && stats.weakAreaDetails.length > 0 ? (
                  stats.weakAreaDetails.map((item, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2 font-medium"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <span className="break-words">{item.area}</span>
                      </div>
                      <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                        {item.count}x
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                    {stats?.totalQuizzesTaken
                      ? 'No critical concept bottlenecks detected across recent quiz attempts!'
                      : 'Waiting for student quiz submissions to analyze concept gaps.'}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-neutral-200 flex items-center justify-between gap-2">
              <span className="text-xs text-neutral-500">Language Distribution:</span>
              <div className="flex flex-wrap gap-1.5 justify-end">
                {stats?.languageBreakdown && stats.languageBreakdown.length > 0 ? (
                  stats.languageBreakdown.map((l) => (
                    <span
                      key={l.language}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg"
                    >
                      <Globe className="w-3 h-3" />
                      {LANG_LABELS[l.language] || l.language.toUpperCase()} ({l.percentage}%)
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-neutral-400">No queries logged yet</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Live Recent Chat Discussions & Student Roster */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Recent Student AI Discussions */}
          <div className="p-4 sm:p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs">
            <h3 className="text-sm sm:text-base font-extrabold text-neutral-900 mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Recent Learning Sessions</span>
            </h3>
            {stats?.recentDiscussions && stats.recentDiscussions.length > 0 ? (
              <div className="space-y-2.5">
                {stats.recentDiscussions.map((disc) => (
                  <div
                    key={disc.id}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-900 truncate">{disc.title}</p>
                      <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                        {disc.studentName} &bull; {disc.messageCount} msgs &bull;{' '}
                        {LANG_LABELS[disc.language] || disc.language.toUpperCase()}
                      </p>
                    </div>
                    <span className="text-[10px] font-medium text-neutral-400 shrink-0">
                      {formatTime(disc.updatedAt)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-neutral-50 border border-dashed border-neutral-200 text-center text-xs text-neutral-500">
                No active learning sessions yet.
              </div>
            )}
          </div>

          {/* Live Enrolled Student Roster */}
          <div className="p-4 sm:p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs">
            <h3 className="text-sm sm:text-base font-extrabold text-neutral-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600 shrink-0" />
              <span>Registered Student Roster</span>
            </h3>
            {stats?.studentRoster && stats.studentRoster.length > 0 ? (
              <div className="space-y-2.5 max-h-80 overflow-y-auto overscroll-y-contain pr-1">
                {stats.studentRoster.map((student) => (
                  <div
                    key={student.id}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-900 truncate">{student.name}</p>
                      <p className="text-[11px] text-neutral-500 truncate">{student.email}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-neutral-700">
                        {student.sessionsCount} chats &bull; {student.quizzesTaken} quizzes
                      </span>
                      <p className="text-[10px] text-neutral-400 mt-0.5">
                        {student.avgScorePct !== null ? `Avg ${student.avgScorePct}%` : 'No quiz yet'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-neutral-50 border border-dashed border-neutral-200 text-center text-xs text-neutral-500">
                No student accounts registered yet.
              </div>
            )}
          </div>
        </div>

        {/* Recent Student Quiz Activity */}
        <div className="p-4 sm:p-6 rounded-2xl bg-white border border-neutral-200 shadow-xs">
          <h3 className="text-sm sm:text-base font-extrabold text-neutral-900 mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Recent Student Practice Attempts</span>
          </h3>

          {stats?.recentAttempts && stats.recentAttempts.length > 0 ? (
            <>
              {/* Mobile Card List (Zero horizontal table scroll on mobile!) */}
              <div className="space-y-2.5 md:hidden">
                {stats.recentAttempts.map((a, i) => {
                  const totalQ = a.totalQuestions || 4;
                  const pct = Math.round(((a.score || 0) / totalQ) * 100);
                  const isPass = pct >= 60;
                  return (
                    <div
                      key={a._id || i}
                      className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-900 truncate">
                          {a.studentName || 'Student'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 ${
                            isPass
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              : 'bg-rose-50 text-rose-800 border border-rose-300'
                          }`}
                        >
                          {a.score}/{totalQ} ({pct}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                        <span className="truncate font-medium text-neutral-700">{a.topic}</span>
                        <span className="shrink-0">{formatTime(a.createdAt)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-600 uppercase tracking-wider text-[10px] border-b border-neutral-200 font-bold">
                    <tr>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Topic Practiced</th>
                      <th className="py-3 px-4">Score</th>
                      <th className="py-3 px-4">Performance</th>
                      <th className="py-3 px-4">Recorded</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {stats.recentAttempts.map((a, i) => {
                      const totalQ = a.totalQuestions || 4;
                      const pct = Math.round(((a.score || 0) / totalQ) * 100);
                      const isPass = pct >= 60;
                      return (
                        <tr key={a._id || i} className="hover:bg-neutral-50 transition-colors">
                          <td className="py-3 px-4 font-bold text-neutral-900">
                            {a.studentName || 'Student'}
                          </td>
                          <td className="py-3 px-4 text-neutral-700">{a.topic}</td>
                          <td className="py-3 px-4 font-semibold text-neutral-800">
                            {a.score} / {totalQ}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                                isPass
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                                  : 'bg-rose-50 text-rose-800 border border-rose-300'
                              }`}
                            >
                              {pct}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-neutral-500">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{formatTime(a.createdAt)}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-6 rounded-xl bg-neutral-50 border border-dashed border-neutral-200 text-center text-xs text-neutral-500">
              No student quiz attempts recorded yet. Completed quizzes appear here in real time.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
