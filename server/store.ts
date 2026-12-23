import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { MssqlPersistence } from './mssqlStore';
import {
  buildOfficialFormTemplate,
  DOWNLOAD_DOCUMENTS,
  INITIAL_ACTIVITY_PROPOSALS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_DORMITORY_ROOMS,
  INITIAL_ID_CLEARANCE_RECORDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORGANIZATIONS,
  INITIAL_PERSONNEL,
  INITIAL_PORTAL_REQUESTS,
  INITIAL_SCHOLARSHIP_APPLICATIONS,
  SCHOLARSHIP_PROGRAMS,
} from '../src/data/initialData';
import {
  EMPTY_FACULTY_PERMISSIONS,
  FULL_ADMIN_PERMISSIONS,
  type AccountStatus,
  type ActivityProposal,
  type AnnouncementItem,
  type AuditLogEntry,
  type BackendStatus,
  type BulkEnrollRowResult,
  type BulkImportRowResult,
  type DormitoryApplication,
  type DormitoryRoom,
  type DownloadDocument,
  type EnrollmentCustomField,
  type EnrollmentRecord,
  type EnrollmentStatus,
  type EnrollStudentResult,
  type FacultyPermissions,
  type IdClearanceRecord,
  type KnowledgeCategory,
  type KnowledgeEntry,
  type PersonnelMember,
  type PortalNotification,
  type PortalServiceRequest,
  type ResourceAudience,
  type ResourceCategory,
  type ResourceDownloadLog,
  type ScholarshipApplication,
  type ScholarshipAttachment,
  type ScholarshipProgram,
  type ScholarshipStatus,
  type StudentEnrollmentType,
  type StudentOrganization,
  type SystemSettings,
  type UserAccount,
  type UserRole,
} from '../src/types/osa';

export interface CreateUserInput {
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

export interface UpdateUserInput {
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

export interface BootstrapPayload {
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

interface LocalStoredUser extends UserAccount {
  passwordHash: string;
  passwordSalt: string;
}

interface LocalDbSchema {
  users: LocalStoredUser[];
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
  maintenanceMode: false,
  maintenanceTitle: 'Scheduled System Maintenance',
  maintenanceMessage:
    'WVSU-CAF OSA CONNECT is temporarily offline while our team performs system maintenance and database updates. Normal student and faculty portal services will resume shortly.',
  maintenanceExpectedEnd: '',
  maintenanceContact: 'cafosa@wvsu.edu.ph • Office of Student Affairs, WVSU-CAF INAS Building',
  enrollmentCustomFields: [],
  updatedBy: 'System Initialization',
  updatedAt: new Date().toISOString(),
};

function normalizePermissions(
  role: UserRole,
  input?: Partial<FacultyPermissions> | null,
): FacultyPermissions {
  if (role === 'admin') return { ...FULL_ADMIN_PERMISSIONS };
  if (role === 'student') return { ...EMPTY_FACULTY_PERMISSIONS };
  return {
    canManageAnnouncements: Boolean(input?.canManageAnnouncements),
    canManageScholarships: Boolean(input?.canManageScholarships),
    canManageDormitory: Boolean(input?.canManageDormitory),
    canManageOrganizations: Boolean(input?.canManageOrganizations),
    canManageClearances: Boolean(input?.canManageClearances),
    canManagePersonnel: Boolean(input?.canManagePersonnel),
    canManageEnrollment: Boolean(input?.canManageEnrollment),
    canViewReports: Boolean(input?.canViewReports),
    canViewAuditLogs: Boolean(input?.canViewAuditLogs),
  };
}

export function formatShortDate(d = new Date()): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function formatMonthDay(d = new Date()): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

export function nowTimestamp(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash, salt: actualSalt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(hash, 'hex'));
}

function getSessionSecret(): string {
  return process.env.LOCAL_SESSION_SECRET || 'wvsu-caf-osa-connect-local-secret-key';
}

function signLocalToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `local.${payload}.${sig}`;
}

function verifyLocalToken(token: string): string | null {
  if (!token.startsWith('local.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub: string;
      exp: number;
    };
    if (!decoded.sub || Date.now() > decoded.exp) return null;
    return decoded.sub;
  } catch {
    return null;
  }
}

function stripPassword(user: LocalStoredUser): UserAccount {
  const { passwordHash: _h, passwordSalt: _s, ...rest } = user;
  return rest;
}

function isPlaceholder(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  return !trimmed || trimmed.includes('YOUR_PROJECT_REF') || trimmed.includes('YOUR_SUPABASE_');
}

function mapProfileRow(row: Record<string, any>): UserAccount {
  const role = (row.role || 'student') as UserRole;
  return {
    id: String(row.id),
    email: String(row.email || ''),
    fullName: String(row.full_name || ''),
    role,
    status: (row.status || 'active') as AccountStatus,
    studentId: row.student_id || undefined,
    employeeId: row.employee_id || undefined,
    programOrDepartment: String(row.program_or_department || ''),
    yearLevel: row.year_level || undefined,
    adviserOrg: row.adviser_org || undefined,
    dormAssignment: row.dorm_assignment || undefined,
    permissions: normalizePermissions(role, row.permissions),
    mustChangePassword: Boolean(row.must_change_password),
    lastLoginAt: row.last_login_at || null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapSettingsRow(row: Record<string, any> | null): SystemSettings {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    allowSelfRegistration: Boolean(row.allow_self_registration),
    requireAdminApproval: Boolean(row.require_admin_approval),
    allowedEmailDomains: String(row.allowed_email_domains || ''),
    minPasswordLength: Number(row.min_password_length || 8),
    currentAcademicYear: String(row.current_academic_year || DEFAULT_SETTINGS.currentAcademicYear),
    currentSemester: String(row.current_semester || DEFAULT_SETTINGS.currentSemester),
    portalNotice: String(row.portal_notice || ''),
    maintenanceMode: Boolean(row.maintenance_mode),
    maintenanceTitle: String(row.maintenance_title || DEFAULT_SETTINGS.maintenanceTitle),
    maintenanceMessage: String(row.maintenance_message || DEFAULT_SETTINGS.maintenanceMessage),
    maintenanceExpectedEnd: String(row.maintenance_expected_end || ''),
    maintenanceContact: String(row.maintenance_contact || DEFAULT_SETTINGS.maintenanceContact),
    enrollmentCustomFields: Array.isArray(row.enrollment_custom_fields) ? row.enrollment_custom_fields : [],
    updatedBy: row.updated_by || null,
    updatedAt: row.updated_at || null,
  };
}

export class OsaDataStore {
  private supabaseAdmin: SupabaseClient | null = null;
  private supabaseAnon: SupabaseClient | null = null;
  private supabaseUrl: string | undefined;
  private mssql: MssqlPersistence;
  private mssqlActive = false;
  private localDbPath: string;
  private localDb: LocalDbSchema;

  constructor() {
    this.mssql = new MssqlPersistence();

    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!this.mssql.meta.configured && !isPlaceholder(url) && !isPlaceholder(anonKey) && !isPlaceholder(serviceKey)) {
      this.supabaseUrl = url;
      this.supabaseAdmin = createClient(url!, serviceKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      this.supabaseAnon = createClient(url!, anonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
    }

    this.localDbPath = path.resolve(import.meta.dirname, 'data', 'db.json');
    this.localDb = this.loadOrSeedLocalDb();
  }

  public async init(): Promise<void> {
    if (!this.mssql.meta.configured) return;

    try {
      await this.mssql.connect();
      const loaded = await this.mssql.loadSnapshot();
      if (loaded.hasData) {
        const loadedSettings = loaded.data.settings || this.localDb.settings;
        const needsSeedPrograms =
          !loadedSettings.scholarshipProgramsInitialized &&
          (!loaded.data.scholarshipPrograms || loaded.data.scholarshipPrograms.length === 0);

        this.localDb = {
          ...this.localDb,
          ...loaded.data,
          settings: needsSeedPrograms
            ? { ...loadedSettings, scholarshipProgramsInitialized: true }
            : loadedSettings,
          scholarshipPrograms: needsSeedPrograms
            ? SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }))
            : loaded.data.scholarshipPrograms || [],
        };

        if (needsSeedPrograms) {
          await this.mssql.syncNow(this.localDb);
        }
      } else {
        this.localDb.settings = { ...this.localDb.settings, scholarshipProgramsInitialized: true };
        await this.mssql.syncNow(this.localDb);
      }
      this.mssqlActive = true;
      this.supabaseAdmin = null;
      this.supabaseAnon = null;
    } catch (err: any) {
      this.mssqlActive = false;
      console.error(
        `[WVSU-CAF OSA API] Failed to connect to Somee MS SQL Server (${this.mssql.meta.server}/${this.mssql.meta.database}):`,
        err?.message || err,
      );
    }
  }

  public async close(): Promise<void> {
    if (this.mssqlActive) {
      await this.mssql.waitForPendingSync();
      await this.mssql.close();
    }
  }

  public getBackendStatus(): BackendStatus {
    return {
      mode: this.mssqlActive ? 'mssql' : this.supabaseAdmin ? 'supabase' : 'local',
      supabaseConfigured: Boolean(this.supabaseAdmin),
      supabaseUrl: this.supabaseUrl,
      mssqlConfigured: this.mssql.meta.configured,
      mssqlServer: this.mssql.meta.server,
      mssqlDatabase: this.mssql.meta.database,
      mssqlError: this.mssql.getLastError(),
    };
  }

  public isSupabaseMode(): boolean {
    return !this.mssqlActive && Boolean(this.supabaseAdmin && this.supabaseAnon);
  }

  public isMssqlMode(): boolean {
    return this.mssqlActive && this.mssql.isConnected();
  }

  private buildSeededEnrollments(now: string): EnrollmentRecord[] {
    return [
      {
        id: 'enr-seed-1',
        enrollmentRef: 'ENR-2026-0142',
        userId: 'usr-stu-1',
        studentId: '2024-0142-CAF',
        firstName: 'Maria Clara',
        middleName: 'Reyes',
        lastName: 'Santos',
        fullName: 'Maria Clara Reyes Santos',
        gender: 'Female',
        birthDate: '2005-04-18',
        email: 'maria.santos@wvsu.edu.ph',
        contactNumber: '0917-542-8190',
        homeAddress: 'Brgy. Poblacion Ilaya',
        municipality: 'Lambunao, Iloilo',
        degreeProgram: 'BS Agriculture',
        yearLevel: '3rd Year',
        section: 'A',
        studentType: 'Continuing',
        academicYear: 'AY 2026–2027',
        semester: 'Second Semester',
        unitsEnrolled: 21,
        enrollmentStatus: 'Officially Enrolled',
        scholarshipTag: 'CHED TES',
        dormitoryStatus: 'Hall B • Room 204',
        guardianName: 'Elena R. Santos',
        guardianRelation: 'Mother',
        guardianContact: '0918-231-4402',
        accountProvisioned: true,
        enrolledBy: 'Charie T. Lanada',
        enrolledAt: now,
      },
      {
        id: 'enr-seed-2',
        enrollmentRef: 'ENR-2026-0089',
        userId: 'usr-stu-2',
        studentId: '2025-0089-CAF',
        firstName: 'Juan',
        middleName: 'Mendoza',
        lastName: 'Dela Cruz',
        fullName: 'Juan Mendoza Dela Cruz',
        gender: 'Male',
        birthDate: '2006-08-09',
        email: 'juan.delacruz@wvsu.edu.ph',
        contactNumber: '0927-884-1203',
        homeAddress: 'Brgy. Jayobo',
        municipality: 'Lambunao, Iloilo',
        degreeProgram: 'BS Forestry',
        yearLevel: '2nd Year',
        section: 'A',
        studentType: 'Continuing',
        academicYear: 'AY 2026–2027',
        semester: 'Second Semester',
        unitsEnrolled: 22,
        enrollmentStatus: 'Officially Enrolled',
        scholarshipTag: 'CHED TDP',
        dormitoryStatus: 'Off-Campus',
        guardianName: 'Roberto M. Dela Cruz',
        guardianRelation: 'Father',
        guardianContact: '0919-602-7741',
        accountProvisioned: true,
        enrolledBy: 'Charie T. Lanada',
        enrolledAt: now,
      },
    ];
  }

  private buildSeededKnowledgeBase(now: string): KnowledgeEntry[] {
    return [
      {
        id: 'kb-programs',
        title: 'Undergraduate Degree Programs Offered at WVSU-CAF',
        category: 'Academic Programs',
        keywords: 'courses, programs, degrees, majors, bs agriculture, bs forestry, agribusiness, engineering, offer',
        answer:
          'West Visayas State University — College of Agriculture and Forestry (Lambunao, Iloilo) offers four primary undergraduate degree programs:\n- **Bachelor of Science in Agriculture (BSA)** — specializations in Crop Science, Animal Science, and Soil Science\n- **Bachelor of Science in Forestry (BSF)** — forest ecosystem management, conservation, and watershed stewardship\n- **Bachelor of Science in Agribusiness (BSAB)** — agricultural enterprise, cooperative management, and farm-to-market economics\n- **Bachelor of Science in Agricultural & Biosystems Engineering (BSABE)** — farm mechanization, irrigation, and sustainable biosystems',
        updatedBy: 'Charie T. Lanada',
        updatedAt: now,
      },
      {
        id: 'kb-admissions',
        title: 'Freshman Admission & Enrollment Requirements',
        category: 'Admissions & Enrollment',
        keywords: 'admission, requirements, freshman, incoming, enroll, documents, transferee, cor, portal account',
        answer:
          'Incoming freshmen and transferees enrolling at WVSU-CAF must prepare:\n- Original Form 138 / SF9 (Senior High School Report Card) or Honorable Dismissal & TOR for transferees\n- Certificate of Good Moral Character from the previous school\n- Photocopy of PSA Birth Certificate\n- Two (2) recent 2×2 ID photos with white background\n- Official WVSU Admission Notice / Entrance Test Result\n\nOnce officially enrolled through the WVSU-CAF Enrollment System, your **Student ID, WVSU email, and initial Student Portal login credentials** are generated automatically.',
        updatedBy: 'Charie T. Lanada',
        updatedAt: now,
      },
      {
        id: 'kb-vision',
        title: 'WVSU Vision, Mission & Institutional Core Values',
        category: 'Campus Policies',
        keywords: 'vision, mission, core values, motto, philosophy, excellence, service, innovation',
        answer:
          '- **University Vision:** "A global research university that shapes generations."\n- **University Mission:** "We empower lifelong learners as agents of value — delivering impactful research, responsive extension programs, and compassionate healthcare services."\n- **Core Values:** **Excellence**, **Creativity and Innovation**, and **Service**.\n- **OSA Motto:** Empowering Students, Enriching Lives, Building Future Leaders.',
        updatedBy: 'Charie T. Lanada',
        updatedAt: now,
      },
      {
        id: 'kb-uniform',
        title: 'Prescribed Campus Uniform, Dress Code & Student ID Policy',
        category: 'Campus Policies',
        keywords: 'uniform, dress code, id, wear, lanyard, attire, gate, lost id',
        answer:
          'All bonafide WVSU-CAF students must wear their **official WVSU-CAF Student ID** visibly upon entering the campus and while transacting with university offices. Prescribed college uniforms are observed Monday through Thursday; wash-day / organization shirts with appropriate academic attire are permitted on Fridays unless an official event requires uniform. For a lost or damaged ID, submit an online replacement request under **ID & Clearances** and present your Certificate of Registration (COR) at **OSA Window 1**.',
        updatedBy: 'Jhon Sthephen L. Larroza',
        updatedAt: now,
      },
      {
        id: 'kb-location',
        title: 'Campus Location, Directions & OSA Office Hours',
        category: 'Campus Life & Directions',
        keywords: 'location, address, directions, where, lambunao, jayobo, office hours, schedule, email, phone',
        answer:
          '- **Campus Address:** West Visayas State University — College of Agriculture and Forestry, **Barangay Jayobo, Lambunao, Iloilo**\n- **OSA Office Hours:** Monday to Friday, **8:00 AM – 5:00 PM** (No Noon Break; closed on weekends and declared holidays)\n- **Official Email:** `cafosa@wvsu.edu.ph`\n- **How to get here:** From Iloilo City (Tagbak / Ungka Terminal), take a Lambunao-bound bus or jeepney to Lambunao town proper, then a short tricycle ride to WVSU-CAF Barangay Jayobo.',
        updatedBy: 'Charie T. Lanada',
        updatedAt: now,
      },
      {
        id: 'kb-grading',
        title: 'Academic Standing, Units Load & Scholarship Retention',
        category: 'Academic Programs',
        keywords: 'grades, grading, gwa, units, load, retention, probation, scholarship grade, passing',
        answer:
          'Regular undergraduate students typically carry **18 to 24 academic units** per semester based on their curriculum checklist. To maintain merit-based WVSU Academic Excellence Scholarships and CHED TES/TDP grants, students must remain enrolled full-time with **no failing or incomplete grades** and submit certified grade slips and their updated Certificate of Registration (COR) every semester via the **Scholarship Desk**.',
        updatedBy: 'Ella Mae L. Larupay',
        updatedAt: now,
      },
      {
        id: 'kb-welfare',
        title: 'Anti-Hazing (RA 11053), Safe Spaces & Guidance Support',
        category: 'Student Services',
        keywords: 'hazing, bullying, harassment, counseling, mental health, guidance, safe spaces, report, confidential',
        answer:
          'WVSU-CAF enforces zero tolerance for hazing (RA 11053), bullying, and campus harassment. Students experiencing academic stress, personal concerns, or safety incidents can:\n- File a **100% confidential or anonymous report** under **Welfare & Guidance**\n- Book an in-person or online consultation with **Guidance Facilitator Chriztine E. Sibag** (`cafosa@wvsu.edu.ph`)\nAll welfare disclosures are strictly protected under the **Philippine Data Privacy Act of 2012 (RA 10173)**.',
        updatedBy: 'Chriztine E. Sibag',
        updatedAt: now,
      },
      {
        id: 'kb-password',
        title: 'Portal Login Help & Forgotten Password Recovery',
        category: 'Student Services',
        keywords: 'password, forgot, reset, login, cannot sign in, account locked, suspended, student id',
        answer:
          'Students can sign in using either their **Student ID** (e.g., `2024-0142-CAF`) or their **WVSU email address**. Faculty can sign in using their **Employee ID** or email.\n- **First-time login:** After enrollment or admin provisioning, you will be automatically prompted to replace your temporary password with a private password.\n- **Forgot password or suspended account:** Visit **OSA Window 1** or email `cafosa@wvsu.edu.ph` so the OSA Administrator can issue a verified password reset through **Admin Accounts & Settings**.',
        updatedBy: 'Charie T. Lanada',
        updatedAt: now,
      },
    ];
  }

