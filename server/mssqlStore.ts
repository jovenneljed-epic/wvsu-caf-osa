import sql from 'mssql';
import type {
  ActivityProposal,
  AnnouncementItem,
  AuditLogEntry,
  DormitoryApplication,
  DormitoryRoom,
  DownloadDocument,
  EnrollmentRecord,
  IdClearanceRecord,
  KnowledgeEntry,
  PersonnelMember,
  PortalNotification,
  PortalServiceRequest,
  ScholarshipApplication,
  ScholarshipProgram,
  StudentOrganization,
  SystemSettings,
  UserAccount,
} from '../src/types/osa';

export interface MssqlStoredUser extends UserAccount {
  passwordHash: string;
  passwordSalt: string;
}

export interface OsaSnapshotSchema {
  users: MssqlStoredUser[];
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

export interface MssqlConnectionMeta {
  configured: boolean;
  server?: string;
  database?: string;
  port?: number;
  user?: string;
  password?: string;
  encrypt: boolean;
  trustServerCertificate: boolean;
}

function isPlaceholderValue(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes('YOUR_') ||
    trimmed.includes('MY_') ||
    trimmed.toLowerCase() === 'changeme'
  );
}

/**
 * Parses either individual MSSQL_* environment variables OR a standard Somee.com
 * ADO.NET connection string (e.g.
 * "workstation id=...;packet size=4096;user id=...;pwd=...;data source=...;initial catalog=...").
 */
export function resolveMssqlConfig(): MssqlConnectionMeta {
  let server = process.env.MSSQL_SERVER?.trim();
  let database = process.env.MSSQL_DATABASE?.trim();
  let user = process.env.MSSQL_USER?.trim();
  let password = process.env.MSSQL_PASSWORD?.trim();
  let port = Number(process.env.MSSQL_PORT || 1433);

  const rawConn = process.env.MSSQL_CONNECTION_STRING?.trim();
  if (rawConn && !isPlaceholderValue(rawConn)) {
    const pairs = rawConn.split(';');
    for (const part of pairs) {
      const eq = part.indexOf('=');
      if (eq === -1) continue;
      const key = part.slice(0, eq).trim().toLowerCase();
      const value = part.slice(eq + 1).trim();
      if (!value) continue;

      if (key === 'data source' || key === 'server' || key === 'addr' || key === 'address') {
        const [hostPart, portPart] = value.split(',');
        server = hostPart.trim();
        if (portPart && !Number.isNaN(Number(portPart.trim()))) {
          port = Number(portPart.trim());
        }
      } else if (key === 'initial catalog' || key === 'database') {
        database = value;
      } else if (key === 'user id' || key === 'uid' || key === 'user') {
        user = value;
      } else if (key === 'pwd' || key === 'password') {
        password = value;
      }
    }
  }

  // Handle host,port syntax inside MSSQL_SERVER as well
  if (server && server.includes(',')) {
    const [hostPart, portPart] = server.split(',');
    server = hostPart.trim();
    if (portPart && !Number.isNaN(Number(portPart.trim()))) {
      port = Number(portPart.trim());
    }
  }

  const encryptEnv = (process.env.MSSQL_ENCRYPT ?? 'true').toLowerCase();
  const trustEnv = (process.env.MSSQL_TRUST_SERVER_CERT ?? 'true').toLowerCase();

  const configured =
    !isPlaceholderValue(server) &&
    !isPlaceholderValue(database) &&
    !isPlaceholderValue(user) &&
    !isPlaceholderValue(password);

  return {
    configured,
    server: configured ? server : undefined,
    database: configured ? database : undefined,
    port: Number.isFinite(port) && port > 0 ? port : 1433,
    user: configured ? user : undefined,
    password: configured ? password : undefined,
    encrypt: encryptEnv !== 'false' && encryptEnv !== '0',
    trustServerCertificate: trustEnv !== 'false' && trustEnv !== '0',
  };
}

