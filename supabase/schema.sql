-- ============================================================================
-- WVSU-CAF OSA CONNECT — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Run this script in Supabase Dashboard -> SQL Editor to initialize the database.
-- Idempotent: safe to re-run without destroying existing data.
-- ============================================================================

-- 1. User Profiles (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'faculty', 'admin')),
  status text not null default 'active' check (status in ('active', 'pending', 'suspended')),
  student_id text unique,
  employee_id text unique,
  program_or_department text not null default '',
  year_level text not null default '',
  adviser_org text not null default '',
  dorm_assignment text not null default '',
  permissions jsonb not null default '{
    "canManageAnnouncements": false,
    "canManageScholarships": false,
    "canManageDormitory": false,
    "canManageOrganizations": false,
    "canManageClearances": false,
    "canManagePersonnel": false,
    "canViewReports": false,
    "canViewAuditLogs": false
  }'::jsonb,
  must_change_password boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_status on public.profiles(status);
create index if not exists idx_profiles_student_id on public.profiles(student_id);
create index if not exists idx_profiles_employee_id on public.profiles(employee_id);

-- 2. System & Auth Settings (Admin-controlled singleton)
create table if not exists public.system_settings (
  id integer primary key default 1 check (id = 1),
  allow_self_registration boolean not null default false,
  require_admin_approval boolean not null default true,
  allowed_email_domains text not null default 'wvsu.edu.ph',
  min_password_length integer not null default 8 check (min_password_length between 6 and 64),
  current_academic_year text not null default 'AY 2026–2027',
  current_semester text not null default 'Second Semester',
  portal_notice text not null default '',
  updated_by text,
  updated_at timestamptz not null default now()
);

insert into public.system_settings (id) values (1) on conflict (id) do nothing;