  private loadOrSeedLocalDb(): LocalDbSchema {
    try {
      if (fs.existsSync(this.localDbPath)) {
        const raw = fs.readFileSync(this.localDbPath, 'utf8');
        const parsed = JSON.parse(raw) as LocalDbSchema;
        let dirty = false;
        if (!Array.isArray(parsed.enrollments)) {
          parsed.enrollments = this.buildSeededEnrollments(new Date().toISOString());
          dirty = true;
        }
        if (!Array.isArray(parsed.resources)) {
          parsed.resources = DOWNLOAD_DOCUMENTS.map((d) => ({ ...d }));
          dirty = true;
        }
        if (!Array.isArray(parsed.knowledgeBase)) {
          parsed.knowledgeBase = this.buildSeededKnowledgeBase(new Date().toISOString());
          dirty = true;
        }
        if (!Array.isArray(parsed.scholarshipPrograms)) {
          parsed.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
          dirty = true;
        }
        if (dirty) this.saveLocalDb(parsed);
        return parsed;
      }
    } catch {
      // Fall through to seed
    }

    const adminCreds = hashPassword('Admin@2026');
    const facultyCreds = hashPassword('Faculty@2026');
    const coordCreds = hashPassword('Faculty@2026');
    const studentCreds = hashPassword('Student@2026');
    const student2Creds = hashPassword('Student@2026');

    const now = new Date().toISOString();
    const seededUsers: LocalStoredUser[] = [
      {
        id: 'usr-admin-1',
        email: 'admin@wvsu.edu.ph',
        fullName: 'Charie T. Lanada',
        role: 'admin',
        status: 'active',
        employeeId: 'ADM-2026-001',
        programOrDepartment: 'Office of Student Affairs',
        permissions: { ...FULL_ADMIN_PERMISSIONS },
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        passwordHash: adminCreds.hash,
        passwordSalt: adminCreds.salt,
      },
      {
        id: 'usr-fac-1',
        email: 'ella.larupay@wvsu.edu.ph',
        fullName: 'Ella Mae L. Larupay',
        role: 'faculty',
        status: 'active',
        employeeId: 'FAC-2026-001',
        programOrDepartment: 'Department of Agriculture',
        adviserOrg: 'CAF Agro-Society',
        permissions: {
          ...EMPTY_FACULTY_PERMISSIONS,
          canManageScholarships: true,
          canManageAnnouncements: true,
          canViewReports: true,
        },
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        passwordHash: coordCreds.hash,
        passwordSalt: coordCreds.salt,
      },
      {
        id: 'usr-fac-2',
        email: 'faculty@wvsu.edu.ph',
        fullName: 'Prof. Ramon D. Villanueva',
        role: 'faculty',
        status: 'active',
        employeeId: 'FAC-2026-002',
        programOrDepartment: 'Department of Forestry',
        adviserOrg: 'Forestry Guild of WVSU-CAF',
        permissions: { ...EMPTY_FACULTY_PERMISSIONS },
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        passwordHash: facultyCreds.hash,
        passwordSalt: facultyCreds.salt,
      },
      {
        id: 'usr-stu-1',
        email: 'maria.santos@wvsu.edu.ph',
        fullName: 'Maria Clara Santos',
        role: 'student',
        status: 'active',
        studentId: '2024-0142-CAF',
        programOrDepartment: 'BS Agriculture',
        yearLevel: '3rd Year',
        adviserOrg: 'CAF Agro-Society (Active)',
        dormAssignment: 'Hall B • Room 204',
        permissions: { ...EMPTY_FACULTY_PERMISSIONS },
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        passwordHash: studentCreds.hash,
        passwordSalt: studentCreds.salt,
      },
      {
        id: 'usr-stu-2',
        email: 'juan.delacruz@wvsu.edu.ph',
        fullName: 'Juan M. Dela Cruz',
        role: 'student',
        status: 'active',
        studentId: '2025-0089-CAF',
        programOrDepartment: 'BS Forestry',
        yearLevel: '2nd Year',
        adviserOrg: 'Forestry Guild of WVSU-CAF',
        dormAssignment: 'Off-Campus',
        permissions: { ...EMPTY_FACULTY_PERMISSIONS },
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        passwordHash: student2Creds.hash,
        passwordSalt: student2Creds.salt,
      },
    ];

    const db: LocalDbSchema = {
      users: seededUsers,
      settings: { ...DEFAULT_SETTINGS, scholarshipProgramsInitialized: true },
      announcements: [...INITIAL_ANNOUNCEMENTS],
      scholarshipPrograms: SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p })),
      scholarshipApplications: INITIAL_SCHOLARSHIP_APPLICATIONS.map((item) =>
        item.studentId === '2024-0142-CAF' ? { ...item, userId: 'usr-stu-1' } : item,
      ),
      personnel: [...INITIAL_PERSONNEL],
      organizations: [...INITIAL_ORGANIZATIONS],
      activityProposals: [...INITIAL_ACTIVITY_PROPOSALS],
      dormitoryRooms: [...INITIAL_DORMITORY_ROOMS],
      dormitoryApplications: [],
      idClearanceRecords: [...INITIAL_ID_CLEARANCE_RECORDS],
      notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n, userId: 'usr-stu-1' })),
      portalRequests: INITIAL_PORTAL_REQUESTS.map((r) => ({ ...r, userId: 'usr-stu-1' })),
      auditLogs: [...INITIAL_AUDIT_LOGS],
      enrollments: this.buildSeededEnrollments(now),
      resources: DOWNLOAD_DOCUMENTS.map((d) => ({ ...d })),
      knowledgeBase: this.buildSeededKnowledgeBase(now),
    };

    this.saveLocalDb(db);
    return db;
  }

  private saveLocalDb(db: LocalDbSchema = this.localDb): void {
    if (this.isMssqlMode()) {
      void this.mssql.queueSync(db);
      return;
    }
    const dir = path.dirname(this.localDbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.localDbPath, JSON.stringify(db, null, 2), 'utf8');
  }

  // ==========================================================================
  // Authentication & Session Verification
  // ==========================================================================

  public async verifyAccessToken(token: string): Promise<UserAccount | null> {
    if (!token) return null;

    if (this.isSupabaseMode()) {
      const { data, error } = await this.supabaseAdmin!.auth.getUser(token);
      if (error || !data.user) return null;
      const { data: profile, error: profErr } = await this.supabaseAdmin!
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profErr || !profile) return null;
      return mapProfileRow(profile);
    }

    const userId = verifyLocalToken(token);
    if (!userId) return null;
    const found = this.localDb.users.find((u) => u.id === userId);
    return found ? stripPassword(found) : null;
  }

  public async login(
    identifier: string,
    password: string,
    expectedRole?: UserRole,
  ): Promise<{ token: string; user: UserAccount }> {
    const normalized = identifier.trim().toLowerCase();
    if (!normalized || !password) {
      throw new Error('Please enter your email or ID number and password.');
    }

    const portalLabelForRole = (r: UserRole) =>
      r === 'admin'
        ? 'OSA Administrator Login'
        : r === 'faculty'
          ? 'Faculty & Staff Login'
          : 'Student Login';

    if (this.isSupabaseMode()) {
      // Resolve email from email, student_id, or employee_id
      let email = normalized;
      if (!normalized.includes('@')) {
        const { data: matched } = await this.supabaseAdmin!
          .from('profiles')
          .select('email')
          .or(`student_id.ilike.${identifier.trim()},employee_id.ilike.${identifier.trim()}`)
          .maybeSingle();
        if (!matched?.email) {
          throw new Error('Invalid ID number or password.');
        }
        email = String(matched.email).toLowerCase();
      }

      const { data: authData, error: authErr } = await this.supabaseAnon!.auth.signInWithPassword({
        email,
        password,
      });

      if (authErr || !authData.session || !authData.user) {
        throw new Error('Invalid email/ID or password.');
      }

      const { data: profileRow, error: profErr } = await this.supabaseAdmin!
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profErr || !profileRow) {
        throw new Error('Account profile not found. Please contact the OSA Administrator.');
      }

      const user = mapProfileRow(profileRow);
      if (expectedRole && user.role !== expectedRole) {
        throw new Error(
          `This account belongs to ${portalLabelForRole(user.role)}. Please sign in through the ${portalLabelForRole(user.role)} portal.`,
        );
      }
      if (user.status === 'pending') {
        throw new Error('Your account is pending approval by the OSA Administrator.');
      }
      if (user.status === 'suspended') {
        throw new Error('Your account has been suspended. Please contact the Office of Student Affairs.');
      }

      await this.supabaseAdmin!
        .from('profiles')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', user.id);

      await this.logAuditEvent(`Signed in to portal (${user.email})`, user.fullName, user.role.toUpperCase());

      return { token: authData.session.access_token, user: { ...user, lastLoginAt: new Date().toISOString() } };
    }

    // Local / Somee MSSQL mode
    const found = this.localDb.users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        (u.studentId && u.studentId.toLowerCase() === normalized) ||
        (u.employeeId && u.employeeId.toLowerCase() === normalized),
    );

    if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      throw new Error('Invalid email/ID or password.');
    }
    if (expectedRole && found.role !== expectedRole) {
      throw new Error(
        `This account belongs to ${portalLabelForRole(found.role)}. Please sign in through the ${portalLabelForRole(found.role)} portal.`,
      );
    }
    if (found.status === 'pending') {
      throw new Error('Your account is pending approval by the OSA Administrator.');
    }
    if (found.status === 'suspended') {
      throw new Error('Your account has been suspended. Please contact the Office of Student Affairs.');
    }

    found.lastLoginAt = new Date().toISOString();
    this.saveLocalDb();
    await this.logAuditEvent(`Signed in to portal (${found.email})`, found.fullName, found.role.toUpperCase());

    return { token: signLocalToken(found.id), user: stripPassword(found) };
  }

  public async selfRegister(input: {
    email: string;
    password: string;
    fullName: string;
    role: 'student' | 'faculty';
    idNumber: string;
    programOrDepartment: string;
    yearLevel?: string;
  }): Promise<{ user: UserAccount; requiresApproval: boolean; token?: string }> {
    const settings = await this.getSettings();
    if (!settings.allowSelfRegistration) {
      throw new Error('Self-registration is currently disabled by the OSA Administrator.');
    }

    const email = input.email.trim().toLowerCase();
    if (settings.allowedEmailDomains.trim()) {
      const allowed = settings.allowedEmailDomains
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean);
      const domain = email.split('@')[1] || '';
      if (allowed.length > 0 && !allowed.includes(domain)) {
        throw new Error(`Registration is restricted to institutional email domains: ${allowed.join(', ')}`);
      }
    }

    if (input.password.length < settings.minPasswordLength) {
      throw new Error(`Password must be at least ${settings.minPasswordLength} characters long.`);
    }

    const status: AccountStatus = settings.requireAdminApproval ? 'pending' : 'active';
    const created = await this.createUser(
      {
        email,
        password: input.password,
        fullName: input.fullName.trim(),
        role: input.role,
        status,
        studentId: input.role === 'student' ? input.idNumber.trim() : undefined,
        employeeId: input.role === 'faculty' ? input.idNumber.trim() : undefined,
        programOrDepartment: input.programOrDepartment.trim(),
        yearLevel: input.role === 'student' ? input.yearLevel?.trim() : undefined,
        mustChangePassword: false,
      },
      { fullName: input.fullName.trim(), role: 'Self-Registration' },
    );

    if (status === 'active') {
      const loginRes = await this.login(email, input.password);
      return { user: loginRes.user, requiresApproval: false, token: loginRes.token };
    }

    return { user: created, requiresApproval: true };
  }

  public async changeOwnPassword(user: UserAccount, currentPassword: string, newPassword: string): Promise<void> {
    const settings = await this.getSettings();
    if (newPassword.length < settings.minPasswordLength) {
      throw new Error(`New password must be at least ${settings.minPasswordLength} characters.`);
    }

    if (this.isSupabaseMode()) {
      // Verify current password first
      const { error: checkErr } = await this.supabaseAnon!.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (checkErr) {
        throw new Error('Current password is incorrect.');
      }
      const { error: updErr } = await this.supabaseAdmin!.auth.admin.updateUserById(user.id, {
        password: newPassword,
      });
      if (updErr) throw new Error(updErr.message);

      await this.supabaseAdmin!
        .from('profiles')
        .update({ must_change_password: false })
        .eq('id', user.id);

      await this.logAuditEvent('Updated personal account password', user.fullName, user.role.toUpperCase());
      return;
    }

    const found = this.localDb.users.find((u) => u.id === user.id);
    if (!found) throw new Error('Account not found.');
    if (!verifyPassword(currentPassword, found.passwordHash, found.passwordSalt)) {
      throw new Error('Current password is incorrect.');
    }
    const { hash, salt } = hashPassword(newPassword);
    found.passwordHash = hash;
    found.passwordSalt = salt;
    found.mustChangePassword = false;
    this.saveLocalDb();
    await this.logAuditEvent('Updated personal account password', user.fullName, user.role.toUpperCase());
  }

  // ==========================================================================
  // Admin: User Account Management & System Settings
  // ==========================================================================

  public async listUsers(): Promise<UserAccount[]> {
    if (this.isSupabaseMode()) {
      const { data, error } = await this.supabaseAdmin!
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map(mapProfileRow);
    }
    return this.localDb.users.map(stripPassword);
  }

  public async createUser(
    input: CreateUserInput,
    actor: { fullName: string; role: string },
  ): Promise<UserAccount> {
    const email = input.email.trim().toLowerCase();
    if (!email || !email.includes('@')) throw new Error('A valid email address is required.');
    if (!input.fullName.trim()) throw new Error('Full name is required.');
    if (!input.password || input.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const role = input.role;
    const status: AccountStatus = input.status || 'active';
    const permissions = normalizePermissions(role, input.permissions);

    if (this.isSupabaseMode()) {
      const { data: createdAuth, error: authErr } = await this.supabaseAdmin!.auth.admin.createUser({
        email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.fullName.trim(), role },
        ban_duration: status === 'suspended' ? '876000h' : 'none',
      });
      if (authErr || !createdAuth.user) {
        throw new Error(authErr?.message || 'Failed to create Supabase Auth user.');
      }

      const profileInsert = {
        id: createdAuth.user.id,
        email,
        full_name: input.fullName.trim(),
        role,
        status,
        student_id: input.studentId?.trim() || null,
        employee_id: input.employeeId?.trim() || null,
        program_or_department: input.programOrDepartment?.trim() || '',
        year_level: input.yearLevel?.trim() || '',
        adviser_org: input.adviserOrg?.trim() || '',
        dorm_assignment: input.dormAssignment?.trim() || '',
        permissions,
        must_change_password: input.mustChangePassword ?? true,
      };

      const { data: profileRow, error: profErr } = await this.supabaseAdmin!
        .from('profiles')
        .insert(profileInsert)
        .select('*')
        .single();

      if (profErr || !profileRow) {
        // Rollback auth user on profile constraint violation (e.g. duplicate student_id)
        await this.supabaseAdmin!.auth.admin.deleteUser(createdAuth.user.id);
        throw new Error(profErr?.message || 'Failed to save user profile.');
      }

      await this.logAuditEvent(
        `Created ${role} account for ${input.fullName.trim()} (${email})`,
        actor.fullName,
        actor.role,
      );
      return mapProfileRow(profileRow);
    }

    // Local mode
    if (this.localDb.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error(`An account with email "${email}" already exists.`);
    }
    if (
      input.studentId?.trim() &&
      this.localDb.users.some((u) => u.studentId?.toLowerCase() === input.studentId!.trim().toLowerCase())
    ) {
      throw new Error(`Student ID "${input.studentId.trim()}" is already registered.`);
    }
    if (
      input.employeeId?.trim() &&
      this.localDb.users.some((u) => u.employeeId?.toLowerCase() === input.employeeId!.trim().toLowerCase())
    ) {
      throw new Error(`Employee ID "${input.employeeId.trim()}" is already registered.`);
    }

    const { hash, salt } = hashPassword(input.password);
    const newUser: LocalStoredUser = {
      id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      email,
      fullName: input.fullName.trim(),
      role,
      status,
      studentId: input.studentId?.trim() || undefined,
      employeeId: input.employeeId?.trim() || undefined,
      programOrDepartment: input.programOrDepartment?.trim() || '',
      yearLevel: input.yearLevel?.trim() || undefined,
      adviserOrg: input.adviserOrg?.trim() || undefined,
      dormAssignment: input.dormAssignment?.trim() || undefined,
      permissions,
      mustChangePassword: input.mustChangePassword ?? true,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    };

    this.localDb.users.unshift(newUser);
    this.saveLocalDb();
    await this.logAuditEvent(
      `Created ${role} account for ${newUser.fullName} (${newUser.email})`,
      actor.fullName,
      actor.role,
    );
    return stripPassword(newUser);
  }

  public async bulkImportCsv(
    csvText: string,
    defaultPassword: string,
    actor: { fullName: string; role: string },
  ): Promise<{ createdCount: number; errorCount: number; results: BulkImportRowResult[] }> {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one account row.');
    }

    const parseCsvLine = (line: string): string[] => {
      const cols: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === ',' && !inQuotes) {
          cols.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cols.push(cur.trim());
      return cols;
    };

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));

    const iFullName = idx(['fullname', 'name']);
    const iEmail = idx(['email', 'wvsuemail']);
    const iRole = idx(['role', 'accounttype', 'type']);
    const iIdNum = idx(['idnumber', 'studentid', 'employeeid', 'id']);
    const iProgram = idx(['program', 'department', 'programordepartment', 'course']);
    const iYear = idx(['yearlevel', 'year']);
    const iPassword = idx(['password', 'initialpassword']);

    if (iFullName === -1 || iEmail === -1) {
      throw new Error('CSV header must include at least "full_name" and "email" columns.');
    }

    const results: BulkImportRowResult[] = [];
    let createdCount = 0;
    let errorCount = 0;

    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const fullName = cols[iFullName] || '';
      const email = cols[iEmail] || '';
      const rawRole = (iRole !== -1 ? cols[iRole] : 'student').toLowerCase();
      const role: UserRole =
        rawRole === 'faculty' || rawRole === 'teacher' || rawRole === 'instructor'
          ? 'faculty'
          : rawRole === 'admin'
          ? 'admin'
          : 'student';
      const idNumber = iIdNum !== -1 ? cols[iIdNum] : '';
      const programOrDepartment = iProgram !== -1 ? cols[iProgram] : '';
      const yearLevel = iYear !== -1 ? cols[iYear] : '';
      const password = (iPassword !== -1 && cols[iPassword]) || defaultPassword || 'WvsuCaf@2026';

      try {
        await this.createUser(
          {
            email,
            password,
            fullName,
            role,
            status: 'active',
            studentId: role === 'student' ? idNumber || undefined : undefined,
            employeeId: role !== 'student' ? idNumber || undefined : undefined,
            programOrDepartment,
            yearLevel: role === 'student' ? yearLevel || undefined : undefined,
            mustChangePassword: true,
          },
          actor,
        );
        createdCount++;
        results.push({
          row: r + 1,
          email,
          fullName,
          role,
          status: 'created',
          message: 'Account created (password change required on first login)',
        });
      } catch (err: any) {
        errorCount++;
        results.push({
          row: r + 1,
          email,
          fullName,
          role,
          status: 'error',
          message: err?.message || 'Failed to create row',
        });
      }
    }

    await this.logAuditEvent(
      `Bulk CSV account import completed: ${createdCount} created, ${errorCount} skipped/errors`,
      actor.fullName,
      actor.role,
    );

    return { createdCount, errorCount, results };
  }

  public async updateUser(
    userId: string,
    updates: UpdateUserInput,
    actor: { id: string; fullName: string; role: string },
  ): Promise<UserAccount> {
    if (this.isSupabaseMode()) {
      const { data: existing, error: getErr } = await this.supabaseAdmin!
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (getErr || !existing) throw new Error('User account not found.');

      const nextRole = updates.role ?? (existing.role as UserRole);
      const nextStatus = updates.status ?? (existing.status as AccountStatus);
      const nextPermissions = normalizePermissions(nextRole, {
        ...(existing.permissions || {}),
        ...(updates.permissions || {}),
      });

      if (userId === actor.id && (nextRole !== 'admin' || nextStatus !== 'active')) {
        throw new Error('You cannot demote or suspend your own active Administrator account.');
      }

      // Sync Supabase Auth ban state with suspended status
      if (updates.status !== undefined) {
        await this.supabaseAdmin!.auth.admin.updateUserById(userId, {
          ban_duration: nextStatus === 'suspended' ? '876000h' : 'none',
        });
      }

      const patch: Record<string, any> = {
        role: nextRole,
        status: nextStatus,
        permissions: nextPermissions,
      };
      if (updates.fullName !== undefined) patch.full_name = updates.fullName.trim();
      if (updates.studentId !== undefined) patch.student_id = updates.studentId.trim() || null;
      if (updates.employeeId !== undefined) patch.employee_id = updates.employeeId.trim() || null;
      if (updates.programOrDepartment !== undefined)
        patch.program_or_department = updates.programOrDepartment.trim();
      if (updates.yearLevel !== undefined) patch.year_level = updates.yearLevel.trim();
      if (updates.adviserOrg !== undefined) patch.adviser_org = updates.adviserOrg.trim();
      if (updates.dormAssignment !== undefined) patch.dorm_assignment = updates.dormAssignment.trim();
      if (updates.mustChangePassword !== undefined) patch.must_change_password = updates.mustChangePassword;

      const { data: updated, error: updErr } = await this.supabaseAdmin!
        .from('profiles')
        .update(patch)
        .eq('id', userId)
        .select('*')
        .single();
      if (updErr || !updated) throw new Error(updErr?.message || 'Failed to update account.');

      await this.logAuditEvent(
        `Updated account ${updated.full_name} (${updated.email}) — role: ${nextRole}, status: ${nextStatus}`,
        actor.fullName,
        actor.role,
      );
      return mapProfileRow(updated);
    }

    const found = this.localDb.users.find((u) => u.id === userId);
    if (!found) throw new Error('User account not found.');

    const nextRole = updates.role ?? found.role;
    const nextStatus = updates.status ?? found.status;
    if (userId === actor.id && (nextRole !== 'admin' || nextStatus !== 'active')) {
      throw new Error('You cannot demote or suspend your own active Administrator account.');
    }

    if (updates.fullName !== undefined) found.fullName = updates.fullName.trim();
    found.role = nextRole;
    found.status = nextStatus;
    if (updates.studentId !== undefined) found.studentId = updates.studentId.trim() || undefined;
    if (updates.employeeId !== undefined) found.employeeId = updates.employeeId.trim() || undefined;
    if (updates.programOrDepartment !== undefined)
      found.programOrDepartment = updates.programOrDepartment.trim();
    if (updates.yearLevel !== undefined) found.yearLevel = updates.yearLevel.trim() || undefined;
    if (updates.adviserOrg !== undefined) found.adviserOrg = updates.adviserOrg.trim() || undefined;
    if (updates.dormAssignment !== undefined)
      found.dormAssignment = updates.dormAssignment.trim() || undefined;
    if (updates.mustChangePassword !== undefined) found.mustChangePassword = updates.mustChangePassword;

    found.permissions = normalizePermissions(nextRole, {
      ...found.permissions,
      ...(updates.permissions || {}),
    });

    this.saveLocalDb();
    await this.logAuditEvent(
      `Updated account ${found.fullName} (${found.email}) — role: ${found.role}, status: ${found.status}`,
      actor.fullName,
      actor.role,
    );
    return stripPassword(found);
  }

  public async resetUserPassword(
    userId: string,
    newPassword: string,
    mustChangePassword: boolean,
    actor: { fullName: string; role: string },
  ): Promise<void> {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Temporary password must be at least 6 characters.');
    }

    if (this.isSupabaseMode()) {
      const { data: profile } = await this.supabaseAdmin!
        .from('profiles')
        .select('full_name, email')
        .eq('id', userId)
        .single();
      const { error } = await this.supabaseAdmin!.auth.admin.updateUserById(userId, {
        password: newPassword,
      });
      if (error) throw new Error(error.message);
      await this.supabaseAdmin!
        .from('profiles')
        .update({ must_change_password: mustChangePassword })
        .eq('id', userId);
      await this.logAuditEvent(
        `Reset password for ${profile?.full_name || userId} (${profile?.email || ''})`,
        actor.fullName,
        actor.role,
      );
      return;
    }

    const found = this.localDb.users.find((u) => u.id === userId);
    if (!found) throw new Error('User account not found.');
    const { hash, salt } = hashPassword(newPassword);
    found.passwordHash = hash;
    found.passwordSalt = salt;
    found.mustChangePassword = mustChangePassword;
    this.saveLocalDb();
    await this.logAuditEvent(
      `Reset password for ${found.fullName} (${found.email})`,
      actor.fullName,
      actor.role,
    );
  }

  public async deleteUser(
    userId: string,
    actor: { id: string; fullName: string; role: string },
  ): Promise<void> {
    if (userId === actor.id) {
      throw new Error('You cannot delete your own currently logged-in Administrator account.');
    }

    if (this.isSupabaseMode()) {
      const { data: profile } = await this.supabaseAdmin!
        .from('profiles')
        .select('full_name, email')
        .eq('id', userId)
        .single();
      const { error } = await this.supabaseAdmin!.auth.admin.deleteUser(userId);
      if (error) throw new Error(error.message);
      await this.logAuditEvent(
        `Deleted account ${profile?.full_name || userId} (${profile?.email || ''})`,
        actor.fullName,
        actor.role,
      );
      return;
    }

    const idx = this.localDb.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User account not found.');
    const [removed] = this.localDb.users.splice(idx, 1);
    this.saveLocalDb();
    await this.logAuditEvent(
      `Deleted account ${removed.fullName} (${removed.email})`,
      actor.fullName,
      actor.role,
    );
  }

  public async getSettings(): Promise<SystemSettings> {
    if (this.isSupabaseMode()) {
      const { data } = await this.supabaseAdmin!.from('system_settings').select('*').eq('id', 1).maybeSingle();
      return mapSettingsRow(data);
    }
    return { ...this.localDb.settings };
  }

  public async updateSettings(
    patch: Partial<SystemSettings>,
    actor: { fullName: string; role: string },
  ): Promise<SystemSettings> {
    if (this.isSupabaseMode()) {
      const current = await this.getSettings();
      const next: SystemSettings = {
        ...current,
        ...patch,
        updatedBy: actor.fullName,
        updatedAt: new Date().toISOString(),
      };
      const { data, error } = await this.supabaseAdmin!
        .from('system_settings')
        .upsert({
          id: 1,
          allow_self_registration: next.allowSelfRegistration,
          require_admin_approval: next.requireAdminApproval,
          allowed_email_domains: next.allowedEmailDomains,
          min_password_length: next.minPasswordLength,
          current_academic_year: next.currentAcademicYear,
          current_semester: next.currentSemester,
          portal_notice: next.portalNotice,
          updated_by: actor.fullName,
          updated_at: next.updatedAt,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      await this.logAuditEvent(
        `Updated system auth & portal settings (Self-Signup: ${next.allowSelfRegistration ? 'Enabled' : 'Disabled'})`,
        actor.fullName,
        actor.role,
      );
      return mapSettingsRow(data);
    }

    const prevMaint = Boolean(this.localDb.settings.maintenanceMode);
    this.localDb.settings = {
      ...DEFAULT_SETTINGS,
      ...this.localDb.settings,
      ...patch,
      updatedBy: actor.fullName,
      updatedAt: new Date().toISOString(),
    };
    this.saveLocalDb();
    const nextMaint = Boolean(this.localDb.settings.maintenanceMode);
    const maintNote =
      prevMaint !== nextMaint
        ? nextMaint
          ? ' — ACTIVATED SYSTEM MAINTENANCE / SHUTDOWN MODE'
          : ' — RESTORED NORMAL SYSTEM OPERATIONS'
        : '';
    await this.logAuditEvent(
      `Updated system auth & portal settings (Self-Signup: ${this.localDb.settings.allowSelfRegistration ? 'Enabled' : 'Disabled'})${maintNote}`,
      actor.fullName,
      actor.role,
    );
    return { ...this.localDb.settings };
  }

  // ==========================================================================
  // OSA Domain Data (Bootstrap & Mutations)
  // ==========================================================================

  public async getBootstrapData(user: UserAccount | null): Promise<BootstrapPayload> {
    const canSeeAllScholarships = Boolean(user && (user.role === 'admin' || user.permissions.canManageScholarships));
    const canSeeAllDorm = Boolean(user && (user.role === 'admin' || user.permissions.canManageDormitory));
    const canSeeAllClearances = Boolean(user && (user.role === 'admin' || user.permissions.canManageClearances));
    const canSeeAllAnnouncements = Boolean(user && (user.role === 'admin' || user.permissions.canManageAnnouncements));
    const canSeeAuditLogs = Boolean(user && (user.role === 'admin' || user.permissions.canViewAuditLogs));
    const canSeeAllEnrollments = Boolean(
      user && (user.role === 'admin' || user.permissions.canManageEnrollment),
    );

    if (this.isSupabaseMode()) {
      const [
        settings,
        annRes,
        schRes,
        perRes,
        orgRes,
        propRes,
        roomRes,
        dormAppRes,
        idcRes,
        notifRes,
        reqRes,
        logRes,
        enrRes,
        resDocsRes,
        kbRes,
      ] = await Promise.all([
        this.getSettings(),
        this.supabaseAdmin!.from('announcements').select('*').order('created_at', { ascending: false }),
        this.supabaseAdmin!.from('scholarship_applications').select('*').order('created_at', { ascending: false }),
        this.supabaseAdmin!.from('personnel').select('*'),
        this.supabaseAdmin!.from('organizations').select('*'),
        this.supabaseAdmin!.from('activity_proposals').select('*').order('created_at', { ascending: false }),
        this.supabaseAdmin!.from('dormitory_rooms').select('*'),
        this.supabaseAdmin!.from('dormitory_applications').select('*').order('created_at', { ascending: false }),
        this.supabaseAdmin!.from('id_clearance_records').select('*').order('created_at', { ascending: false }),
        user
          ? this.supabaseAdmin!
              .from('notifications')
              .select('*')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        user
          ? user.role === 'admin'
            ? this.supabaseAdmin!.from('portal_requests').select('*').order('created_at', { ascending: false })
            : this.supabaseAdmin!
                .from('portal_requests')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        canSeeAuditLogs
          ? this.supabaseAdmin!.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
          : Promise.resolve({ data: [] }),
        user
          ? canSeeAllEnrollments
            ? this.supabaseAdmin!.from('enrollments').select('*').order('enrolled_at', { ascending: false })
            : this.supabaseAdmin!
                .from('enrollments')
                .select('*')
                .eq('user_id', user.id)
                .order('enrolled_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        this.supabaseAdmin!.from('resources').select('*').order('created_at', { ascending: false }),
        this.supabaseAdmin!.from('knowledge_base').select('*').order('updated_at', { ascending: false }),
      ]);

      const announcements: AnnouncementItem[] = (annRes.data || [])
        .map((r: any) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          date: r.date,
          summary: r.summary,
          attachmentLabel: r.attachment_label,
          status: r.status,
        }))
        .filter((a) => canSeeAllAnnouncements || a.status === 'Published');

      const allScholarships: ScholarshipApplication[] = (schRes.data || []).map((r: any) => {
        const normalized = this.normalizeScholarshipFiles(r.files);
        return {
          id: r.id,
          refNo: r.ref_no,
          userId: r.user_id,
          studentId: r.student_id,
          applicantName: r.applicant_name,
          programAndYear: r.program_and_year,
          scholarshipName: r.scholarship_name,
          status: r.status,
          remarks: r.remarks,
          dateSubmitted: r.date_submitted,
          files: normalized.files,
          attachments: normalized.attachments,
        };
      });

      const scholarshipApplications = canSeeAllScholarships
        ? allScholarships
        : user
        ? allScholarships.filter((s) => s.userId === user.id || (user.studentId && s.studentId === user.studentId))
        : [];

      const personnel: PersonnelMember[] = (perRes.data || []).map((r: any) => ({
        id: r.id,
        initials: r.initials,
        name: r.name,
        roleTitle: r.role_title,
        badgeLabel: r.badge_label,
        badgeVariant: r.badge_variant,
        description: r.description,
        email: r.email,
        isHead: Boolean(r.is_head),
        photoUrl: r.photo_url || null,
      }));

      const organizations: StudentOrganization[] = (orgRes.data || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        status: r.status,
        description: r.description,
        footerNote: r.footer_note,
      }));

      const activityProposals: ActivityProposal[] = (propRes.data || []).map((r: any) => ({
        id: r.id,
        refNo: r.ref_no,
        userId: r.user_id,
        title: r.title,
        scheduleAndVenue: r.schedule_and_venue,
        adviserEndorsement: r.adviser_endorsement,
        endorsedBy: r.endorsed_by,
        remarks: r.remarks || '',
        status: r.status,
      }));

      const dormitoryRooms: DormitoryRoom[] = (roomRes.data || []).map((r: any) => ({
        id: r.id,
        room: r.room,
        hall: r.hall,
        occupied: r.occupied,
        capacity: r.capacity,
        moveInDate: r.move_in_date,
      }));

      const allDormApps: DormitoryApplication[] = (dormAppRes.data || []).map((r: any) => ({
        id: r.id,
        refNo: r.ref_no,
        userId: r.user_id,
        studentId: r.student_id,
        applicantName: r.applicant_name,
        municipality: r.municipality,
        preferredHall: r.preferred_hall,
        dateSubmitted: r.date_submitted,
        status: r.status,
      }));

      const dormitoryApplications = canSeeAllDorm
        ? allDormApps
        : user
        ? allDormApps.filter((d) => d.userId === user.id || (user.studentId && d.studentId === user.studentId))
        : [];

      const allIdClearances: IdClearanceRecord[] = (idcRes.data || []).map((r: any) => ({
        id: r.id,
        refNo: r.ref_no,
        userId: r.user_id,
        applicant: r.applicant,
        serviceType: r.service_type,
        dateLogged: r.date_logged,
        status: r.status,
        statusVariant: r.status_variant,
      }));

      const idClearanceRecords = canSeeAllClearances
        ? allIdClearances
        : user
        ? allIdClearances.filter((c) => c.userId === user.id)
        : allIdClearances.slice(0, 4);

      const notifications: PortalNotification[] = (notifRes.data || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        category: r.category,
        categoryVariant: r.category_variant,
        date: r.date,
        message: r.message,
        unread: Boolean(r.unread),
      }));

      const portalRequests: PortalServiceRequest[] = (reqRes.data || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        refNo: r.ref_no,
        service: r.service,
        details: r.details || '',
        dateSubmitted: r.date_submitted,
        status: r.status,
        statusVariant: r.status_variant,
      }));

      const auditLogs: AuditLogEntry[] = (logRes.data || []).map((r: any) => ({
        id: r.id,
        timestamp: r.timestamp,
        personnel: r.personnel,
        role: r.role,
        action: r.action,
      }));

      const enrollments: EnrollmentRecord[] = (enrRes.data || []).map((r: any) => this.mapEnrollmentRow(r));
      const allResources: DownloadDocument[] =
        resDocsRes.data && resDocsRes.data.length > 0
          ? resDocsRes.data.map((r: any) => this.mapResourceRow(r))
          : DOWNLOAD_DOCUMENTS;
      const isStaff = Boolean(user && (user.role === 'admin' || user.role === 'faculty'));
      const resources = allResources.filter(
        (d) => isStaff || d.audience !== 'Faculty & Staff',
      );
      const knowledgeBase: KnowledgeEntry[] =
        kbRes.data && kbRes.data.length > 0
          ? kbRes.data.map((r: any) => this.mapKnowledgeRow(r))
          : this.buildSeededKnowledgeBase(new Date().toISOString());

      return {
        backend: this.getBackendStatus(),
        settings,
        announcements,
        scholarshipPrograms: SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p })),
        scholarshipApplications,
        personnel,
        organizations,
        activityProposals,
        dormitoryRooms,
        dormitoryApplications,
        idClearanceRecords,
        notifications,
        portalRequests,
        auditLogs,
        enrollments,
        resources,
        knowledgeBase,
      };
    }

    // Local mode
    const isStaff = Boolean(user && (user.role === 'admin' || user.role === 'faculty'));
    return {
      backend: this.getBackendStatus(),
      settings: { ...this.localDb.settings },
      announcements: canSeeAllAnnouncements
        ? this.localDb.announcements
        : this.localDb.announcements.filter((a) => a.status === 'Published'),
      scholarshipPrograms: Array.isArray(this.localDb.scholarshipPrograms)
        ? this.localDb.scholarshipPrograms
        : SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p })),
      scholarshipApplications: canSeeAllScholarships
        ? this.localDb.scholarshipApplications
        : user
        ? this.localDb.scholarshipApplications.filter(
            (s) => s.userId === user.id || (user.studentId && s.studentId === user.studentId),
          )
        : this.localDb.scholarshipApplications,
      personnel: this.localDb.personnel,
      organizations: this.localDb.organizations,
      activityProposals: this.localDb.activityProposals,
      dormitoryRooms: this.localDb.dormitoryRooms,
      dormitoryApplications: canSeeAllDorm
        ? this.localDb.dormitoryApplications
        : user
        ? this.localDb.dormitoryApplications.filter(
            (d) => d.userId === user.id || (user.studentId && d.studentId === user.studentId),
          )
        : [],
      idClearanceRecords: canSeeAllClearances
        ? this.localDb.idClearanceRecords
        : user
        ? this.localDb.idClearanceRecords.filter((c) => !c.userId || c.userId === user.id)
        : this.localDb.idClearanceRecords,
      notifications: user
        ? this.localDb.notifications.filter((n) => n.userId === user.id)
        : [],
      portalRequests: user
        ? user.role === 'admin'
          ? this.localDb.portalRequests
          : this.localDb.portalRequests.filter((r) => r.userId === user.id)
        : [],
      auditLogs: canSeeAuditLogs ? this.localDb.auditLogs : [],
      enrollments: user
        ? canSeeAllEnrollments
          ? this.localDb.enrollments
          : this.localDb.enrollments.filter(
              (e) => e.userId === user.id || (user.studentId && e.studentId === user.studentId),
            )
        : [],
      resources: this.localDb.resources.filter(
        (d) => isStaff || d.audience !== 'Faculty & Staff',
      ),
      knowledgeBase: this.localDb.knowledgeBase,
    };
  }

  public async addAnnouncement(
    item: Omit<AnnouncementItem, 'id' | 'date'>,
    actor: UserAccount,
  ): Promise<AnnouncementItem> {
    const newItem: AnnouncementItem = {
      ...item,
      id: `ann-${Date.now()}`,
      date: formatShortDate(),
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('announcements').insert({
        id: newItem.id,
        title: newItem.title,
        category: newItem.category,
        date: newItem.date,
        summary: newItem.summary,
        attachment_label: newItem.attachmentLabel,
        status: newItem.status,
        created_by: actor.id,
      });
      if (error) throw new Error(error.message);
    } else {
      this.localDb.announcements.unshift(newItem);
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `${item.status === 'Published' ? 'Published' : 'Saved'} announcement "${item.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Coordinator',
    );
    return newItem;
  }

  private normalizeScholarshipFiles(raw: unknown): {
    files: string[];
    attachments: ScholarshipAttachment[];
  } {
    if (!Array.isArray(raw)) return { files: [], attachments: [] };
    const files: string[] = [];
    const attachments: ScholarshipAttachment[] = [];
    for (const item of raw) {
      if (typeof item === 'string') {
        files.push(item);
      } else if (item && typeof item === 'object' && 'storagePath' in item && 'name' in item) {
        const att = item as ScholarshipAttachment;
        files.push(att.name);
        attachments.push(att);
      }
    }
    return { files, attachments };
  }

  public async uploadScholarshipAttachments(
    uploadedFiles: { originalname: string; mimetype: string; size: number; buffer: Buffer }[],
    actor: UserAccount | null,
  ): Promise<ScholarshipAttachment[]> {
    const allowedMimes = new Set([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);

    const results: ScholarshipAttachment[] = [];
    const ownerFolder = actor?.id ? actor.id.replace(/[^a-zA-Z0-9_-]/g, '') : 'public';

    for (const f of uploadedFiles) {
      if (!allowedMimes.has(f.mimetype)) {
        throw new Error(`Unsupported file type "${f.originalname}". Only PDF, JPG, PNG, DOC, and DOCX are allowed.`);
      }
      if (f.size > 10 * 1024 * 1024) {
        throw new Error(`File "${f.originalname}" exceeds the 10 MB limit.`);
      }

      const safeBase = path
        .basename(f.originalname)
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 80);
      const id = `att-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      const storageKey = `${id}-${safeBase}`;

      if (this.isSupabaseMode()) {
        const storagePath = `${ownerFolder}/${storageKey}`;
        const { error } = await this.supabaseAdmin!.storage
          .from('scholarship-documents')
          .upload(storagePath, f.buffer, {
            contentType: f.mimetype,
            upsert: false,
          });
        if (error) {
          throw new Error(`Supabase Storage upload failed for ${f.originalname}: ${error.message}`);
        }
        results.push({
          id,
          name: f.originalname,
          mimeType: f.mimetype,
          size: f.size,
          storagePath,
        });
      } else if (this.isMssqlMode()) {
        await this.mssql.saveFileBlob('scholarships', storageKey, f.originalname, f.mimetype, f.buffer);
        results.push({
          id,
          name: f.originalname,
          mimeType: f.mimetype,
          size: f.size,
          storagePath: storageKey,
        });
      } else {
        const uploadDir = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarships');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const destPath = path.join(uploadDir, storageKey);
        fs.writeFileSync(destPath, f.buffer);
        results.push({
          id,
          name: f.originalname,
          mimeType: f.mimetype,
          size: f.size,
          storagePath: storageKey,
        });
      }
    }

    return results;
  }

  public async getScholarshipAttachmentBuffer(
    appId: string,
    attId: string,
    actor: UserAccount,
  ): Promise<{ buffer: Buffer; mimeType: string; name: string }> {
    let app: ScholarshipApplication | null = null;

    if (this.isSupabaseMode()) {
      const { data } = await this.supabaseAdmin!
        .from('scholarship_applications')
        .select('*')
        .eq('id', appId)
        .maybeSingle();
      if (data) {
        const normalized = this.normalizeScholarshipFiles(data.files);
        app = {
          id: data.id,
          refNo: data.ref_no,
          userId: data.user_id,
          studentId: data.student_id,
          applicantName: data.applicant_name,
          programAndYear: data.program_and_year,
          scholarshipName: data.scholarship_name,
          status: data.status,
          remarks: data.remarks,
          dateSubmitted: data.date_submitted,
          files: normalized.files,
          attachments: normalized.attachments,
        };
      }
    } else {
      app = this.localDb.scholarshipApplications.find((a) => a.id === appId) || null;
    }

    if (!app) {
      throw new Error('Scholarship application not found.');
    }

    const canAccess =
      actor.role === 'admin' ||
      (actor.role === 'faculty' && actor.permissions?.canManageScholarships) ||
      app.userId === actor.id ||
      (Boolean(actor.studentId) && app.studentId === actor.studentId);

    if (!canAccess) {
      throw new Error('You do not have permission to view this document.');
    }

    const att = (app.attachments || []).find((a) => a.id === attId);
    if (!att) {
      throw new Error('Attachment not found.');
    }

    if (this.isSupabaseMode()) {
      const { data, error } = await this.supabaseAdmin!.storage
        .from('scholarship-documents')
        .download(att.storagePath);
      if (error || !data) {
        throw new Error(error?.message || 'Unable to download attachment from Supabase Storage.');
      }
      const arrayBuf = await data.arrayBuffer();
      return { buffer: Buffer.from(arrayBuf), mimeType: att.mimeType, name: att.name };
    }

    const safeFileName = path.basename(att.storagePath);
    if (this.isMssqlMode()) {
      const blob = await this.mssql.getFileBlob('scholarships', safeFileName);
      if (blob) {
        return { buffer: blob.buffer, mimeType: att.mimeType || blob.mimeType, name: att.name };
      }
    }
    const fullPath = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarships', safeFileName);
    if (!fs.existsSync(fullPath)) {
      throw new Error('Stored file could not be found on disk.');
    }
    return {
      buffer: fs.readFileSync(fullPath),
      mimeType: att.mimeType || 'application/octet-stream',
      name: att.name,
    };
  }

  public async createScholarshipProgram(
    input: {
      title: string;
      badgeLabel?: string;
      badgeVariant?: ScholarshipProgram['badgeVariant'];
      deadline?: string;
      description: string;
      eligibility: string;
      requirements: string;
      downloadLabel?: string;
    },
    actor: UserAccount,
  ): Promise<ScholarshipProgram> {
    const title = (input.title || '').trim();
    const description = (input.description || '').trim();
    const eligibility = (input.eligibility || '').trim();
    const requirements = (input.requirements || '').trim();
    if (!title || !description || !eligibility || !requirements) {
      throw new Error('Title, description, eligibility, and requirements are required.');
    }

    const allowedVariants = new Set(['success', 'golden', 'neutral']);
    const program: ScholarshipProgram = {
      id: `sch-prog-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title,
      badgeLabel: (input.badgeLabel || 'Open for Application').trim(),
      badgeVariant: (allowedVariants.has(String(input.badgeVariant))
        ? input.badgeVariant
        : 'success') as ScholarshipProgram['badgeVariant'],
      deadline: (input.deadline || 'Deadline: TBA').trim(),
      description,
      eligibility,
      requirements,
      downloadLabel: (input.downloadLabel || 'Application Form & Checklist').trim(),
    };

    if (!Array.isArray(this.localDb.scholarshipPrograms)) {
      this.localDb.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
    }
    this.localDb.scholarshipPrograms.unshift(program);
    this.localDb.settings = { ...this.localDb.settings, scholarshipProgramsInitialized: true };
    this.saveLocalDb();

    await this.logAuditEvent(
      `Added scholarship program offer "${program.title}" (${program.badgeLabel} • ${program.deadline})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
    );
    return { ...program };
  }

  public async updateScholarshipProgram(
    id: string,
    patch: Partial<Omit<ScholarshipProgram, 'id'>>,
    actor: UserAccount,
  ): Promise<ScholarshipProgram> {
    if (!Array.isArray(this.localDb.scholarshipPrograms)) {
      this.localDb.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
    }
    const found = this.localDb.scholarshipPrograms.find((p) => p.id === id);
    if (!found) throw new Error('Scholarship program not found.');

    if (patch.title !== undefined) {
      if (!patch.title.trim()) throw new Error('Scholarship title cannot be empty.');
      found.title = patch.title.trim();
    }
    if (patch.badgeLabel !== undefined) found.badgeLabel = patch.badgeLabel.trim() || 'Open for Application';
    if (patch.badgeVariant !== undefined) found.badgeVariant = patch.badgeVariant;
    if (patch.deadline !== undefined) found.deadline = patch.deadline.trim() || 'Deadline: TBA';
    if (patch.description !== undefined) {
      if (!patch.description.trim()) throw new Error('Scholarship description cannot be empty.');
      found.description = patch.description.trim();
    }
    if (patch.eligibility !== undefined) found.eligibility = patch.eligibility.trim();
    if (patch.requirements !== undefined) found.requirements = patch.requirements.trim();
    if (patch.downloadLabel !== undefined) {
      found.downloadLabel = patch.downloadLabel.trim() || 'Application Form & Checklist';
    }

    this.localDb.settings = { ...this.localDb.settings, scholarshipProgramsInitialized: true };
    this.saveLocalDb();

    await this.logAuditEvent(
      `Updated scholarship program offer "${found.title}" (${found.badgeLabel} • ${found.deadline})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
    );
    return { ...found };
  }

  public async deleteScholarshipProgram(id: string, actor: UserAccount): Promise<void> {
    if (!Array.isArray(this.localDb.scholarshipPrograms)) {
      this.localDb.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
    }
    const idx = this.localDb.scholarshipPrograms.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Scholarship program not found.');
    const [removed] = this.localDb.scholarshipPrograms.splice(idx, 1);
    if (removed.formStoragePath) {
      const safeName = path.basename(removed.formStoragePath);
      if (this.isMssqlMode()) {
        try {
          await this.mssql.deleteFileBlob('scholarship-forms', safeName);
        } catch {
          // ignore
        }
      }
      const fullPath = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarship-forms', safeName);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore
        }
      }
    }
    this.localDb.settings = { ...this.localDb.settings, scholarshipProgramsInitialized: true };
    this.saveLocalDb();

    await this.logAuditEvent(
      `Deleted scholarship program offer "${removed.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
    );
  }

  public async uploadScholarshipProgramFile(
    programId: string,
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
    actor: UserAccount,
  ): Promise<ScholarshipProgram> {
    if (!Array.isArray(this.localDb.scholarshipPrograms)) {
      this.localDb.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
    }
    const found = this.localDb.scholarshipPrograms.find((p) => p.id === programId);
    if (!found) throw new Error('Scholarship program not found.');

    if (file.size > 25 * 1024 * 1024) {
      throw new Error('File exceeds the 25 MB upload limit.');
    }

    const ext = (path.extname(file.originalname) || '').toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 50);
    const storageKey = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${safeBase || 'form'}${ext}`;

    // Clean up previous attached file if replacing
    if (found.formStoragePath) {
      const oldSafe = path.basename(found.formStoragePath);
      if (this.isMssqlMode()) {
        try {
          await this.mssql.deleteFileBlob('scholarship-forms', oldSafe);
        } catch {
          // ignore
        }
      }
      const oldFull = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarship-forms', oldSafe);
      if (fs.existsSync(oldFull)) {
        try {
          fs.unlinkSync(oldFull);
        } catch {
          // ignore
        }
      }
    }

    if (this.isMssqlMode()) {
      await this.mssql.saveFileBlob(
        'scholarship-forms',
        storageKey,
        file.originalname,
        file.mimetype || 'application/octet-stream',
        file.buffer,
      );
    } else {
      const uploadDir = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarship-forms');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, storageKey), file.buffer);
    }

    found.formStoragePath = storageKey;
    found.formFileName = file.originalname;
    found.formMimeType = file.mimetype || 'application/octet-stream';
    found.formFileSize = this.formatFileSize(file.size);
    this.localDb.settings = { ...this.localDb.settings, scholarshipProgramsInitialized: true };
    this.saveLocalDb();

    await this.logAuditEvent(
      `Imported official form file "${file.originalname}" (${found.formFileSize}) for scholarship "${found.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
    );
    return { ...found };
  }

  public async removeScholarshipProgramFile(programId: string, actor: UserAccount): Promise<ScholarshipProgram> {
    if (!Array.isArray(this.localDb.scholarshipPrograms)) {
      this.localDb.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
    }
    const found = this.localDb.scholarshipPrograms.find((p) => p.id === programId);
    if (!found) throw new Error('Scholarship program not found.');

    if (found.formStoragePath) {
      const oldSafe = path.basename(found.formStoragePath);
      if (this.isMssqlMode()) {
        try {
          await this.mssql.deleteFileBlob('scholarship-forms', oldSafe);
        } catch {
          // ignore
        }
      }
      const oldFull = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarship-forms', oldSafe);
      if (fs.existsSync(oldFull)) {
        try {
          fs.unlinkSync(oldFull);
        } catch {
          // ignore
        }
      }
    }

    found.formStoragePath = null;
    found.formFileName = null;
    found.formMimeType = null;
    found.formFileSize = null;
    this.saveLocalDb();

    await this.logAuditEvent(
      `Removed attached form file from scholarship "${found.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
    );
    return { ...found };
  }

  public async getScholarshipProgramFileBuffer(
    programId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    if (!Array.isArray(this.localDb.scholarshipPrograms)) {
      this.localDb.scholarshipPrograms = SCHOLARSHIP_PROGRAMS.map((p) => ({ ...p }));
    }
    const found = this.localDb.scholarshipPrograms.find((p) => p.id === programId);
    if (!found) throw new Error('Scholarship program not found.');

    if (found.formStoragePath) {
      const safeName = path.basename(found.formStoragePath);
      if (this.isMssqlMode()) {
        const blob = await this.mssql.getFileBlob('scholarship-forms', safeName);
        if (blob) {
          return {
            buffer: blob.buffer,
            mimeType: found.formMimeType || blob.mimeType,
            filename: found.formFileName || blob.fileName,
          };
        }
      }
      const fullPath = path.resolve(import.meta.dirname, 'data', 'uploads', 'scholarship-forms', safeName);
      if (fs.existsSync(fullPath)) {
        return {
          buffer: fs.readFileSync(fullPath),
          mimeType: found.formMimeType || 'application/octet-stream',
          filename: found.formFileName || safeName,
        };
      }
    }

    // Fallback to official checklist text if no custom file uploaded yet
    const fallbackName = `${found.title.replace(/[^a-z0-9]+/gi, '_')}_${found.downloadLabel.replace(/[^a-z0-9]+/gi, '_')}.txt`;
    return {
      buffer: Buffer.from(buildOfficialFormTemplate(`${found.title} — ${found.downloadLabel}`), 'utf8'),
      mimeType: 'text/plain;charset=utf-8',
      filename: fallbackName,
    };
  }

  public async submitScholarshipApplication(
    payload: {
      studentId: string;
      applicantName: string;
      programAndYear: string;
      scholarshipName: string;
      files?: string[];
      attachments?: ScholarshipAttachment[];
    },
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `SCH-2026-${Math.floor(150 + Math.random() * 800)}`;
    const dateStr = formatShortDate();
    const attachments = payload.attachments || [];
    const fileNames =
      attachments.length > 0 ? attachments.map((a) => a.name) : payload.files || [];
    const newApp: ScholarshipApplication = {
      id: `sa-${Date.now()}`,
      refNo,
      userId: actor?.id || null,
      studentId: payload.studentId,
      applicantName: `${payload.applicantName} (${payload.programAndYear.split('—')[0].trim()})`,
      programAndYear: payload.programAndYear,
      scholarshipName: payload.scholarshipName,
      status: 'Submitted',
      remarks: 'Application received; awaiting initial documentary check.',
      dateSubmitted: dateStr,
      files: fileNames,
      attachments,
    };
    const newPortalReq: PortalServiceRequest = {
      id: `pr-${Date.now()}`,
      userId: actor?.id || null,
      refNo,
      service: payload.scholarshipName,
      dateSubmitted: dateStr,
      status: 'Submitted',
      statusVariant: 'neutral',
    };
    const newNotif: PortalNotification = {
      id: `notif-${Date.now()}`,
      userId: actor?.id || null,
      category: 'Scholarship Submitted',
      categoryVariant: 'primary',
      date: formatMonthDay(),
      message: `Application ${refNo} for ${payload.scholarshipName} has been logged${attachments.length > 0 ? ` with ${attachments.length} attached document(s)` : ''}.`,
      unread: true,
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('scholarship_applications').insert({
        id: newApp.id,
        ref_no: newApp.refNo,
        user_id: newApp.userId,
        student_id: newApp.studentId,
        applicant_name: newApp.applicantName,
        program_and_year: newApp.programAndYear,
        scholarship_name: newApp.scholarshipName,
        status: newApp.status,
        remarks: newApp.remarks,
        date_submitted: newApp.dateSubmitted,
        files: attachments.length > 0 ? attachments : fileNames,
      });
      if (error) throw new Error(error.message);

      if (actor?.id) {
        await this.supabaseAdmin!.from('portal_requests').insert({
          id: newPortalReq.id,
          user_id: actor.id,
          ref_no: newPortalReq.refNo,
          service: newPortalReq.service,
          date_submitted: newPortalReq.dateSubmitted,
          status: newPortalReq.status,
          status_variant: newPortalReq.statusVariant,
        });
        await this.supabaseAdmin!.from('notifications').insert({
          id: newNotif.id,
          user_id: actor.id,
          category: newNotif.category,
          category_variant: newNotif.categoryVariant,
          date: newNotif.date,
          message: newNotif.message,
          unread: true,
        });
      }
    } else {
      this.localDb.scholarshipApplications.unshift(newApp);
      if (actor?.id) {
        this.localDb.portalRequests.unshift(newPortalReq);
        this.localDb.notifications.unshift(newNotif);
      }
      this.saveLocalDb();
    }

    return refNo;
  }

  public async updateScholarshipStatus(
    id: string,
    status: ScholarshipStatus,
    remarks: string | undefined,
    actor: UserAccount,
  ): Promise<void> {
    const variant: PortalServiceRequest['statusVariant'] =
      status === 'Approved'
        ? 'success'
        : status === 'For Compliance' || status === 'Disapproved'
        ? 'warning'
        : 'neutral';

    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('scholarship_applications')
        .select('*')
        .eq('id', id)
        .single();
      if (!existing) throw new Error('Scholarship application not found.');

      const cleanRemarks = remarks !== undefined ? remarks.trim() : existing.remarks;
      await this.supabaseAdmin!
        .from('scholarship_applications')
        .update({ status, remarks: cleanRemarks })
        .eq('id', id);

      await this.supabaseAdmin!
        .from('portal_requests')
        .update({ status, status_variant: variant })
        .eq('ref_no', existing.ref_no);

      if (existing.user_id) {
        const remarkSuffix = cleanRemarks ? ` Remarks: ${cleanRemarks}` : '';
        await this.supabaseAdmin!.from('notifications').insert({
          id: `notif-${Date.now()}`,
          user_id: existing.user_id,
          category: 'Scholarship Update',
          category_variant: status === 'Approved' ? 'success' : status === 'For Compliance' ? 'secondary' : 'primary',
          date: formatMonthDay(),
          message: `Application ${existing.ref_no} status updated to ${status}.${remarkSuffix}`,
          unread: true,
        });
      }

      await this.logAuditEvent(
        `Updated ${existing.ref_no} status to ${status}${cleanRemarks ? ` — "${cleanRemarks}"` : ''}`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
      );
      return;
    }

    const target = this.localDb.scholarshipApplications.find((a) => a.id === id);
    if (!target) throw new Error('Scholarship application not found.');
    const cleanRemarks = remarks !== undefined ? remarks.trim() : target.remarks;
    target.status = status;
    target.remarks = cleanRemarks;

    this.localDb.portalRequests = this.localDb.portalRequests.map((req) =>
      req.refNo === target.refNo ? { ...req, status, statusVariant: variant } : req,
    );

    if (target.userId) {
      const remarkSuffix = cleanRemarks ? ` Remarks: ${cleanRemarks}` : '';
      this.localDb.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: target.userId,
        category: 'Scholarship Update',
        categoryVariant: status === 'Approved' ? 'success' : status === 'For Compliance' ? 'secondary' : 'primary',
        date: formatMonthDay(),
        message: `Application ${target.refNo} status updated to ${status}.${remarkSuffix}`,
        unread: true,
      });
    }

    this.saveLocalDb();
    await this.logAuditEvent(
      `Updated ${target.refNo} status to ${status}${cleanRemarks ? ` — "${cleanRemarks}"` : ''}`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Scholarship Coordinator',
    );
  }

  public async updatePersonnelMember(updated: PersonnelMember, actor: UserAccount): Promise<void> {
    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!
        .from('personnel')
        .update({
          initials: updated.initials,
          name: updated.name,
          role_title: updated.roleTitle,
          badge_label: updated.badgeLabel,
          badge_variant: updated.badgeVariant,
          description: updated.description,
          email: updated.email,
          ...(updated.photoUrl !== undefined ? { photo_url: updated.photoUrl } : {}),
        })
        .eq('id', updated.id);
      if (error) throw new Error(error.message);
    } else {
      this.localDb.personnel = this.localDb.personnel.map((p) =>
        p.id === updated.id ? { ...p, ...updated } : p,
      );
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Updated personnel directory profile for ${updated.name}`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Coordinator',
    );
  }

  public async uploadPersonnelPhoto(
    personnelId: string,
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
    actor: UserAccount,
  ): Promise<string> {
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.mimetype)) {
      throw new Error('Only JPG, PNG, and WebP images are allowed for personnel portraits.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Portrait image must be 5 MB or smaller.');
    }

    const ext =
      file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
    const safeId = personnelId.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `${safeId}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;

    let photoUrl = '';
    let personName = personnelId;

    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('personnel')
        .select('name')
        .eq('id', personnelId)
        .maybeSingle();
      if (!existing) throw new Error('Personnel member not found.');
      personName = existing.name;

      const { error: upErr } = await this.supabaseAdmin!.storage
        .from('personnel-photos')
        .upload(fileName, file.buffer, {
          contentType: file.mimetype,
          upsert: true,
        });
      if (upErr) throw new Error(`Supabase Storage upload failed: ${upErr.message}`);

      const { data: pub } = this.supabaseAdmin!.storage
        .from('personnel-photos')
        .getPublicUrl(fileName);
      photoUrl = pub.publicUrl;

      const { error: updErr } = await this.supabaseAdmin!
        .from('personnel')
        .update({ photo_url: photoUrl })
        .eq('id', personnelId);
      if (updErr) throw new Error(updErr.message);
    } else {
      const target = this.localDb.personnel.find((p) => p.id === personnelId);
      if (!target) throw new Error('Personnel member not found.');
      personName = target.name;

      if (this.isMssqlMode()) {
        await this.mssql.saveFileBlob('personnel', fileName, file.originalname, file.mimetype, file.buffer);
      } else {
        const uploadDir = path.resolve(import.meta.dirname, 'data', 'uploads', 'personnel');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        fs.writeFileSync(path.join(uploadDir, fileName), file.buffer);
      }
      photoUrl = `/api/personnel/photos/${fileName}`;
      target.photoUrl = photoUrl;
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Uploaded official portrait photo for ${personName}`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Coordinator',
    );
    return photoUrl;
  }

  public async removePersonnelPhoto(personnelId: string, actor: UserAccount): Promise<void> {
    let personName = personnelId;
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('personnel')
        .select('name')
        .eq('id', personnelId)
        .maybeSingle();
      if (!existing) throw new Error('Personnel member not found.');
      personName = existing.name;
      await this.supabaseAdmin!.from('personnel').update({ photo_url: null }).eq('id', personnelId);
    } else {
      const target = this.localDb.personnel.find((p) => p.id === personnelId);
      if (!target) throw new Error('Personnel member not found.');
      personName = target.name;
      target.photoUrl = null;
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Removed portrait photo for ${personName}`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Coordinator',
    );
  }

  public async getLocalPersonnelPhoto(filename: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const safeName = path.basename(filename);
    if (this.isMssqlMode()) {
      const blob = await this.mssql.getFileBlob('personnel', safeName);
      if (blob) {
        return { buffer: blob.buffer, mimeType: blob.mimeType };
      }
    }
    const fullPath = path.resolve(import.meta.dirname, 'data', 'uploads', 'personnel', safeName);
    if (!fs.existsSync(fullPath)) {
      throw new Error('Portrait image not found.');
    }
    const ext = path.extname(safeName).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return { buffer: fs.readFileSync(fullPath), mimeType };
  }

  public async createOrganization(
    input: {
      name: string;
      category: StudentOrganization['category'];
      status: StudentOrganization['status'];
      description: string;
      footerNote?: string;
    },
    actor: UserAccount,
  ): Promise<StudentOrganization> {
    const name = (input.name || '').trim();
    const description = (input.description || '').trim();
    if (!name || !description) {
      throw new Error('Organization name and description are required.');
    }

    const org: StudentOrganization = {
      id: `org-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      category: input.category || 'Academic',
      status: input.status || 'Accredited',
      description,
      footerNote: (input.footerNote || '').trim() || `Added by ${actor.fullName} • ${formatShortDate()}`,
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('organizations').insert({
        id: org.id,
        name: org.name,
        category: org.category,
        status: org.status,
        description: org.description,
        footer_note: org.footerNote,
      });
      if (error) throw new Error(error.message);
    } else {
      this.localDb.organizations.unshift(org);
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Added student organization "${org.name}" (${org.category} • ${org.status})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Organization Coordinator',
    );
    return org;
  }

  public async updateOrganization(
    id: string,
    patch: Partial<Omit<StudentOrganization, 'id'>>,
    actor: UserAccount,
  ): Promise<StudentOrganization> {
    if (this.isSupabaseMode()) {
      const dbPatch: Record<string, any> = {};
      if (patch.name !== undefined) dbPatch.name = patch.name.trim();
      if (patch.category !== undefined) dbPatch.category = patch.category;
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.description !== undefined) dbPatch.description = patch.description.trim();
      if (patch.footerNote !== undefined) dbPatch.footer_note = patch.footerNote.trim();

      const { data, error } = await this.supabaseAdmin!
        .from('organizations')
        .update(dbPatch)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Organization not found.');

      const updated: StudentOrganization = {
        id: String(data.id),
        name: String(data.name),
        category: data.category,
        status: data.status,
        description: String(data.description || ''),
        footerNote: String(data.footer_note || ''),
      };
      await this.logAuditEvent(
        `Updated student organization "${updated.name}" (${updated.category} • ${updated.status})`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Organization Coordinator',
      );
      return updated;
    }

    const found = this.localDb.organizations.find((o) => o.id === id);
    if (!found) throw new Error('Organization not found.');
    if (patch.name !== undefined) {
      if (!patch.name.trim()) throw new Error('Organization name cannot be empty.');
      found.name = patch.name.trim();
    }
    if (patch.category !== undefined) found.category = patch.category;
    if (patch.status !== undefined) found.status = patch.status;
    if (patch.description !== undefined) {
      if (!patch.description.trim()) throw new Error('Organization description cannot be empty.');
      found.description = patch.description.trim();
    }
    if (patch.footerNote !== undefined) found.footerNote = patch.footerNote.trim();

    this.saveLocalDb();
    await this.logAuditEvent(
      `Updated student organization "${found.name}" (${found.category} • ${found.status})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Organization Coordinator',
    );
    return { ...found };
  }

  public async deleteOrganization(id: string, actor: UserAccount): Promise<void> {
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('organizations')
        .select('name')
        .eq('id', id)
        .maybeSingle();
      const { error } = await this.supabaseAdmin!.from('organizations').delete().eq('id', id);
      if (error) throw new Error(error.message);
      await this.logAuditEvent(
        `Deleted student organization "${existing?.name || id}"`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Organization Coordinator',
      );
      return;
    }

    const idx = this.localDb.organizations.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Organization not found.');
    const [removed] = this.localDb.organizations.splice(idx, 1);
    this.saveLocalDb();
    await this.logAuditEvent(
      `Deleted student organization "${removed.name}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Organization Coordinator',
    );
  }

  public async submitOrgAccreditation(
    orgName: string,
    appType: string,
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `ORG-2026-${Math.floor(100 + Math.random() * 899)}`;
    const req: PortalServiceRequest = {
      id: `pr-${Date.now()}`,
      userId: actor?.id || null,
      refNo,
      service: `${appType}: ${orgName}`,
      dateSubmitted: formatShortDate(),
      status: 'Under Review',
      statusVariant: 'neutral',
    };

    if (this.isSupabaseMode()) {
      if (actor?.id) {
        await this.supabaseAdmin!.from('portal_requests').insert({
          id: req.id,
          user_id: actor.id,
          ref_no: req.refNo,
          service: req.service,
          date_submitted: req.dateSubmitted,
          status: req.status,
          status_variant: req.statusVariant,
        });
      }
    } else {
      this.localDb.portalRequests.unshift(req);
      this.saveLocalDb();
    }
    return refNo;
  }

  public async submitActivityProposal(
    title: string,
    scheduleAndVenue: string,
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `ACT-2026-${Math.floor(100 + Math.random() * 899)}`;
    const newProposal: ActivityProposal = {
      id: `act-${Date.now()}`,
      refNo,
      userId: actor?.id || null,
      title,
      scheduleAndVenue,
      adviserEndorsement: 'Pending Endorsement',
      status: 'Under Evaluation',
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('activity_proposals').insert({
        id: newProposal.id,
        ref_no: newProposal.refNo,
        user_id: newProposal.userId,
        title: newProposal.title,
        schedule_and_venue: newProposal.scheduleAndVenue,
        adviser_endorsement: newProposal.adviserEndorsement,
        status: newProposal.status,
      });
      if (error) throw new Error(error.message);
    } else {
      this.localDb.activityProposals.unshift(newProposal);
      this.saveLocalDb();
    }
    return refNo;
  }

  public async endorseActivityProposal(
    id: string,
    decision: 'Approved' | 'Returned for Revision',
    remarks: string,
    actor: UserAccount,
  ): Promise<void> {
    const endorsementLabel =
      decision === 'Approved'
        ? `Endorsed by ${actor.fullName}`
        : `Returned by ${actor.fullName}`;

    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('activity_proposals')
        .select('*')
        .eq('id', id)
        .single();
      if (!existing) throw new Error('Activity proposal not found.');

      const { error } = await this.supabaseAdmin!
        .from('activity_proposals')
        .update({
          adviser_endorsement: endorsementLabel,
          endorsed_by: actor.fullName,
          remarks,
          status: decision,
        })
        .eq('id', id);
      if (error) throw new Error(error.message);

      if (existing.user_id) {
        await this.supabaseAdmin!.from('notifications').insert({
          id: `notif-${Date.now()}`,
          user_id: existing.user_id,
          category: 'Activity Proposal',
          category_variant: decision === 'Approved' ? 'success' : 'secondary',
          date: formatMonthDay(),
          message: `Proposal ${existing.ref_no} ("${existing.title}") was ${decision.toLowerCase()} by ${actor.fullName}.`,
          unread: true,
        });
      }
      await this.logAuditEvent(
        `${decision} activity proposal ${existing.ref_no} ("${existing.title}")`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Adviser',
      );
      return;
    }

    const found = this.localDb.activityProposals.find((p) => p.id === id);
    if (!found) throw new Error('Activity proposal not found.');
    found.adviserEndorsement = endorsementLabel;
    found.endorsedBy = actor.fullName;
    found.remarks = remarks;
    found.status = decision;

    if (found.userId) {
      this.localDb.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: found.userId,
        category: 'Activity Proposal',
        categoryVariant: decision === 'Approved' ? 'success' : 'secondary',
        date: formatMonthDay(),
        message: `Proposal ${found.refNo} ("${found.title}") was ${decision.toLowerCase()} by ${actor.fullName}.`,
        unread: true,
      });
    }

    this.saveLocalDb();
    await this.logAuditEvent(
      `${decision} activity proposal ${found.refNo} ("${found.title}")`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Adviser',
    );
  }

  public async submitDormitoryApplication(
    payload: {
      studentId: string;
      applicantName: string;
      municipality: string;
      preferredHall: string;
    },
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `DRM-2026-${Math.floor(200 + Math.random() * 799)}`;
    const dateStr = formatShortDate();
    const newApp: DormitoryApplication = {
      id: `drm-${Date.now()}`,
      refNo,
      userId: actor?.id || null,
      studentId: payload.studentId,
      applicantName: payload.applicantName,
      municipality: payload.municipality,
      preferredHall: payload.preferredHall,
      dateSubmitted: dateStr,
      status: 'Submitted',
    };
    const req: PortalServiceRequest = {
      id: `pr-${Date.now()}`,
      userId: actor?.id || null,
      refNo,
      service: `Dormitory Housing (${payload.preferredHall})`,
      dateSubmitted: dateStr,
      status: 'Submitted',
      statusVariant: 'neutral',
    };

    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!.from('dormitory_applications').insert({
        id: newApp.id,
        ref_no: newApp.refNo,
        user_id: newApp.userId,
        student_id: newApp.studentId,
        applicant_name: newApp.applicantName,
        municipality: newApp.municipality,
        preferred_hall: newApp.preferredHall,
        date_submitted: newApp.dateSubmitted,
        status: newApp.status,
      });
      if (actor?.id) {
        await this.supabaseAdmin!.from('portal_requests').insert({
          id: req.id,
          user_id: actor.id,
          ref_no: req.refNo,
          service: req.service,
          date_submitted: req.dateSubmitted,
          status: req.status,
          status_variant: req.statusVariant,
        });
      }
    } else {
      this.localDb.dormitoryApplications.unshift(newApp);
      if (actor?.id) this.localDb.portalRequests.unshift(req);
      this.saveLocalDb();
    }
    return refNo;
  }

  public async submitIdRequest(
    payload: { name: string; studentNumber: string; program: string; requestType: string },
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `ID-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const dateStr = formatShortDate();
    const rec: IdClearanceRecord = {
      id: `idc-${Date.now()}`,
      refNo,
      userId: actor?.id || null,
      applicant: `${payload.name} (${payload.program})`,
      serviceType: payload.requestType,
      dateLogged: dateStr,
      status: 'Pending OSA Review',
      statusVariant: 'warning',
    };
    const req: PortalServiceRequest = {
      id: `pr-${Date.now()}`,
      userId: actor?.id || null,
      refNo,
      service: payload.requestType,
      dateSubmitted: dateStr,
      status: 'Pending OSA Review',
      statusVariant: 'warning',
    };

    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!.from('id_clearance_records').insert({
        id: rec.id,
        ref_no: rec.refNo,
        user_id: rec.userId,
        applicant: rec.applicant,
        service_type: rec.serviceType,
        date_logged: rec.dateLogged,
        status: rec.status,
        status_variant: rec.statusVariant,
      });
      if (actor?.id) {
        await this.supabaseAdmin!.from('portal_requests').insert({
          id: req.id,
          user_id: actor.id,
          ref_no: req.refNo,
          service: req.service,
          date_submitted: req.dateSubmitted,
          status: req.status,
          status_variant: req.statusVariant,
        });
      }
    } else {
      this.localDb.idClearanceRecords.unshift(rec);
      if (actor?.id) this.localDb.portalRequests.unshift(req);
      this.saveLocalDb();
    }
    return refNo;
  }

  public async submitPermitRequest(
    payload: { leadName: string; org: string; activity: string },
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `PRM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const dateStr = formatShortDate();
    const rec: IdClearanceRecord = {
      id: `idc-${Date.now()}`,
      refNo,
      userId: actor?.id || null,
      applicant: `${payload.org} (${payload.leadName})`,
      serviceType: `Off-Campus Permit: ${payload.activity}`,
      dateLogged: dateStr,
      status: 'Pending OSA Review',
      statusVariant: 'warning',
    };
    const req: PortalServiceRequest = {
      id: `pr-${Date.now()}`,
      userId: actor?.id || null,
      refNo,
      service: `Off-Campus Permit: ${payload.activity}`,
      dateSubmitted: dateStr,
      status: 'Pending OSA Review',
      statusVariant: 'warning',
    };

    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!.from('id_clearance_records').insert({
        id: rec.id,
        ref_no: rec.refNo,
        user_id: rec.userId,
        applicant: rec.applicant,
        service_type: rec.serviceType,
        date_logged: rec.dateLogged,
        status: rec.status,
        status_variant: rec.statusVariant,
      });
      if (actor?.id) {
        await this.supabaseAdmin!.from('portal_requests').insert({
          id: req.id,
          user_id: actor.id,
          ref_no: req.refNo,
          service: req.service,
          date_submitted: req.dateSubmitted,
          status: req.status,
          status_variant: req.statusVariant,
        });
      }
    } else {
      this.localDb.idClearanceRecords.unshift(rec);
      if (actor?.id) this.localDb.portalRequests.unshift(req);
      this.saveLocalDb();
    }
    return refNo;
  }

  public async submitPortalRequest(
    serviceCategory: string,
    subject: string,
    details: string,
    actor: UserAccount | null,
  ): Promise<string> {
    const refNo = `REQ-2026-${Math.floor(500 + Math.random() * 499)}`;
    const req: PortalServiceRequest = {
      id: `pr-${Date.now()}`,
      userId: actor?.id || null,
      refNo,
      service: subject || serviceCategory,
      details,
      dateSubmitted: formatShortDate(),
      status: 'Submitted',
      statusVariant: 'neutral',
    };

    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!.from('portal_requests').insert({
        id: req.id,
        user_id: req.userId,
        ref_no: req.refNo,
        service: req.service,
        details: req.details,
        date_submitted: req.dateSubmitted,
        status: req.status,
        status_variant: req.statusVariant,
      });
    } else {
      this.localDb.portalRequests.unshift(req);
      this.saveLocalDb();
    }
    return refNo;
  }

  public async markAllNotificationsRead(user: UserAccount): Promise<void> {
    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!
        .from('notifications')
        .update({ unread: false })
        .eq('user_id', user.id);
      return;
    }
    this.localDb.notifications = this.localDb.notifications.map((n) =>
      n.userId === user.id ? { ...n, unread: false } : n,
    );
    this.saveLocalDb();
  }

  public async logAuditEvent(action: string, personnel: string, role: string): Promise<void> {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      timestamp: nowTimestamp(),
      personnel,
      role,
      action,
    };

    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!.from('audit_logs').insert(entry);
      return;
    }

    this.localDb.auditLogs.unshift(entry);
    this.saveLocalDb();
  }

  // ==========================================================================
  // Student Enrollment & Complete Student Info Monitoring (Auto-Account Gen)
  // ==========================================================================

  private mapEnrollmentRow(r: Record<string, any>): EnrollmentRecord {
    return {
      id: String(r.id),
      enrollmentRef: String(r.enrollment_ref || ''),
      userId: r.user_id || null,
      studentId: String(r.student_id || ''),
      firstName: String(r.first_name || ''),
      middleName: String(r.middle_name || ''),
      lastName: String(r.last_name || ''),
      fullName: String(r.full_name || ''),
      gender: (r.gender || 'Female') as EnrollmentRecord['gender'],
      birthDate: String(r.birth_date || ''),
      email: String(r.email || ''),
      contactNumber: String(r.contact_number || ''),
      homeAddress: String(r.home_address || ''),
      municipality: String(r.municipality || ''),
      degreeProgram: String(r.degree_program || ''),
      yearLevel: String(r.year_level || ''),
      section: String(r.section || 'A'),
      studentType: (r.student_type || 'New / Freshman') as StudentEnrollmentType,
      academicYear: String(r.academic_year || 'AY 2026–2027'),
      semester: String(r.semester || 'Second Semester'),
      unitsEnrolled: Number(r.units_enrolled || 21),
      enrollmentStatus: (r.enrollment_status || 'Officially Enrolled') as EnrollmentStatus,
      scholarshipTag: String(r.scholarship_tag || 'None'),
      dormitoryStatus: String(r.dormitory_status || 'Off-Campus'),
      guardianName: String(r.guardian_name || ''),
      guardianRelation: String(r.guardian_relation || ''),
      guardianContact: String(r.guardian_contact || ''),
      customFields:
        r.custom_fields && typeof r.custom_fields === 'object' ? (r.custom_fields as Record<string, string>) : {},
      accountProvisioned: Boolean(r.account_provisioned),
      enrolledBy: String(r.enrolled_by || 'OSA Administrator'),
      enrolledAt: String(r.enrolled_at || new Date().toISOString()),
    };
  }

  private async generateUniqueStudentId(): Promise<string> {
    const year = new Date().getFullYear();
    const existingIds = new Set<string>();
    if (this.isSupabaseMode()) {
      const [{ data: profs }, { data: enrs }] = await Promise.all([
        this.supabaseAdmin!.from('profiles').select('student_id'),
        this.supabaseAdmin!.from('enrollments').select('student_id'),
      ]);
      for (const r of profs || []) if (r.student_id) existingIds.add(String(r.student_id).toUpperCase());
      for (const r of enrs || []) if (r.student_id) existingIds.add(String(r.student_id).toUpperCase());
    } else {
      for (const u of this.localDb.users) if (u.studentId) existingIds.add(u.studentId.toUpperCase());
      for (const e of this.localDb.enrollments) if (e.studentId) existingIds.add(e.studentId.toUpperCase());
    }

    let seq = existingIds.size + 150;
    while (seq < 9999) {
      const candidate = `${year}-${String(seq).padStart(4, '0')}-CAF`;
      if (!existingIds.has(candidate)) return candidate;
      seq++;
    }
    return `${year}-${Math.floor(1000 + Math.random() * 8999)}-CAF`;
  }

  private async generateUniqueStudentEmail(firstName: string, lastName: string): Promise<string> {
    const settings = await this.getSettings();
    const firstDomain =
      settings.allowedEmailDomains
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean)[0] || 'wvsu.edu.ph';

    const clean = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .slice(0, 20);
    const base = `${clean(firstName) || 'student'}.${clean(lastName) || 'caf'}`;

    const existingEmails = new Set<string>();
    if (this.isSupabaseMode()) {
      const { data } = await this.supabaseAdmin!.from('profiles').select('email');
      for (const r of data || []) if (r.email) existingEmails.add(String(r.email).toLowerCase());
    } else {
      for (const u of this.localDb.users) existingEmails.add(u.email.toLowerCase());
    }

    let candidate = `${base}@${firstDomain}`;
    let counter = 2;
    while (existingEmails.has(candidate)) {
      candidate = `${base}${counter}@${firstDomain}`;
      counter++;
    }
    return candidate;
  }

  private generateTemporaryPassword(): string {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `WVSU@${num}`;
  }

  public async enrollStudent(
    input: {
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
      studentType?: StudentEnrollmentType;
      academicYear?: string;
      semester?: string;
      unitsEnrolled?: number;
      enrollmentStatus?: EnrollmentStatus;
      scholarshipTag?: string;
      dormitoryStatus?: string;
      guardianName?: string;
      guardianRelation?: string;
      guardianContact?: string;
      customFields?: Record<string, string>;
      initialPassword?: string;
      mustChangePassword?: boolean;
    },
    actor: UserAccount,
  ): Promise<EnrollStudentResult> {
    const firstName = input.firstName.trim();
    const middleName = (input.middleName || '').trim();
    const lastName = input.lastName.trim();
    if (!firstName || !lastName) {
      throw new Error('Student first name and last name are required.');
    }
    if (!input.degreeProgram?.trim() || !input.yearLevel?.trim()) {
      throw new Error('Degree program and year level are required.');
    }

    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
    const settings = await this.getSettings();

    // Normalize dynamic custom fields & enforce any required schema fields
    const customFields: Record<string, string> = {};
    if (input.customFields && typeof input.customFields === 'object') {
      for (const [k, v] of Object.entries(input.customFields)) {
        const cleanKey = String(k).trim();
        if (cleanKey) {
          customFields[cleanKey] = v === undefined || v === null ? '' : String(v).trim();
        }
      }
    }
    const schemaFields = (settings.enrollmentCustomFields || []).filter((f) => f.enabled);
    for (const field of schemaFields) {
      if (field.required && !customFields[field.key]) {
        throw new Error(`Required enrollment field "${field.label}" is missing.`);
      }
    }
    const studentId = input.studentId?.trim() || (await this.generateUniqueStudentId());
    const email = (input.email?.trim() || (await this.generateUniqueStudentEmail(firstName, lastName))).toLowerCase();
    const temporaryPassword = input.initialPassword?.trim() || this.generateTemporaryPassword();
    const academicYear = input.academicYear?.trim() || settings.currentAcademicYear;
    const semester = input.semester?.trim() || settings.currentSemester;
    const enrollmentStatus: EnrollmentStatus = input.enrollmentStatus || 'Officially Enrolled';

    // Check if student login account already exists (e.g., continuing student)
    let linkedUser: UserAccount | null = null;
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('profiles')
        .select('*')
        .or(`email.eq.${email},student_id.eq.${studentId}`)
        .maybeSingle();
      if (existing) linkedUser = mapProfileRow(existing);
    } else {
      const found = this.localDb.users.find(
        (u) =>
          u.email.toLowerCase() === email ||
          (u.studentId && u.studentId.toLowerCase() === studentId.toLowerCase()),
      );
      if (found) linkedUser = stripPassword(found);
    }

    let accountCreated = false;
    if (!linkedUser) {
      linkedUser = await this.createUser(
        {
          email,
          password: temporaryPassword,
          fullName,
          role: 'student',
          status: enrollmentStatus === 'Dropped / Withdrawn' ? 'suspended' : 'active',
          studentId,
          programOrDepartment: input.degreeProgram.trim(),
          yearLevel: input.yearLevel.trim(),
          dormAssignment: input.dormitoryStatus?.trim() || 'Off-Campus',
          mustChangePassword: input.mustChangePassword ?? true,
        },
        {
          fullName: actor.fullName,
          role: actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
        },
      );
      accountCreated = true;
    } else {
      // Sync existing continuing student profile with new enrollment info
      linkedUser = await this.updateUser(
        linkedUser.id,
        {
          fullName,
          studentId,
          programOrDepartment: input.degreeProgram.trim(),
          yearLevel: input.yearLevel.trim(),
          dormAssignment: input.dormitoryStatus?.trim() || linkedUser.dormAssignment,
          status: enrollmentStatus === 'Dropped / Withdrawn' ? 'suspended' : 'active',
        },
        {
          id: actor.id,
          fullName: actor.fullName,
          role: actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
        },
      );
    }

    const enrollmentRef = `ENR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();
    const record: EnrollmentRecord = {
      id: `enr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      enrollmentRef,
      userId: linkedUser.id,
      studentId,
      firstName,
      middleName,
      lastName,
      fullName,
      gender: input.gender || 'Female',
      birthDate: input.birthDate || '',
      email: linkedUser.email,
      contactNumber: (input.contactNumber || '').trim(),
      homeAddress: (input.homeAddress || '').trim(),
      municipality: (input.municipality || '').trim(),
      degreeProgram: input.degreeProgram.trim(),
      yearLevel: input.yearLevel.trim(),
      section: (input.section || 'A').trim(),
      studentType: input.studentType || 'New / Freshman',
      academicYear,
      semester,
      unitsEnrolled: Number(input.unitsEnrolled) || 21,
      enrollmentStatus,
      scholarshipTag: (input.scholarshipTag || 'None').trim(),
      dormitoryStatus: (input.dormitoryStatus || 'Off-Campus').trim(),
      guardianName: (input.guardianName || '').trim(),
      guardianRelation: (input.guardianRelation || '').trim(),
      guardianContact: (input.guardianContact || '').trim(),
      customFields,
      accountProvisioned: true,
      enrolledBy: actor.fullName,
      enrolledAt: nowIso,
    };

    const welcomeNotif: PortalNotification = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 99)}`,
      userId: linkedUser.id,
      category: 'Enrollment Confirmed',
      categoryVariant: 'success',
      date: formatMonthDay(),
      message: `Enrollment ${enrollmentRef} confirmed for ${record.degreeProgram} (${record.yearLevel}, ${record.unitsEnrolled} units) — ${academicYear} ${semester}.`,
      unread: true,
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('enrollments').insert({
        id: record.id,
        enrollment_ref: record.enrollmentRef,
        user_id: record.userId,
        student_id: record.studentId,
        first_name: record.firstName,
        middle_name: record.middleName,
        last_name: record.lastName,
        full_name: record.fullName,
        gender: record.gender,
        birth_date: record.birthDate,
        email: record.email,
        contact_number: record.contactNumber,
        home_address: record.homeAddress,
        municipality: record.municipality,
        degree_program: record.degreeProgram,
        year_level: record.yearLevel,
        section: record.section,
        student_type: record.studentType,
        academic_year: record.academicYear,
        semester: record.semester,
        units_enrolled: record.unitsEnrolled,
        enrollment_status: record.enrollmentStatus,
        scholarship_tag: record.scholarshipTag,
        dormitory_status: record.dormitoryStatus,
        guardian_name: record.guardianName,
        guardian_relation: record.guardianRelation,
        guardian_contact: record.guardianContact,
        account_provisioned: true,
        enrolled_by: record.enrolledBy,
        enrolled_at: record.enrolledAt,
      });
      if (error) throw new Error(error.message);

      await this.supabaseAdmin!.from('notifications').insert({
        id: welcomeNotif.id,
        user_id: linkedUser.id,
        category: welcomeNotif.category,
        category_variant: welcomeNotif.categoryVariant,
        date: welcomeNotif.date,
        message: welcomeNotif.message,
        unread: true,
      });
    } else {
      this.localDb.enrollments.unshift(record);
      this.localDb.notifications.unshift(welcomeNotif);
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Enrolled ${record.fullName} (${record.studentId}) into ${record.degreeProgram} ${record.yearLevel}${
        accountCreated ? ' — auto-generated student login account' : ' — linked existing student account'
      }`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
    );

    return {
      enrollment: record,
      accountCreated,
      generatedCredentials: accountCreated
        ? {
            studentId: record.studentId,
            email: record.email,
            temporaryPassword,
          }
        : undefined,
    };
  }

  public async bulkEnrollCsv(
    csvText: string,
    defaultPassword: string,
    actor: UserAccount,
  ): Promise<{ enrolledCount: number; errorCount: number; results: BulkEnrollRowResult[] }> {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one student row.');
    }

    const parseLine = (line: string): string[] => {
      const cols: string[] = [];
      let cur = '';
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQ = !inQ;
          }
        } else if (ch === ',' && !inQ) {
          cols.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cols.push(cur.trim());
      return cols;
    };

    const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));

    const iFirst = idx(['firstname', 'first']);
    const iMiddle = idx(['middlename', 'middle']);
    const iLast = idx(['lastname', 'last', 'surname']);
    const iFull = idx(['fullname', 'name']);
    const iStuId = idx(['studentid', 'idnumber', 'id']);
    const iEmail = idx(['email', 'wvsuemail']);
    const iGender = idx(['gender', 'sex']);
    const iBirth = idx(['birthdate', 'dob', 'birthday']);
    const iPhone = idx(['contactnumber', 'phone', 'mobile', 'contact']);
    const iAddr = idx(['homeaddress', 'address']);
    const iMuni = idx(['municipality', 'town', 'city']);
    const iProg = idx(['degreeprogram', 'program', 'course']);
    const iYear = idx(['yearlevel', 'year']);
    const iSec = idx(['section']);
    const iType = idx(['studenttype', 'type']);
    const iUnits = idx(['unitsenrolled', 'units']);
    const iGuardName = idx(['guardianname', 'guardian']);
    const iGuardRel = idx(['guardianrelation', 'relation']);
    const iGuardPhone = idx(['guardiancontact', 'emergencycontact']);

    if (iFull === -1 && (iFirst === -1 || iLast === -1)) {
      throw new Error('CSV header must include either "first_name" & "last_name" OR "full_name".');
    }

    const settings = await this.getSettings();
    const customSchemaFields = (settings.enrollmentCustomFields || []).filter((f) => f.enabled);
    const customColMap = customSchemaFields
      .map((field) => {
        const keyNorm = field.key.toLowerCase().replace(/[^a-z0-9]/g, '');
        const labelNorm = field.label.toLowerCase().replace(/[^a-z0-9]/g, '');
        const colIndex = headers.findIndex((h) => h === keyNorm || h === labelNorm);
        return { field, colIndex };
      })
      .filter((m) => m.colIndex !== -1);

    const results: BulkEnrollRowResult[] = [];
    let enrolledCount = 0;
    let errorCount = 0;

    for (let r = 1; r < lines.length; r++) {
      const cols = parseLine(lines[r]);
      let firstName = iFirst !== -1 ? cols[iFirst] : '';
      let middleName = iMiddle !== -1 ? cols[iMiddle] : '';
      let lastName = iLast !== -1 ? cols[iLast] : '';
      if ((!firstName || !lastName) && iFull !== -1 && cols[iFull]) {
        const parts = cols[iFull].split(/\s+/).filter(Boolean);
        firstName = parts[0] || '';
        lastName = parts.length > 1 ? parts[parts.length - 1] : parts[0] || '';
        middleName = parts.length > 2 ? parts.slice(1, -1).join(' ') : '';
      }

      const rowCustomFields: Record<string, string> = {};
      for (const { field, colIndex } of customColMap) {
        if (cols[colIndex] !== undefined) {
          rowCustomFields[field.key] = cols[colIndex];
        }
      }

      try {
        const res = await this.enrollStudent(
          {
            studentId: iStuId !== -1 ? cols[iStuId] : undefined,
            firstName,
            middleName,
            lastName,
            email: iEmail !== -1 ? cols[iEmail] : undefined,
            gender:
              iGender !== -1 && cols[iGender].toLowerCase().startsWith('m')
                ? 'Male'
                : 'Female',
            birthDate: iBirth !== -1 ? cols[iBirth] : '',
            contactNumber: iPhone !== -1 ? cols[iPhone] : '',
            homeAddress: iAddr !== -1 ? cols[iAddr] : '',
            municipality: iMuni !== -1 ? cols[iMuni] : '',
            degreeProgram: (iProg !== -1 && cols[iProg]) || 'BS Agriculture',
            yearLevel: (iYear !== -1 && cols[iYear]) || '1st Year',
            section: (iSec !== -1 && cols[iSec]) || 'A',
            studentType: ((iType !== -1 && cols[iType]) || 'New / Freshman') as StudentEnrollmentType,
            unitsEnrolled: iUnits !== -1 && cols[iUnits] ? Number(cols[iUnits]) : 21,
            guardianName: iGuardName !== -1 ? cols[iGuardName] : '',
            guardianRelation: iGuardRel !== -1 ? cols[iGuardRel] : '',
            guardianContact: iGuardPhone !== -1 ? cols[iGuardPhone] : '',
            customFields: rowCustomFields,
            initialPassword: defaultPassword.trim() || undefined,
            mustChangePassword: true,
          },
          actor,
        );
        enrolledCount++;
        results.push({
          row: r + 1,
          fullName: res.enrollment.fullName,
          studentId: res.enrollment.studentId,
          email: res.enrollment.email,
          temporaryPassword: res.generatedCredentials?.temporaryPassword,
          status: 'enrolled',
          message: res.accountCreated
            ? 'Enrolled + login account auto-generated'
            : 'Enrolled + linked to existing account',
        });
      } catch (err: any) {
        errorCount++;
        results.push({
          row: r + 1,
          fullName: `${firstName} ${lastName}`.trim() || `Row ${r + 1}`,
          studentId: iStuId !== -1 ? cols[iStuId] : '',
          email: iEmail !== -1 ? cols[iEmail] : '',
          status: 'error',
          message: err?.message || 'Failed to enroll row',
        });
      }
    }

    return { enrolledCount, errorCount, results };
  }

  public async updateEnrollment(
    id: string,
    patch: Partial<EnrollmentRecord>,
    actor: UserAccount,
  ): Promise<EnrollmentRecord> {
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('enrollments')
        .select('*')
        .eq('id', id)
        .single();
      if (!existing) throw new Error('Enrollment record not found.');

      const firstName = patch.firstName !== undefined ? patch.firstName.trim() : existing.first_name;
      const middleName = patch.middleName !== undefined ? patch.middleName.trim() : existing.middle_name;
      const lastName = patch.lastName !== undefined ? patch.lastName.trim() : existing.last_name;
      const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');

      const dbPatch: Record<string, any> = {
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        full_name: fullName,
      };
      if (patch.gender !== undefined) dbPatch.gender = patch.gender;
      if (patch.birthDate !== undefined) dbPatch.birth_date = patch.birthDate;
      if (patch.contactNumber !== undefined) dbPatch.contact_number = patch.contactNumber;
      if (patch.homeAddress !== undefined) dbPatch.home_address = patch.homeAddress;
      if (patch.municipality !== undefined) dbPatch.municipality = patch.municipality;
      if (patch.degreeProgram !== undefined) dbPatch.degree_program = patch.degreeProgram;
      if (patch.yearLevel !== undefined) dbPatch.year_level = patch.yearLevel;
      if (patch.section !== undefined) dbPatch.section = patch.section;
      if (patch.studentType !== undefined) dbPatch.student_type = patch.studentType;
      if (patch.unitsEnrolled !== undefined) dbPatch.units_enrolled = Number(patch.unitsEnrolled);
      if (patch.enrollmentStatus !== undefined) dbPatch.enrollment_status = patch.enrollmentStatus;
      if (patch.scholarshipTag !== undefined) dbPatch.scholarship_tag = patch.scholarshipTag;
      if (patch.dormitoryStatus !== undefined) dbPatch.dormitory_status = patch.dormitoryStatus;
      if (patch.guardianName !== undefined) dbPatch.guardian_name = patch.guardianName;
      if (patch.guardianRelation !== undefined) dbPatch.guardian_relation = patch.guardianRelation;
      if (patch.guardianContact !== undefined) dbPatch.guardian_contact = patch.guardianContact;

      const { data: updated, error } = await this.supabaseAdmin!
        .from('enrollments')
        .update(dbPatch)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !updated) throw new Error(error?.message || 'Unable to update enrollment.');

      // Sync linked student profile
      if (updated.user_id) {
        await this.supabaseAdmin!
          .from('profiles')
          .update({
            full_name: fullName,
            program_or_department: updated.degree_program,
            year_level: updated.year_level,
            dorm_assignment: updated.dormitory_status,
            status: updated.enrollment_status === 'Dropped / Withdrawn' ? 'suspended' : 'active',
          })
          .eq('id', updated.user_id);
      }

      await this.logAuditEvent(
        `Updated enrollment record for ${fullName} (${updated.student_id}) — status: ${updated.enrollment_status}`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
      );
      return this.mapEnrollmentRow(updated);
    }

    const target = this.localDb.enrollments.find((e) => e.id === id);
    if (!target) throw new Error('Enrollment record not found.');

    const firstName = patch.firstName !== undefined ? patch.firstName.trim() : target.firstName;
    const middleName = patch.middleName !== undefined ? patch.middleName.trim() : target.middleName || '';
    const lastName = patch.lastName !== undefined ? patch.lastName.trim() : target.lastName;
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');

    Object.assign(target, {
      ...patch,
      firstName,
      middleName,
      lastName,
      fullName,
      unitsEnrolled: patch.unitsEnrolled !== undefined ? Number(patch.unitsEnrolled) : target.unitsEnrolled,
      customFields:
        patch.customFields !== undefined
          ? { ...(target.customFields || {}), ...patch.customFields }
          : target.customFields || {},
    });

    if (target.userId) {
      const linked = this.localDb.users.find((u) => u.id === target.userId);
      if (linked) {
        linked.fullName = target.fullName;
        linked.programOrDepartment = target.degreeProgram;
        linked.yearLevel = target.yearLevel;
        linked.dormAssignment = target.dormitoryStatus;
        linked.status = target.enrollmentStatus === 'Dropped / Withdrawn' ? 'suspended' : 'active';
      }
    }

    this.saveLocalDb();
    await this.logAuditEvent(
      `Updated enrollment record for ${target.fullName} (${target.studentId}) — status: ${target.enrollmentStatus}`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
    );
    return target;
  }

  public async updateEnrollmentSchema(
    fields: EnrollmentCustomField[],
    actor: UserAccount,
  ): Promise<EnrollmentCustomField[]> {
    const seenKeys = new Set<string>();
    const sanitized: EnrollmentCustomField[] = [];

    for (const raw of Array.isArray(fields) ? fields : []) {
      const label = String(raw.label || '').trim();
      if (!label) continue;
      let key = String(raw.key || label)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 48);
      if (!key) key = `field_${sanitized.length + 1}`;
      let uniqueKey = key;
      let suffix = 2;
      while (seenKeys.has(uniqueKey)) {
        uniqueKey = `${key}_${suffix++}`;
      }
      seenKeys.add(uniqueKey);

      const allowedTypes = new Set(['text', 'number', 'date', 'select', 'textarea', 'checkbox']);
      const allowedSections = new Set([
        'Personal Information',
        'Academic & Program',
        'Guardian & Emergency',
        'Additional Institutional Info',
      ]);

      sanitized.push({
        id: String(raw.id || `fld-${Date.now()}-${sanitized.length}`),
        key: uniqueKey,
        label,
        section: (allowedSections.has(raw.section)
          ? raw.section
          : 'Additional Institutional Info') as EnrollmentCustomField['section'],
        type: (allowedTypes.has(raw.type) ? raw.type : 'text') as EnrollmentCustomField['type'],
        placeholder: String(raw.placeholder || '').trim(),
        options:
          raw.type === 'select' && Array.isArray(raw.options)
            ? raw.options.map((o) => String(o).trim()).filter(Boolean)
            : [],
        required: Boolean(raw.required),
        showInTable: Boolean(raw.showInTable),
        enabled: raw.enabled !== false,
      });
    }

    await this.updateSettings(
      { enrollmentCustomFields: sanitized },
      {
        fullName: actor.fullName,
        role: actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
      },
    );

    await this.logAuditEvent(
      `Updated scalable Enrollment Form Schema (${sanitized.length} custom field${sanitized.length === 1 ? '' : 's'})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
    );
    return sanitized;
  }

  public async deleteEnrollment(id: string, actor: UserAccount): Promise<void> {
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('enrollments')
        .select('full_name, student_id')
        .eq('id', id)
        .single();
      const { error } = await this.supabaseAdmin!.from('enrollments').delete().eq('id', id);
      if (error) throw new Error(error.message);
      await this.logAuditEvent(
        `Removed enrollment record for ${existing?.full_name || id} (${existing?.student_id || ''})`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
      );
      return;
    }

    const idx = this.localDb.enrollments.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Enrollment record not found.');
    const [removed] = this.localDb.enrollments.splice(idx, 1);
    this.saveLocalDb();
    await this.logAuditEvent(
      `Removed enrollment record for ${removed.fullName} (${removed.studentId})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Enrollment Officer',
    );
  }

  // ==========================================================================
  // Multifunctional Campus Resources & Download Monitoring
  // ==========================================================================

  private mapResourceRow(r: Record<string, any>): DownloadDocument {
    return {
      id: String(r.id),
      title: String(r.title || ''),
      description: String(r.description || ''),
      category: (r.category || 'Forms') as ResourceCategory,
      categoryLabel: String(r.category_label || r.category || 'Forms & Templates'),
      audience: (r.audience || 'All Students & Faculty') as ResourceAudience,
      format: String(r.format || 'PDF'),
      size: String(r.size || '—'),
      updated: String(r.updated || ''),
      downloadName: String(r.download_name || 'resource'),
      storagePath: r.storage_path || null,
      mimeType: r.mime_type || null,
      uploadedBy: String(r.uploaded_by || 'Office of Student Affairs'),
      uploadedByRole: String(r.uploaded_by_role || 'OSA Administrator'),
      uploadedById: r.uploaded_by_id || null,
      downloadCount: Number(r.download_count || 0),
      lastDownloadedAt: r.last_downloaded_at || null,
      recentDownloaders: Array.isArray(r.recent_downloaders)
        ? (r.recent_downloaders as ResourceDownloadLog[])
        : [],
    };
  }

  private getCategoryLabel(cat: ResourceCategory): string {
    switch (cat) {
      case 'Permits':
        return 'Permits & IDs';
      case 'Policies':
        return 'Welfare & Policies';
      case 'Academic':
        return 'Academic & Syllabi';
      case 'Forms':
        return 'Forms & Templates';
      default:
        return cat;
    }
  }

  private formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  public async uploadCampusResource(
    input: {
      title: string;
      description?: string;
      category: ResourceCategory;
      audience: ResourceAudience;
      file: { originalname: string; mimetype: string; size: number; buffer: Buffer };
    },
    actor: UserAccount,
  ): Promise<DownloadDocument> {
    if (input.file.size > 25 * 1024 * 1024) {
      throw new Error('Resource file exceeds the 25 MB maximum size limit.');
    }

    const title = input.title.trim() || path.parse(input.file.originalname).name;
    const ext = path.extname(input.file.originalname).replace(/^\./, '').toUpperCase() || 'FILE';
    const safeBase = path
      .basename(input.file.originalname)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 90);
    const id = `res-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const storageKey = `${id}-${safeBase}`;

    if (this.isSupabaseMode()) {
      const { error: upErr } = await this.supabaseAdmin!.storage
        .from('campus-resources')
        .upload(storageKey, input.file.buffer, {
          contentType: input.file.mimetype || 'application/octet-stream',
          upsert: false,
        });
      if (upErr) throw new Error(`Supabase Storage upload failed: ${upErr.message}`);
    } else if (this.isMssqlMode()) {
      await this.mssql.saveFileBlob(
        'resources',
        storageKey,
        input.file.originalname,
        input.file.mimetype || 'application/octet-stream',
        input.file.buffer,
      );
    } else {
      const uploadDir = path.resolve(import.meta.dirname, 'data', 'uploads', 'resources');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, storageKey), input.file.buffer);
    }

    const doc: DownloadDocument = {
      id,
      title,
      description: (input.description || '').trim(),
      category: input.category,
      categoryLabel: this.getCategoryLabel(input.category),
      audience: input.audience,
      format: ext,
      size: this.formatFileSize(input.file.size),
      updated: formatShortDate(),
      downloadName: input.file.originalname,
      storagePath: storageKey,
      mimeType: input.file.mimetype || 'application/octet-stream',
      uploadedBy: actor.fullName,
      uploadedByRole: actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
      uploadedById: actor.id,
      downloadCount: 0,
      lastDownloadedAt: null,
      recentDownloaders: [],
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('resources').insert({
        id: doc.id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        category_label: doc.categoryLabel,
        audience: doc.audience,
        format: doc.format,
        size: doc.size,
        updated: doc.updated,
        download_name: doc.downloadName,
        storage_path: doc.storagePath,
        mime_type: doc.mimeType,
        uploaded_by: doc.uploadedBy,
        uploaded_by_role: doc.uploadedByRole,
        uploaded_by_id: doc.uploadedById,
        download_count: 0,
        recent_downloaders: [],
      });
      if (error) throw new Error(error.message);
    } else {
      this.localDb.resources.unshift(doc);
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Uploaded campus resource "${doc.title}" (${doc.format} • ${doc.size})`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
    );
    return doc;
  }

  public async downloadCampusResource(
    resourceId: string,
    actor: UserAccount | null,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string; downloadCount: number }> {
    let doc: DownloadDocument | null = null;

    if (this.isSupabaseMode()) {
      const { data } = await this.supabaseAdmin!
        .from('resources')
        .select('*')
        .eq('id', resourceId)
        .maybeSingle();
      if (data) doc = this.mapResourceRow(data);
    } else {
      doc = this.localDb.resources.find((r) => r.id === resourceId) || null;
    }

    if (!doc) {
      throw new Error('Resource file not found.');
    }

    if (doc.audience === 'Faculty & Staff' && (!actor || actor.role === 'student')) {
      throw new Error('This resource is restricted to Faculty & Staff accounts.');
    }

    const ts = nowTimestamp();
    const logEntry: ResourceDownloadLog = {
      name: actor ? actor.fullName : 'Campus Visitor',
      role: actor ? actor.role.toUpperCase() : 'GUEST',
      timestamp: ts,
    };

    const nextCount = (doc.downloadCount || 0) + 1;
    const nextDownloaders = [logEntry, ...(doc.recentDownloaders || [])].slice(0, 25);

    // Retrieve binary bytes (real stored file or generated template for legacy seeded docs)
    let buffer: Buffer;
    let mimeType = doc.mimeType || 'text/plain;charset=utf-8';
    const filename = doc.downloadName || `${doc.title.replace(/[^a-zA-Z0-9]+/g, '_')}.txt`;

    if (doc.storagePath) {
      if (this.isSupabaseMode()) {
        const { data, error } = await this.supabaseAdmin!.storage
          .from('campus-resources')
          .download(doc.storagePath);
        if (error || !data) {
          throw new Error(error?.message || 'Unable to download resource from Supabase Storage.');
        }
        buffer = Buffer.from(await data.arrayBuffer());
      } else {
        const safeName = path.basename(doc.storagePath);
        const mssqlBlob = this.isMssqlMode()
          ? await this.mssql.getFileBlob('resources', safeName)
          : null;
        if (mssqlBlob) {
          buffer = mssqlBlob.buffer;
        } else {
          const fullPath = path.resolve(import.meta.dirname, 'data', 'uploads', 'resources', safeName);
          if (!fs.existsSync(fullPath)) {
            throw new Error('Stored resource file could not be found on disk.');
          }
          buffer = fs.readFileSync(fullPath);
        }
      }
    } else {
      buffer = Buffer.from(buildOfficialFormTemplate(doc.title), 'utf8');
      mimeType = 'text/plain;charset=utf-8';
    }

    // Persist incremented download counter & downloader log
    if (this.isSupabaseMode()) {
      await this.supabaseAdmin!
        .from('resources')
        .update({
          download_count: nextCount,
          last_downloaded_at: ts,
          recent_downloaders: nextDownloaders,
        })
        .eq('id', resourceId);
    } else {
      doc.downloadCount = nextCount;
      doc.lastDownloadedAt = ts;
      doc.recentDownloaders = nextDownloaders;
      this.saveLocalDb();
    }

    return { buffer, mimeType, filename, downloadCount: nextCount };
  }

  public async deleteCampusResource(resourceId: string, actor: UserAccount): Promise<void> {
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('resources')
        .select('*')
        .eq('id', resourceId)
        .maybeSingle();
      if (!existing) throw new Error('Resource not found.');
      if (actor.role !== 'admin' && existing.uploaded_by_id !== actor.id) {
        throw new Error('Only Administrators or the original Faculty uploader can delete this resource.');
      }
      if (existing.storage_path) {
        await this.supabaseAdmin!.storage.from('campus-resources').remove([existing.storage_path]);
      }
      await this.supabaseAdmin!.from('resources').delete().eq('id', resourceId);
      await this.logAuditEvent(
        `Deleted campus resource "${existing.title}"`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
      );
      return;
    }

    const idx = this.localDb.resources.findIndex((r) => r.id === resourceId);
    if (idx === -1) throw new Error('Resource not found.');
    const target = this.localDb.resources[idx];
    if (actor.role !== 'admin' && target.uploadedById !== actor.id) {
      throw new Error('Only Administrators or the original Faculty uploader can delete this resource.');
    }
    if (target.storagePath) {
      const safeName = path.basename(target.storagePath);
      if (this.isMssqlMode()) {
        try {
          await this.mssql.deleteFileBlob('resources', safeName);
        } catch {
          // ignore
        }
      }
      const fullPath = path.resolve(import.meta.dirname, 'data', 'uploads', 'resources', safeName);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore
        }
      }
    }
    this.localDb.resources.splice(idx, 1);
    this.saveLocalDb();
    await this.logAuditEvent(
      `Deleted campus resource "${target.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
    );
  }

  // ==========================================================================
  // School AI Chatbot Knowledge Base (Admin & Faculty Editable)
  // ==========================================================================

  private mapKnowledgeRow(r: Record<string, any>): KnowledgeEntry {
    return {
      id: String(r.id),
      title: String(r.title || ''),
      category: (r.category || 'Campus Policies') as KnowledgeCategory,
      keywords: String(r.keywords || ''),
      answer: String(r.answer || ''),
      updatedBy: String(r.updated_by || 'Office of Student Affairs'),
      updatedAt: String(r.updated_at || new Date().toISOString()),
    };
  }

  public async createKnowledgeEntry(
    input: { title: string; category: KnowledgeCategory; keywords?: string; answer: string },
    actor: UserAccount,
  ): Promise<KnowledgeEntry> {
    if (!input.title.trim() || !input.answer.trim()) {
      throw new Error('Title and official answer are required.');
    }

    const entry: KnowledgeEntry = {
      id: `kb-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: input.title.trim(),
      category: input.category,
      keywords: (input.keywords || '').trim(),
      answer: input.answer.trim(),
      updatedBy: actor.fullName,
      updatedAt: new Date().toISOString(),
    };

    if (this.isSupabaseMode()) {
      const { error } = await this.supabaseAdmin!.from('knowledge_base').insert({
        id: entry.id,
        title: entry.title,
        category: entry.category,
        keywords: entry.keywords,
        answer: entry.answer,
        updated_by: entry.updatedBy,
        updated_at: entry.updatedAt,
      });
      if (error) throw new Error(error.message);
    } else {
      this.localDb.knowledgeBase.unshift(entry);
      this.saveLocalDb();
    }

    await this.logAuditEvent(
      `Added School AI Knowledge Base article "${entry.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
    );
    return entry;
  }

  public async updateKnowledgeEntry(
    id: string,
    patch: { title?: string; category?: KnowledgeCategory; keywords?: string; answer?: string },
    actor: UserAccount,
  ): Promise<KnowledgeEntry> {
    const nowIso = new Date().toISOString();
    if (this.isSupabaseMode()) {
      const dbPatch: Record<string, any> = {
        updated_by: actor.fullName,
        updated_at: nowIso,
      };
      if (patch.title !== undefined) dbPatch.title = patch.title.trim();
      if (patch.category !== undefined) dbPatch.category = patch.category;
      if (patch.keywords !== undefined) dbPatch.keywords = patch.keywords.trim();
      if (patch.answer !== undefined) dbPatch.answer = patch.answer.trim();

      const { data, error } = await this.supabaseAdmin!
        .from('knowledge_base')
        .update(dbPatch)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Knowledge article not found.');

      await this.logAuditEvent(
        `Updated School AI Knowledge Base article "${data.title}"`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
      );
      return this.mapKnowledgeRow(data);
    }

    const found = this.localDb.knowledgeBase.find((k) => k.id === id);
    if (!found) throw new Error('Knowledge article not found.');
    if (patch.title !== undefined) found.title = patch.title.trim();
    if (patch.category !== undefined) found.category = patch.category;
    if (patch.keywords !== undefined) found.keywords = patch.keywords.trim();
    if (patch.answer !== undefined) found.answer = patch.answer.trim();
    found.updatedBy = actor.fullName;
    found.updatedAt = nowIso;
    this.saveLocalDb();

    await this.logAuditEvent(
      `Updated School AI Knowledge Base article "${found.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
    );
    return found;
  }

  public async deleteKnowledgeEntry(id: string, actor: UserAccount): Promise<void> {
    if (this.isSupabaseMode()) {
      const { data: existing } = await this.supabaseAdmin!
        .from('knowledge_base')
        .select('title')
        .eq('id', id)
        .maybeSingle();
      const { error } = await this.supabaseAdmin!.from('knowledge_base').delete().eq('id', id);
      if (error) throw new Error(error.message);
      await this.logAuditEvent(
        `Deleted School AI Knowledge Base article "${existing?.title || id}"`,
        actor.fullName,
        actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
      );
      return;
    }

    const idx = this.localDb.knowledgeBase.findIndex((k) => k.id === id);
    if (idx === -1) throw new Error('Knowledge article not found.');
    const [removed] = this.localDb.knowledgeBase.splice(idx, 1);
    this.saveLocalDb();
    await this.logAuditEvent(
      `Deleted School AI Knowledge Base article "${removed.title}"`,
      actor.fullName,
      actor.role === 'admin' ? 'OSA Administrator' : 'Faculty Member',
    );
  }
}
