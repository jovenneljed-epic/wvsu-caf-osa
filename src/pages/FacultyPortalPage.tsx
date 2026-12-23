import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  KeyRound,
  LogOut,
  Send,
  Settings,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PasswordChangeModal } from '../components/PasswordChangeModal';
import { useOsa } from '../context/OsaContext';

export function FacultyPortalPage() {
  const {
    navigateTo,
    currentUser,
    authLoading,
    activityProposals,
    announcements,
    endorseActivityProposal,
    submitPortalRequest,
    hasPermission,
    canAccessAdminConsole,
    logout,
  } = useOsa();

  const [remarksById, setRemarksById] = useState<Record<string, string>>({});
  const [endorseNotice, setEndorseNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showPwdModal, setShowPwdModal] = useState(false);

  const [studentRefName, setStudentRefName] = useState('');
  const [studentRefProgram, setStudentRefProgram] = useState('BS Agriculture');
  const [referralCategory, setReferralCategory] = useState('Academic & Personal Counseling Referral');
  const [referralNotes, setReferralNotes] = useState('');
  const [referralFeedback, setReferralFeedback] = useState<string | null>(null);

  const initials = useMemo(() => {
    if (!currentUser) return 'FA';
    return currentUser.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }, [currentUser]);

  const activeCoordinatorBadges = useMemo(() => {
    if (!currentUser) return [];
    const list: { label: string; action: () => void }[] = [];
    if (hasPermission('canManageScholarships')) {
      list.push({ label: 'Scholarship Coordinator', action: () => navigateTo('scholarships') });
    }
    if (hasPermission('canManageAnnouncements')) {
      list.push({ label: 'Announcements Publisher', action: () => navigateTo('admin-dashboard') });
    }
    if (hasPermission('canManageDormitory')) {
      list.push({ label: 'Dormitory Operations', action: () => navigateTo('dormitory') });
    }
    if (hasPermission('canManageOrganizations')) {
      list.push({ label: 'Organizations Officer', action: () => navigateTo('organizations') });
    }
    if (hasPermission('canManageClearances')) {
      list.push({ label: 'ID & Clearances Officer', action: () => navigateTo('id-clearances') });
    }
    if (hasPermission('canManagePersonnel')) {
      list.push({ label: 'Personnel Directory Editor', action: () => navigateTo('about') });
    }
    if (hasPermission('canManageEnrollment')) {
      list.push({ label: 'Enrollment & Student Masterlist', action: () => navigateTo('enrollment') });
    }
    if (hasPermission('canViewReports')) {
      list.push({ label: 'Institutional Reports', action: () => navigateTo('admin-dashboard') });
    }
    if (hasPermission('canViewAuditLogs')) {
      list.push({ label: 'Audit Logs Viewer', action: () => navigateTo('admin-dashboard') });
    }
    return list;
  }, [currentUser, hasPermission, navigateTo]);

  if (authLoading) {
    return (
      <div className="p-12 text-center text-[13.5px] text-slate-500">Verifying session...</div>
    );
  }

  if (!currentUser || (currentUser.role !== 'faculty' && currentUser.role !== 'admin')) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#E8F2EC] text-[#0B2E21] flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <h1 className="text-[19px] font-bold text-slate-900">Faculty Sign-In Required</h1>
          <p className="text-[13.5px] text-slate-600">
            Sign in with an authorized WVSU-CAF Faculty account to endorse organization proposals, log student guidance referrals, and access assigned OSA modules.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('login')}
            className="bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2.5 rounded-md cursor-pointer"
          >
            Go to Portal Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleEndorse = async (id: string, refNo: string, decision: 'Approved' | 'Returned for Revision') => {
    setBusyId(id);
    setEndorseNotice(null);
    try {
      await endorseActivityProposal(id, decision, remarksById[id] || '');
      setEndorseNotice(`Activity proposal ${refNo} marked as "${decision}".`);
    } catch (err: any) {
      setEndorseNotice(err?.message || 'Unable to update proposal.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReferralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReferralFeedback(null);
    try {
      const refNo = await submitPortalRequest(
        'Faculty Guidance Referral',
        `${referralCategory}: ${studentRefName.trim()} (${studentRefProgram})`,
        `Referred by ${currentUser.fullName} (${currentUser.employeeId || currentUser.email}). Notes: ${referralNotes.trim()}`,
      );
      setReferralFeedback(
        `Student referral logged under Reference ${refNo}. Guidance Facilitator Chriztine E. Sibag will follow up confidentially.`,
      );
      setStudentRefName('');
      setReferralNotes('');
    } catch (err: any) {
      setReferralFeedback(err?.message || 'Failed to log referral.');
    }
  };

  return (
    <div className="flex flex-col">
      {showPwdModal && <PasswordChangeModal onClose={() => setShowPwdModal(false)} />}

      {/* Clean Enterprise Faculty Header Bar */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-[#0B2E21] text-[#E8B93C] font-bold text-[16px] flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[20px] font-bold text-slate-900">{currentUser.fullName}</h1>
                <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                  {currentUser.role === 'admin' ? 'OSA Administrator' : 'Faculty & Adviser'}
                </span>
              </div>
              <p className="text-[12.5px] text-slate-500 mt-0.5">
                {currentUser.programOrDepartment || 'WVSU-CAF Faculty'}
                {currentUser.employeeId && (
                  <>
                    {' '}• <span className="font-mono text-slate-700 font-medium">{currentUser.employeeId}</span>
                  </>
                )}
                {currentUser.adviserOrg && <> • Adviser: <strong className="text-slate-700">{currentUser.adviserOrg}</strong></>}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canAccessAdminConsole && (
              <button
                type="button"
                onClick={() => navigateTo('admin-dashboard')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#E8B93C]" />
                <span>Open OSA Console</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowPwdModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-semibold cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
              <span>Password</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-[12.5px] font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-6 flex flex-col gap-6">
        {/* Delegated OSA Coordinator Permissions Strip */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0B2E21]" />
              <span>Assigned OSA Coordinator Permissions</span>
            </h2>
            <span className="text-[11.5px] text-slate-500">Controlled in Admin Settings</span>
          </div>

          {activeCoordinatorBadges.length === 0 ? (
            <p className="text-[12.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
              Standard Faculty Adviser access (Activity Proposal Endorsements &amp; Guidance Referrals). Contact the OSA Administrator to request additional OSA Coordinator module permissions.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {activeCoordinatorBadges.map((perm) => (
                <button
                  key={perm.label}
                  type="button"
                  onClick={perm.action}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  <span>{perm.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Student Organization Activity Proposals Endorsement Queue */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h2 className="text-[15px] font-bold text-slate-900">
              Student Organization Activity Proposals — Adviser Endorsement Queue
            </h2>
            <p className="text-[12px] text-slate-500">
              Review pending student organization event proposals and record your official faculty endorsement or revision remarks.
            </p>
          </div>

          {endorseNotice && (
            <div className="mx-5 mt-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 text-[12.5px] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{endorseNotice}</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-2.5">Ref #</th>
                  <th className="px-4 py-2.5">Activity &amp; Schedule</th>
                  <th className="px-4 py-2.5">Endorsement</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Adviser Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {activityProposals.map((prop) => (
                  <tr key={prop.id}>
                    <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[#0B2E21] whitespace-nowrap">
                      {prop.refNo}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-[13px] font-semibold text-slate-900">{prop.title}</div>
                      <div className="text-[12px] text-slate-500">{prop.scheduleAndVenue}</div>
                      {prop.remarks && (
                        <div className="text-[12px] text-[#0B2E21] mt-1 font-medium">Remarks: {prop.remarks}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-slate-600">{prop.adviserEndorsement}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          prop.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : prop.status === 'Returned for Revision'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {prop.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5 min-w-[220px]">
                        <input
                          type="text"
                          value={remarksById[prop.id] ?? prop.remarks ?? ''}
                          onChange={(e) => setRemarksById((prev) => ({ ...prev, [prop.id]: e.target.value }))}
                          placeholder="Optional adviser remarks..."
                          className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[12px] px-2.5 py-1.5"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === prop.id}
                            onClick={() => void handleEndorse(prop.id, prop.refNo, 'Approved')}
                            className="px-2.5 py-1 rounded bg-[#0B2E21] hover:bg-[#144432] text-white text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Endorse &amp; Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === prop.id}
                            onClick={() => void handleEndorse(prop.id, prop.refNo, 'Returned for Revision')}
                            className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Return
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Faculty Guidance Referral + Recent Advisories */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-xs p-5 flex flex-col gap-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">Refer Student to Guidance &amp; Welfare</h2>
              <p className="text-[12.5px] text-slate-500">
                Submit a confidential faculty referral directly to the OSA Guidance Office.
              </p>
            </div>

            {referralFeedback && (
              <div className="rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 text-[12.5px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{referralFeedback}</span>
              </div>
            )}

            <form onSubmit={handleReferralSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="fac-ref-student" className="text-[12px] font-semibold text-slate-700">
                  Student Name / ID
                </label>
                <input
                  id="fac-ref-student"
                  type="text"
                  required
                  value={studentRefName}
                  onChange={(e) => setStudentRefName(e.target.value)}
                  placeholder="e.g., Juan Dela Cruz (2025-0089-CAF)"
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="fac-ref-prog" className="text-[12px] font-semibold text-slate-700">
                  Degree Program
                </label>
                <select
                  id="fac-ref-prog"
                  value={studentRefProgram}
                  onChange={(e) => setStudentRefProgram(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                >
                  <option value="BS Agriculture">BS Agriculture</option>
                  <option value="BS Forestry">BS Forestry</option>
                  <option value="BS Agribusiness">BS Agribusiness</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label htmlFor="fac-ref-cat" className="text-[12px] font-semibold text-slate-700">
                  Referral Category
                </label>
                <select
                  id="fac-ref-cat"
                  value={referralCategory}
                  onChange={(e) => setReferralCategory(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                >
                  <option value="Academic & Personal Counseling Referral">Academic &amp; Personal Counseling Referral</option>
                  <option value="Attendance / Academic Risk Early Alert">Attendance / Academic Risk Early Alert</option>
                  <option value="Student Welfare & Safety Concern">Student Welfare &amp; Safety Concern</option>
                  <option value="Scholarship / Financial Assistance Recommendation">Scholarship / Financial Assistance Recommendation</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label htmlFor="fac-ref-notes" className="text-[12px] font-semibold text-slate-700">
                  Confidential Notes
                </label>
                <textarea
                  id="fac-ref-notes"
                  rows={3}
                  required
                  value={referralNotes}
                  onChange={(e) => setReferralNotes(e.target.value)}
                  placeholder="Provide relevant context for the Guidance Facilitator..."
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2 rounded-md cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#E8B93C]" />
                  <span>Submit Confidential Referral</span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-[14px] font-bold text-slate-900">Latest OSA Advisories</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {announcements.slice(0, 4).map((ann) => (
                <div key={ann.id} className="p-4 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                      {ann.category}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">{ann.date}</span>
                  </div>
                  <h3 className="text-[13px] font-semibold text-slate-900">{ann.title}</h3>
                  <p className="text-[12px] text-slate-500 line-clamp-2">{ann.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
