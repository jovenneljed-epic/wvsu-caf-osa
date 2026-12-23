import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  FolderOpen,
  KeyRound,
  Lock,
  LogOut,
  Send,
  Users,
} from 'lucide-react';
import { PasswordChangeModal } from '../components/PasswordChangeModal';
import { useOsa } from '../context/OsaContext';

export function StudentPortalPage() {
  const {
    navigateTo,
    currentUser,
    authLoading,
    scholarshipApplications,
    notifications,
    portalRequests,
    markAllNotificationsRead,
    submitPortalRequest,
    logout,
  } = useOsa();

  const [showPwdModal, setShowPwdModal] = useState(false);

  const [serviceCategory, setServiceCategory] = useState('Student ID Replacement Request');
  const [requestSubject, setRequestSubject] = useState('');
  const [requestDetails, setRequestDetails] = useState('');
  const [requestFeedback, setRequestFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const unreadCount = useMemo(() => notifications.filter((n) => n.unread).length, [notifications]);
  const latestScholarship = scholarshipApplications[0];

  const initials = useMemo(() => {
    if (!currentUser) return 'ST';
    return currentUser.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }, [currentUser]);

  if (authLoading) {
    return (
      <div className="p-12 text-center text-[13.5px] text-slate-500">
        Verifying student session...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#E8F2EC] text-[#0B2E21] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-[19px] font-bold text-slate-900">Student Sign-In Required</h1>
          <p className="text-[13.5px] text-slate-600">
            Sign in with your WVSU-CAF Student ID or institutional email to view your scholarship status, dormitory assignment, notifications, and OSA requests.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('login')}
            className="bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2.5 rounded-md cursor-pointer"
          >
            Sign In to Student Portal
          </button>
        </div>
      </div>
    );
  }

  const handlePortalRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setRequestFeedback(null);
    try {
      const refNo = await submitPortalRequest(
        serviceCategory,
        requestSubject.trim() || serviceCategory,
        requestDetails.trim(),
      );
      setRequestFeedback(`Service request submitted. Tracking Reference: ${refNo}.`);
      setRequestSubject('');
      setRequestDetails('');
    } catch (err: any) {
      setRequestFeedback(err?.message || 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col">
      {showPwdModal && <PasswordChangeModal onClose={() => setShowPwdModal(false)} />}

      {/* Clean Enterprise Student Header Bar */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-[#0B2E21] text-[#E8B93C] font-bold text-[16px] flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[20px] font-bold text-slate-900">{currentUser.fullName}</h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Enrolled
                </span>
              </div>
              <p className="text-[12.5px] text-slate-500 mt-0.5">
                {currentUser.programOrDepartment || 'WVSU-CAF Student'}
                {currentUser.yearLevel ? ` • ${currentUser.yearLevel}` : ''}
                {currentUser.studentId && (
                  <>
                    {' '}• <span className="font-mono text-slate-700 font-medium">{currentUser.studentId}</span>
                  </>
                )}
                {' '}• <span className="font-mono">{currentUser.email}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('downloads')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-semibold cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#0B2E21]" />
              <span>Official Forms</span>
            </button>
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
        {/* 4 Summary Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => navigateTo('scholarships')}
            className="text-left bg-white border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-4 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Scholarship Status</span>
              <Award className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-2 text-[14.5px] font-bold text-slate-900 truncate">
              {latestScholarship
                ? `${latestScholarship.scholarshipName.includes('TES') ? 'CHED TES' : latestScholarship.scholarshipName} — ${latestScholarship.status}`
                : 'No active application'}
            </div>
            <div className="mt-1 text-[11.5px] text-[#0B2E21] font-medium">Open Scholarship Desk →</div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('dormitory')}
            className="text-left bg-white border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-4 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Dormitory Assignment</span>
              <Building2 className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-2 text-[14.5px] font-bold text-slate-900 truncate">
              {currentUser.dormAssignment || 'Off-Campus / Unassigned'}
            </div>
            <div className="mt-1 text-[11.5px] text-[#0B2E21] font-medium">View Dormitory Details →</div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('organizations')}
            className="text-left bg-white border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-4 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Student Organization</span>
              <Users className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-2 text-[14.5px] font-bold text-slate-900 truncate">
              {currentUser.adviserOrg || 'Browse Recognized Orgs'}
            </div>
            <div className="mt-1 text-[11.5px] text-[#0B2E21] font-medium">Organization Portal →</div>
          </button>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Logged Transactions</span>
              <ClipboardList className="w-4 h-4 text-[#9A6B06]" />
            </div>
            <div className="mt-2 font-mono text-[22px] font-bold text-slate-900 tabular-nums leading-none">
              {portalRequests.length}
            </div>
            <div className="mt-1.5 text-[11.5px] text-slate-500">Synced live across OSA offices</div>
          </div>
        </div>

        {/* Notifications + Transaction History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Notifications */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0B2E21]" />
                <h2 className="text-[14px] font-bold text-slate-900">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                disabled={unreadCount === 0}
                className={`text-[12px] font-semibold ${
                  unreadCount === 0 ? 'text-slate-400 cursor-default' : 'text-[#0B2E21] hover:underline cursor-pointer'
                }`}
              >
                Mark all read
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <p className="p-6 text-center text-[13px] text-slate-500">
                  No personal notifications yet.
                </p>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 flex flex-col gap-1.5 ${notif.unread ? 'bg-[#F8FBF9]' : 'bg-white opacity-80'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          notif.categoryVariant === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : notif.categoryVariant === 'secondary'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-[#E8F2EC] text-[#0B2E21]'
                        }`}
                      >
                        {notif.category}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{notif.date}</span>
                    </div>
                    <p className="text-[13px] text-slate-800 leading-snug">{notif.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Transaction History */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-[14px] font-bold text-slate-900">Service Request &amp; Transaction History</h2>
              <p className="text-[12px] text-slate-500">
                Real-time queue status for scholarships, dormitory housing, IDs, permits, and inquiries.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Service / Transaction</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {portalRequests.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-slate-500">
                        No submitted transactions yet.
                      </td>
                    </tr>
                  ) : (
                    portalRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[#0B2E21] whitespace-nowrap">
                          {req.refNo}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-slate-800">{req.service}</td>
                        <td className="px-4 py-3 font-mono text-[12px] text-slate-500 whitespace-nowrap">
                          {req.dateSubmitted}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              req.statusVariant === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : req.statusVariant === 'warning'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Direct Online Service Request Form */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-5 flex flex-col gap-4">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-[15px] font-bold text-slate-900">Submit Online Inquiry or Service Request</h2>
            <p className="text-[12.5px] text-slate-500">
              Log a direct transaction with WVSU-CAF OSA and receive an instant reference code above.
            </p>
          </div>

          {requestFeedback && (
            <div className="rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 text-[12.5px] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{requestFeedback}</span>
            </div>
          )}

          <form onSubmit={handlePortalRequestSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="portal-service-category" className="text-[12px] font-semibold text-slate-700">
                Service Category
              </label>
              <select
                id="portal-service-category"
                value={serviceCategory}
                onChange={(e) => setServiceCategory(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
              >
                <option value="Student ID Replacement Request">Student ID Replacement Request</option>
                <option value="Off-Campus Activity / Research Permit">Off-Campus Activity / Research Permit</option>
                <option value="Dormitory Application / Inquiry">Dormitory Application / Inquiry</option>
                <option value="General OSA Inquiry">General OSA Inquiry</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="portal-request-subject" className="text-[12px] font-semibold text-slate-700">
                Subject / Brief Summary
              </label>
              <input
                id="portal-request-subject"
                type="text"
                required
                value={requestSubject}
                onChange={(e) => setRequestSubject(e.target.value)}
                placeholder="e.g., Request for Good Moral Character Certificate"
                className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
              />
            </div>

            <div className="md:col-span-2 flex flex-col gap-1">
              <label htmlFor="portal-request-details" className="text-[12px] font-semibold text-slate-700">
                Request Details
              </label>
              <textarea
                id="portal-request-details"
                rows={3}
                required
                value={requestDetails}
                onChange={(e) => setRequestDetails(e.target.value)}
                placeholder="Provide supporting notes, preferred pickup date, or reference details..."
                className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold px-4 py-2 rounded-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#E8B93C]" />
                <span>{submitting ? 'Submitting...' : 'Submit Service Request'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
