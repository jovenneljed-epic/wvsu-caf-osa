import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { ASSETS } from '../data/initialData';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const { navigateTo, login, selfRegister, settings, backend, currentUser } = useOsa();

  const [mode, setMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields (only active when Admin enables self-registration)
  const [regRole, setRegRole] = useState<'student' | 'faculty'>('student');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regIdNumber, setRegIdNumber] = useState('');
  const [regProgram, setRegProgram] = useState('BS Agriculture');
  const [regYear, setRegYear] = useState('1st Year');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const routeAfterLogin = (role: 'student' | 'faculty' | 'admin') => {
    if (role === 'admin') navigateTo('admin-dashboard');
    else if (role === 'faculty') navigateTo('faculty-portal');
    else navigateTo('student-portal');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      routeAfterLogin(user.role);
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed. Verify your credentials and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const result = await selfRegister({
        email: regEmail,
        password: regPassword,
        fullName: regFullName,
        role: regRole,
        idNumber: regIdNumber,
        programOrDepartment: regProgram,
        yearLevel: regRole === 'student' ? regYear : undefined,
      });
      if (result.requiresApproval) {
        setNotice(
          `Account created for ${result.user.fullName} (${result.user.email}). Your account is awaiting OSA Administrator approval.`,
        );
        setMode('login');
        setIdentifier(result.user.email);
        setPassword('');
      } else {
        routeAfterLogin(result.user.role);
      }
    } catch (err: any) {
      setError(err?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (id: string, pwd: string) => {
    setMode('login');
    setIdentifier(id);
    setPassword(pwd);
    setError(null);
  };

  if (currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="text-[20px] font-bold text-slate-900">Active Authenticated Session</h1>
          <p className="text-[13.5px] text-slate-600">
            Signed in as <strong className="text-slate-900">{currentUser.fullName}</strong>{' '}
            <span className="font-mono text-[12px] text-slate-500">({currentUser.email})</span>
          </p>
          <button
            type="button"
            onClick={() => routeAfterLogin(currentUser.role)}
            className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2.5 rounded-md cursor-pointer"
          >
            <span>Continue to Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8">
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Institutional Identity Panel */}
        <div className="lg:col-span-5 relative bg-[#0B2E21] text-white p-7 lg:p-8 flex flex-col justify-between gap-8 overflow-hidden">
          <img
            src={ASSETS.heroCampusBanner}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-institutional-grid opacity-40" aria-hidden="true" />

          <div className="relative flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <img
                src={ASSETS.officialSealHiRes}
                srcSet={ASSETS.officialSealSrcSet}
                alt="WVSU-CAF Official Seal"
                className="relative z-10 w-20 h-20 rounded-full object-contain bg-white p-0.5 ring-2 ring-[#E8B93C]/80 shadow-md shrink-0"
              />
              <div>
                <div className="font-display text-[17px] font-bold leading-tight">WVSU-CAF OSA</div>
                <div className="text-[11.5px] text-[#9CC0B0]">Lambunao Campus, Iloilo</div>
              </div>
            </div>

            <h1 className="font-display text-[26px] leading-[1.2] font-bold pt-2">
              Unified Institutional Portal Authentication
            </h1>
            <p className="text-[13px] text-[#C6DDD3] leading-relaxed">
              Sign in with your university email, Student ID, or Faculty Employee ID. Access permissions are centrally managed by the Office of Student Affairs Administrator.
            </p>
          </div>

          <div className="relative flex flex-col gap-3 border-t border-white/15 pt-5 text-[12.5px] text-[#D1E7DD]">
            <div className="flex items-start gap-2.5">
              <GraduationCap className="w-4 h-4 text-[#E8B93C] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Students:</strong> Track personal scholarships, dorm housing, clearances, and notifications.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 text-[#E8B93C] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Faculty:</strong> Endorse student organization proposals and access delegated OSA coordinator tools.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#E8B93C] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Administrators:</strong> Full user provisioning, Bulk CSV import, password resets, and security controls.
              </span>
            </div>
          </div>
        </div>

        {/* Right Authentication Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col gap-5">
          {/* Header + Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-[13px] font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#0B2E21] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              {settings.allowSelfRegistration && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-[13px] font-semibold transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#0B2E21] text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backend.mode === 'mssql' || backend.mode === 'supabase' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>
                {backend.mode === 'mssql'
                  ? 'Somee SQL Live'
                  : backend.mode === 'supabase'
                    ? 'Supabase Auth'
                    : 'Local Dev Mode'}
              </span>
            </span>
          </div>

          {error && (
            <div className="rounded-md bg-rose-50 border border-rose-200 text-rose-900 px-3.5 py-2.5 text-[13px] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 text-[13px] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-identifier" className="text-[12.5px] font-semibold text-slate-700">
                  WVSU Email, Student ID, or Employee ID
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g., 2024-0142-CAF, FAC-2026-001, or name@wvsu.edu.ph"
                  className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13.5px] px-3.5 py-2"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-password" className="text-[12.5px] font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13.5px] pl-3.5 pr-10 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13.5px] font-semibold py-2.5 px-4 rounded-md transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#E8B93C]" />
                <span>{submitting ? 'Authenticating...' : 'Sign In to Portal'}</span>
              </button>

              {!settings.allowSelfRegistration && (
                <div className="flex items-start gap-2 rounded-md bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[12px] text-slate-600">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    Accounts are provisioned by the OSA Administrator. Contact the Office of Student Affairs if you need credentials or a password reset.
                  </span>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-role" className="text-[12px] font-semibold text-slate-700">
                    Account Role
                  </label>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => {
                      const next = e.target.value as 'student' | 'faculty';
                      setRegRole(next);
                      setRegProgram(next === 'student' ? 'BS Agriculture' : 'Department of Agriculture');
                    }}
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty Member</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-id" className="text-[12px] font-semibold text-slate-700">
                    {regRole === 'student' ? 'Student ID' : 'Employee ID'}
                  </label>
                  <input
                    id="reg-id"
                    type="text"
                    required
                    value={regIdNumber}
                    onChange={(e) => setRegIdNumber(e.target.value)}
                    placeholder={regRole === 'student' ? '2026-0190-CAF' : 'FAC-2026-015'}
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-name" className="text-[12px] font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-email" className="text-[12px] font-semibold text-slate-700">
                    Email {settings.allowedEmailDomains && `(${settings.allowedEmailDomains})`}
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@wvsu.edu.ph"
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-program" className="text-[12px] font-semibold text-slate-700">
                    {regRole === 'student' ? 'Degree Program' : 'Department'}
                  </label>
                  <input
                    id="reg-program"
                    type="text"
                    required
                    value={regProgram}
                    onChange={(e) => setRegProgram(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  />
                </div>
                {regRole === 'student' && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="reg-year" className="text-[12px] font-semibold text-slate-700">
                      Year Level
                    </label>
                    <select
                      id="reg-year"
                      value={regYear}
                      onChange={(e) => setRegYear(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                    >
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="reg-password" className="text-[12px] font-semibold text-slate-700">
                  Password (min. {settings.minPasswordLength} chars)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={settings.minPasswordLength}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13.5px] font-semibold py-2.5 px-4 rounded-md cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#E8B93C]" />
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              </button>
            </form>
          )}

          {/* Local Dev Quick-Fill Strip */}
          {backend.mode === 'local' && (
            <div className="border-t border-slate-200 pt-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-slate-500">
                <KeyRound className="w-3.5 h-3.5 text-[#9A6B06]" />
                <span>Quick-Fill Local Test Accounts</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { label: 'OSA Administrator', id: 'admin@wvsu.edu.ph', pwd: 'Admin@2026' },
                  { label: 'Faculty Coordinator', id: 'ella.larupay@wvsu.edu.ph', pwd: 'Faculty@2026' },
                  { label: 'Faculty Adviser', id: 'FAC-2026-002', pwd: 'Faculty@2026' },
                  { label: 'Student Account', id: '2024-0142-CAF', pwd: 'Student@2026' },
                ].map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => fillDemo(acc.id, acc.pwd)}
                    className="text-left px-3 py-2 rounded-md border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#0B2E21] transition-colors cursor-pointer"
                  >
                    <div className="text-[12px] font-semibold text-slate-900">{acc.label}</div>
                    <div className="font-mono text-[11px] text-slate-500 truncate">{acc.id}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