-- 3. Announcements
create table if not exists public.announcements (
  id text primary key,
  title text not null,
  category text not null check (category in ('Scholarship', 'Organizations', 'Dormitory', 'Advisory')),
  date text not null,
  summary text not null,
  attachment_label text not null default 'Official Advisory Notice (PDF)',
  status text not null default 'Published' check (status in ('Published', 'Scheduled', 'Draft')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Scholarship Applications
create table if not exists public.scholarship_applications (
  id text primary key,
  ref_no text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  student_id text not null,
  applicant_name text not null,
  program_and_year text not null,
  scholarship_name text not null,
  status text not null default 'Submitted' check (status in ('Submitted', 'Under Review', 'For Compliance', 'Approved', 'Disapproved')),
  remarks text not null default '',
  date_submitted text not null,
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_scholarship_apps_user_id on public.scholarship_applications(user_id);

-- 5. OSA Personnel Directory
create table if not exists public.personnel (
  id text primary key,
  initials text not null,
  name text not null,
  role_title text not null,
  badge_label text not null,
  badge_variant text not null check (badge_variant in ('golden', 'neutral')),
  description text not null,
  email text not null,
  is_head boolean not null default false,
  photo_url text
);

alter table public.personnel add column if not exists photo_url text;

-- 6. Student Organizations
create table if not exists public.organizations (
  id text primary key,
  name text not null,
  category text not null check (category in ('Governance', 'Academic', 'Environmental')),
  status text not null check (status in ('Accredited', 'Renewal Review')),
  description text not null,
  footer_note text not null default ''
);

-- 7. Student Organization Activity Proposals
create table if not exists public.activity_proposals (
  id text primary key,
  ref_no text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  title text not null,
  schedule_and_venue text not null,
  adviser_endorsement text not null default 'Pending Endorsement',
  endorsed_by text,
  remarks text not null default '',
  status text not null default 'Under Evaluation' check (status in ('Approved', 'Under Evaluation', 'Returned for Revision')),
  created_at timestamptz not null default now()
);

-- 8. Dormitory Rooms
create table if not exists public.dormitory_rooms (
  id text primary key,
  room text not null,
  hall text not null,
  occupied integer not null default 0,
  capacity integer not null default 4,
  move_in_date text not null
);

-- 9. Dormitory Applications
create table if not exists public.dormitory_applications (
  id text primary key,
  ref_no text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  student_id text not null,
  applicant_name text not null,
  municipality text not null,
  preferred_hall text not null,
  date_submitted text not null,
  status text not null default 'Submitted',
  created_at timestamptz not null default now()
);

-- 10. Student ID & Clearances Records
create table if not exists public.id_clearance_records (
  id text primary key,
  ref_no text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  applicant text not null,
  service_type text not null,
  date_logged text not null,
  status text not null default 'Pending OSA Review',
  status_variant text not null default 'warning' check (status_variant in ('success', 'warning', 'neutral')),
  created_at timestamptz not null default now()
);

-- 11. User Notifications
create table if not exists public.notifications (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  category text not null,
  category_variant text not null default 'primary' check (category_variant in ('secondary', 'primary', 'success')),
  date text not null,
  message text not null,
  unread boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);

-- 12. Student / Faculty Portal Requests
create table if not exists public.portal_requests (
  id text primary key,
  user_id uuid references public.profiles(id) on delete set null,
  ref_no text not null,
  service text not null,
  details text not null default '',
  date_submitted text not null,
  status text not null default 'Submitted',
  status_variant text not null default 'neutral' check (status_variant in ('warning', 'neutral', 'success')),
  created_at timestamptz not null default now()
);

create index if not exists idx_portal_requests_user_id on public.portal_requests(user_id);

-- 13. Security & Administrative Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  timestamp text not null,
  personnel text not null,
  role text not null,
  action text not null,
  created_at timestamptz not null default now()
);

-- 14. Student Enrollment & Complete Student Info Monitoring
create table if not exists public.enrollments (
  id text primary key,
  enrollment_ref text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  student_id text not null,
  first_name text not null,
  middle_name text not null default '',
  last_name text not null,
  full_name text not null,
  gender text not null default 'Female',
  birth_date text not null default '',
  email text not null,
  contact_number text not null default '',
  home_address text not null default '',
  municipality text not null default '',
  degree_program text not null,
  year_level text not null,
  section text not null default 'A',
  student_type text not null default 'New / Freshman',
  academic_year text not null default 'AY 2026–2027',
  semester text not null default 'Second Semester',
  units_enrolled integer not null default 21,
  enrollment_status text not null default 'Officially Enrolled' check (enrollment_status in ('Officially Enrolled', 'Pending Verification', 'On Hold', 'Dropped / Withdrawn')),
  scholarship_tag text not null default 'None',
  dormitory_status text not null default 'Off-Campus',
  guardian_name text not null default '',
  guardian_relation text not null default '',
  guardian_contact text not null default '',
  account_provisioned boolean not null default true,
  enrolled_by text not null default 'OSA Administrator',
  enrolled_at timestamptz not null default now()
);

create index if not exists idx_enrollments_student_id on public.enrollments(student_id);
create index if not exists idx_enrollments_user_id on public.enrollments(user_id);
create index if not exists idx_enrollments_program on public.enrollments(degree_program);

-- 15. Multifunctional Campus Resources & Download Monitoring
create table if not exists public.resources (
  id text primary key,
  title text not null,
  description text not null default '',
  category text not null default 'Forms',
  category_label text not null default 'Forms & Templates',
  audience text not null default 'All Students & Faculty',
  format text not null default 'PDF',
  size text not null default '—',
  updated text not null,
  download_name text not null,
  storage_path text,
  mime_type text,
  uploaded_by text not null default 'Office of Student Affairs',
  uploaded_by_role text not null default 'OSA Administrator',
  uploaded_by_id uuid references public.profiles(id) on delete set null,
  download_count integer not null default 0,
  last_downloaded_at text,
  recent_downloaders jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_resources_category on public.resources(category);
create index if not exists idx_resources_downloads on public.resources(download_count desc);

-- 16. School AI Chatbot Knowledge Base (Admin & Faculty Editable)
create table if not exists public.knowledge_base (
  id text primary key,
  title text not null,
  category text not null default 'Campus Policies',
  keywords text not null default '',
  answer text not null,
  updated_by text not null default 'Office of Student Affairs',
  updated_at timestamptz not null default now()
);

create index if not exists idx_knowledge_base_category on public.knowledge_base(category);

-- ============================================================================
-- Helper Functions for Row-Level Security (RLS)
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

create or replace function public.has_faculty_permission(perm_key text)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and status = 'active'
      and (
        role = 'admin'
        or (role = 'faculty' and coalesce((permissions ->> perm_key)::boolean, false) = true)
      )
  );
$$;

-- Auto-update updated_at timestamp on profiles
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ============================================================================
-- Enable Row-Level Security (RLS) on All Tables
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.system_settings enable row level security;
alter table public.announcements enable row level security;
alter table public.scholarship_applications enable row level security;
alter table public.personnel enable row level security;
alter table public.organizations enable row level security;
alter table public.activity_proposals enable row level security;
alter table public.dormitory_rooms enable row level security;
alter table public.dormitory_applications enable row level security;
alter table public.id_clearance_records enable row level security;
alter table public.notifications enable row level security;
alter table public.portal_requests enable row level security;
alter table public.audit_logs enable row level security;
alter table public.enrollments enable row level security;
alter table public.resources enable row level security;
alter table public.knowledge_base enable row level security;

-- Profiles policies
drop policy if exists "Users read own profile or admin reads all" on public.profiles;
create policy "Users read own profile or admin reads all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Admin manages all profiles" on public.profiles;
create policy "Admin manages all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- System settings policies
drop policy if exists "Public reads system settings" on public.system_settings;
create policy "Public reads system settings"
  on public.system_settings for select
  using (true);

drop policy if exists "Only admin updates system settings" on public.system_settings;
create policy "Only admin updates system settings"
  on public.system_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- Announcements policies
drop policy if exists "Public reads published announcements" on public.announcements;
create policy "Public reads published announcements"
  on public.announcements for select
  using (status = 'Published' or public.has_faculty_permission('canManageAnnouncements'));

drop policy if exists "Authorized staff manage announcements" on public.announcements;
create policy "Authorized staff manage announcements"
  on public.announcements for all
  using (public.has_faculty_permission('canManageAnnouncements'))
  with check (public.has_faculty_permission('canManageAnnouncements'));

-- Personnel, Organizations, Dormitory Rooms (public readable; authorized staff editable)
drop policy if exists "Public reads personnel" on public.personnel;
create policy "Public reads personnel" on public.personnel for select using (true);
drop policy if exists "Authorized staff manage personnel" on public.personnel;
create policy "Authorized staff manage personnel" on public.personnel for all
  using (public.has_faculty_permission('canManagePersonnel'))
  with check (public.has_faculty_permission('canManagePersonnel'));

drop policy if exists "Public reads organizations" on public.organizations;
create policy "Public reads organizations" on public.organizations for select using (true);
drop policy if exists "Authorized staff manage organizations" on public.organizations;
create policy "Authorized staff manage organizations" on public.organizations for all
  using (public.has_faculty_permission('canManageOrganizations'))
  with check (public.has_faculty_permission('canManageOrganizations'));

drop policy if exists "Public reads dormitory rooms" on public.dormitory_rooms;
create policy "Public reads dormitory rooms" on public.dormitory_rooms for select using (true);
drop policy if exists "Authorized staff manage dormitory rooms" on public.dormitory_rooms;
create policy "Authorized staff manage dormitory rooms" on public.dormitory_rooms for all
  using (public.has_faculty_permission('canManageDormitory'))
  with check (public.has_faculty_permission('canManageDormitory'));

-- Scholarship applications
drop policy if exists "Users read own or authorized read scholarships" on public.scholarship_applications;
create policy "Users read own or authorized read scholarships"
  on public.scholarship_applications for select
  using (auth.uid() = user_id or public.has_faculty_permission('canManageScholarships'));

drop policy if exists "Authenticated submit scholarship" on public.scholarship_applications;
create policy "Authenticated submit scholarship"
  on public.scholarship_applications for insert
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Authorized update scholarships" on public.scholarship_applications;
create policy "Authorized update scholarships"
  on public.scholarship_applications for update
  using (public.has_faculty_permission('canManageScholarships'));

-- Activity proposals (faculty & admins can review/endorse; authenticated can submit)
drop policy if exists "Authenticated read activity proposals" on public.activity_proposals;
create policy "Authenticated read activity proposals"
  on public.activity_proposals for select using (true);

drop policy if exists "Authenticated insert activity proposals" on public.activity_proposals;
create policy "Authenticated insert activity proposals"
  on public.activity_proposals for insert
  with check (auth.uid() is not null);

drop policy if exists "Faculty or admin endorse proposals" on public.activity_proposals;
create policy "Faculty or admin endorse proposals"
  on public.activity_proposals for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and status = 'active' and role in ('faculty', 'admin')
    )
  );

