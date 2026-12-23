import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Power,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { ASSETS } from '../data/initialData';
import type { SystemSettings, UserAccount } from '../types/osa';

export type MaintenanceReason = 'maintenance' | 'offline' | 'error';

interface SystemMaintenanceViewProps {
  reason: MaintenanceReason;
  settings?: SystemSettings;
  errorDetail?: string | null;
  currentUser?: UserAccount | null;
  onRetry?: () => Promise<void> | void;
  onAdminLogin?: (identifier: string, password: string) => Promise<UserAccount>;
  onLogout?: () => Promise<void>;
}

export function SystemMaintenanceView({
  reason,
  settings,
  errorDetail,
  currentUser,
  onRetry,
  onAdminLogin,
  onLogout,
}: SystemMaintenanceViewProps) {
  const [retrying, setRetrying] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Automatic retry countdown when backend is temporarily unreachable
  useEffect(() => {
    if (reason !== 'offline' || !onRetry) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void onRetry();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [reason, onRetry]);

  const handleRetry = async () => {
    setRetrying(true);
    setStatusFeedback(null);
    try {
      if (onRetry) {
        await onRetry();
      } else {
        window.location.reload();
      }
      if (reason === 'maintenance') {
        setStatusFeedback('Checked live server status — maintenance mode is still active.');
      }
      setCountdown(15);
    } finally {
      setRetrying(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdminLogin) return;
    setLoginError(null);
    setLoginBusy(true);
    try {
      const user = await onAdminLogin(identifier.trim(), password);
      if (user.role !== 'admin') {
        if (onLogout) await onLogout();
        setLoginError(
          'Only OSA Administrator accounts can access the portal while System Maintenance / Shutdown Mode is active.',
        );
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Administrator sign-in failed.');
    } finally {
      setLoginBusy(false);
    }
  };

  const title =
    reason === 'maintenance'
      ? settings?.maintenanceTitle?.trim() || 'Scheduled System Maintenance'
      : reason === 'offline'
        ? 'Service Temporarily Unavailable'
        : 'System Recovery Mode';

  const message =
    reason === 'maintenance'
      ? settings?.maintenanceMessage?.trim() ||
        'WVSU-CAF OSA CONNECT is temporarily offline while our administrators perform scheduled system maintenance and updates. Normal student and faculty portal services will resume shortly.'
      : reason === 'offline'
        ? 'The WVSU-CAF OSA CONNECT server is currently restarting or undergoing emergency maintenance. Your records remain safely preserved — please wait a moment while connectivity is restored.'
        : 'An unexpected application error occurred and the system safely paused this view to protect your session. Please reload the portal or contact the Office of Student Affairs if the issue persists.';

  const badgeLabel =
    reason === 'maintenance'
      ? 'System Maintenance / Shutdown'
      : reason === 'offline'
        ? 'Server Offline / Reconnecting'
        : 'Unexpected Error Recovery';

  const contactLine =
    settings?.maintenanceContact?.trim() ||
    'cafosa@wvsu.edu.ph • Office of Student Affairs, WVSU-CAF INAS Building';

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col justify-between">
      {/* Top Institutional Strip */}
      <header className="bg-[#0B2E21] text-white border-b border-[#164A36]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={ASSETS.officialSeal}
              srcSet={ASSETS.officialSealSrcSet}
              alt="WVSU-CAF Official Seal"
              className="w-11 h-11 rounded-full object-contain bg-white p-0.5 ring-2 ring-[#E8B93C]/75 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-[15px] font-bold tracking-tight text-white truncate">
                WVSU-CAF OSA CONNECT
              </div>
              <div className="text-[11.5px] text-[#9CC0B0] truncate">
                West Visayas State University • College of Agriculture &amp; Forestry
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-200 text-[11px] font-semibold shrink-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>{reason === 'maintenance' ? 'Maintenance Active' : 'Status Alert'}</span>
          </span>
        </div>
      </header>

      {/* Main Maintenance Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {/* Campus Photo Accent Banner */}
          <div className="relative h-36 sm:h-44 bg-[#0B2E21] overflow-hidden">
            <img
              src={ASSETS.heroCampusBanner}
              alt="WVSU-CAF INAS Building"
              className="w-full h-full object-cover object-center opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B2E21] via-[#0B2E21]/55 to-[#0B2E21]/30" />
            <div className="absolute inset-0 p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/20 border border-rose-300/40 text-rose-100 text-[11px] font-mono uppercase tracking-wider font-semibold">
                  {reason === 'maintenance' ? (
                    <Power className="w-3.5 h-3.5 text-amber-300" />
                  ) : reason === 'offline' ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>{badgeLabel}</span>
                </span>
                {settings?.currentAcademicYear && (
                  <span className="hidden sm:inline-block font-mono text-[11px] text-white/80 bg-white/10 px-2.5 py-1 rounded">
                    {settings.currentAcademicYear} • {settings.currentSemester}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-lg bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5 text-[#E8B93C]" />
                </div>
                <h1 className="font-display text-[22px] sm:text-[26px] font-bold text-white leading-tight">
                  {title}
                </h1>
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-6 sm:p-7 flex flex-col gap-5">
            <p className="text-[14.5px] leading-relaxed text-slate-700">{message}</p>

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#0B2E21] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {reason === 'offline' ? 'Automatic Reconnect' : 'Expected Restoration'}
                  </div>
                  <div className="text-[13px] font-semibold text-slate-900 mt-0.5">
                    {reason === 'offline'
                      ? `Retrying in ${countdown} seconds…`
                      : settings?.maintenanceExpectedEnd?.trim() ||
                        'As soon as maintenance completes'}
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#0B2E21] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Urgent OSA Assistance
                  </div>
                  <div className="text-[12.5px] font-medium text-slate-800 mt-0.5 break-words">
                    {contactLine}
                  </div>
                </div>
              </div>
            </div>

            {errorDetail && (
              <div className="rounded-md bg-slate-900 text-slate-200 px-3.5 py-2.5 font-mono text-[11.5px] break-words">
                <span className="text-amber-300">Diagnostic Ref:</span> {errorDetail}
              </div>
            )}

            {statusFeedback && (
              <div className="rounded-md bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-2 text-[12.5px]">
                {statusFeedback}
              </div>
            )}

            {currentUser && currentUser.role !== 'admin' && reason === 'maintenance' && (
              <div className="rounded-md bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[12.5px] text-slate-600 flex items-center justify-between gap-3">
                <span>
                  Signed in as <strong className="text-slate-900">{currentUser.fullName}</strong> ({currentUser.role}). Access will resume automatically once maintenance ends.
                </span>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => void onLogout()}
                    className="shrink-0 text-[12px] font-semibold text-rose-700 hover:underline cursor-pointer"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            )}

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold px-4 py-2.5 rounded-md transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 text-[#E8B93C] ${retrying ? 'animate-spin' : ''}`} />
                <span>
                  {retrying
                    ? 'Checking Status…'
                    : reason === 'error'
                      ? 'Reload System'
                      : 'Check System Status'}
                </span>
              </button>

              {reason === 'maintenance' && onAdminLogin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminLogin((v) => !v);
                    setLoginError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 hover:text-[#0B2E21] px-3 py-2 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{showAdminLogin ? 'Hide Administrator Sign In' : 'OSA Administrator Sign In'}</span>
                </button>
              )}
            </div>

            {/* Discreet Inline OSA Administrator Bypass Form */}
            {reason === 'maintenance' && showAdminLogin && onAdminLogin && (
              <form
                onSubmit={handleAdminSubmit}
                className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex flex-col gap-3"
              >
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#0B2E21]">
                  <Lock className="w-3.5 h-3.5 text-[#9A6B06]" />
                  <span>Administrator Maintenance Override</span>
                </div>
                <p className="text-[12px] text-slate-500">
                  Authorized OSA Administrators can sign in here to inspect settings, perform fixes, and restore normal system operations.
                </p>

                {loginError && (
                  <div className="rounded bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 text-[12px]">
                    {loginError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Admin Email or Employee ID"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900"
                  />
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Administrator Password"
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 pr-9 text-[13px] text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loginBusy}
                    className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[12.5px] font-semibold px-4 py-2 rounded-md cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#E8B93C]" />
                    <span>{loginBusy ? 'Verifying Admin…' : 'Sign In as Administrator'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-3.5 px-4 text-center text-[11.5px] text-slate-500">
        WVSU-CAF Office of Student Affairs • Barangay Jayobo, Lambunao, Iloilo • RA 10173 Data Privacy Compliant
      </footer>
    </div>
  );
}
