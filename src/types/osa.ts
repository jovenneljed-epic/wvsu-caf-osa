export type PageId =
  | 'home'
  | 'about'
  | 'services'
  | 'enrollment'
  | 'scholarships'
  | 'organizations'
  | 'dormitory'
  | 'id-clearances'
  | 'welfare'
  | 'downloads'
  | 'chatbot'
  | 'contact'
  | 'login'
  | 'login-student'
  | 'login-faculty'
  | 'login-admin'
  | 'student-portal'
  | 'faculty-portal'
  | 'admin-dashboard';

export type UserRole = 'student' | 'faculty' | 'admin';
export type AccountStatus = 'active' | 'pending' | 'suspended';

export interface FacultyPermissions {
  canManageAnnouncements: boolean;
  canManageScholarships: boolean;
  canManageDormitory: boolean;
  canManageOrganizations: boolean;
  canManageClearances: boolean;
  canManagePersonnel: boolean;
  canManageEnrollment: boolean;
  canViewReports: boolean;
  canViewAuditLogs: boolean;
}

export const EMPTY_FACULTY_PERMISSIONS: FacultyPermissions = {
  canManageAnnouncements: false,
  canManageScholarships: false,
  canManageDormitory: false,
  canManageOrganizations: false,
  canManageClearances: false,
  canManagePersonnel: false,
  canManageEnrollment: false,
  canViewReports: false,
  canViewAuditLogs: false,
};

export const FULL_ADMIN_PERMISSIONS: FacultyPermissions = {
  canManageAnnouncements: true,
  canManageScholarships: true,
  canManageDormitory: true,
  canManageOrganizations: true,
  canManageClearances: true,
  canManagePersonnel: true,
  canManageEnrollment: true,
  canViewReports: true,
  canViewAuditLogs: true,
};

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  studentId?: string;
  employeeId?: string;
  programOrDepartment: string;
  yearLevel?: string;
  adviserOrg?: string;
  dormAssignment?: string;
  permissions: FacultyPermissions;
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface SystemSettings {
  allowSelfRegistration: boolean;
  requireAdminApproval: boolean;
  allowedEmailDomains: string;
  minPasswordLength: number;
  currentAcademicYear: string;
  currentSemester: string;
  portalNotice: string;
  maintenanceMode?: boolean;
  maintenanceTitle?: string;
  maintenanceMessage?: string;
  maintenanceExpectedEnd?: string;
  maintenanceContact?: string;
  enrollmentCustomFields?: EnrollmentCustomField[];
  scholarshipProgramsInitialized?: boolean;
  updatedBy?: string | null;
  updatedAt?: string | null;
}

export interface BackendStatus {
  mode: 'mssql' | 'supabase' | 'local';
  supabaseConfigured: boolean;
  supabaseUrl?: string;
  mssqlConfigured?: boolean;
  mssqlServer?: string;
  mssqlDatabase?: string;
  mssqlError?: string | null;
}

export interface BulkImportRowResult {
  row: number;
  email: string;
  fullName: string;
  role: string;
  status: 'created' | 'error';
  message: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  category: 'Scholarship' | 'Organizations' | 'Dormitory' | 'Advisory';
  date: string;
  summary: string;
  attachmentLabel: string;
  status: 'Published' | 'Scheduled' | 'Draft';
}

export interface ScholarshipProgram {
  id: string;
  title: string;
  badgeLabel: string;
  badgeVariant: 'success' | 'golden' | 'neutral';
  deadline: string;
  description: string;
  eligibility: string;
  requirements: string;
  downloadLabel: string;
  formStoragePath?: string | null;
  formFileName?: string | null;
  formMimeType?: string | null;
  formFileSize?: string | null;
}

export type ScholarshipStatus =
  | 'Submitted'
  | 'Under Review'
  | 'For Compliance'
  | 'Approved'
  | 'Disapproved';

export interface ScholarshipAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  storagePath: string;
}

export interface ScholarshipApplication {
  id: string;
  refNo: string;
  userId?: string | null;
  studentId: string;
  applicantName: string;
  programAndYear: string;
  scholarshipName: string;
  status: ScholarshipStatus;
  remarks: string;
  dateSubmitted: string;
  files?: string[];
  attachments?: ScholarshipAttachment[];
}

export interface PersonnelMember {
  id: string;
  initials: string;
  name: string;
  roleTitle: string;
  badgeLabel: string;
  badgeVariant: 'golden' | 'neutral';
  description: string;
  email: string;
  isHead?: boolean;
  photoUrl?: string | null;
}

export type OrganizationCategory =
  | 'Governance'
  | 'Academic'
  | 'Environmental'
  | 'Socio-Cultural'
  | 'Sports & Recreation';

export type OrganizationStatus = 'Accredited' | 'Renewal Review' | 'Suspended';

export interface StudentOrganization {
  id: string;
  name: string;
  category: OrganizationCategory;
  status: OrganizationStatus;
  description: string;
  footerNote: string;
}

