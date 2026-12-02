'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, User, Lock, Mail, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { EduVisionLogo } from '@/components/eduvision-logo';
import { AdminPasskeyInput } from '@/components/admin-passkey-input';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [adminPasskey, setAdminPasskey] = useState('');
  const [isPasskeyValid, setIsPasskeyValid] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  // Support optional institutional invite URL parameters (?role=teacher&passkey=...)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get('role');
      const urlKey = params.get('passkey') || params.get('token');
      if (urlRole === 'teacher' || urlRole === 'admin') {
        setRole('teacher');
      }
      if (urlKey) {
        setRole('teacher');
        setAdminPasskey(urlKey);
      }
    }
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (role === 'teacher' && !adminPasskey.trim()) {
      setError('Admin/Faculty Security Passkey is required to register as a Teacher.');
      return;
    }

    if (role === 'teacher' && isPasskeyValid === false) {
      setError('The entered Faculty Passkey is invalid. Please check and try again.');
      return;
    }

    setLoading(true);
    try {
      const user = await register(
        name,
        email,
        password,
        role,
        role === 'teacher' ? adminPasskey.trim() : undefined
      );

      if (user.role === 'teacher' || user.role === 'admin') {
        router.push('/teacher');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          'Registration failed. Please verify your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#f7f7f8] flex flex-col justify-center items-center p-3 sm:p-4 py-6">
      <div className="w-full max-w-md bg-white border border-neutral-200 rounded-3xl p-5 sm:p-6 md:p-8 shadow-xl animate-in fade-in duration-300">
        <div className="flex flex-col items-center text-center mb-5 sm:mb-6">
          <EduVisionLogo size={52} className="mb-3" />
          <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight">Create Account</h2>
          <p className="text-xs text-neutral-500 mt-1">Join EduVision AI Multilingual Visual Platform</p>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter full name"
                className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-300 rounded-xl text-base sm:text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
              />
            </div>
          </div>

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
                placeholder="Minimum 6 characters"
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

          {/* Account Role Selector */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">Account Role</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                  role === 'student'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                    : 'bg-neutral-50 border-neutral-300 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                  role === 'teacher'
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-800 shadow-xs'
                    : 'bg-neutral-50 border-neutral-300 text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                Teacher / Admin
              </button>
            </div>
          </div>

          {/* Multi-method Admin/Teacher Security Passkey Component */}
          {role === 'teacher' && (
            <AdminPasskeyInput
              value={adminPasskey}
              onChange={setAdminPasskey}
              onVerifiedChange={setIsPasskeyValid}
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-colors shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2 mt-2"
          >
            <span>{loading ? 'Creating Account...' : 'Register'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-neutral-500 mt-5 sm:mt-6 font-medium">
          Already have an account?{' '}
          <Link href="/login" className="text-emerald-700 hover:underline font-bold">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
