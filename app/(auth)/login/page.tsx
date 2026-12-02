'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, Mail, Eye, EyeOff, BookOpen, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { EduVisionLogo } from '@/components/eduvision-logo';
import { AdminPasskeyInput } from '@/components/admin-passkey-input';

export default function LoginPage() {
  const [portalTab, setPortalTab] = useState<'student' | 'faculty'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminPasskey, setAdminPasskey] = useState('');
  const [isPasskeyValid, setIsPasskeyValid] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, elevateToFaculty } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (portalTab === 'faculty' && adminPasskey.trim() && isPasskeyValid === false) {
      setError('Invalid Faculty Security Passkey. Please verify your passkey.');
      return;
    }

    setLoading(true);
    try {
      let user = await login(email, password);

      // If logging into Faculty portal with a valid passkey, verify/elevate role
      if (portalTab === 'faculty' && user.role === 'student') {
        if (!adminPasskey.trim()) {
          setError('This account is registered as a Student. Enter a valid Faculty Passkey below to unlock Admin/Teacher access.');
          setLoading(false);
          return;
        }
        user = await elevateToFaculty(adminPasskey.trim());
      }

      if (user.role === 'teacher' || user.role === 'admin' || portalTab === 'faculty') {
        router.push(user.role === 'teacher' || user.role === 'admin' ? '/teacher' : '/');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (role: 'student' | 'teacher') => {
    setError('');
    if (role === 'student') {
      setPortalTab('student');
      setEmail('abhinav.bca@eduvision.edu');
      setPassword('password123');
      setAdminPasskey('');
    } else {
      setPortalTab('faculty');
      setEmail('prof.teacher@eduvision.edu');
      setPassword('teacher123');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#f7f7f8] flex flex-col justify-center items-center p-3 sm:p-4 py-6">
      <div className="w-full max-w-md bg-white border border-neutral-200 rounded-3xl p-5 sm:p-6 md:p-8 shadow-xl animate-in fade-in duration-300">
        <div className="flex flex-col items-center text-center mb-5 sm:mb-6">
          <EduVisionLogo size={52} className="mb-3" />
          <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">Welcome Back</h2>
          <p className="text-xs text-neutral-500 mt-1">Sign in to your EduVision AI account</p>
        </div>

        {/* Portal Mode Switcher: Student vs Teacher/Admin */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-neutral-100 border border-neutral-200 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => {
              setPortalTab('student');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              portalTab === 'student'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Student Portal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPortalTab('faculty');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              portalTab === 'faculty'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Faculty / Admin</span>
          </button>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-base sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-base sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Optional Multi-Method Faculty Passkey Entry in Faculty Tab */}
          {portalTab === 'faculty' && (
            <AdminPasskeyInput
              value={adminPasskey}
              onChange={setAdminPasskey}
              onVerifiedChange={setIsPasskeyValid}
              compact
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 mt-2 ${
              portalTab === 'faculty'
                ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-700/20'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-700/20'
            }`}
          >
            <span>
              {loading
                ? 'Signing in...'
                : portalTab === 'faculty'
                ? 'Sign In to Faculty Portal'
                : 'Sign In'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Quick Fill Buttons */}
        <div className="mt-5 sm:mt-6 pt-5 border-t border-neutral-200">
          <p className="text-[11px] font-bold text-neutral-500 text-center mb-2.5">
            Quick Demo Accounts:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('student')}
              className="py-2 px-3 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-xl text-xs text-emerald-700 font-bold transition-colors"
            >
              Demo Student
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('teacher')}
              className="py-2 px-3 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-xl text-xs text-indigo-700 font-bold transition-colors"
            >
              Demo Teacher
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-neutral-500 mt-5 sm:mt-6 font-medium">
          Don't have an account?{' '}
          <Link href="/register" className="text-emerald-700 hover:underline font-bold">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