-- Dormitory applications & ID clearance records
drop policy if exists "Users read own or authorized read dorm apps" on public.dormitory_applications;
create policy "Users read own or authorized read dorm apps"
  on public.dormitory_applications for select
  using (auth.uid() = user_id or public.has_faculty_permission('canManageDormitory'));

drop policy if exists "Users insert own dorm app" on public.dormitory_applications;
create policy "Users insert own dorm app"
  on public.dormitory_applications for insert
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users read own or authorized read clearances" on public.id_clearance_records;
create policy "Users read own or authorized read clearances"
  on public.id_clearance_records for select
  using (auth.uid() = user_id or public.has_faculty_permission('canManageClearances'));

drop policy if exists "Users insert own clearances" on public.id_clearance_records;
create policy "Users insert own clearances"
  on public.id_clearance_records for insert
  with check (auth.uid() = user_id or public.is_admin());

-- Notifications & Portal requests
drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

drop policy if exists "Users read own portal requests" on public.portal_requests;
create policy "Users read own portal requests"
  on public.portal_requests for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users insert own portal requests" on public.portal_requests;
create policy "Users insert own portal requests"
  on public.portal_requests for insert
  with check (auth.uid() = user_id or public.is_admin());

-- Audit logs (Admin or authorized faculty only)
drop policy if exists "Authorized read audit logs" on public.audit_logs;
create policy "Authorized read audit logs"
  on public.audit_logs for select
  using (public.has_faculty_permission('canViewAuditLogs'));