export const SOMEE_MSSQL_SCHEMA_STATEMENTS: string[] = [
  `IF OBJECT_ID('dbo.osa_users', 'U') IS NULL
   CREATE TABLE dbo.osa_users (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     email NVARCHAR(255) NOT NULL,
     full_name NVARCHAR(255) NOT NULL,
     role NVARCHAR(32) NOT NULL,
     status NVARCHAR(32) NOT NULL,
     student_id NVARCHAR(80) NULL,
     employee_id NVARCHAR(80) NULL,
     program_or_department NVARCHAR(255) NULL,
     year_level NVARCHAR(60) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL,
     updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
   );`,
  `IF OBJECT_ID('dbo.osa_settings', 'U') IS NULL
   CREATE TABLE dbo.osa_settings (
     id INT NOT NULL PRIMARY KEY,
     current_academic_year NVARCHAR(80) NOT NULL,
     current_semester NVARCHAR(80) NOT NULL,
     allow_self_registration BIT NOT NULL DEFAULT 0,
     require_admin_approval BIT NOT NULL DEFAULT 1,
     payload_json NVARCHAR(MAX) NOT NULL,
     updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
   );`,
  `IF OBJECT_ID('dbo.osa_announcements', 'U') IS NULL
   CREATE TABLE dbo.osa_announcements (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     title NVARCHAR(400) NOT NULL,
     category NVARCHAR(80) NOT NULL,
     date_label NVARCHAR(80) NULL,
     status NVARCHAR(40) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_scholarship_applications', 'U') IS NULL
   CREATE TABLE dbo.osa_scholarship_applications (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     ref_no NVARCHAR(80) NOT NULL,
     user_id NVARCHAR(120) NULL,
     student_id NVARCHAR(80) NOT NULL,
     applicant_name NVARCHAR(255) NOT NULL,
     scholarship_name NVARCHAR(255) NOT NULL,
     status NVARCHAR(60) NOT NULL,
     date_submitted NVARCHAR(80) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_personnel', 'U') IS NULL
   CREATE TABLE dbo.osa_personnel (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     name NVARCHAR(255) NOT NULL,
     role_title NVARCHAR(255) NOT NULL,
     unit NVARCHAR(120) NOT NULL,
     email NVARCHAR(255) NULL,
     photo_url NVARCHAR(500) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_organizations', 'U') IS NULL
   CREATE TABLE dbo.osa_organizations (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     name NVARCHAR(255) NOT NULL,
     category NVARCHAR(120) NULL,
     adviser NVARCHAR(255) NULL,
     status NVARCHAR(60) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_activity_proposals', 'U') IS NULL
   CREATE TABLE dbo.osa_activity_proposals (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     ref_no NVARCHAR(80) NOT NULL,
     org_name NVARCHAR(255) NOT NULL,
     title NVARCHAR(400) NOT NULL,
     status NVARCHAR(80) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_dormitory_rooms', 'U') IS NULL
   CREATE TABLE dbo.osa_dormitory_rooms (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     hall NVARCHAR(120) NOT NULL,
     room_no NVARCHAR(60) NOT NULL,
     capacity INT NOT NULL DEFAULT 0,
     occupied INT NOT NULL DEFAULT 0,
     status NVARCHAR(60) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_dormitory_applications', 'U') IS NULL
   CREATE TABLE dbo.osa_dormitory_applications (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     ref_no NVARCHAR(80) NOT NULL,
     user_id NVARCHAR(120) NULL,
     student_id NVARCHAR(80) NOT NULL,
     applicant_name NVARCHAR(255) NOT NULL,
     status NVARCHAR(60) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_id_clearance_records', 'U') IS NULL
   CREATE TABLE dbo.osa_id_clearance_records (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     ref_no NVARCHAR(80) NOT NULL,
     student_id NVARCHAR(80) NOT NULL,
     student_name NVARCHAR(255) NOT NULL,
     record_type NVARCHAR(120) NOT NULL,
     status NVARCHAR(80) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_notifications', 'U') IS NULL
   CREATE TABLE dbo.osa_notifications (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     user_id NVARCHAR(120) NULL,
     title NVARCHAR(300) NOT NULL,
     is_read BIT NOT NULL DEFAULT 0,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_portal_requests', 'U') IS NULL
   CREATE TABLE dbo.osa_portal_requests (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     user_id NVARCHAR(120) NULL,
     ref_no NVARCHAR(80) NOT NULL,
     service NVARCHAR(300) NOT NULL,
     status NVARCHAR(80) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_audit_logs', 'U') IS NULL
   CREATE TABLE dbo.osa_audit_logs (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     action_text NVARCHAR(500) NOT NULL,
     actor NVARCHAR(255) NOT NULL,
     actor_role NVARCHAR(120) NOT NULL,
     timestamp_label NVARCHAR(80) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_enrollments', 'U') IS NULL
   CREATE TABLE dbo.osa_enrollments (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     enrollment_ref NVARCHAR(80) NOT NULL,
     user_id NVARCHAR(120) NULL,
     student_id NVARCHAR(80) NOT NULL,
     full_name NVARCHAR(255) NOT NULL,
     email NVARCHAR(255) NOT NULL,
     degree_program NVARCHAR(200) NOT NULL,
     year_level NVARCHAR(60) NOT NULL,
     enrollment_status NVARCHAR(80) NOT NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_resources', 'U') IS NULL
   CREATE TABLE dbo.osa_resources (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     title NVARCHAR(350) NOT NULL,
     category NVARCHAR(80) NOT NULL,
     audience NVARCHAR(80) NOT NULL,
     format NVARCHAR(40) NULL,
     download_count INT NOT NULL DEFAULT 0,
     uploaded_by NVARCHAR(255) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_knowledge_base', 'U') IS NULL
   CREATE TABLE dbo.osa_knowledge_base (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     title NVARCHAR(350) NOT NULL,
     category NVARCHAR(120) NOT NULL,
     keywords NVARCHAR(500) NULL,
     updated_by NVARCHAR(255) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
  `IF OBJECT_ID('dbo.osa_file_blobs', 'U') IS NULL
   CREATE TABLE dbo.osa_file_blobs (
     storage_key NVARCHAR(320) NOT NULL PRIMARY KEY,
     bucket NVARCHAR(80) NOT NULL,
     file_name NVARCHAR(255) NOT NULL,
     mime_type NVARCHAR(150) NOT NULL,
     size_bytes INT NOT NULL DEFAULT 0,
     content VARBINARY(MAX) NOT NULL,
     uploaded_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
   );`,
  `IF OBJECT_ID('dbo.osa_scholarship_programs', 'U') IS NULL
   CREATE TABLE dbo.osa_scholarship_programs (
     id NVARCHAR(120) NOT NULL PRIMARY KEY,
     title NVARCHAR(350) NOT NULL,
     badge_label NVARCHAR(120) NOT NULL,
     deadline NVARCHAR(120) NULL,
     sort_order INT NOT NULL DEFAULT 0,
     payload_json NVARCHAR(MAX) NOT NULL
   );`,
];

type CollectionKey = Exclude<keyof OsaSnapshotSchema, 'settings'>;

interface TableSyncDescriptor<T extends { id: string }> {
  key: CollectionKey;
  table: string;
  upsert: (tx: sql.Transaction, item: T, sortOrder: number, payload: string) => Promise<void>;
}

const TABLE_DESCRIPTORS: TableSyncDescriptor<any>[] = [
  {
    key: 'users',
    table: 'dbo.osa_users',
    upsert: async (tx, u: MssqlStoredUser, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), u.id)
        .input('email', sql.NVarChar(255), u.email)
        .input('full_name', sql.NVarChar(255), u.fullName)
        .input('role', sql.NVarChar(32), u.role)
        .input('status', sql.NVarChar(32), u.status)
        .input('student_id', sql.NVarChar(80), u.studentId || null)
        .input('employee_id', sql.NVarChar(80), u.employeeId || null)
        .input('program_or_department', sql.NVarChar(255), u.programOrDepartment || null)
        .input('year_level', sql.NVarChar(60), u.yearLevel || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_users AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET
              email = @email,
              full_name = @full_name,
              role = @role,
              status = @status,
              student_id = @student_id,
              employee_id = @employee_id,
              program_or_department = @program_or_department,
              year_level = @year_level,
              sort_order = @sort_order,
              payload_json = @payload_json,
              updated_at = SYSUTCDATETIME()
          WHEN NOT MATCHED THEN
            INSERT (id, email, full_name, role, status, student_id, employee_id, program_or_department, year_level, sort_order, payload_json)
            VALUES (@id, @email, @full_name, @role, @status, @student_id, @employee_id, @program_or_department, @year_level, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'announcements',
    table: 'dbo.osa_announcements',
    upsert: async (tx, a: AnnouncementItem, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), a.id)
        .input('title', sql.NVarChar(400), a.title)
        .input('category', sql.NVarChar(80), a.category)
        .input('date_label', sql.NVarChar(80), a.date || null)
        .input('status', sql.NVarChar(40), a.status)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_announcements AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET title = @title, category = @category, date_label = @date_label, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, title, category, date_label, status, sort_order, payload_json)
            VALUES (@id, @title, @category, @date_label, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'scholarshipPrograms',
    table: 'dbo.osa_scholarship_programs',
    upsert: async (tx, sp: ScholarshipProgram, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), sp.id)
        .input('title', sql.NVarChar(350), sp.title)
        .input('badge_label', sql.NVarChar(120), sp.badgeLabel)
        .input('deadline', sql.NVarChar(120), sp.deadline || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_scholarship_programs AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET title = @title, badge_label = @badge_label, deadline = @deadline, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, title, badge_label, deadline, sort_order, payload_json)
            VALUES (@id, @title, @badge_label, @deadline, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'scholarshipApplications',
    table: 'dbo.osa_scholarship_applications',
    upsert: async (tx, s: ScholarshipApplication, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), s.id)
        .input('ref_no', sql.NVarChar(80), s.refNo)
        .input('user_id', sql.NVarChar(120), s.userId || null)
        .input('student_id', sql.NVarChar(80), s.studentId)
        .input('applicant_name', sql.NVarChar(255), s.applicantName)
        .input('scholarship_name', sql.NVarChar(255), s.scholarshipName)
        .input('status', sql.NVarChar(60), s.status)
        .input('date_submitted', sql.NVarChar(80), s.dateSubmitted || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_scholarship_applications AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET ref_no = @ref_no, user_id = @user_id, student_id = @student_id, applicant_name = @applicant_name, scholarship_name = @scholarship_name, status = @status, date_submitted = @date_submitted, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, ref_no, user_id, student_id, applicant_name, scholarship_name, status, date_submitted, sort_order, payload_json)
            VALUES (@id, @ref_no, @user_id, @student_id, @applicant_name, @scholarship_name, @status, @date_submitted, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'personnel',
    table: 'dbo.osa_personnel',
    upsert: async (tx, p: PersonnelMember, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), p.id)
        .input('name', sql.NVarChar(255), p.name)
        .input('role_title', sql.NVarChar(255), p.roleTitle)
        .input('unit', sql.NVarChar(120), p.badgeLabel)
        .input('email', sql.NVarChar(255), p.email || null)
        .input('photo_url', sql.NVarChar(500), p.photoUrl || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_personnel AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET name = @name, role_title = @role_title, unit = @unit, email = @email, photo_url = @photo_url, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, name, role_title, unit, email, photo_url, sort_order, payload_json)
            VALUES (@id, @name, @role_title, @unit, @email, @photo_url, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'organizations',
    table: 'dbo.osa_organizations',
    upsert: async (tx, o: StudentOrganization, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), o.id)
        .input('name', sql.NVarChar(255), o.name)
        .input('category', sql.NVarChar(120), o.category || null)
        .input('adviser', sql.NVarChar(255), o.footerNote || null)
        .input('status', sql.NVarChar(60), o.status)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_organizations AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET name = @name, category = @category, adviser = @adviser, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, name, category, adviser, status, sort_order, payload_json)
            VALUES (@id, @name, @category, @adviser, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'activityProposals',
    table: 'dbo.osa_activity_proposals',
    upsert: async (tx, ap: ActivityProposal, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), ap.id)
        .input('ref_no', sql.NVarChar(80), ap.refNo)
        .input('org_name', sql.NVarChar(255), ap.adviserEndorsement || '')
        .input('title', sql.NVarChar(400), ap.title)
        .input('status', sql.NVarChar(80), ap.status)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_activity_proposals AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET ref_no = @ref_no, org_name = @org_name, title = @title, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, ref_no, org_name, title, status, sort_order, payload_json)
            VALUES (@id, @ref_no, @org_name, @title, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'dormitoryRooms',
    table: 'dbo.osa_dormitory_rooms',
    upsert: async (tx, d: DormitoryRoom, sortOrder, payload) => {
      const roomStatus = d.occupied >= d.capacity ? 'Full' : 'Available';
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), d.id)
        .input('hall', sql.NVarChar(120), d.hall)
        .input('room_no', sql.NVarChar(60), d.room)
        .input('capacity', sql.Int, Number(d.capacity || 0))
        .input('occupied', sql.Int, Number(d.occupied || 0))
        .input('status', sql.NVarChar(60), roomStatus)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_dormitory_rooms AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET hall = @hall, room_no = @room_no, capacity = @capacity, occupied = @occupied, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, hall, room_no, capacity, occupied, status, sort_order, payload_json)
            VALUES (@id, @hall, @room_no, @capacity, @occupied, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'dormitoryApplications',
    table: 'dbo.osa_dormitory_applications',
    upsert: async (tx, da: DormitoryApplication, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), da.id)
        .input('ref_no', sql.NVarChar(80), da.refNo)
        .input('user_id', sql.NVarChar(120), da.userId || null)
        .input('student_id', sql.NVarChar(80), da.studentId)
        .input('applicant_name', sql.NVarChar(255), da.applicantName)
        .input('status', sql.NVarChar(60), da.status)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_dormitory_applications AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET ref_no = @ref_no, user_id = @user_id, student_id = @student_id, applicant_name = @applicant_name, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, ref_no, user_id, student_id, applicant_name, status, sort_order, payload_json)
            VALUES (@id, @ref_no, @user_id, @student_id, @applicant_name, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'idClearanceRecords',
    table: 'dbo.osa_id_clearance_records',
    upsert: async (tx, c: IdClearanceRecord, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), c.id)
        .input('ref_no', sql.NVarChar(80), c.refNo)
        .input('student_id', sql.NVarChar(80), c.userId || '')
        .input('student_name', sql.NVarChar(255), c.applicant)
        .input('record_type', sql.NVarChar(120), c.serviceType)
        .input('status', sql.NVarChar(80), c.status)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_id_clearance_records AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET ref_no = @ref_no, student_id = @student_id, student_name = @student_name, record_type = @record_type, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, ref_no, student_id, student_name, record_type, status, sort_order, payload_json)
            VALUES (@id, @ref_no, @student_id, @student_name, @record_type, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'notifications',
    table: 'dbo.osa_notifications',
    upsert: async (tx, n: PortalNotification, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), n.id)
        .input('user_id', sql.NVarChar(120), n.userId || null)
        .input('title', sql.NVarChar(300), n.category)
        .input('is_read', sql.Bit, n.unread ? 0 : 1)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_notifications AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET user_id = @user_id, title = @title, is_read = @is_read, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, user_id, title, is_read, sort_order, payload_json)
            VALUES (@id, @user_id, @title, @is_read, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'portalRequests',
    table: 'dbo.osa_portal_requests',
    upsert: async (tx, r: PortalServiceRequest, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), r.id)
        .input('user_id', sql.NVarChar(120), r.userId || null)
        .input('ref_no', sql.NVarChar(80), r.refNo)
        .input('service', sql.NVarChar(300), r.service)
        .input('status', sql.NVarChar(80), r.status)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_portal_requests AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET user_id = @user_id, ref_no = @ref_no, service = @service, status = @status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, user_id, ref_no, service, status, sort_order, payload_json)
            VALUES (@id, @user_id, @ref_no, @service, @status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'auditLogs',
    table: 'dbo.osa_audit_logs',
    upsert: async (tx, l: AuditLogEntry, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), l.id)
        .input('action_text', sql.NVarChar(500), l.action.slice(0, 500))
        .input('actor', sql.NVarChar(255), l.personnel)
        .input('actor_role', sql.NVarChar(120), l.role)
        .input('timestamp_label', sql.NVarChar(80), l.timestamp || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_audit_logs AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET action_text = @action_text, actor = @actor, actor_role = @actor_role, timestamp_label = @timestamp_label, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, action_text, actor, actor_role, timestamp_label, sort_order, payload_json)
            VALUES (@id, @action_text, @actor, @actor_role, @timestamp_label, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'enrollments',
    table: 'dbo.osa_enrollments',
    upsert: async (tx, e: EnrollmentRecord, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), e.id)
        .input('enrollment_ref', sql.NVarChar(80), e.enrollmentRef)
        .input('user_id', sql.NVarChar(120), e.userId || null)
        .input('student_id', sql.NVarChar(80), e.studentId)
        .input('full_name', sql.NVarChar(255), e.fullName)
        .input('email', sql.NVarChar(255), e.email)
        .input('degree_program', sql.NVarChar(200), e.degreeProgram)
        .input('year_level', sql.NVarChar(60), e.yearLevel)
        .input('enrollment_status', sql.NVarChar(80), e.enrollmentStatus)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_enrollments AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET enrollment_ref = @enrollment_ref, user_id = @user_id, student_id = @student_id, full_name = @full_name, email = @email, degree_program = @degree_program, year_level = @year_level, enrollment_status = @enrollment_status, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, enrollment_ref, user_id, student_id, full_name, email, degree_program, year_level, enrollment_status, sort_order, payload_json)
            VALUES (@id, @enrollment_ref, @user_id, @student_id, @full_name, @email, @degree_program, @year_level, @enrollment_status, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'resources',
    table: 'dbo.osa_resources',
    upsert: async (tx, r: DownloadDocument, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), r.id)
        .input('title', sql.NVarChar(350), r.title)
        .input('category', sql.NVarChar(80), r.category)
        .input('audience', sql.NVarChar(80), r.audience || 'All Users')
        .input('format', sql.NVarChar(40), r.format || null)
        .input('download_count', sql.Int, Number(r.downloadCount || 0))
        .input('uploaded_by', sql.NVarChar(255), r.uploadedBy || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_resources AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET title = @title, category = @category, audience = @audience, format = @format, download_count = @download_count, uploaded_by = @uploaded_by, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, title, category, audience, format, download_count, uploaded_by, sort_order, payload_json)
            VALUES (@id, @title, @category, @audience, @format, @download_count, @uploaded_by, @sort_order, @payload_json);
        `);
    },
  },
  {
    key: 'knowledgeBase',
    table: 'dbo.osa_knowledge_base',
    upsert: async (tx, k: KnowledgeEntry, sortOrder, payload) => {
      await new sql.Request(tx)
        .input('id', sql.NVarChar(120), k.id)
        .input('title', sql.NVarChar(350), k.title)
        .input('category', sql.NVarChar(120), k.category)
        .input('keywords', sql.NVarChar(500), (k.keywords || '').slice(0, 500))
        .input('updated_by', sql.NVarChar(255), k.updatedBy || null)
        .input('sort_order', sql.Int, sortOrder)
        .input('payload_json', sql.NVarChar(sql.MAX), payload)
        .query(`
          MERGE dbo.osa_knowledge_base AS target
          USING (SELECT @id AS id) AS src ON target.id = src.id
          WHEN MATCHED THEN
            UPDATE SET title = @title, category = @category, keywords = @keywords, updated_by = @updated_by, sort_order = @sort_order, payload_json = @payload_json
          WHEN NOT MATCHED THEN
            INSERT (id, title, category, keywords, updated_by, sort_order, payload_json)
            VALUES (@id, @title, @category, @keywords, @updated_by, @sort_order, @payload_json);
        `);
    },
  },
];

