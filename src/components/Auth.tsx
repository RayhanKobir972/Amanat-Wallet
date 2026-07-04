import React, { useState } from 'react';
import { supabase } from '../supabase';
import { Language } from '../types';
import LucideIcon from './LucideIcon';

interface AuthProps {
  lang: Language;
  setLang: (lang: Language) => void;
}

const AUTH_TRANSLATIONS = {
  bn: {
    signIn: 'লগ ইন করুন',
    signUp: 'নতুন অ্যাকাউন্ট তৈরি করুন',
    email: 'ইমেইল এড্রেস',
    password: 'পাসওয়ার্ড',
    noAccount: 'অ্যাকাউন্ট নেই? সাইন আপ করুন',
    haveAccount: 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগ ইন করুন',
    emailPlaceholder: 'আপনার ইমেইল লিখুন',
    passwordPlaceholder: 'আপনার পাসওয়ার্ড লিখুন',
    loading: 'লোড হচ্ছে...',
    successSignUp: 'অ্যাকাউন্ট তৈরি সফল হয়েছে! আপনার ইমেইল যাচাই করুন বা লগইন করুন।',
    errorInvalidEmail: 'দয়া করে একটি সঠিক ইমেইল লিখুন।',
    errorPasswordLength: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।',
    title: 'আমানত ওয়ালেট',
    subtitle: 'আপনার আর্থিক ব্যবস্থাপনার নিরাপদ বিশ্বস্ত সঙ্গী',
    forgotPasswordLink: 'পাসওয়ার্ড ভুলে গেছেন?',
    forgotPasswordTitle: 'পাসওয়ার্ড রিসেট',
    resetPasswordBtn: 'রিসেট লিংক পাঠান',
    backToSignInLink: 'লগইন পেজে ফিরে যান',
    successResetLink: 'পাসওয়ার্ড রিসেট লিংকটি আপনার ইমেইলে পাঠানো হয়েছে।',
    newPassword: 'নতুন পাসওয়ার্ড',
    newPasswordPlaceholder: 'নতুন পাসওয়ার্ড লিখুন',
    updatePasswordBtn: 'পাসওয়ার্ড আপডেট করুন',
    successPasswordUpdate: 'পাসওয়ার্ড সফলভাবে আপডেট করা হয়েছে!',
  },
  en: {
    signIn: 'Sign In',
    signUp: 'Create Account',
    email: 'Email Address',
    password: 'Password',
    noAccount: "Don't have an account? Sign Up",
    haveAccount: 'Already have an account? Sign In',
    emailPlaceholder: 'Enter your email',
    passwordPlaceholder: 'Enter your password',
    loading: 'Loading...',
    successSignUp: 'Account created successfully! Check your email or try signing in.',
    errorInvalidEmail: 'Please enter a valid email address.',
    errorPasswordLength: 'Password must be at least 6 characters long.',
    title: 'Amanat Wallet',
    subtitle: 'Your secure and smart personal financial assistant',
    forgotPasswordLink: 'Forgot Password?',
    forgotPasswordTitle: 'Reset Password',
    resetPasswordBtn: 'Send Reset Link',
    backToSignInLink: 'Back to Sign In',
    successResetLink: 'Password reset link has been sent to your email.',
    newPassword: 'New Password',
    newPasswordPlaceholder: 'Enter new password',
    updatePasswordBtn: 'Update Password',
    successPasswordUpdate: 'Password updated successfully!',
  }
};

export const Auth: React.FC<AuthProps> = ({ lang, setLang, isRecovering = false, onUpdatePassword }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const t = AUTH_TRANSLATIONS[lang];

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    setLoading(true);

    try {
      if (isRecovering) {
        if (password.length < 6) {
          setErrorMessage(t.errorPasswordLength);
          setLoading(false);
          return;
        }
        if (onUpdatePassword) {
          await onUpdatePassword(password);
          setSuccessMessage(t.successPasswordUpdate);
          setPassword('');
        }
      } else if (isForgotPassword) {
        if (!email || !email.includes('@')) {
          setErrorMessage(t.errorInvalidEmail);
          setLoading(false);
          return;
        }
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setSuccessMessage(t.successResetLink);
        setEmail('');
      } else {
        // Simple validation
        if (!email || !email.includes('@')) {
          setErrorMessage(t.errorInvalidEmail);
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setErrorMessage(t.errorPasswordLength);
          setLoading(false);
          return;
        }

        if (isSignUp) {
          const { error } = await supabase.auth.signUp({
            email,
            password,
          });
          if (error) throw error;
          setSuccessMessage(t.successSignUp);
          setEmail('');
          setPassword('');
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans antialiased text-slate-100 p-4">
      {/* Language Toggle Button in top right */}
      <div className="absolute top-4 right-4">
        <button
          onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
          className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-bold transition duration-150 cursor-pointer"
        >
          <LucideIcon name="Globe" size={14} />
          <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
        </button>
      </div>

      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 p-8 rounded-2xl shadow-2xl flex flex-col gap-6">
        {/* App Logo & Branding */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
            <LucideIcon name="Wallet" size={26} />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-white mt-2">
            {t.title}
          </h1>
          <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        <form onSubmit={handleAuth} className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-slate-100 border-b border-slate-800/60 pb-2">
            {isRecovering ? t.forgotPasswordTitle : (isForgotPassword ? t.forgotPasswordTitle : (isSignUp ? t.signUp : t.signIn))}
          </h2>

          {/* Success / Error Messages */}
          {errorMessage && (
            <div className="bg-rose-950/40 border border-rose-800/60 text-rose-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
              <LucideIcon name="AlertCircle" className="text-rose-500 shrink-0" size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-950/40 border border-emerald-800/60 text-emerald-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
              <LucideIcon name="CheckCircle2" className="text-emerald-500 shrink-0" size={16} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Email field (only when NOT in password recovery mode) */}
          {!isRecovering && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {t.email}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <LucideIcon name="Mail" size={16} />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full bg-slate-950/50 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 transition outline-none"
                />
              </div>
            </div>
          )}

          {/* Password field (only when NOT in forgot password mode) */}
          {!isForgotPassword && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {isRecovering ? t.newPassword : t.password}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <LucideIcon name="Lock" size={16} />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRecovering ? t.newPasswordPlaceholder : t.passwordPlaceholder}
                  className="w-full bg-slate-950/50 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 transition outline-none"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-2.5 rounded-xl text-sm transition shadow-lg shadow-blue-600/10 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                <span>{t.loading}</span>
              </span>
            ) : (
              <span>{isRecovering ? t.updatePasswordBtn : (isForgotPassword ? t.resetPasswordBtn : (isSignUp ? t.signUp : t.signIn))}</span>
            )}
          </button>
        </form>

        {/* Toggle Sign In / Sign Up Link */}
        <div className="flex flex-col items-center gap-2 text-center">
          {!isRecovering && !isForgotPassword && (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="text-xs text-blue-500 hover:text-blue-400 font-semibold transition cursor-pointer"
              >
                {isSignUp ? t.haveAccount : t.noAccount}
              </button>
              
              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(true);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="text-xs text-slate-400 hover:text-slate-300 font-medium transition cursor-pointer mt-1"
                >
                  {t.forgotPasswordLink}
                </button>
              )}
            </>
          )}

          {isForgotPassword && (
            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className="text-xs text-blue-500 hover:text-blue-400 font-semibold transition cursor-pointer"
            >
              {t.backToSignInLink}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