drop policy if exists "Authorized insert audit logs" on public.audit_logs;
create policy "Authorized insert audit logs"
  on public.audit_logs for insert
  with check (auth.uid() is not null);

-- Enrollments policies
drop policy if exists "Students read own or authorized read enrollments" on public.enrollments;
create policy "Students read own or authorized read enrollments"
  on public.enrollments for select
  using (auth.uid() = user_id or public.has_faculty_permission('canManageEnrollment'));

drop policy if exists "Authorized manage enrollments" on public.enrollments;
create policy "Authorized manage enrollments"
  on public.enrollments for all
  using (public.has_faculty_permission('canManageEnrollment'))
  with check (public.has_faculty_permission('canManageEnrollment'));

-- Campus Resources policies (public/students read; faculty & admin upload/manage)
drop policy if exists "Public reads campus resources" on public.resources;
create policy "Public reads campus resources"
  on public.resources for select
  using (true);

drop policy if exists "Faculty and admin manage resources" on public.resources;
create policy "Faculty and admin manage resources"
  on public.resources for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and status = 'active' and role in ('faculty', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and status = 'active' and role in ('faculty', 'admin')
    )
  );

-- Knowledge Base policies (public readable by chatbot; faculty & admin editable)
drop policy if exists "Public reads knowledge base" on public.knowledge_base;
create policy "Public reads knowledge base"
  on public.knowledge_base for select
  using (true);

drop policy if exists "Faculty and admin manage knowledge base" on public.knowledge_base;
create policy "Faculty and admin manage knowledge base"
  on public.knowledge_base for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and status = 'active' and role in ('faculty', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and status = 'active' and role in ('faculty', 'admin')
    )
  );

-- ============================================================================
-- Initial Seed Data (WVSU-CAF OSA CONNECT)
-- ============================================================================

insert into public.personnel (id, initials, name, role_title, badge_label, badge_variant, description, email, is_head) values
  ('p-charie', 'CL', 'Charie T. Lanada', 'OSA Head / Administrator', 'OSA Head', 'golden', 'Directs student affairs policy implementation, institutional governance, administrative approvals, and cross-unit student development programs.', 'cafosa@wvsu.edu.ph', true),
  ('p-ella', 'EL', 'Ella Mae L. Larupay', 'Scholarship Coordinator', 'Scholarships', 'neutral', 'Manages CHED TES, TDP, University academic grants, documentary compliance, and scholarship status evaluation for all CAF students.', 'cafosa@wvsu.edu.ph', false),
  ('p-jhon', 'JL', 'Jhon Sthephen L. Larroza', 'Student Services Coordinator', 'Student Services', 'neutral', 'Oversees student organization accreditation, campus activity proposals, ID issuance, clearances, and joint dormitory operations.', 'cafosa@wvsu.edu.ph', false),
  ('p-chriztine', 'CS', 'Chriztine E. Sibag', 'Guidance Facilitator', 'Guidance & Welfare', 'neutral', 'Leads confidential student counseling, mental health referrals, welfare reporting intake, and RA 11053 Anti-Hazing / Anti-Bullying advocacy.', 'cafosa@wvsu.edu.ph', false),
  ('p-carlo', 'CL', 'Carlo Laru-an', 'Dormitory Matron', 'Dormitory', 'neutral', 'Supervises campus residential halls, room occupancy, resident safety protocols, house rules compliance, and semester move-in clearance.', 'cafosa@wvsu.edu.ph', false)