export class MssqlPersistence {
  public readonly meta: MssqlConnectionMeta;
  private pool: sql.ConnectionPool | null = null;
  private connected = false;
  private lastError: string | null = null;
  private lastSyncedRows = new Map<string, Map<string, string>>();
  private lastSyncedSettings = '';
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(meta: MssqlConnectionMeta = resolveMssqlConfig()) {
    this.meta = meta;
  }

  public isConnected(): boolean {
    return this.connected && Boolean(this.pool);
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public async connect(): Promise<void> {
    if (!this.meta.configured) return;
    const config: sql.config = {
      server: this.meta.server!,
      database: this.meta.database!,
      user: this.meta.user!,
      password: this.meta.password!,
      port: this.meta.port || 1433,
      connectionTimeout: 20000,
      requestTimeout: 30000,
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
      },
      options: {
        encrypt: this.meta.encrypt,
        trustServerCertificate: this.meta.trustServerCertificate,
        enableArithAbort: true,
      },
    };

    try {
      this.pool = await new sql.ConnectionPool(config).connect();
      this.connected = true;
      this.lastError = null;
      await this.ensureSchema();
    } catch (err: any) {
      this.connected = false;
      this.pool = null;
      this.lastError = err?.message || 'Unable to connect to Microsoft SQL Server.';
      throw err;
    }
  }

