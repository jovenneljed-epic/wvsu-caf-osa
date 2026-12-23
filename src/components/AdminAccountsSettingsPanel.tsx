import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOsa } from '../context/OsaContext';
import { triggerTextDownload } from '../data/initialData';
import {
  EMPTY_FACULTY_PERMISSIONS,
  type AccountStatus,
  type BulkImportRowResult,
  type FacultyPermissions,
  type UserAccount,
  type UserRole,
} from '../types/osa';

type SubSection = 'directory' | 'create' | 'settings';

const PERMISSION_LABELS: { key: keyof FacultyPermissions; label: string; desc: string }[] = [
  { key: 'canManageAnnouncements', label: 'Manage Announcements', desc: 'Create and publish campus notices' },
  { key: 'canManageScholarships', label: 'Scholarship Coordinator', desc: 'Review applications & update status' },
  { key: 'canManageDormitory', label: 'Dormitory Operations', desc: 'View housing queue & room assignments' },
  { key: 'canManageOrganizations', label: 'Organizations Officer', desc: 'Manage recognized orgs & accreditations' },
  { key: 'canManageClearances', label: 'ID & Clearances Officer', desc: 'Review ID & off-campus permit requests' },
  { key: 'canManagePersonnel', label: 'Edit Personnel Directory', desc: 'Update OSA directory on About page' },
  { key: 'canManageEnrollment', label: 'Enrollment & Student Masterlist', desc: 'Enroll students & auto-generate login accounts' },
  { key: 'canViewReports', label: 'View & Export Reports', desc: 'Access analytics & CHED/WVSU exports' },
  { key: 'canViewAuditLogs', label: 'View Security Audit Logs', desc: 'Inspect administrative activity trail' },
];

const SAMPLE_CSV = `full_name,email,role,id_number,program_or_department,year_level,password
Ana Reyes,ana.reyes@wvsu.edu.ph,student,2026-0201-CAF,BS Agriculture,1st Year,Student@2026
Mark Villanueva,mark.villanueva@wvsu.edu.ph,student,2026-0202-CAF,BS Forestry,2nd Year,Student@2026
Prof. Liza Mendoza,liza.mendoza@wvsu.edu.ph,faculty,FAC-2026-010,Department of Agribusiness,,Faculty@2026`;

