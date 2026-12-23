import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DOWNLOAD_DOCUMENTS,
  INITIAL_ACTIVITY_PROPOSALS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_DORMITORY_ROOMS,
  INITIAL_ID_CLEARANCE_RECORDS,
  INITIAL_ORGANIZATIONS,
  INITIAL_PERSONNEL,
  SCHOLARSHIP_PROGRAMS,
} from '../data/initialData';
import { apiFetchBlob, apiRequest, apiUploadFiles, getStoredToken, setStoredToken } from '../lib/api';
import type {
  AccountStatus,
  ActivityProposal,
  AnnouncementItem,
  AuditLogEntry,
  BackendStatus,
  BulkEnrollRowResult,
  BulkImportRowResult,
  DormitoryApplication,
  DormitoryRoom,
  DownloadDocument,
  EnrollmentCustomField,
  EnrollmentRecord,
  EnrollStudentResult,
  FacultyPermissions,
  IdClearanceRecord,
  KnowledgeCategory,
  KnowledgeEntry,
  PageId,
  PersonnelMember,
  PortalNotification,
  PortalServiceRequest,
  ResourceAudience,
  ResourceCategory,
  ScholarshipApplication,
  ScholarshipAttachment,
  ScholarshipProgram,
  ScholarshipStatus,
  StudentOrganization,
  SystemSettings,
  UserAccount,
  UserRole,
} from '../types/osa';

interface OsaDataState {
  backend: BackendStatus;
  settings: SystemSettings;
  announcements: AnnouncementItem[];
  scholarshipPrograms: ScholarshipProgram[];
  scholarshipApplications: ScholarshipApplication[];
  personnel: PersonnelMember[];
  organizations: StudentOrganization[];
  activityProposals: ActivityProposal[];
  dormitoryRooms: DormitoryRoom[];
  dormitoryApplications: DormitoryApplication[];
  idClearanceRecords: IdClearanceRecord[];
  notifications: PortalNotification[];
  portalRequests: PortalServiceRequest[];
  auditLogs: AuditLogEntry[];
  enrollments: EnrollmentRecord[];
  resources: DownloadDocument[];
  knowledgeBase: KnowledgeEntry[];
}

const DEFAULT_SETTINGS: SystemSettings = {
  allowSelfRegistration: false,
  requireAdminApproval: true,
  allowedEmailDomains: 'wvsu.edu.ph',
  minPasswordLength: 8,
  currentAcademicYear: 'AY 2026–2027',
  currentSemester: 'Second Semester',
  portalNotice: '',
};

const DEFAULT_DATA: OsaDataState = {
  backend: { mode: 'local', supabaseConfigured: false },
  settings: DEFAULT_SETTINGS,
  announcements: INITIAL_ANNOUNCEMENTS,
  scholarshipPrograms: SCHOLARSHIP_PROGRAMS,
  scholarshipApplications: [],
  personnel: INITIAL_PERSONNEL,
  organizations: INITIAL_ORGANIZATIONS,
  activityProposals: INITIAL_ACTIVITY_PROPOSALS,
  dormitoryRooms: INITIAL_DORMITORY_ROOMS,
  dormitoryApplications: [],
  idClearanceRecords: INITIAL_ID_CLEARANCE_RECORDS,
  notifications: [],
  portalRequests: [],
  auditLogs: [],
  enrollments: [],
  resources: DOWNLOAD_DOCUMENTS,
  knowledgeBase: [],
};

export interface CreateAccountPayload {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  status?: AccountStatus;
  studentId?: string;
  employeeId?: string;
  programOrDepartment?: string;
  yearLevel?: string;
  adviserOrg?: string;
  dormAssignment?: string;
  permissions?: Partial<FacultyPermissions>;
  mustChangePassword?: boolean;
}

export interface UpdateAccountPayload {
  fullName?: string;
  role?: UserRole;
  status?: AccountStatus;
  studentId?: string;
  employeeId?: string;
  programOrDepartment?: string;
  yearLevel?: string;
  adviserOrg?: string;
  dormAssignment?: string;
  permissions?: Partial<FacultyPermissions>;
  mustChangePassword?: boolean;
}