  public async ensureSchema(): Promise<void> {
    if (!this.pool) throw new Error('MSSQL pool is not connected.');
    // Execute all 17 idempotent CREATE TABLE guards in a single SQL Server round-trip
    await this.pool.request().query(SOMEE_MSSQL_SCHEMA_STATEMENTS.join('\n'));
  }

  public async loadSnapshot(): Promise<{ hasData: boolean; data: Partial<OsaSnapshotSchema> }> {
    if (!this.pool) throw new Error('MSSQL pool is not connected.');

    // Fetch settings + all 15 collections in a single multi-recordset round-trip for fast cold starts
    const queries = [
      'SELECT TOP 1 payload_json FROM dbo.osa_settings WHERE id = 1;',
      ...TABLE_DESCRIPTORS.map(
        (d) => `SELECT id, sort_order, payload_json FROM ${d.table} ORDER BY sort_order ASC;`,
      ),
    ];

    const batchRes = await this.pool.request().query(queries.join('\n'));
    const sets = Array.isArray(batchRes.recordsets)
      ? (batchRes.recordsets as sql.IRecordSet<any>[])
      : [];

    const settingsRows = sets[0] || [];
    const usersRows = sets[1] || [];

    if (usersRows.length === 0) {
      return { hasData: false, data: {} };
    }

    const result: Partial<OsaSnapshotSchema> = {};

    if (settingsRows[0]?.payload_json) {
      const raw = String(settingsRows[0].payload_json);
      result.settings = JSON.parse(raw);
      this.lastSyncedSettings = raw;
    }

    for (let idx = 0; idx < TABLE_DESCRIPTORS.length; idx++) {
      const desc = TABLE_DESCRIPTORS[idx];
      const rows = sets[idx + 1] || [];
      const cache = new Map<string, string>();
      const items: any[] = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const raw = String(row.payload_json);
        const parsed = JSON.parse(raw);
        items.push(parsed);
        cache.set(String(row.id), `${row.sort_order}|${raw}`);
      }
      this.lastSyncedRows.set(desc.key, cache);
      (result as any)[desc.key] = items;
    }