export function AdminAccountsSettingsPanel() {
  const {
    currentUser,
    backend,
    settings,
    fetchAdminUsers,
    createAdminUser,
    bulkImportUsersCsv,
    updateAdminUser,
    resetAdminUserPassword,
    deleteAdminUser,
    updateSystemSettings,
  } = useOsa();

  const [subSection, setSubSection] = useState<SubSection>('directory');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');

  // Create single account form
  const [newRole, setNewRole] = useState<UserRole>('student');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newIdNumber, setNewIdNumber] = useState('');
  const [newProgram, setNewProgram] = useState('BS Agriculture');
  const [newYearLevel, setNewYearLevel] = useState('1st Year');
  const [newAdviserOrg, setNewAdviserOrg] = useState('');
  const [newDorm, setNewDorm] = useState('');
  const [newPassword, setNewPassword] = useState('WvsuCaf@2026');
  const [newMustChangePwd, setNewMustChangePwd] = useState(true);
  const [newPermissions, setNewPermissions] = useState<FacultyPermissions>({ ...EMPTY_FACULTY_PERMISSIONS });
  const [creating, setCreating] = useState(false);

  // Bulk CSV Import
  const [csvText, setCsvText] = useState('');
  const [csvDefaultPassword, setCsvDefaultPassword] = useState('WvsuCaf@2026');
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvReport, setCsvReport] = useState<{
    createdCount: number;
    errorCount: number;
    results: BulkImportRowResult[];
  } | null>(null);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<UserAccount | null>(null);
  const [resetTempPwd, setResetTempPwd] = useState('WvsuCaf@2026');
  const [resetMustChange, setResetMustChange] = useState(true);
  const [resettingPwd, setResettingPwd] = useState(false);

  // System Settings form
  const [allowSelfReg, setAllowSelfReg] = useState(settings.allowSelfRegistration);
  const [requireApproval, setRequireApproval] = useState(settings.requireAdminApproval);
  const [allowedDomains, setAllowedDomains] = useState(settings.allowedEmailDomains);
  const [minPwdLen, setMinPwdLen] = useState(settings.minPasswordLength);
  const [acadYear, setAcadYear] = useState(settings.currentAcademicYear);
  const [semester, setSemester] = useState(settings.currentSemester);
  const [portalNotice, setPortalNotice] = useState(settings.portalNotice);
  const [maintenanceMode, setMaintenanceMode] = useState(Boolean(settings.maintenanceMode));
  const [maintenanceTitle, setMaintenanceTitle] = useState(
    settings.maintenanceTitle || 'Scheduled System Maintenance',
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    settings.maintenanceMessage ||
      'WVSU-CAF OSA CONNECT is temporarily offline while our team performs system maintenance and updates. Normal portal services will resume shortly.',
  );
  const [maintenanceExpectedEnd, setMaintenanceExpectedEnd] = useState(
    settings.maintenanceExpectedEnd || '',
  );
  const [maintenanceContact, setMaintenanceContact] = useState(
    settings.maintenanceContact || 'cafosa@wvsu.edu.ph • Office of Student Affairs, WVSU-CAF INAS Building',
  );
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setAllowSelfReg(settings.allowSelfRegistration);
    setRequireApproval(settings.requireAdminApproval);
    setAllowedDomains(settings.allowedEmailDomains);
    setMinPwdLen(settings.minPasswordLength);
    setAcadYear(settings.currentAcademicYear);
    setSemester(settings.currentSemester);
    setPortalNotice(settings.portalNotice);
    setMaintenanceMode(Boolean(settings.maintenanceMode));
    setMaintenanceTitle(settings.maintenanceTitle || 'Scheduled System Maintenance');
    setMaintenanceMessage(
      settings.maintenanceMessage ||
        'WVSU-CAF OSA CONNECT is temporarily offline while our team performs system maintenance and updates. Normal portal services will resume shortly.',
    );
    setMaintenanceExpectedEnd(settings.maintenanceExpectedEnd || '');
    setMaintenanceContact(
      settings.maintenanceContact || 'cafosa@wvsu.edu.ph • Office of Student Affairs, WVSU-CAF INAS Building',
    );
  }, [settings]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const list = await fetchAdminUsers();
      setUsers(list);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to load user accounts.' });
    } finally {
      setLoadingUsers(false);
    }
  }, [fetchAdminUsers]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      students: users.filter((u) => u.role === 'student').length,
      faculty: users.filter((u) => u.role === 'faculty').length,
      pending: users.filter((u) => u.status === 'pending').length,
      suspended: users.filter((u) => u.status === 'suspended').length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.studentId || '').toLowerCase().includes(q) ||
        (u.employeeId || '').toLowerCase().includes(q) ||
        u.programOrDepartment.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCreating(true);
    try {
      const created = await createAdminUser({
        email: newEmail.trim(),
        password: newPassword,
        fullName: newFullName.trim(),
        role: newRole,
        status: 'active',
        studentId: newRole === 'student' ? newIdNumber.trim() || undefined : undefined,
        employeeId: newRole !== 'student' ? newIdNumber.trim() || undefined : undefined,
        programOrDepartment: newProgram.trim(),
        yearLevel: newRole === 'student' ? newYearLevel : undefined,
        adviserOrg: newAdviserOrg.trim() || undefined,
        dormAssignment: newRole === 'student' ? newDorm.trim() || undefined : undefined,
        permissions: newRole === 'faculty' ? newPermissions : undefined,
        mustChangePassword: newMustChangePwd,
      });
      setFeedback({
        type: 'success',
        text: `Created ${created.role} account for ${created.fullName} (${created.email}).`,
      });
      setNewFullName('');
      setNewEmail('');
      setNewIdNumber('');
      setNewAdviserOrg('');
      setNewDorm('');
      setNewPermissions({ ...EMPTY_FACULTY_PERMISSIONS });
      await loadUsers();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to create account.' });
    } finally {
      setCreating(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleBulkCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCsvReport(null);
    setCsvImporting(true);
    try {
      const result = await bulkImportUsersCsv(csvText, csvDefaultPassword);
      setCsvReport(result);
      setFeedback({
        type: result.errorCount === 0 ? 'success' : 'error',
        text: `Bulk import finished: ${result.createdCount} account(s) created, ${result.errorCount} error(s).`,
      });
      await loadUsers();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Bulk CSV import failed.' });
    } finally {
      setCsvImporting(false);
    }
  };

  const handleQuickStatus = async (user: UserAccount, nextStatus: AccountStatus) => {
    setFeedback(null);
    try {
      await updateAdminUser(user.id, { status: nextStatus });
      setFeedback({
        type: 'success',
        text: `Updated ${user.fullName}'s account status to "${nextStatus}".`,
      });
      await loadUsers();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to update status.' });
    }
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      await updateAdminUser(editingUser.id, {
        fullName: editingUser.fullName,
        role: editingUser.role,
        status: editingUser.status,
        studentId: editingUser.studentId || '',
        employeeId: editingUser.employeeId || '',
        programOrDepartment: editingUser.programOrDepartment,
        yearLevel: editingUser.yearLevel || '',
        adviserOrg: editingUser.adviserOrg || '',
        dormAssignment: editingUser.dormAssignment || '',
        permissions: editingUser.permissions,
      });
      setFeedback({ type: 'success', text: `Saved changes for ${editingUser.fullName}.` });
      setEditingUser(null);
      await loadUsers();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to save user updates.' });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResettingPwd(true);
    setFeedback(null);
    try {
      await resetAdminUserPassword(resetTarget.id, resetTempPwd, resetMustChange);
      setFeedback({
        type: 'success',
        text: `Password reset for ${resetTarget.fullName} (${resetTarget.email}).`,
      });
      setResetTarget(null);
      await loadUsers();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to reset password.' });
    } finally {
      setResettingPwd(false);
    }
  };

  const handleDeleteUser = async (user: UserAccount) => {
    const confirmed = window.confirm(
      `Permanently delete account for ${user.fullName} (${user.email})? This cannot be undone.`,
    );
    if (!confirmed) return;
    setFeedback(null);
    try {
      await deleteAdminUser(user.id);
      setFeedback({ type: 'success', text: `Deleted account ${user.fullName} (${user.email}).` });
      await loadUsers();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to delete user.' });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);
    try {
      await updateSystemSettings({
        allowSelfRegistration: allowSelfReg,
        requireAdminApproval: requireApproval,
        allowedEmailDomains: allowedDomains.trim(),
        minPasswordLength: Math.max(6, Math.min(64, Number(minPwdLen) || 8)),
        currentAcademicYear: acadYear.trim(),
        currentSemester: semester.trim(),
        portalNotice: portalNotice.trim(),
        maintenanceMode,
        maintenanceTitle: maintenanceTitle.trim() || 'Scheduled System Maintenance',
        maintenanceMessage:
          maintenanceMessage.trim() ||
          'WVSU-CAF OSA CONNECT is temporarily offline for system maintenance. Please check back shortly.',
        maintenanceExpectedEnd: maintenanceExpectedEnd.trim(),
        maintenanceContact: maintenanceContact.trim(),
      });
      setFeedback({
        type: 'success',
        text: maintenanceMode
          ? 'Settings saved — System Maintenance / Shutdown Mode is now ACTIVE for non-admin users.'
          : 'System & Account Security Settings saved.',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to save system settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <section className="py-5 bg-surface">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 flex flex-col gap-5">
        {/* Header & Sub-Navigation */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              User Accounts &amp; Portal Settings Control
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Provision student and faculty login accounts, assign Faculty OSA Coordinator permissions, and control registration &amp; password policies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            {[
              { id: 'directory', icon: 'manage_accounts', label: `Accounts (${stats.total})` },
              { id: 'create', icon: 'person_add', label: 'Create & Bulk CSV' },
              { id: 'settings', icon: 'tune', label: 'Access & Security Settings' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubSection(item.id as SubSection)}
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded font-body text-label-md cursor-pointer ${
                  subSection === item.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
                }`}
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Account Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <div className="font-body text-label-sm text-on-surface-variant">Total Accounts</div>
            <div className="font-headline text-title-lg text-primary tabular-nums">{stats.total}</div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <div className="font-body text-label-sm text-on-surface-variant">Students</div>
            <div className="font-headline text-title-lg text-primary tabular-nums">{stats.students}</div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <div className="font-body text-label-sm text-on-surface-variant">Faculty</div>
            <div className="font-headline text-title-lg text-primary tabular-nums">{stats.faculty}</div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <div className="font-body text-label-sm text-on-surface-variant">Pending Approval</div>
            <div className="font-headline text-title-lg text-secondary tabular-nums">{stats.pending}</div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <div className="font-body text-label-sm text-on-surface-variant">Suspended</div>
            <div className="font-headline text-title-lg text-error tabular-nums">{stats.suspended}</div>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-md p-gutter-md border flex items-center justify-between gap-gutter-md ${
              feedback.type === 'success'
                ? 'bg-success-container text-on-success-container border-success'
                : 'bg-error-container text-on-error-container border-error'
            }`}
          >
            <span className="font-body text-body-md">{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-body text-label-md underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUB-VIEW 1: ACCOUNTS DIRECTORY */}
        {subSection === 'directory' && (
          <div className="flex flex-col gap-gutter-md">
            {/* Search & Filters */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md grid grid-cols-1 sm:grid-cols-4 gap-gutter-md">
              <div className="sm:col-span-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, email, Student ID, Employee ID, or department..."
                  className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                />
              </div>
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
              >
                <option value="all">All Roles</option>
                <option value="student">Students Only</option>
                <option value="faculty">Faculty Only</option>
                <option value="admin">Administrators Only</option>
              </select>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
                className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending Approval</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            {/* Accounts Table */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Account</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Role &amp; ID</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Program / Dept</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Status</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={5} className="px-gutter-md py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
                        Loading accounts...
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-gutter-md py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
                        No user accounts match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const activePermCount = Object.values(u.permissions || {}).filter(Boolean).length;
                      const isSelf = currentUser?.id === u.id;
                      return (
                        <tr key={u.id}>
                          <td className="px-gutter-md py-gutter-md">
                            <div className="font-body text-body-md text-on-surface font-medium flex items-center gap-gutter-xs">
                              <span>{u.fullName}</span>
                              {isSelf && (
                                <span className="px-2 py-0.5 rounded bg-surface-variant text-primary font-body text-label-sm">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-mono-sm text-on-surface-variant">{u.email}</div>
                            {u.mustChangePassword && (
                              <span className="inline-block mt-1 font-body text-label-sm text-secondary">
                                • Must change password on next login
                              </span>
                            )}
                          </td>
                          <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`px-gutter-sm py-0.5 rounded-full font-body text-label-sm ${
                                  u.role === 'admin'
                                    ? 'bg-golden-tint text-on-secondary-container'
                                    : u.role === 'faculty'
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-variant text-primary'
                                }`}
                              >
                                {u.role.toUpperCase()}
                              </span>
                              <span className="font-mono text-mono-sm text-on-surface-variant">
                                {u.studentId || u.employeeId || '—'}
                              </span>
                              {u.role === 'faculty' && activePermCount > 0 && (
                                <span className="font-body text-label-sm text-success">
                                  +{activePermCount} OSA Coordinator perm{activePermCount > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant">
                            <div>{u.programOrDepartment || '—'}</div>
                            {u.yearLevel && <div className="text-on-surface">{u.yearLevel}</div>}
                            {u.adviserOrg && <div className="text-primary">Org: {u.adviserOrg}</div>}
                          </td>
                          <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                            <span
                              className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm ${
                                u.status === 'active'
                                  ? 'bg-success-container text-on-success-container'
                                  : u.status === 'pending'
                                  ? 'bg-warning-container text-on-warning-container'
                                  : 'bg-error-container text-on-error-container'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-md">
                            <div className="flex flex-wrap items-center gap-gutter-xs">
                              {u.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => void handleQuickStatus(u, 'active')}
                                  className="px-2.5 py-1 rounded bg-success-container text-on-success-container border border-success font-body text-label-sm cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setEditingUser({ ...u, permissions: { ...u.permissions } })}
                                className="px-2.5 py-1 rounded border border-outline-variant text-primary hover:border-primary font-body text-label-sm cursor-pointer"
                              >
                                Edit / Perms
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetTempPwd('WvsuCaf@2026');
                                  setResetMustChange(true);
                                }}
                                className="px-2.5 py-1 rounded border border-outline-variant text-on-surface-variant hover:border-primary font-body text-label-sm cursor-pointer"
                              >
                                Reset Pwd
                              </button>
                              {!isSelf && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleQuickStatus(u, u.status === 'suspended' ? 'active' : 'suspended')
                                    }
                                    className="px-2.5 py-1 rounded border border-outline-variant text-on-surface-variant hover:border-primary font-body text-label-sm cursor-pointer"
                                  >
                                    {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteUser(u)}
                                    className="px-2.5 py-1 rounded border border-error text-error hover:bg-error-container font-body text-label-sm cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUB-VIEW 2: CREATE SINGLE & BULK CSV IMPORT */}
        {subSection === 'create' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            {/* Create Single Account */}
            <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-sm">
                <h3 className="font-headline text-title-lg text-primary">Create Individual Account</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Provision a Student, Faculty, or OSA Administrator login directly.
                </p>
              </div>

              <form onSubmit={handleCreateUser} className="flex flex-col gap-gutter-md">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="create-role" className="font-body text-label-lg text-on-surface">
                      Account Role
                    </label>
                    <select
                      id="create-role"
                      value={newRole}
                      onChange={(e) => {
                        const r = e.target.value as UserRole;
                        setNewRole(r);
                        if (r === 'student') setNewProgram('BS Agriculture');
                        else if (r === 'faculty') setNewProgram('Department of Agriculture');
                        else setNewProgram('Office of Student Affairs');
                      }}
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                    >
                      <option value="student">Student</option>
                      <option value="faculty">Faculty Member</option>
                      <option value="admin">OSA Administrator</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="create-id" className="font-body text-label-lg text-on-surface">
                      {newRole === 'student' ? 'Student ID Number' : 'Employee ID Number'}
                    </label>
                    <input
                      id="create-id"
                      type="text"
                      value={newIdNumber}
                      onChange={(e) => setNewIdNumber(e.target.value)}
                      placeholder={newRole === 'student' ? 'e.g., 2026-0155-CAF' : 'e.g., FAC-2026-009'}
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="create-name" className="font-body text-label-lg text-on-surface">
                      Full Name
                    </label>
                    <input
                      id="create-name"
                      type="text"
                      required
                      value={newFullName}
                      onChange={(e) => setNewFullName(e.target.value)}
                      placeholder="Full legal name"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="create-email" className="font-body text-label-lg text-on-surface">
                      Institutional Email
                    </label>
                    <input
                      id="create-email"
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="name@wvsu.edu.ph"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="create-prog" className="font-body text-label-lg text-on-surface">
                      {newRole === 'student' ? 'Degree Program' : 'Department / Unit'}
                    </label>
                    <input
                      id="create-prog"
                      type="text"
                      required
                      value={newProgram}
                      onChange={(e) => setNewProgram(e.target.value)}
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                    />
                  </div>

                  {newRole === 'student' ? (
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="create-year" className="font-body text-label-lg text-on-surface">
                        Year Level
                      </label>
                      <select
                        id="create-year"
                        value={newYearLevel}
                        onChange={(e) => setNewYearLevel(e.target.value)}
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                      >
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="create-org" className="font-body text-label-lg text-on-surface">
                        Advised Organization (Optional)
                      </label>
                      <input
                        id="create-org"
                        type="text"
                        value={newAdviserOrg}
                        onChange={(e) => setNewAdviserOrg(e.target.value)}
                        placeholder="e.g., CAF Agro-Society"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                      />
                    </div>
                  )}
                </div>

                {newRole === 'student' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="create-dorm" className="font-body text-label-lg text-on-surface">
                        Dormitory Assignment (Optional)
                      </label>
                      <input
                        id="create-dorm"
                        type="text"
                        value={newDorm}
                        onChange={(e) => setNewDorm(e.target.value)}
                        placeholder="e.g., Hall A • Room 101"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="create-stu-org" className="font-body text-label-lg text-on-surface">
                        Student Organization (Optional)
                      </label>
                      <input
                        id="create-stu-org"
                        type="text"
                        value={newAdviserOrg}
                        onChange={(e) => setNewAdviserOrg(e.target.value)}
                        placeholder="e.g., CAF Student Council"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                      />
                    </div>
                  </div>
                )}

                {newRole === 'faculty' && (
                  <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                    <span className="font-body text-label-lg text-primary">
                      Optional OSA Coordinator Permissions for this Faculty Account
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                      {PERMISSION_LABELS.map((p) => (
                        <label
                          key={p.key}
                          className="flex items-start gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={newPermissions[p.key]}
                            onChange={(e) =>
                              setNewPermissions((prev) => ({ ...prev, [p.key]: e.target.checked }))
                            }
                            className="mt-1"
                          />
                          <span>
                            <strong>{p.label}</strong>
                            <span className="block text-on-surface-variant">{p.desc}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-center">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="create-pwd" className="font-body text-label-lg text-on-surface">
                      Initial Password
                    </label>
                    <input
                      id="create-pwd"
                      type="text"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-mono text-mono-sm px-gutter-md py-gutter-sm"
                    />
                  </div>
                  <label className="flex items-center gap-gutter-xs font-body text-body-md text-on-surface pt-gutter-md cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMustChangePwd}
                      onChange={(e) => setNewMustChangePwd(e.target.checked)}
                    />
                    <span>Require password change on first login</span>
                  </label>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 px-gutter-lg py-gutter-sm rounded font-body text-label-lg cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md">person_add</span>
                    <span>{creating ? 'Creating Account...' : 'Create Account'}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Bulk CSV Import */}
            <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-sm flex items-start justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-headline text-title-lg text-primary">Bulk CSV Import</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Import an entire roster of students and faculty from Registrar/HR spreadsheets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerTextDownload('wvsu_caf_accounts_template.csv', SAMPLE_CSV, 'text/csv')}
                  className="shrink-0 inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border border-outline-variant text-primary hover:border-primary font-body text-label-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-sm">download</span>
                  <span>Template CSV</span>
                </button>
              </div>

              <form onSubmit={handleBulkCsvImport} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="csv-upload" className="font-body text-label-md text-on-surface">
                    Upload CSV File (optional)
                  </label>
                  <input
                    id="csv-upload"
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="font-body text-body-sm text-on-surface-variant"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="csv-default-pwd" className="font-body text-label-md text-on-surface">
                    Default Password (when row has no password column)
                  </label>
                  <input
                    id="csv-default-pwd"
                    type="text"
                    required
                    minLength={6}
                    value={csvDefaultPassword}
                    onChange={(e) => setCsvDefaultPassword(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-mono text-mono-sm px-gutter-md py-gutter-xs"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <label htmlFor="csv-textarea" className="font-body text-label-md text-on-surface">
                      CSV Content
                    </label>
                    <button
                      type="button"
                      onClick={() => setCsvText(SAMPLE_CSV)}
                      className="font-body text-label-sm text-primary hover:underline cursor-pointer"
                    >
                      Load Sample Rows
                    </button>
                  </div>
                  <textarea
                    id="csv-textarea"
                    rows={7}
                    required
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="full_name,email,role,id_number,program_or_department,year_level,password"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-mono text-mono-sm p-gutter-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={csvImporting}
                  className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 px-gutter-lg py-gutter-sm rounded font-body text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">upload_file</span>
                  <span>{csvImporting ? 'Importing Accounts...' : 'Run Bulk Import'}</span>
                </button>
              </form>

              {csvReport && (
                <div className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-xs max-h-64 overflow-y-auto">
                  <div className="font-body text-label-md text-primary">
                    Import Report: {csvReport.createdCount} Created • {csvReport.errorCount} Errors
                  </div>
                  {csvReport.results.map((r) => (
                    <div
                      key={`${r.row}-${r.email}`}
                      className={`text-body-sm font-body p-2 rounded border ${
                        r.status === 'created'
                          ? 'bg-success-container text-on-success-container border-success'
                          : 'bg-error-container text-on-error-container border-error'
                      }`}
                    >
                      <strong>Row {r.row}</strong> ({r.email || 'no email'}): {r.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-VIEW 3: PORTAL ACCESS & SECURITY SETTINGS */}
        {subSection === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="border-b border-outline-variant pb-gutter-sm">
                <h3 className="font-headline text-title-lg text-primary">Account Registration &amp; Security Policy</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Control whether students and faculty can register themselves, enforce institutional email domains, and configure password rules.
                </p>
              </div>

              <label className="flex items-start gap-gutter-sm p-gutter-md rounded border border-outline-variant bg-surface-container-low cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSelfReg}
                  onChange={(e) => setAllowSelfReg(e.target.checked)}
                  className="mt-1"
                />
                <div>
                  <div className="font-body text-label-lg text-on-surface">
                    Allow Student &amp; Faculty Self-Registration
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    When disabled (default), only the OSA Administrator can create or CSV-import accounts. When enabled, a &ldquo;Create Account&rdquo; tab appears on the Sign-In page.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-gutter-sm p-gutter-md rounded border border-outline-variant bg-surface-container-low cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                  className="mt-1"
                />
                <div>
                  <div className="font-body text-label-lg text-on-surface">
                    Require Admin Approval for Self-Registered Accounts
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    Self-registered accounts are placed in <strong>Pending</strong> status until you click Approve in the Accounts Directory.
                  </div>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="set-domains" className="font-body text-label-lg text-on-surface">
                    Allowed Email Domains (comma-separated)
                  </label>
                  <input
                    id="set-domains"
                    type="text"
                    value={allowedDomains}
                    onChange={(e) => setAllowedDomains(e.target.value)}
                    placeholder="wvsu.edu.ph (leave blank to allow any)"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="set-min-pwd" className="font-body text-label-lg text-on-surface">
                    Minimum Password Length
                  </label>
                  <input
                    id="set-min-pwd"
                    type="number"
                    min={6}
                    max={64}
                    value={minPwdLen}
                    onChange={(e) => setMinPwdLen(Number(e.target.value))}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="set-ay" className="font-body text-label-lg text-on-surface">
                    Active Academic Year
                  </label>
                  <input
                    id="set-ay"
                    type="text"
                    value={acadYear}
                    onChange={(e) => setAcadYear(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="set-sem" className="font-body text-label-lg text-on-surface">
                    Active Semester
                  </label>
                  <select
                    id="set-sem"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  >
                    <option value="First Semester">First Semester</option>
                    <option value="Second Semester">Second Semester</option>
                    <option value="Midyear / Summer">Midyear / Summer</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="set-banner" className="font-body text-label-lg text-on-surface">
                  Global Portal Notice Banner (Optional)
                </label>
                <input
                  id="set-banner"
                  type="text"
                  value={portalNotice}
                  onChange={(e) => setPortalNotice(e.target.value)}
                  placeholder="e.g., Enrollment clearance processing hours extended until 6:00 PM this week."
                  className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                />
              </div>

              {/* System Maintenance / Emergency Shutdown Controls */}
              <div
                className={`rounded-md border p-4 flex flex-col gap-3 ${
                  maintenanceMode
                    ? 'bg-rose-50/70 border-rose-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="font-headline text-title-md text-slate-900 flex items-center gap-2">
                      <span className="material-symbols-outlined text-rose-700 text-title-md">
                        power_settings_new
                      </span>
                      <span>System Maintenance &amp; Emergency Shutdown</span>
                    </h4>
                    <p className="font-body text-body-sm text-slate-600 mt-0.5">
                      When enabled, students, faculty, and public visitors see the official Maintenance / Shutdown page while OSA Administrators stay logged in to fix issues.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      maintenanceMode
                        ? 'bg-rose-700 text-white'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {maintenanceMode ? 'SHUTDOWN ACTIVE' : 'System Online'}
                  </span>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer bg-white border border-slate-200 rounded px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="w-4 h-4 accent-rose-700"
                  />
                  <span className="font-body text-label-lg text-slate-900">
                    Enable System Maintenance / Shutdown Page (pauses student, faculty &amp; public access)
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11.5px] font-medium text-slate-500">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMaintenanceTitle('Scheduled System Maintenance');
                      setMaintenanceMessage(
                        'WVSU-CAF OSA CONNECT is temporarily offline while our administrators perform scheduled upgrades and database maintenance. Normal portal operations will resume shortly.',
                      );
                    }}
                    className="text-[11.5px] px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    Scheduled Maintenance
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMaintenanceTitle('Emergency System Shutdown');
                      setMaintenanceMessage(
                        'WVSU-CAF OSA CONNECT has been temporarily shut down to resolve a critical technical issue and protect institutional records. Please check back shortly or visit OSA Window 1.',
                      );
                    }}
                    className="text-[11.5px] px-2.5 py-1 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-800 cursor-pointer"
                  >
                    Emergency Shutdown
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="set-maint-title" className="text-[12px] font-semibold text-slate-700">
                      Maintenance Page Heading
                    </label>
                    <input
                      id="set-maint-title"
                      type="text"
                      value={maintenanceTitle}
                      onChange={(e) => setMaintenanceTitle(e.target.value)}
                      placeholder="Scheduled System Maintenance"
                      className="w-full rounded border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="set-maint-eta" className="text-[12px] font-semibold text-slate-700">
                      Expected Restoration Time (Optional)
                    </label>
                    <input
                      id="set-maint-eta"
                      type="text"
                      value={maintenanceExpectedEnd}
                      onChange={(e) => setMaintenanceExpectedEnd(e.target.value)}
                      placeholder="e.g., Today at 5:00 PM PHT"
                      className="w-full rounded border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="set-maint-msg" className="text-[12px] font-semibold text-slate-700">
                    Public Maintenance / Shutdown Advisory Message
                  </label>
                  <textarea
                    id="set-maint-msg"
                    rows={3}
                    value={maintenanceMessage}
                    onChange={(e) => setMaintenanceMessage(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="set-maint-contact" className="text-[12px] font-semibold text-slate-700">
                    Urgent Contact Information
                  </label>
                  <input
                    id="set-maint-contact"
                    type="text"
                    value={maintenanceContact}
                    onChange={(e) => setMaintenanceContact(e.target.value)}
                    placeholder="cafosa@wvsu.edu.ph • Office of Student Affairs, WVSU-CAF INAS Building"
                    className="w-full rounded border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 px-gutter-lg py-gutter-sm rounded font-body text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">save</span>
                  <span>{savingSettings ? 'Saving Settings...' : 'Save Settings'}</span>
                </button>
              </div>
            </form>

            {/* Online Database Backend Status Card */}
            <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-sm flex items-center justify-between gap-gutter-sm">
                <h3 className="font-headline text-title-lg text-primary">Online Database Backend</h3>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm ${
                    backend.mode === 'mssql' || backend.mode === 'supabase'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {backend.mode === 'mssql'
                    ? 'Somee SQL Server Connected'
                    : backend.mode === 'supabase'
                      ? 'Supabase Connected'
                      : 'Local Fallback Mode'}
                </span>
              </div>

              {backend.mode === 'mssql' ? (
                <div className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-variant">
                  <p>
                    Connected live to Microsoft SQL Server at{' '}
                    <code className="text-primary break-all">{backend.mssqlServer}</code> (database:{' '}
                    <code className="text-primary">{backend.mssqlDatabase}</code>).
                  </p>
                  <p>
                    All 17 WVSU-CAF OSA tables (users, enrollments, scholarships, personnel photos, campus resources, and AI Knowledge Base) are synced in real time to your online Somee SQL Server database.
                  </p>
                </div>
              ) : backend.mode === 'supabase' ? (
                <div className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-variant">
                  <p>
                    Connected to live Supabase PostgreSQL &amp; Supabase Auth at{' '}
                    <code className="text-primary break-all">{backend.supabaseUrl}</code>.
                  </p>
                  <p>
                    All account creations, password resets, suspension bans, and OSA records are persisted securely in your Supabase project with Row-Level Security enabled.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm font-body text-body-sm text-on-surface-variant">
                  {backend.mssqlError && (
                    <p className="rounded bg-error-container/50 text-on-error-container px-2.5 py-2 text-xs">
                      Last Somee SQL Server connection error: {backend.mssqlError}
                    </p>
                  )}
                  <p>
                    The app is currently running with a local persistent file database (<code>server/data/db.json</code>) so you can test every feature immediately.
                  </p>
                  <p className="font-medium text-on-surface">To connect your online Somee.com SQL Server database:</p>
                  <ol className="list-decimal pl-5 flex flex-col gap-1.5">
                    <li>
                      Open your Render Dashboard → <strong>Environment</strong> (or local <code>.env.local</code>).
                    </li>
                    <li>
                      Add <code>MSSQL_CONNECTION_STRING</code> (copy-pasted from Somee) — or set <code>MSSQL_SERVER</code>, <code>MSSQL_DATABASE</code>, <code>MSSQL_USER</code>, and <code>MSSQL_PASSWORD</code>.
                    </li>
                    <li>
                      Redeploy or restart — all 17 <code>dbo.osa_*</code> tables and starter accounts are auto-created and the badge turns green (<strong>Somee SQL Server Connected</strong>).
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEditUser}
            className="w-full max-w-2xl bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl p-gutter-xl flex flex-col gap-gutter-md my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <div>
                <h3 className="font-headline text-title-lg text-primary">Edit User Account &amp; Permissions</h3>
                <p className="font-mono text-mono-sm text-on-surface-variant">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded inline-flex items-center justify-center hover:bg-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-body text-label-md text-on-surface">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingUser.fullName}
                  onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                  className="rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-body text-label-md text-on-surface">Role</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                  className="rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">OSA Administrator</option>
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-body text-label-md text-on-surface">Account Status</label>
                <select
                  value={editingUser.status}
                  onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value as AccountStatus })}
                  className="rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending Approval</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-body text-label-md text-on-surface">
                  {editingUser.role === 'student' ? 'Student ID' : 'Employee ID'}
                </label>
                <input
                  type="text"
                  value={editingUser.role === 'student' ? editingUser.studentId || '' : editingUser.employeeId || ''}
                  onChange={(e) =>
                    editingUser.role === 'student'
                      ? setEditingUser({ ...editingUser, studentId: e.target.value })
                      : setEditingUser({ ...editingUser, employeeId: e.target.value })
                  }
                  className="rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-body text-label-md text-on-surface">Program / Department</label>
                <input
                  type="text"
                  value={editingUser.programOrDepartment}
                  onChange={(e) => setEditingUser({ ...editingUser, programOrDepartment: e.target.value })}
                  className="rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-body text-label-md text-on-surface">
                  {editingUser.role === 'student' ? 'Year Level' : 'Advised Organization'}
                </label>
                <input
                  type="text"
                  value={editingUser.role === 'student' ? editingUser.yearLevel || '' : editingUser.adviserOrg || ''}
                  onChange={(e) =>
                    editingUser.role === 'student'
                      ? setEditingUser({ ...editingUser, yearLevel: e.target.value })
                      : setEditingUser({ ...editingUser, adviserOrg: e.target.value })
                  }
                  className="rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-xs"
                />
              </div>
            </div>

            {editingUser.role === 'faculty' && (
              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                <div className="font-body text-label-lg text-primary">
                  Faculty OSA Coordinator Permissions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                  {PERMISSION_LABELS.map((p) => (
                    <label
                      key={p.key}
                      className="flex items-start gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(editingUser.permissions?.[p.key])}
                        onChange={(e) =>
                          setEditingUser({
                            ...editingUser,
                            permissions: {
                              ...editingUser.permissions,
                              [p.key]: e.target.checked,
                            },
                          })
                        }
                        className="mt-1"
                      />
                      <span>
                        <strong>{p.label}</strong>
                        <span className="block text-on-surface-variant">{p.desc}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-gutter-md py-gutter-sm rounded border border-outline-variant text-on-surface-variant font-body text-label-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl p-gutter-xl flex flex-col gap-gutter-md"
          >
            <div className="border-b border-outline-variant pb-gutter-sm">
              <h3 className="font-headline text-title-lg text-primary">Reset User Password</h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Set a temporary password for <strong>{resetTarget.fullName}</strong> ({resetTarget.email}).
              </p>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="reset-pwd-input" className="font-body text-label-lg text-on-surface">
                New Temporary Password
              </label>
              <input
                id="reset-pwd-input"
                type="text"
                required
                minLength={6}
                value={resetTempPwd}
                onChange={(e) => setResetTempPwd(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface text-on-surface font-mono text-mono-sm px-gutter-md py-gutter-sm"
              />
            </div>
            <label className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={resetMustChange}
                onChange={(e) => setResetMustChange(e.target.checked)}
              />
              <span>Force user to change password on next sign-in</span>
            </label>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-gutter-md py-gutter-sm rounded border border-outline-variant text-on-surface-variant font-body text-label-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resettingPwd}
                className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg cursor-pointer disabled:opacity-60"
              >
                {resettingPwd ? 'Resetting...' : 'Apply New Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
