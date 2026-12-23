-- ============================================================================
-- WVSU-CAF OSA CONNECT — Microsoft SQL Server Schema (Somee.com Compatible)
-- ============================================================================
-- Note: The Node.js/Express backend automatically runs these statements on
-- startup whenever MSSQL_* or MSSQL_CONNECTION_STRING is configured.
-- You can also execute this script manually inside Somee's "Run T-SQL" console.
-- ============================================================================

IF OBJECT_ID('dbo.osa_users', 'U') IS NULL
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
);
GO

IF OBJECT_ID('dbo.osa_settings', 'U') IS NULL
CREATE TABLE dbo.osa_settings (
  id INT NOT NULL PRIMARY KEY,
  current_academic_year NVARCHAR(80) NOT NULL,
  current_semester NVARCHAR(80) NOT NULL,
  allow_self_registration BIT NOT NULL DEFAULT 0,
  require_admin_approval BIT NOT NULL DEFAULT 1,
  payload_json NVARCHAR(MAX) NOT NULL,
  updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('dbo.osa_announcements', 'U') IS NULL
CREATE TABLE dbo.osa_announcements (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  title NVARCHAR(400) NOT NULL,
  category NVARCHAR(80) NOT NULL,
  date_label NVARCHAR(80) NULL,
  status NVARCHAR(40) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_scholarship_applications', 'U') IS NULL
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
);
GO

IF OBJECT_ID('dbo.osa_personnel', 'U') IS NULL
CREATE TABLE dbo.osa_personnel (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  name NVARCHAR(255) NOT NULL,
  role_title NVARCHAR(255) NOT NULL,
  unit NVARCHAR(120) NOT NULL,
  email NVARCHAR(255) NULL,
  photo_url NVARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_organizations', 'U') IS NULL
CREATE TABLE dbo.osa_organizations (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  name NVARCHAR(255) NOT NULL,
  category NVARCHAR(120) NULL,
  adviser NVARCHAR(255) NULL,
  status NVARCHAR(60) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_activity_proposals', 'U') IS NULL
CREATE TABLE dbo.osa_activity_proposals (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  ref_no NVARCHAR(80) NOT NULL,
  org_name NVARCHAR(255) NOT NULL,
  title NVARCHAR(400) NOT NULL,
  status NVARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_dormitory_rooms', 'U') IS NULL
CREATE TABLE dbo.osa_dormitory_rooms (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  hall NVARCHAR(120) NOT NULL,
  room_no NVARCHAR(60) NOT NULL,
  capacity INT NOT NULL DEFAULT 0,
  occupied INT NOT NULL DEFAULT 0,
  status NVARCHAR(60) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_dormitory_applications', 'U') IS NULL
CREATE TABLE dbo.osa_dormitory_applications (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  ref_no NVARCHAR(80) NOT NULL,
  user_id NVARCHAR(120) NULL,
  student_id NVARCHAR(80) NOT NULL,
  applicant_name NVARCHAR(255) NOT NULL,
  status NVARCHAR(60) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_id_clearance_records', 'U') IS NULL
CREATE TABLE dbo.osa_id_clearance_records (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  ref_no NVARCHAR(80) NOT NULL,
  student_id NVARCHAR(80) NOT NULL,
  student_name NVARCHAR(255) NOT NULL,
  record_type NVARCHAR(120) NOT NULL,
  status NVARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_notifications', 'U') IS NULL
CREATE TABLE dbo.osa_notifications (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  user_id NVARCHAR(120) NULL,
  title NVARCHAR(300) NOT NULL,
  is_read BIT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_portal_requests', 'U') IS NULL
CREATE TABLE dbo.osa_portal_requests (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  user_id NVARCHAR(120) NULL,
  ref_no NVARCHAR(80) NOT NULL,
  service NVARCHAR(300) NOT NULL,
  status NVARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_audit_logs', 'U') IS NULL
CREATE TABLE dbo.osa_audit_logs (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  action_text NVARCHAR(500) NOT NULL,
  actor NVARCHAR(255) NOT NULL,
  actor_role NVARCHAR(120) NOT NULL,
  timestamp_label NVARCHAR(80) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_enrollments', 'U') IS NULL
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
);
GO

IF OBJECT_ID('dbo.osa_resources', 'U') IS NULL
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
);
GO

IF OBJECT_ID('dbo.osa_knowledge_base', 'U') IS NULL
CREATE TABLE dbo.osa_knowledge_base (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  title NVARCHAR(350) NOT NULL,
  category NVARCHAR(120) NOT NULL,
  keywords NVARCHAR(500) NULL,
  updated_by NVARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO

IF OBJECT_ID('dbo.osa_file_blobs', 'U') IS NULL
CREATE TABLE dbo.osa_file_blobs (
  storage_key NVARCHAR(320) NOT NULL PRIMARY KEY,
  bucket NVARCHAR(80) NOT NULL,
  file_name NVARCHAR(255) NOT NULL,
  mime_type NVARCHAR(150) NOT NULL,
  size_bytes INT NOT NULL DEFAULT 0,
  content VARBINARY(MAX) NOT NULL,
  uploaded_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('dbo.osa_scholarship_programs', 'U') IS NULL
CREATE TABLE dbo.osa_scholarship_programs (
  id NVARCHAR(120) NOT NULL PRIMARY KEY,
  title NVARCHAR(350) NOT NULL,
  badge_label NVARCHAR(120) NOT NULL,
  deadline NVARCHAR(120) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  payload_json NVARCHAR(MAX) NOT NULL
);
GO