interface OsaContextValue extends OsaDataState {
  currentPage: PageId;
  pendingAnchor: string | null;
  currentUser: UserAccount | null;
  authLoading: boolean;
  dataLoading: boolean;
  connectionError: string | null;
  navigateTo: (page: PageId, anchor?: string) => void;
  clearPendingAnchor: () => void;
  refreshData: () => Promise<void>;
  hasPermission: (perm: keyof FacultyPermissions) => boolean;
  canAccessAdminConsole: boolean;

  // Auth actions
  login: (identifier: string, password: string, expectedRole?: UserRole) => Promise<UserAccount>;
  selfRegister: (payload: {
    email: string;
    password: string;
    fullName: string;
    role: 'student' | 'faculty';
    idNumber: string;
    programOrDepartment: string;
    yearLevel?: string;
  }) => Promise<{ user: UserAccount; requiresApproval: boolean }>;
  logout: () => Promise<void>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<void>;

  // Admin account & settings management
  fetchAdminUsers: () => Promise<UserAccount[]>;
  createAdminUser: (payload: CreateAccountPayload) => Promise<UserAccount>;
  bulkImportUsersCsv: (
    csvText: string,
    defaultPassword: string,
  ) => Promise<{ createdCount: number; errorCount: number; results: BulkImportRowResult[] }>;
  updateAdminUser: (userId: string, payload: UpdateAccountPayload) => Promise<UserAccount>;
  resetAdminUserPassword: (userId: string, newPassword: string, mustChangePassword?: boolean) => Promise<void>;
  deleteAdminUser: (userId: string) => Promise<void>;
  updateSystemSettings: (patch: Partial<SystemSettings>) => Promise<SystemSettings>;

  // OSA domain mutations
  addAnnouncement: (item: Omit<AnnouncementItem, 'id' | 'date'>) => Promise<void>;
  createScholarshipProgram: (payload: Omit<ScholarshipProgram, 'id'>) => Promise<ScholarshipProgram>;
  updateScholarshipProgram: (
    id: string,
    patch: Partial<Omit<ScholarshipProgram, 'id'>>,
  ) => Promise<ScholarshipProgram>;
  deleteScholarshipProgram: (id: string) => Promise<void>;
  uploadScholarshipProgramFile: (programId: string, file: File) => Promise<ScholarshipProgram>;
  removeScholarshipProgramFile: (programId: string) => Promise<ScholarshipProgram>;
  downloadScholarshipProgramFile: (program: ScholarshipProgram, preview?: boolean) => Promise<void>;
  submitScholarshipApplication: (payload: {
    studentId: string;
    applicantName: string;
    programAndYear: string;
    scholarshipName: string;
    files?: string[];
    rawFiles?: File[];
  }) => Promise<string>;
  openScholarshipAttachment: (appId: string, attachment: ScholarshipAttachment, download?: boolean) => Promise<void>;
  updateScholarshipStatus: (id: string, status: ScholarshipStatus, remarks?: string) => Promise<void>;
  updatePersonnelMember: (updated: PersonnelMember) => Promise<void>;
  uploadPersonnelPhoto: (personnelId: string, file: File) => Promise<string>;
  removePersonnelPhoto: (personnelId: string) => Promise<void>;
  createOrganization: (payload: {
    name: string;
    category: StudentOrganization['category'];
    status: StudentOrganization['status'];
    description: string;
    footerNote?: string;
  }) => Promise<StudentOrganization>;
  updateOrganization: (
    id: string,
    patch: Partial<Omit<StudentOrganization, 'id'>>,
  ) => Promise<StudentOrganization>;
  deleteOrganization: (id: string) => Promise<void>;
  submitOrgAccreditation: (orgName: string, appType: string) => Promise<string>;
  submitActivityProposal: (title: string, scheduleAndVenue: string) => Promise<string>;
  endorseActivityProposal: (
    id: string,
    decision: 'Approved' | 'Returned for Revision',
    remarks: string,
  ) => Promise<void>;
  submitDormitoryApplication: (payload: {
    studentId: string;
    applicantName: string;
    municipality: string;
    preferredHall: string;
  }) => Promise<string>;
  submitIdRequest: (payload: {
    name: string;
    studentNumber: string;
    program: string;
    requestType: string;
  }) => Promise<string>;
  submitPermitRequest: (payload: {
    leadName: string;
    org: string;
    activity: string;
  }) => Promise<string>;
  submitPortalRequest: (serviceCategory: string, subject: string, details?: string) => Promise<string>;
  markAllNotificationsRead: () => Promise<void>;
  logAuditEvent: (action: string, personnel?: string, role?: string) => Promise<void>;

