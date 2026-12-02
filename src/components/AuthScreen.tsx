import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, Droplets, Eye, EyeOff, Loader2, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { ensureUserProfile } from '../services/waterService';
import { BLUEPRINT_LIMITS, USER_ROLES, UserRole } from '../types/water';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && !displayName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        const safeName = displayName.trim().slice(0, BLUEPRINT_LIMITS.maxDisplayNameLength);
        await updateProfile(cred.user, { displayName: safeName });
        await ensureUserProfile({
          uid: cred.user.uid,
          displayName: safeName,
          email: trimmedEmail,
          role,
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Optional verification
        }
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        await ensureUserProfile({
          uid: cred.user.uid,
          displayName: cred.user.displayName || trimmedEmail.split('@')[0],
          email: cred.user.email || trimmedEmail,
        });
      }
      onSuccess();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). Use Google Sign-In below or continue freely without signing in.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg('Incorrect email or password.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Account already exists. Switch to Sign In.');
      } else if (code === 'auth/user-not-found') {
        setErrorMsg('No account found with this email. Switch to Sign Up.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'This hosting domain is not yet added to Firebase Authorized Domains. Close this modal to continue using AquaGuard 100% free in Local Browser Mode, or add this domain in Firebase Console → Authentication → Settings.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserProfile({
        uid: cred.user.uid,
        displayName: cred.user.displayName || 'AquaGuard User',
        email: cred.user.email || 'google-user@aquaguard.app',
      });
      onSuccess();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setInfoMsg('Google sign-in popup was closed.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'This hosting domain is not yet added to Firebase Authorized Domains. Close this dialog to use AquaGuard 100% free in Local Browser Mode, or add your domain in Firebase Console → Authentication → Settings.'
        );
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg(
          'Network unavailable for Cloud Sign-In. Close this dialog to continue working offline in Local Browser Mode.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A2540]/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Optional Cloud Sync Sign In"
    >
      <div className="max-w-md w-full bg-white border border-[#DCE8F5] rounded-3xl p-6 shadow-xl relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 min-w-[40px] min-h-[40px] rounded-xl hover:bg-[#F4F8FC] flex items-center justify-center text-slate-500 hover:text-[#0A2540] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-[#0A2540] flex items-center justify-center">
            <Droplets className="w-4 h-4 text-sky-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0A2540]">Optional Cloud Sync</h2>
            <p className="text-xs text-slate-500">Save water records to Firebase Firestore</p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F8FC] border border-[#DCE8F5] rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#0A2540] shadow-sm'
                : 'text-slate-600 hover:text-[#0A2540]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
            className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-[#0A2540] shadow-sm'
                : 'text-slate-600 hover:text-[#0A2540]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="mb-3 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.maxDisplayNameLength}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] text-sm capitalize"
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              maxLength={BLUEPRINT_LIMITS.maxEmailLength}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full min-h-[42px] pl-3 pr-10 rounded-xl border border-[#CBDCEB] text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-500 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E2EDF8]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-2.5 text-slate-400">or</span>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="w-full min-h-[44px] px-4 rounded-xl border border-[#CBDCEB] bg-white hover:bg-[#F4F8FC] text-sm font-semibold text-[#0A2540] flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
          <span>Continue with Google</span>
        </button>
      </div>
    </div>
  );
}