export interface ActivityProposal {
  id: string;
  refNo: string;
  userId?: string | null;
  title: string;
  scheduleAndVenue: string;
  adviserEndorsement: string;
  endorsedBy?: string | null;
  remarks?: string;
  status: 'Approved' | 'Under Evaluation' | 'Returned for Revision';
}

export interface DormitoryRoom {
  id: string;
  room: string;
  hall: string;
  occupied: number;
  capacity: number;
  moveInDate: string;
}

export interface DormitoryApplication {
  id: string;
  refNo: string;
  userId?: string | null;
  studentId: string;
  applicantName: string;
  municipality: string;
  preferredHall: string;
  dateSubmitted: string;
  status: string;
}

export interface IdClearanceRecord {
  id: string;
  refNo: string;
  userId?: string | null;
  applicant: string;
  serviceType: string;
  dateLogged: string;
  status: string;
  statusVariant: 'success' | 'warning' | 'neutral';
}

export interface PortalNotification {
  id: string;
  userId?: string | null;
  category: string;
  categoryVariant: 'secondary' | 'primary' | 'success';
  date: string;
  message: string;
  unread: boolean;
}

export interface PortalServiceRequest {
  id: string;
  userId?: string | null;
  refNo: string;
  service: string;
  details?: string;
  dateSubmitted: string;
  status: string;
  statusVariant: 'warning' | 'neutral' | 'success';
}

export type ResourceCategory =
  | 'Scholarships'
  | 'Organizations'
  | 'Dormitory'
  | 'Permits'
  | 'Policies'
  | 'Academic'
  | 'Forms';

export type ResourceAudience =
  | 'All Students & Faculty'
  | 'Students Only'
  | 'Faculty & Staff';

export interface ResourceDownloadLog {
  name: string;
  role: string;
  timestamp: string;
}

export interface DownloadDocument {
  id: string;
  title: string;
  description?: string;
  category: ResourceCategory;
  categoryLabel: string;
  audience?: ResourceAudience;
  format: string;
  size: string;
  updated: string;
  downloadName: string;
  storagePath?: string | null;
  mimeType?: string | null;
  uploadedBy?: string;
  uploadedByRole?: string;
  uploadedById?: string | null;
  downloadCount: number;
  lastDownloadedAt?: string | null;
  recentDownloaders?: ResourceDownloadLog[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  personnel: string;
  role: string;
  action: string;
}

export type EnrollmentStatus =
  | 'Officially Enrolled'
  | 'Pending Verification'
  | 'On Hold'
  | 'Dropped / Withdrawn';

export type StudentEnrollmentType =
  | 'New / Freshman'
  | 'Continuing'
  | 'Transferee'
  | 'Returning';

export type EnrollmentFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'select'
  | 'textarea'
  | 'checkbox';

export type EnrollmentFieldSection =
  | 'Personal Information'
  | 'Academic & Program'
  | 'Guardian & Emergency'
  | 'Additional Institutional Info';

export interface EnrollmentCustomField {
  id: string;
  key: string;
  label: string;
  section: EnrollmentFieldSection;
  type: EnrollmentFieldType;
  placeholder?: string;
  options?: string[];
  required: boolean;
  showInTable?: boolean;
  enabled: boolean;
}

export interface EnrollmentRecord {
  id: string;
  enrollmentRef: string;
  userId?: string | null;
  studentId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  fullName: string;
  gender: 'Male' | 'Female' | 'Prefer not to say';
  birthDate?: string;
  email: string;
  contactNumber: string;
  homeAddress: string;
  municipality: string;
  degreeProgram: string;
  yearLevel: string;
  section: string;
  studentType: StudentEnrollmentType;
  academicYear: string;
  semester: string;
  unitsEnrolled: number;
  enrollmentStatus: EnrollmentStatus;
  scholarshipTag?: string;
  dormitoryStatus?: string;
  guardianName: string;
  guardianRelation: string;
  guardianContact: string;
  customFields?: Record<string, string>;
  accountProvisioned: boolean;
  enrolledBy: string;
  enrolledAt: string;
}

export interface EnrollStudentResult {
  enrollment: EnrollmentRecord;
  accountCreated: boolean;
  generatedCredentials?: {
    studentId: string;
    email: string;
    temporaryPassword: string;
  };
}

export interface BulkEnrollRowResult {
  row: number;
  fullName: string;
  studentId: string;
  email: string;
  temporaryPassword?: string;
  status: 'enrolled' | 'error';
  message: string;
}

export type KnowledgeCategory =
  | 'Admissions & Enrollment'
  | 'Academic Programs'
  | 'Campus Policies'
  | 'Student Services'
  | 'Scholarships & Aid'
  | 'Campus Life & Directions';

export interface KnowledgeEntry {
  id: string;
  title: string;
  category: KnowledgeCategory;
  keywords: string;
  answer: string;
  updatedBy: string;
  updatedAt: string;
}
