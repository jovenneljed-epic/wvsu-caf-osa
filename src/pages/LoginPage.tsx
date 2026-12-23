import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { ASSETS } from '../data/initialData';
import type { PageId, UserRole } from '../types/osa';

type AuthMode = 'login' | 'register';

interface PortalMeta {
  role: UserRole;
  page: PageId;
  shortLabel: string;
  heading: string;
  subtitle: string;
  idLabel: string;
  idPlaceholder: string;
  panelBgClass: string;
  badgeText: string;
  highlights: string[];
  allowRegister: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const PORTAL_META: Record<UserRole, PortalMeta> = {
  student: {
    role: 'student',
    page: 'login-student',
    shortLabel: 'Student Login',
    heading: 'Student Portal Authentication',
    subtitle:
      'Sign in using your official WVSU-CAF Student ID Number or institutional email to access your personal student dashboard.',
    idLabel: 'Student ID Number or WVSU Email',
    idPlaceholder: 'e.g., 2024-0142-CAF or name@wvsu.edu.ph',
    panelBgClass: 'bg-[#0B2E21]',
    badgeText: 'Student Portal',
    highlights: [
      'View your official enrollment record, section, and enrolled units.',
      'Submit scholarship applications with document uploads and track remarks.',
      'Access dormitory requests, clearances, campus resources, and notifications.',
    ],
    allowRegister: true,
    icon: GraduationCap,
  },
  faculty: {
    role: 'faculty',
    page: 'login-faculty',
    shortLabel: 'Faculty & Staff Login',
    heading: 'Faculty & Staff Portal Authentication',
    subtitle:
      'Authorized WVSU-CAF instructors, organization advisers, and OSA coordinators sign in with an Employee ID or institutional email.',
    idLabel: 'Employee ID Number or WVSU Email',
    idPlaceholder: 'e.g., FAC-2026-001 or faculty@wvsu.edu.ph',
    panelBgClass: 'bg-[#10302B]',
    badgeText: 'Faculty & Staff Portal',
    highlights: [
      'Review and endorse student organization activity proposals.',
      'Upload downloadable syllabi, forms, and academic resources for students.',
      'Access delegated OSA Coordinator modules (scholarships, enrollment, AI KB).',
    ],
    allowRegister: true,
    icon: UserCheck,
  },
  admin: {
    role: 'admin',
    page: 'login-admin',
    shortLabel: 'Administrator Login',
    heading: 'OSA Administrator Console',
    subtitle:
      'Restricted administrative authentication for the Office of Student Affairs Head and system administrators. All sessions are audited.',
    idLabel: 'Administrator Email or Admin ID',
    idPlaceholder: 'e.g., ADM-2026-001 or admin@wvsu.edu.ph',
    panelBgClass: 'bg-[#111B24]',
    badgeText: 'Restricted Admin Access',
    highlights: [
      'Manage student, faculty, and staff accounts, bulk CSV imports, and password resets.',
      'Configure dynamic enrollment fields, scholarship reviews, and student organizations.',
      'Control System Maintenance / Emergency Shutdown mode and audit logs.',
    ],
    allowRegister: false,
    icon: ShieldCheck,
  },
};

export function LoginPage({ portalRole }: { portalRole?: UserRole }) {
  const { navigateTo, login, selfRegister, settings, backend, currentUser } = useOsa();

  const activeRole: UserRole = portalRole || 'student';
  const meta = PORTAL_META[activeRole];
  const RoleIcon = meta.icon;

  const [mode, setMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields (only active when Admin enables self-registration on Student or Faculty portals)
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regIdNumber, setRegIdNumber] = useState('');
  const [regProgram, setRegProgram] = useState(
    activeRole === 'faculty' ? 'Department of Agriculture' : 'BS Agriculture',
  );
  const [regYearLevel, setRegYearLevel] = useState('1st Year');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Reset form fields, errors & mode cleanly when switching between Student / Faculty / Admin login portals
  useEffect(() => {
    setError(null);
    setNotice(null);
    setIdentifier('');
    setPassword('');
    if (activeRole === 'admin') {
      setMode('login');
    }
    setRegProgram(activeRole === 'faculty' ? 'Department of Agriculture' : 'BS Agriculture');
  }, [activeRole]);

  const routeAfterLogin = (role: UserRole) => {
    if (role === 'admin') navigateTo('admin-dashboard');
    else if (role === 'faculty') navigateTo('faculty-portal');
    else navigateTo('student-portal');
  };

  const handleSwitchPortal = (targetRole: UserRole) => {
    navigateTo(PORTAL_META[targetRole].page);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const user = await login(identifier.trim(), password, activeRole);
      routeAfterLogin(user.role);
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole === 'admin') return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const result = await selfRegister({
        email: regEmail.trim(),
        password: regPassword,
        fullName: regFullName.trim(),
        role: activeRole,
        idNumber: regIdNumber.trim(),
        programOrDepartment: regProgram.trim(),
        yearLevel: activeRole === 'student' ? regYearLevel : undefined,
      });
      if (result.requiresApproval) {
        setNotice(
          `Account created for ${result.user.fullName} (${result.user.email}). Your account is now Pending Approval by the OSA Administrator.`,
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
            <span className="font-mono text-[12px] text-slate-500">
              ({currentUser.role.toUpperCase()} • {currentUser.email})
            </span>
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
    <div className="max-w-5xl mx-auto px-4 lg:px-6 py-7 flex flex-col gap-5">
      {/* Separate Role Portal Switcher Strip */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        role="tablist"
        aria-label="Select Login Portal"
      >
        {(['student', 'faculty', 'admin'] as UserRole[]).map((roleKey) => {
          const item = PORTAL_META[roleKey];
          const Icon = item.icon;
          const isActive = activeRole === roleKey;
          return (
            <button
              key={roleKey}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSwitchPortal(roleKey)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-all cursor-pointer ${
                isActive
                  ? roleKey === 'admin'
                    ? 'bg-[#111B24] border-[#111B24] text-white shadow-sm'
                    : 'bg-[#0B2E21] border-[#0B2E21] text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-[#0B2E21]/50 hover:bg-slate-50'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
                  isActive ? 'bg-white/15 text-[#E8B93C]' : 'bg-[#E8F2EC] text-[#0B2E21]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className={`text-[13.5px] font-bold leading-tight ${isActive ? 'text-white' : 'text-slate-900'}`}>
                  {item.shortLabel}
                </div>
                <div className={`text-[11px] truncate mt-0.5 ${isActive ? 'text-white/75' : 'text-slate-500'}`}>
                  {roleKey === 'student'
                    ? 'Student ID / WVSU Email'
                    : roleKey === 'faculty'
                      ? 'Employee ID / Staff Email'
                      : 'Restricted OSA Admin'}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Dedicated Login Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Role-Branded Institutional Identity Panel */}
        <div
          className={`lg:col-span-5 relative ${meta.panelBgClass} text-white p-7 lg:p-8 flex flex-col justify-between gap-8 overflow-hidden transition-colors`}
        >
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
                <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded bg-white/15 text-[#E8B93C] text-[10.5px] font-semibold uppercase tracking-wider">
                  <RoleIcon className="w-3 h-3" />
                  <span>{meta.badgeText}</span>
                </span>
              </div>
            </div>

            <h1 className="font-display text-[25px] leading-[1.2] font-bold pt-2">
              {meta.heading}
            </h1>
            <p className="text-[13px] text-[#C6DDD3] leading-relaxed">{meta.subtitle}</p>
          </div>

          <div className="relative flex flex-col gap-2.5 border-t border-white/15 pt-5 text-[12.5px] text-[#D1E7DD]">
            {meta.highlights.map((line) => (
              <div key={line} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E8B93C] shrink-0 mt-0.5" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Role-Specific Authentication Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col gap-5">
          {/* Header + Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-[13px] font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? activeRole === 'admin'
                      ? 'bg-[#111B24] text-white'
                      : 'bg-[#0B2E21] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {meta.shortLabel}
              </button>
              {meta.allowRegister && settings.allowSelfRegistration && (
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
                  Create {activeRole === 'faculty' ? 'Faculty' : 'Student'} Account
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
                <label htmlFor="login-identifier" className="text-[12.5px] font-semibold text-slate-700">
                  {meta.idLabel}
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={meta.idPlaceholder}
                  className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13.5px] px-3.5 py-2.5 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-password" className="text-[12.5px] font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13.5px] pl-3.5 pr-10 py-2.5 focus:border-[#0B2E21] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full inline-flex items-center justify-center gap-2 disabled:opacity-60 text-white text-[13.5px] font-semibold py-2.5 px-4 rounded-md transition-colors cursor-pointer ${
                  activeRole === 'admin'
                    ? 'bg-[#111B24] hover:bg-[#1E2E3D]'
                    : 'bg-[#0B2E21] hover:bg-[#144432]'
                }`}
              >
                <LogIn className="w-4 h-4 text-[#E8B93C]" />
                <span>{submitting ? 'Authenticating...' : `Sign In to ${meta.badgeText}`}</span>
              </button>

              {activeRole === 'admin' ? (
                <div className="rounded-md bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[12px] text-slate-600 flex items-start gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0B2E21] shrink-0 mt-0.5" />
                  <span>
                    This login portal strictly accepts <strong>OSA Administrator</strong> accounts. Students and Faculty &amp; Staff must use their dedicated portals above.
                  </span>
                </div>
              ) : !settings.allowSelfRegistration ? (
                <div className="rounded-md bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[12px] text-slate-600 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    {activeRole === 'student'
                      ? 'Student login accounts are automatically generated during enrollment or provisioned by the OSA Administrator.'
                      : 'Faculty & Staff accounts are provisioned and managed by the Office of Student Affairs Administrator.'}{' '}
                    Contact <strong>cafosa@wvsu.edu.ph</strong> if you need login credentials or a password reset.
                  </span>
                </div>
              ) : null}
            </form>
          ) : (
            <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-id" className="text-[12px] font-semibold text-slate-700">
                    {activeRole === 'faculty' ? 'Employee ID Number' : 'Student ID Number'}
                  </label>
                  <input
                    id="reg-id"
                    type="text"
                    required
                    value={regIdNumber}
                    onChange={(e) => setRegIdNumber(e.target.value)}
                    placeholder={activeRole === 'faculty' ? 'FAC-2026-010' : '2026-0199-CAF'}
                    className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                  />
                </div>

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
                    placeholder="Juan M. Dela Cruz"
                    className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="reg-email" className="text-[12px] font-semibold text-slate-700">
                  Institutional Email
                  {settings.allowedEmailDomains ? ` (@${settings.allowedEmailDomains})` : ''}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@wvsu.edu.ph"
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-prog" className="text-[12px] font-semibold text-slate-700">
                    {activeRole === 'faculty' ? 'Academic Department / Office' : 'Degree Program'}
                  </label>
                  <input
                    id="reg-prog"
                    type="text"
                    required
                    value={regProgram}
                    onChange={(e) => setRegProgram(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                  />
                </div>
                {activeRole === 'student' && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="reg-year" className="text-[12px] font-semibold text-slate-700">
                      Year Level
                    </label>
                    <select
                      id="reg-year"
                      value={regYearLevel}
                      onChange={(e) => setRegYearLevel(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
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
                <label htmlFor="reg-pwd" className="text-[12px] font-semibold text-slate-700">
                  Password (minimum {settings.minPasswordLength} characters)
                </label>
                <input
                  id="reg-pwd"
                  type="password"
                  required
                  minLength={settings.minPasswordLength}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13.5px] font-semibold py-2.5 px-4 rounded-md cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#E8B93C]" />
                <span>
                  {submitting
                    ? 'Creating Account...'
                    : `Create ${activeRole === 'faculty' ? 'Faculty & Staff' : 'Student'} Account`}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