  // Enrollment System & Auto Student Account Generation
  enrollStudent: (payload: {
    studentId?: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    gender?: EnrollmentRecord['gender'];
    birthDate?: string;
    email?: string;
    contactNumber?: string;
    homeAddress?: string;
    municipality?: string;
    degreeProgram: string;
    yearLevel: string;
    section?: string;
    studentType?: EnrollmentRecord['studentType'];
    academicYear?: string;
    semester?: string;
    unitsEnrolled?: number;
    enrollmentStatus?: EnrollmentRecord['enrollmentStatus'];
    scholarshipTag?: string;
    dormitoryStatus?: string;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    customFields?: Record<string, string>;
    initialPassword?: string;
    mustChangePassword?: boolean;
  }) => Promise<EnrollStudentResult>;
  bulkEnrollStudentsCsv: (
    csvText: string,
    defaultPassword: string,
  ) => Promise<{ enrolledCount: number; errorCount: number; results: BulkEnrollRowResult[] }>;
  updateEnrollmentRecord: (id: string, patch: Partial<EnrollmentRecord>) => Promise<EnrollmentRecord>;
  deleteEnrollmentRecord: (id: string) => Promise<void>;
  saveEnrollmentSchema: (fields: EnrollmentCustomField[]) => Promise<EnrollmentCustomField[]>;

  // Multifunctional Campus Resources & Download Tracking
  uploadCampusResource: (payload: {
    title: string;
    description: string;
    category: ResourceCategory;
    audience: ResourceAudience;
    file: File;
  }) => Promise<DownloadDocument>;
  downloadCampusResource: (doc: DownloadDocument, preview?: boolean) => Promise<void>;
  deleteCampusResource: (id: string) => Promise<void>;

  // School AI Knowledge Base CRUD (Admin & Faculty)
  createKnowledgeEntry: (payload: {
    title: string;
    category: KnowledgeCategory;
    keywords: string;
    answer: string;
  }) => Promise<KnowledgeEntry>;
  updateKnowledgeEntry: (
    id: string,
    patch: { title?: string; category?: KnowledgeCategory; keywords?: string; answer?: string },
  ) => Promise<KnowledgeEntry>;
  deleteKnowledgeEntry: (id: string) => Promise<void>;
}

const OsaContext = createContext<OsaContextValue | null>(null);

const PAGE_HASH_MAP: Record<string, PageId> = {
  home: 'home',
  about: 'about',
  services: 'services',
  enrollment: 'enrollment',
  scholarships: 'scholarships',
  organizations: 'organizations',
  dormitory: 'dormitory',
  'id-clearances': 'id-clearances',
  welfare: 'welfare',
  downloads: 'downloads',
  chatbot: 'chatbot',
  contact: 'contact',
  login: 'login',
  'login-student': 'login-student',
  'login-faculty': 'login-faculty',
  'login-admin': 'login-admin',
  'student-portal': 'student-portal',
  'faculty-portal': 'faculty-portal',
  'admin-dashboard': 'admin-dashboard',
};

function parseInitialRoute(): { page: PageId; anchor: string | null } {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return { page: 'home', anchor: null };
  const [pagePart, anchorPart] = hash.split(':');
  if (pagePart && PAGE_HASH_MAP[pagePart]) {
    return { page: PAGE_HASH_MAP[pagePart], anchor: anchorPart || null };
  }
  if (hash === 'activities' || hash === 'announcements') {
    return { page: 'home', anchor: hash };
  }
  return { page: 'home', anchor: null };
}