on conflict (id) do nothing;

insert into public.announcements (id, title, category, date, summary, attachment_label, status) values
  ('ann-1', '2nd Semester CHED TES & TDP Renewal Requirements Open', 'Scholarship', 'Oct 18, 2026', 'Continuing grantees must upload their updated Certificate of Registration (COR) and certified grades via the Scholarship Desk on or before November 15, 2026.', 'CHED TES Renewal Checklist (PDF)', 'Published'),
  ('ann-2', 'Accreditation & Re-Accreditation Briefing for Student Organizations', 'Organizations', 'Oct 14, 2026', 'All recognized student councils, academic clubs, and interest groups are required to attend the OSA Accreditation Orientation at the CAF Multi-Purpose Hall.', 'Org Renewal Guidelines (DOCX)', 'Published'),
  ('ann-3', 'Campus Dormitory Second Semester Slot Allocation & Curfew Advisory', 'Dormitory', 'Oct 10, 2026', 'Returning residents and incoming applicants from distant municipalities may submit housing forms starting October 20. Please review updated evening gate protocols.', 'Dormitory House Rules (PDF)', 'Published'),
  ('ann-4', 'Mandatory Anti-Hazing (RA 11053) & Safe Spaces Orientation', 'Advisory', 'Oct 06, 2026', 'All newly admitted freshmen, transferees, and organization officers are scheduled for the campus-wide welfare and protection seminar.', 'RA 11053 Primer (PDF)', 'Published')
on conflict (id) do nothing;

insert into public.organizations (id, name, category, status, description, footer_note) values
  ('org-1', 'CAF Student Council', 'Governance', 'Accredited', 'Official supreme student governing body representing all undergraduate degree programs in the College of Agriculture and Forestry.', 'Adviser Verified • AY 2026–2027'),
  ('org-2', 'CAF Agro-Society', 'Academic', 'Accredited', 'Academic organization for BS Agriculture majors advancing sustainable crop production, soil science, and agribusiness extension.', 'Adviser Verified • AY 2026–2027'),
  ('org-3', 'Forestry Guild of WVSU-CAF', 'Environmental', 'Accredited', 'Forestry students and ecological stewards spearheading reforestation drives, watershed protection, and environmental seminars.', 'Adviser Verified • AY 2026–2027'),
  ('org-4', 'Young Agribusiness Leaders Association', 'Academic', 'Renewal Review', 'Enterprise-focused student club fostering agricultural entrepreneurship, cooperative management, and farm-to-market innovation.', 'Compliance Packet Under Evaluation')
on conflict (id) do nothing;

insert into public.dormitory_rooms (id, room, hall, occupied, capacity, move_in_date) values
  ('rm-101', 'Room 101', 'Hall A — Female Dormitory', 4, 4, 'Aug 12, 2026'),
  ('rm-104', 'Room 104', 'Hall A — Female Dormitory', 3, 4, 'Aug 14, 2026'),
  ('rm-204', 'Room 204', 'Hall B — Male Dormitory', 3, 4, 'Aug 15, 2026'),
  ('rm-208', 'Room 208', 'Hall B — Male Dormitory', 4, 4, 'Aug 12, 2026')
on conflict (id) do nothing;

-- ============================================================================
-- Supabase Storage Bucket for Student Supporting Documents (Private)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'scholarship-documents',
  'scholarship-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'personnel-photos',
  'personnel-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit)
values (
  'campus-resources',
  'campus-resources',
  false,
  26214400
)
on conflict (id) do nothing;