    return { hasData: true, data: result };
  }

  public queueSync(snapshot: OsaSnapshotSchema): Promise<void> {
    if (!this.isConnected()) return Promise.resolve();
    // Deep-clone snapshot synchronously so subsequent mutations don't race the async write
    const cloned: OsaSnapshotSchema = JSON.parse(JSON.stringify(snapshot));
    this.writeQueue = this.writeQueue
      .then(() => this.syncNow(cloned))
      .catch((err) => {
        this.lastError = err?.message || 'MSSQL sync failed.';
        console.error('[WVSU-CAF OSA MSSQL Sync Error]', err);
      });
    return this.writeQueue;
  }

  public async waitForPendingSync(): Promise<void> {
    await this.writeQueue;
  }

  public async syncNow(snapshot: OsaSnapshotSchema): Promise<void> {
    if (!this.pool || !this.connected) return;

    const settingsJson = JSON.stringify(snapshot.settings);
    const settingsChanged = settingsJson !== this.lastSyncedSettings;

    // Determine which collections have row-level diffs
    const pendingCollections: {
      desc: TableSyncDescriptor<any>;
      upserts: { item: any; sortOrder: number; payload: string; stamp: string }[];
      deletes: string[];
      nextMap: Map<string, string>;
    }[] = [];

    for (const desc of TABLE_DESCRIPTORS) {
      const items = (snapshot[desc.key] || []) as { id: string }[];
      const prevMap = this.lastSyncedRows.get(desc.key) || new Map<string, string>();
      const nextMap = new Map<string, string>();
      const upserts: { item: any; sortOrder: number; payload: string; stamp: string }[] = [];
      const deletes: string[] = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const payload = JSON.stringify(item);
        const stamp = `${i}|${payload}`;
        nextMap.set(item.id, stamp);
        if (prevMap.get(item.id) !== stamp) {
          upserts.push({ item, sortOrder: i, payload, stamp });
        }
      }

      for (const prevId of prevMap.keys()) {
        if (!nextMap.has(prevId)) {
          deletes.push(prevId);
        }
      }

      if (upserts.length > 0 || deletes.length > 0) {
        pendingCollections.push({ desc, upserts, deletes, nextMap });
      }
    }

    if (!settingsChanged && pendingCollections.length === 0) {
      return;
    }

    const tx = new sql.Transaction(this.pool);
    await tx.begin();
    try {
      if (settingsChanged) {
        await new sql.Request(tx)
          .input('current_academic_year', sql.NVarChar(80), snapshot.settings.currentAcademicYear)
          .input('current_semester', sql.NVarChar(80), snapshot.settings.currentSemester)
          .input('allow_self_registration', sql.Bit, snapshot.settings.allowSelfRegistration ? 1 : 0)
          .input('require_admin_approval', sql.Bit, snapshot.settings.requireAdminApproval ? 1 : 0)
          .input('payload_json', sql.NVarChar(sql.MAX), settingsJson)
          .query(`
            MERGE dbo.osa_settings AS target
            USING (SELECT 1 AS id) AS src ON target.id = src.id
            WHEN MATCHED THEN
              UPDATE SET
                current_academic_year = @current_academic_year,
                current_semester = @current_semester,
                allow_self_registration = @allow_self_registration,
                require_admin_approval = @require_admin_approval,
                payload_json = @payload_json,
                updated_at = SYSUTCDATETIME()
            WHEN NOT MATCHED THEN
              INSERT (id, current_academic_year, current_semester, allow_self_registration, require_admin_approval, payload_json)
              VALUES (1, @current_academic_year, @current_semester, @allow_self_registration, @require_admin_approval, @payload_json);
          `);
      }

      for (const col of pendingCollections) {
        for (const u of col.upserts) {
          await col.desc.upsert(tx, u.item, u.sortOrder, u.payload);
        }
        for (const delId of col.deletes) {
          await new sql.Request(tx)
            .input('id', sql.NVarChar(120), delId)
            .query(`DELETE FROM ${col.desc.table} WHERE id = @id`);
        }
      }

      await tx.commit();

      if (settingsChanged) {
        this.lastSyncedSettings = settingsJson;
      }
      for (const col of pendingCollections) {
        this.lastSyncedRows.set(col.desc.key, col.nextMap);
      }
      this.lastError = null;
    } catch (err) {
      try {
        await tx.rollback();
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  public async saveFileBlob(
    bucket: string,
    storageKey: string,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<void> {
    if (!this.pool || !this.connected) return;
    const compositeKey = `${bucket}/${storageKey}`;
    await this.pool
      .request()
      .input('storage_key', sql.NVarChar(320), compositeKey)
      .input('bucket', sql.NVarChar(80), bucket)
      .input('file_name', sql.NVarChar(255), fileName)
      .input('mime_type', sql.NVarChar(150), mimeType || 'application/octet-stream')
      .input('size_bytes', sql.Int, buffer.length)
      .input('content', sql.VarBinary(sql.MAX), buffer)
      .query(`
        MERGE dbo.osa_file_blobs AS target
        USING (SELECT @storage_key AS storage_key) AS src ON target.storage_key = src.storage_key
        WHEN MATCHED THEN
          UPDATE SET bucket = @bucket, file_name = @file_name, mime_type = @mime_type, size_bytes = @size_bytes, content = @content, uploaded_at = SYSUTCDATETIME()
        WHEN NOT MATCHED THEN
          INSERT (storage_key, bucket, file_name, mime_type, size_bytes, content)
          VALUES (@storage_key, @bucket, @file_name, @mime_type, @size_bytes, @content);
      `);
  }

  public async getFileBlob(
    bucket: string,
    storageKey: string,
  ): Promise<{ buffer: Buffer; mimeType: string; fileName: string } | null> {
    if (!this.pool || !this.connected) return null;
    const compositeKey = `${bucket}/${storageKey}`;
    const res = await this.pool
      .request()
      .input('storage_key', sql.NVarChar(320), compositeKey)
      .query('SELECT file_name, mime_type, content FROM dbo.osa_file_blobs WHERE storage_key = @storage_key');
    const row = res.recordset[0];
    if (!row || !row.content) return null;
    return {
      buffer: Buffer.isBuffer(row.content) ? row.content : Buffer.from(row.content),
      mimeType: String(row.mime_type || 'application/octet-stream'),
      fileName: String(row.file_name || storageKey),
    };
  }

  public async deleteFileBlob(bucket: string, storageKey: string): Promise<void> {
    if (!this.pool || !this.connected) return;
    const compositeKey = `${bucket}/${storageKey}`;
    await this.pool
      .request()
      .input('storage_key', sql.NVarChar(320), compositeKey)
      .query('DELETE FROM dbo.osa_file_blobs WHERE storage_key = @storage_key');
  }

  public async close(): Promise<void> {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
      this.connected = false;
    }
  }
}
