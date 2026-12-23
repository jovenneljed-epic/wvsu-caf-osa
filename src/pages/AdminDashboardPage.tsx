import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  KeyRound,
  LogOut,
  Megaphone,
  Send,
  ShieldAlert,
  Users,
  UserCog,
} from 'lucide-react';
import { AdminAccountsSettingsPanel } from '../components/AdminAccountsSettingsPanel';
import { PasswordChangeModal } from '../components/PasswordChangeModal';
import { useOsa } from '../context/OsaContext';
import { triggerTextDownload } from '../data/initialData';
import type { AnnouncementItem } from '../types/osa';

type AdminTab = 'accounts' | 'announcements' | 'reports' | 'audit';

export function AdminDashboardPage() {
  const {
    navigateTo,
    currentUser,
    authLoading,
    canAccessAdminConsole,
    hasPermission,
    settings,
    announcements,
    addAnnouncement,
    scholarshipApplications,
    organizations,
    dormitoryRooms,
    dormitoryApplications,
    portalRequests,
    auditLogs,
    logAuditEvent,
    logout,
  } = useOsa();

  const isSuperAdmin = currentUser?.role === 'admin';

  const availableTabs = useMemo(() => {
    const tabs: { id: AdminTab; icon: React.ComponentType<{ className?: string }>; label: string }[] = [];
    if (isSuperAdmin) {
      tabs.push({ id: 'accounts', icon: UserCog, label: 'Accounts & Settings' });
    }
    if (hasPermission('canManageAnnouncements')) {
      tabs.push({ id: 'announcements', icon: Megaphone, label: 'Announcements' });
    }
    if (hasPermission('canViewReports')) {
      tabs.push({ id: 'reports', icon: BarChart3, label: 'Reports & Analytics' });
    }
    if (hasPermission('canViewAuditLogs')) {
      tabs.push({ id: 'audit', icon: History, label: 'Audit Logs' });
    }
    return tabs;
  }, [isSuperAdmin, hasPermission]);

  const [activeTab, setActiveTab] = useState<AdminTab>('accounts');
  const [showPwdModal, setShowPwdModal] = useState(false);

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab(availableTabs[0].id);
    }
  }, [availableTabs, activeTab]);

  // Announcement Publisher state
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementItem['category']>('Scholarship');
  const [annSummary, setAnnSummary] = useState('');
  const [annStatus, setAnnStatus] = useState<AnnouncementItem['status']>('Published');
  const [annFeedback, setAnnFeedback] = useState<string | null>(null);

  // Reports & Analytics filters
  const [filterYear, setFilterYear] = useState(settings.currentAcademicYear || 'AY 2026–2027');
  const [filterSemester, setFilterSemester] = useState(settings.currentSemester || 'Second Semester');
  const [filterProgram, setFilterProgram] = useState('All Programs');
  const [filterService, setFilterService] = useState('All Services');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const pendingApplicationsCount = useMemo(
    () => scholarshipApplications.filter((a) => a.status !== 'Approved' && a.status !== 'Disapproved').length + 46,
    [scholarshipApplications],
  );
  const activeGranteesCount = useMemo(
    () => scholarshipApplications.filter((a) => a.status === 'Approved').length + 214,
    [scholarshipApplications],
  );
  const accreditedOrgsCount = useMemo(
    () => organizations.filter((o) => o.status === 'Accredited').length,
    [organizations],
  );
  const totalOccupiedBeds = useMemo(
    () => dormitoryRooms.reduce((sum, r) => sum + r.occupied, 0) + 103,
    [dormitoryRooms],
  );
  const totalBedCapacity = 120;
  const occupancyPct = Math.round((totalOccupiedBeds / totalBedCapacity) * 100);

  const programBreakdown = useMemo(() => {
    const rows = [
      { program: 'BS Agriculture', scholars: 124 + scholarshipApplications.filter((a) => a.programAndYear.includes('Agriculture')).length },
      { program: 'BS Forestry', scholars: 58 + scholarshipApplications.filter((a) => a.programAndYear.includes('Forestry')).length },
      { program: 'BS Agribusiness', scholars: 32 + scholarshipApplications.filter((a) => a.programAndYear.includes('Agribusiness')).length },
    ];
    if (filterProgram === 'All Programs') return rows;
    return rows.filter((r) => r.program === filterProgram);
  }, [filterProgram, scholarshipApplications]);

  const serviceBreakdown = useMemo(() => {
    const rows = [
      { category: 'Scholarships', count: scholarshipApplications.length + 42 },
      { category: 'Dormitory', count: dormitoryApplications.length + 18 },
      { category: 'IDs & Clearances', count: portalRequests.filter((r) => r.refNo.startsWith('ID') || r.refNo.startsWith('PRM')).length + 24 },
      { category: 'Organizations', count: organizations.length + 9 },
    ];
    if (filterService === 'All Services') return rows;
    return rows.filter((r) => r.category === filterService);
  }, [filterService, scholarshipApplications.length, dormitoryApplications.length, portalRequests, organizations.length]);

  if (authLoading) {
    return (
      <div className="p-12 text-center text-[13.5px] text-slate-500">
        Verifying administrator session...
      </div>
    );
  }

  if (!currentUser || !canAccessAdminConsole) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-[19px] font-bold text-slate-900">
            {currentUser ? 'Restricted Administrative Console' : 'Administrator Sign-In Required'}
          </h1>
          <p className="text-[13.5px] text-slate-600">
            {currentUser
              ? 'Your current account does not have OSA Administrator or delegated Coordinator permissions.'
              : 'Sign in with an authorized OSA Administrator or Faculty Coordinator account to manage users, settings, advisories, and reports.'}
          </p>
          <button
            type="button"
            onClick={() =>
              navigateTo(
                !currentUser ? 'login' : currentUser.role === 'faculty' ? 'faculty-portal' : 'student-portal',
              )
            }
            className="bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2.5 rounded-md cursor-pointer"
          >
            {!currentUser ? 'Go to Portal Sign In' : 'Return to My Portal'}
          </button>
        </div>
      </div>
    );
  }

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnFeedback(null);
    try {
      await addAnnouncement({
        title: annTitle.trim(),
        category: annCategory,
        summary: annSummary.trim(),
        attachmentLabel: 'Official Advisory Notice (PDF)',
        status: annStatus,
      });
      setAnnFeedback(
        annStatus === 'Published'
          ? `Announcement "${annTitle.trim()}" published to the campus bulletin.`
          : `Announcement "${annTitle.trim()}" saved with status "${annStatus}".`,
      );
      setAnnTitle('');
      setAnnSummary('');
    } catch (err: any) {
      setAnnFeedback(err?.message || 'Unable to publish announcement.');
    }
  };

  const handleExportReport = async (formatLabel: 'Excel' | 'CSV' | 'PDF') => {
    const ext = formatLabel === 'CSV' ? 'csv' : formatLabel === 'Excel' ? 'xls' : 'txt';
    const mime = formatLabel === 'CSV' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    const lines = [
      `WVSU-CAF OSA CONNECT — ADMINISTRATIVE ANALYTICS REPORT (${formatLabel})`,
      `Filters: ${filterYear} | ${filterSemester} | ${filterProgram} | ${filterService}`,
      `Generated by: ${currentUser.fullName} (${currentUser.role.toUpperCase()})`,
      '',
      'Reference,Applicant,Program,Scholarship,Status',
      ...scholarshipApplications.map(
        (s) => `"${s.refNo}","${s.applicantName}","${s.programAndYear}","${s.scholarshipName}","${s.status}"`,
      ),
    ].join('\n');

    triggerTextDownload(`WVSU_CAF_OSA_Report_${formatLabel}.${ext}`, lines, mime);
    await logAuditEvent(
      `Exported ${formatLabel} analytics report (${filterYear}, ${filterSemester}, ${filterProgram})`,
      currentUser.fullName,
      currentUser.role === 'admin' ? 'OSA Administrator' : 'Faculty Coordinator',
    );
    setExportNotice(
      `Exported ${formatLabel} report for ${filterYear} (${filterSemester} • ${filterProgram}). Logged in Audit Logs.`,
    );
  };

  return (
    <div className="flex flex-col">
      {showPwdModal && <PasswordChangeModal onClose={() => setShowPwdModal(false)} />}

      {/* Crisp Enterprise Page Header Bar (Laravel Filament Style) */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 pt-5">
        <div className="max-w-7xl mx-auto flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
                  {isSuperAdmin ? 'OSA Administrator Console' : 'OSA Coordinator Console'}
                </h1>
                <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                  {currentUser.role === 'admin' ? 'Super Admin' : 'Delegated Coordinator'}
                </span>
              </div>
              <p className="text-[13px] text-slate-500 mt-0.5">
                Signed in as <strong className="text-slate-700">{currentUser.fullName}</strong> ({currentUser.email})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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

          {/* Crisp Underlined Module Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto -mb-px" role="tablist">
            {availableTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0B2E21] text-[#0B2E21]'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Live KPI Row */}
      <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 pt-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Pending Applications</span>
              <FileText className="w-4 h-4 text-[#9A6B06]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
              {pendingApplicationsCount}
            </div>
            <div className="text-[11.5px] text-amber-700 font-medium">Scholarships &amp; renewals</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Active Grantees</span>
              <Award className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
              {activeGranteesCount}
            </div>
            <div className="text-[11.5px] text-emerald-700 font-medium">Verified CHED &amp; WVSU</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Accredited Orgs</span>
              <Users className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
              {accreditedOrgsCount} / {organizations.length}
            </div>
            <div className="text-[11.5px] text-slate-500">{settings.currentAcademicYear}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Dormitory Occupancy</span>
              <Building2 className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
              {occupancyPct}%
            </div>
            <div className="text-[11.5px] text-slate-500 tabular-nums">
              {totalOccupiedBeds} / {totalBedCapacity} beds assigned
            </div>
          </div>
        </div>
      </div>

      {/* Tab 0: Accounts & System Settings (Admin Only) */}
      {activeTab === 'accounts' && isSuperAdmin && <AdminAccountsSettingsPanel />}

      {/* Tab 1: Announcements & Content */}
      {activeTab === 'announcements' && hasPermission('canManageAnnouncements') && (
        <section className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg shadow-xs p-5 flex flex-col gap-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-[15px] font-bold text-slate-900">Publish Official Announcement</h2>
              <p className="text-[12.5px] text-slate-500">
                Published notices appear immediately on the public Campus Overview bulletin.
              </p>
            </div>

            {annFeedback && (
              <div className="rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 text-[12.5px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{annFeedback}</span>
              </div>
            )}

            <form onSubmit={handlePublishAnnouncement} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="admin-ann-title" className="text-[12px] font-semibold text-slate-700">
                  Announcement Title
                </label>
                <input
                  id="admin-ann-title"
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g., Release of 2nd Semester TES Stipend Schedule"
                  className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="admin-ann-category" className="text-[12px] font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    id="admin-ann-category"
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value as AnnouncementItem['category'])}
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  >
                    <option value="Scholarship">Scholarship</option>
                    <option value="Organizations">Organizations</option>
                    <option value="Dormitory">Dormitory</option>
                    <option value="Advisory">Advisory</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="admin-ann-status" className="text-[12px] font-semibold text-slate-700">
                    Publish Status
                  </label>
                  <select
                    id="admin-ann-status"
                    value={annStatus}
                    onChange={(e) => setAnnStatus(e.target.value as AnnouncementItem['status'])}
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  >
                    <option value="Published">Published</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="admin-ann-summary" className="text-[12px] font-semibold text-slate-700">
                  Summary &amp; Instructions
                </label>
                <textarea
                  id="admin-ann-summary"
                  rows={4}
                  required
                  value={annSummary}
                  onChange={(e) => setAnnSummary(e.target.value)}
                  placeholder="Enter clear guidance, deadlines, and required attachments..."
                  className="w-full rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold py-2 px-4 rounded-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#E8B93C]" />
                <span>Save &amp; Publish Notice</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-slate-900">Managed Announcements</h2>
              <button
                type="button"
                onClick={() => navigateTo('home', 'announcements')}
                className="text-[12px] font-semibold text-[#0B2E21] hover:underline cursor-pointer"
              >
                View Public Bulletin →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-2.5">Title</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {announcements.map((ann) => (
                    <tr key={ann.id}>
                      <td className="px-4 py-3 text-[13px] font-medium text-slate-900">{ann.title}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                          {ann.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] text-slate-500 whitespace-nowrap">{ann.date}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            ann.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : ann.status === 'Scheduled'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              ann.status === 'Published'
                                ? 'bg-emerald-500'
                                : ann.status === 'Scheduled'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          />
                          {ann.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: Reports & Analytics */}
      {activeTab === 'reports' && hasPermission('canViewReports') && (
        <section className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">Institutional Reports &amp; Analytics</h2>
              <p className="text-[12.5px] text-slate-500">
                Filter scholarship and service records and export for CHED and University Administration.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportReport('Excel')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[12.5px] font-semibold cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportReport('CSV')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[12.5px] font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportReport('PDF')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#E8B93C]" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>

          {exportNotice && (
            <div className="rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 text-[12.5px] flex items-center justify-between">
              <span>{exportNotice}</span>
              <button type="button" onClick={() => setExportNotice(null)} className="underline text-[12px] cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="report-year" className="text-[11.5px] font-semibold text-slate-500 uppercase">
                Academic Year
              </label>
              <select
                id="report-year"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="AY 2026–2027">AY 2026–2027</option>
                <option value="AY 2025–2026">AY 2025–2026</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="report-semester" className="text-[11.5px] font-semibold text-slate-500 uppercase">
                Semester
              </label>
              <select
                id="report-semester"
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="Second Semester">Second Semester</option>
                <option value="First Semester">First Semester</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="report-program" className="text-[11.5px] font-semibold text-slate-500 uppercase">
                Degree Program
              </label>
              <select
                id="report-program"
                value={filterProgram}
                onChange={(e) => setFilterProgram(e.target.value)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="All Programs">All Programs</option>
                <option value="BS Agriculture">BS Agriculture</option>
                <option value="BS Forestry">BS Forestry</option>
                <option value="BS Agribusiness">BS Agribusiness</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="report-service" className="text-[11.5px] font-semibold text-slate-500 uppercase">
                Service Category
              </label>
              <select
                id="report-service"
                value={filterService}
                onChange={(e) => setFilterService(e.target.value)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="All Services">All Services</option>
                <option value="Scholarships">Scholarships</option>
                <option value="Dormitory">Dormitory</option>
                <option value="IDs & Clearances">IDs &amp; Clearances</option>
                <option value="Organizations">Organizations</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="text-[14.5px] font-bold text-slate-900">Scholars by Degree Program</h3>
                <span className="font-mono text-[11.5px] text-slate-500">{filterYear}</span>
              </div>
              <div className="flex flex-col gap-3.5">
                {programBreakdown.map((item) => (
                  <div key={item.program} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-slate-800">{item.program}</span>
                      <span className="font-mono text-[12px] font-semibold text-[#0B2E21] tabular-nums">
                        {item.scholars} scholars
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0B2E21] rounded-full"
                        style={{ width: `${Math.min(100, Math.round((item.scholars / 140) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="text-[14.5px] font-bold text-slate-900">Service Transactions Summary</h3>
                <span className="font-mono text-[11.5px] text-slate-500">{filterSemester}</span>
              </div>
              <div className="divide-y divide-slate-100">
                {serviceBreakdown.map((item) => (
                  <div key={item.category} className="py-2.5 flex items-center justify-between">
                    <span className="text-[13px] font-medium text-slate-700">{item.category}</span>
                    <span className="px-2.5 py-0.5 rounded bg-slate-100 font-mono text-[12px] font-semibold text-slate-800 tabular-nums">
                      {item.count} records
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tab 3: Audit Logs */}
      {activeTab === 'audit' && hasPermission('canViewAuditLogs') && (
        <section className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5">
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-[15px] font-bold text-slate-900">System Security &amp; Audit Trail</h2>
              <p className="text-[12px] text-slate-500">
                Chronological activity log of sign-ins, account provisioning, settings changes, and exports.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">Personnel</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3 font-mono text-[12px] text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-4 py-3 text-[13px] font-semibold text-slate-900 whitespace-nowrap">
                        {log.personnel}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          {log.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-slate-600">{log.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