export function OsaProvider({ children }: { children: React.ReactNode }) {
  const initialRoute = parseInitialRoute();
  const [currentPage, setCurrentPage] = useState<PageId>(initialRoute.page);
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(initialRoute.anchor);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [data, setData] = useState<OsaDataState>(DEFAULT_DATA);

  const refreshData = useCallback(async () => {
    setDataLoading(true);
    try {
      const payload = await apiRequest<OsaDataState>('/api/bootstrap');
      setData(payload);
      setConnectionError(null);
    } catch (err: any) {
      setConnectionError(err?.message || 'Unable to reach WVSU-CAF OSA server.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    let active = true;
    async function init() {
      const token = getStoredToken();
      if (token) {
        try {
          const res = await apiRequest<{ user: UserAccount }>('/api/auth/me', { token });
          if (active) setCurrentUser(res.user);
        } catch {
          setStoredToken(null);
          if (active) setCurrentUser(null);
        }
      }
      if (active) setAuthLoading(false);
      await refreshData();
    }
    init();
    return () => {
      active = false;
    };
  }, [refreshData]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseInitialRoute();
      setCurrentPage(next.page);
      setPendingAnchor(next.anchor);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((page: PageId, anchor?: string) => {
    setCurrentPage(page);
    setPendingAnchor(anchor ?? null);
    const nextHash = anchor ? `#${page}:${anchor}` : `#${page}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    if (!anchor) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const clearPendingAnchor = useCallback(() => setPendingAnchor(null), []);

  const hasPermission = useCallback(
    (perm: keyof FacultyPermissions): boolean => {
      if (!currentUser || currentUser.status !== 'active') return false;
      if (currentUser.role === 'admin') return true;
      if (currentUser.role === 'faculty') return Boolean(currentUser.permissions?.[perm]);
      return false;
    },
    [currentUser],
  );

  const canAccessAdminConsole = Boolean(
    currentUser &&
      currentUser.status === 'active' &&
      (currentUser.role === 'admin' ||
        (currentUser.role === 'faculty' &&
          (currentUser.permissions.canManageAnnouncements ||
            currentUser.permissions.canViewReports ||
            currentUser.permissions.canViewAuditLogs))),
  );

  // Auth methods
  const login = async (identifier: string, password: string, expectedRole?: UserRole): Promise<UserAccount> => {
    const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
      method: 'POST',
      body: { identifier, password, ...(expectedRole ? { expectedRole } : {}) },
    });
    setStoredToken(res.token);
    setCurrentUser(res.user);
    await refreshData();
    return res.user;
  };

  const selfRegister: OsaContextValue['selfRegister'] = async (payload) => {
    const res = await apiRequest<{ user: UserAccount; requiresApproval: boolean; token?: string }>(
      '/api/auth/register',
      { method: 'POST', body: payload },
    );
    if (res.token && !res.requiresApproval) {
      setStoredToken(res.token);
      setCurrentUser(res.user);
      await refreshData();
    }
    return { user: res.user, requiresApproval: res.requiresApproval };
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setCurrentUser(null);
    await refreshData();
    navigateTo('home');
  };

  const changeOwnPassword = async (currentPassword: string, newPassword: string) => {
    await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
    setCurrentUser((prev) => (prev ? { ...prev, mustChangePassword: false } : null));
  };

  // Admin methods
  const fetchAdminUsers = async () => {
    const res = await apiRequest<{ users: UserAccount[] }>('/api/admin/users');
    return res.users;
  };

  const createAdminUser = async (payload: CreateAccountPayload) => {
    const res = await apiRequest<{ user: UserAccount }>('/api/admin/users', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.user;
  };

  const bulkImportUsersCsv = async (csvText: string, defaultPassword: string) => {
    const res = await apiRequest<{
      createdCount: number;
      errorCount: number;
      results: BulkImportRowResult[];
    }>('/api/admin/users/bulk-csv', {
      method: 'POST',
      body: { csvText, defaultPassword },
    });
    await refreshData();
    return res;
  };

  const updateAdminUser = async (userId: string, payload: UpdateAccountPayload) => {
    const res = await apiRequest<{ user: UserAccount }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: payload,
    });
    if (currentUser && res.user.id === currentUser.id) {
      setCurrentUser(res.user);
    }
    await refreshData();
    return res.user;
  };

  const resetAdminUserPassword = async (
    userId: string,
    newPassword: string,
    mustChangePassword = true,
  ) => {
    await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/reset-password`, {
      method: 'POST',
      body: { newPassword, mustChangePassword },
    });
    await refreshData();
  };

  const deleteAdminUser = async (userId: string) => {
    await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
    await refreshData();
  };

  const updateSystemSettings = async (patch: Partial<SystemSettings>) => {
    const res = await apiRequest<{ settings: SystemSettings }>('/api/admin/settings', {
      method: 'PATCH',
      body: patch,
    });
    setData((prev) => ({ ...prev, settings: res.settings }));
    await refreshData();
    return res.settings;
  };

  // OSA Domain Mutations
  const addAnnouncement = async (item: Omit<AnnouncementItem, 'id' | 'date'>) => {
    await apiRequest('/api/announcements', { method: 'POST', body: item });
    await refreshData();
  };

  const createScholarshipProgram: OsaContextValue['createScholarshipProgram'] = async (payload) => {
    const res = await apiRequest<{ program: ScholarshipProgram }>('/api/scholarship-programs', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.program;
  };

  const updateScholarshipProgram: OsaContextValue['updateScholarshipProgram'] = async (id, patch) => {
    const res = await apiRequest<{ program: ScholarshipProgram }>(
      `/api/scholarship-programs/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: patch },
    );
    await refreshData();
    return res.program;
  };

  const deleteScholarshipProgram = async (id: string) => {
    await apiRequest(`/api/scholarship-programs/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await refreshData();
  };

  const uploadScholarshipProgramFile: OsaContextValue['uploadScholarshipProgramFile'] = async (
    programId,
    file,
  ) => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('file', file);
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`/api/scholarship-programs/${encodeURIComponent(programId)}/file`, {
      method: 'POST',
      headers,
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to import scholarship file.');
    }
    await refreshData();
    return data.program as ScholarshipProgram;
  };

  const removeScholarshipProgramFile: OsaContextValue['removeScholarshipProgramFile'] = async (
    programId,
  ) => {
    const res = await apiRequest<{ program: ScholarshipProgram }>(
      `/api/scholarship-programs/${encodeURIComponent(programId)}/file`,
      { method: 'DELETE' },
    );
    await refreshData();
    return res.program;
  };

  const downloadScholarshipProgramFile: OsaContextValue['downloadScholarshipProgramFile'] = async (
    program,
    preview = false,
  ) => {
    const blob = await apiFetchBlob(
      `/api/scholarship-programs/${encodeURIComponent(program.id)}/download${preview ? '?preview=1' : ''}`,
    );
    const url = URL.createObjectURL(blob);
    if (preview) {
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download =
      program.formFileName ||
      `${program.title.replace(/[^a-z0-9]+/gi, '_')}_${program.downloadLabel.replace(/[^a-z0-9]+/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const submitScholarshipApplication: OsaContextValue['submitScholarshipApplication'] = async (payload) => {
    let attachments: ScholarshipAttachment[] = [];
    if (payload.rawFiles && payload.rawFiles.length > 0) {
      const uploaded = await apiUploadFiles<{ attachments: ScholarshipAttachment[] }>(
        '/api/scholarships/upload',
        payload.rawFiles,
      );
      attachments = uploaded.attachments || [];
    }
    const res = await apiRequest<{ refNo: string }>('/api/scholarships', {
      method: 'POST',
      body: {
        studentId: payload.studentId,
        applicantName: payload.applicantName,
        programAndYear: payload.programAndYear,
        scholarshipName: payload.scholarshipName,
        files: payload.files,
        attachments,
      },
    });
    await refreshData();
    return res.refNo;
  };

  const openScholarshipAttachment = async (
    appId: string,
    attachment: ScholarshipAttachment,
    download = false,
  ) => {
    const query = download ? '?download=1' : '';
    const blob = await apiFetchBlob(
      `/api/scholarships/${encodeURIComponent(appId)}/attachments/${encodeURIComponent(attachment.id)}${query}`,
    );
    const blobUrl = URL.createObjectURL(blob);
    if (download) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = attachment.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } else {
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    }
  };

  const updateScholarshipStatus = async (id: string, status: ScholarshipStatus, remarks?: string) => {
    await apiRequest(`/api/scholarships/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status, remarks },
    });
    await refreshData();
  };

  const updatePersonnelMember = async (updated: PersonnelMember) => {
    await apiRequest(`/api/personnel/${encodeURIComponent(updated.id)}`, {
      method: 'PUT',
      body: updated,
    });
    await refreshData();
  };

  const uploadPersonnelPhoto = async (personnelId: string, file: File) => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('photo', file);
    const res = await fetch(`/api/personnel/${encodeURIComponent(personnelId)}/photo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to upload portrait photo.');
    }
    await refreshData();
    return String(data.photoUrl || '');
  };

  const removePersonnelPhoto = async (personnelId: string) => {
    await apiRequest(`/api/personnel/${encodeURIComponent(personnelId)}/photo`, {
      method: 'DELETE',
    });
    await refreshData();
  };

  const createOrganization: OsaContextValue['createOrganization'] = async (payload) => {
    const res = await apiRequest<{ organization: StudentOrganization }>('/api/organizations', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.organization;
  };

  const updateOrganization: OsaContextValue['updateOrganization'] = async (id, patch) => {
    const res = await apiRequest<{ organization: StudentOrganization }>(
      `/api/organizations/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: patch,
      },
    );
    await refreshData();
    return res.organization;
  };

  const deleteOrganization = async (id: string) => {
    await apiRequest(`/api/organizations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await refreshData();
  };

  const submitOrgAccreditation = async (orgName: string, appType: string) => {
    const res = await apiRequest<{ refNo: string }>('/api/organizations/accreditation', {
      method: 'POST',
      body: { orgName, appType },
    });
    await refreshData();
    return res.refNo;
  };

  const submitActivityProposal = async (title: string, scheduleAndVenue: string) => {
    const res = await apiRequest<{ refNo: string }>('/api/proposals', {
      method: 'POST',
      body: { title, scheduleAndVenue },
    });
    await refreshData();
    return res.refNo;
  };

  const endorseActivityProposal = async (
    id: string,
    decision: 'Approved' | 'Returned for Revision',
    remarks: string,
  ) => {
    await apiRequest(`/api/proposals/${encodeURIComponent(id)}/endorse`, {
      method: 'PATCH',
      body: { decision, remarks },
    });
    await refreshData();
  };

  const submitDormitoryApplication: OsaContextValue['submitDormitoryApplication'] = async (payload) => {
    const res = await apiRequest<{ refNo: string }>('/api/dormitory/applications', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.refNo;
  };

  const submitIdRequest: OsaContextValue['submitIdRequest'] = async (payload) => {
    const res = await apiRequest<{ refNo: string }>('/api/id-clearances/id', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.refNo;
  };

  const submitPermitRequest: OsaContextValue['submitPermitRequest'] = async (payload) => {
    const res = await apiRequest<{ refNo: string }>('/api/id-clearances/permit', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.refNo;
  };

  const submitPortalRequest = async (serviceCategory: string, subject: string, details = '') => {
    const res = await apiRequest<{ refNo: string }>('/api/portal/requests', {
      method: 'POST',
      body: { serviceCategory, subject, details },
    });
    await refreshData();
    return res.refNo;
  };

  const markAllNotificationsRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    await refreshData();
  };

  const logAuditEvent = async (action: string, personnel?: string, role?: string) => {
    await apiRequest('/api/audit-logs', {
      method: 'POST',
      body: { action, personnel, role },
    });
    await refreshData();
  };

  const enrollStudent: OsaContextValue['enrollStudent'] = async (payload) => {
    const res = await apiRequest<EnrollStudentResult>('/api/enrollments', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res;
  };

  const bulkEnrollStudentsCsv: OsaContextValue['bulkEnrollStudentsCsv'] = async (
    csvText,
    defaultPassword,
  ) => {
    const res = await apiRequest<{
      enrolledCount: number;
      errorCount: number;
      results: BulkEnrollRowResult[];
    }>('/api/enrollments/bulk-csv', {
      method: 'POST',
      body: { csvText, defaultPassword },
    });
    await refreshData();
    return res;
  };

  const updateEnrollmentRecord: OsaContextValue['updateEnrollmentRecord'] = async (id, patch) => {
    const res = await apiRequest<{ enrollment: EnrollmentRecord }>(
      `/api/enrollments/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: patch },
    );
    await refreshData();
    return res.enrollment;
  };

  const deleteEnrollmentRecord: OsaContextValue['deleteEnrollmentRecord'] = async (id) => {
    await apiRequest(`/api/enrollments/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await refreshData();
  };

  const saveEnrollmentSchema: OsaContextValue['saveEnrollmentSchema'] = async (fields) => {
    const res = await apiRequest<{ fields: EnrollmentCustomField[] }>('/api/enrollments/schema', {
      method: 'PATCH',
      body: { fields },
    });
    await refreshData();
    return res.fields;
  };

  const uploadCampusResource: OsaContextValue['uploadCampusResource'] = async (payload) => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('category', payload.category);
    formData.append('audience', payload.audience);

    const res = await fetch('/api/resources', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body?.error || 'Failed to upload campus resource.');
    }
    await refreshData();
    return body.resource as DownloadDocument;
  };

  const downloadCampusResource: OsaContextValue['downloadCampusResource'] = async (
    doc,
    preview = false,
  ) => {
    const query = preview ? '?preview=1' : '';
    const blob = await apiFetchBlob(`/api/resources/${encodeURIComponent(doc.id)}/download${query}`);
    const blobUrl = URL.createObjectURL(blob);
    if (preview) {
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } else {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = doc.downloadName || `${doc.title.replace(/[^a-zA-Z0-9]+/g, '_')}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    }
    await refreshData();
  };

  const deleteCampusResource: OsaContextValue['deleteCampusResource'] = async (id) => {
    await apiRequest(`/api/resources/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await refreshData();
  };

  const createKnowledgeEntry: OsaContextValue['createKnowledgeEntry'] = async (payload) => {
    const res = await apiRequest<{ entry: KnowledgeEntry }>('/api/knowledge', {
      method: 'POST',
      body: payload,
    });
    await refreshData();
    return res.entry;
  };

  const updateKnowledgeEntry: OsaContextValue['updateKnowledgeEntry'] = async (id, patch) => {
    const res = await apiRequest<{ entry: KnowledgeEntry }>(
      `/api/knowledge/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: patch },
    );
    await refreshData();
    return res.entry;
  };

  const deleteKnowledgeEntry: OsaContextValue['deleteKnowledgeEntry'] = async (id) => {
    await apiRequest(`/api/knowledge/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await refreshData();
  };

  return (
    <OsaContext.Provider
      value={{
        ...data,
        currentPage,
        pendingAnchor,
        currentUser,
        authLoading,
        dataLoading,
        connectionError,
        navigateTo,
        clearPendingAnchor,
        refreshData,
        hasPermission,
        canAccessAdminConsole,
        login,
        selfRegister,
        logout,
        changeOwnPassword,
        fetchAdminUsers,
        createAdminUser,
        bulkImportUsersCsv,
        updateAdminUser,
        resetAdminUserPassword,
        deleteAdminUser,
        updateSystemSettings,
        addAnnouncement,
        createScholarshipProgram,
        updateScholarshipProgram,
        deleteScholarshipProgram,
        uploadScholarshipProgramFile,
        removeScholarshipProgramFile,
        downloadScholarshipProgramFile,
        submitScholarshipApplication,
        openScholarshipAttachment,
        updateScholarshipStatus,
        updatePersonnelMember,
        uploadPersonnelPhoto,
        removePersonnelPhoto,
        createOrganization,
        updateOrganization,
        deleteOrganization,
        submitOrgAccreditation,
        submitActivityProposal,
        endorseActivityProposal,
        submitDormitoryApplication,
        submitIdRequest,
        submitPermitRequest,
        submitPortalRequest,
        markAllNotificationsRead,
        logAuditEvent,
        enrollStudent,
        bulkEnrollStudentsCsv,
        updateEnrollmentRecord,
        deleteEnrollmentRecord,
        saveEnrollmentSchema,
        uploadCampusResource,
        downloadCampusResource,
        deleteCampusResource,
        createKnowledgeEntry,
        updateKnowledgeEntry,
        deleteKnowledgeEntry,
      }}
    >
      {children}
    </OsaContext.Provider>
  );
}

export function useOsa() {
  const ctx = useContext(OsaContext);
  if (!ctx) throw new Error('useOsa must be used inside OsaProvider');
  return ctx;
}
