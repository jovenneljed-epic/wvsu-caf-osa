import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  Eye,
  GraduationCap,
  KeyRound,
  Lock,
  Printer,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  DynamicEnrollmentFieldInput,
  EnrollmentCustomFieldsBuilder,
} from '../components/EnrollmentCustomFieldsBuilder';
import { useOsa } from '../context/OsaContext';
import { triggerTextDownload } from '../data/initialData';
import type {
  BulkEnrollRowResult,
  EnrollmentCustomField,
  EnrollmentRecord,
  EnrollmentStatus,
  EnrollStudentResult,
  StudentEnrollmentType,
} from '../types/osa';

type EnrollmentTab = 'masterlist' | 'enroll' | 'bulk' | 'fields';

const DEGREE_PROGRAMS = [
  'BS Agriculture',
  'BS Forestry',
  'BS Agribusiness',
  'BS Agricultural & Biosystems Engineering',
];

const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  'Officially Enrolled',
  'Pending Verification',
  'On Hold',
  'Dropped / Withdrawn',
];

const SAMPLE_ENROLL_CSV = `first_name,middle_name,last_name,gender,birth_date,contact_number,home_address,municipality,degree_program,year_level,section,student_type,units_enrolled,guardian_name,guardian_relation,guardian_contact
Angela,Mendoza,Bautista,Female,2007-02-14,0917-331-4820,Brgy. Poblacion Ilawod,Lambunao Iloilo,BS Agriculture,1st Year,A,New / Freshman,21,Marites Bautista,Mother,0918-442-1900
Mark Anthony,Sison,Reyes,Male,2006-11-03,0926-710-2219,Brgy. Daanbanwa,Lambunao Iloilo,BS Forestry,1st Year,A,New / Freshman,21,Eduardo Reyes,Father,0919-883-0041
Kristine Joy,Peralta,Villanueva,Female,2005-07-22,0995-402-6612,Brgy. Tampucao,Lambunao Iloilo,BS Agribusiness,2nd Year,B,Continuing,22,Lucia Villanueva,Mother,0917-990-1122`;

function getStatusPillClass(status: EnrollmentStatus): string {
  switch (status) {
    case 'Officially Enrolled':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    case 'Pending Verification':
      return 'bg-amber-50 text-amber-800 border border-amber-200';
    case 'On Hold':
      return 'bg-orange-50 text-orange-800 border border-orange-200';
    case 'Dropped / Withdrawn':
      return 'bg-rose-50 text-rose-800 border border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}

export function EnrollmentPage() {
  const {
    navigateTo,
    currentUser,
    authLoading,
    hasPermission,
    settings,
    enrollments,
    enrollStudent,
    bulkEnrollStudentsCsv,
    updateEnrollmentRecord,
    deleteEnrollmentRecord,
    saveEnrollmentSchema,
  } = useOsa();

  const canManageEnrollment = hasPermission('canManageEnrollment');
  const [activeTab, setActiveTab] = useState<EnrollmentTab>('masterlist');

  // Scalable Custom Enrollment Fields schema
  const allCustomFields: EnrollmentCustomField[] = settings.enrollmentCustomFields || [];
  const enabledCustomFields = useMemo(
    () => allCustomFields.filter((f) => f.enabled),
    [allCustomFields],
  );
  const tableCustomFields = useMemo(
    () => enabledCustomFields.filter((f) => f.showInTable),
    [enabledCustomFields],
  );
  const getSectionCustomFields = (section: EnrollmentCustomField['section']) =>
    enabledCustomFields.filter((f) => f.section === section);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});

  // Masterlist filters
  const [searchQuery, setSearchQuery] = useState('');
  const [programFilter, setProgramFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | EnrollmentStatus>('All');

  // View & Edit modals
  const [viewingStudent, setViewingStudent] = useState<EnrollmentRecord | null>(null);
  const [editingStudent, setEditingStudent] = useState<EnrollmentRecord | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Enroll New Student form
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<EnrollmentRecord['gender']>('Female');
  const [birthDate, setBirthDate] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [municipality, setMunicipality] = useState('Lambunao, Iloilo');
  const [studentId, setStudentId] = useState('');
  const [degreeProgram, setDegreeProgram] = useState('BS Agriculture');
  const [yearLevel, setYearLevel] = useState('1st Year');
  const [section, setSection] = useState('A');
  const [studentType, setStudentType] = useState<StudentEnrollmentType>('New / Freshman');
  const [unitsEnrolled, setUnitsEnrolled] = useState(21);
  const [enrollmentStatus, setEnrollmentStatus] = useState<EnrollmentStatus>('Officially Enrolled');
  const [scholarshipTag, setScholarshipTag] = useState('None');
  const [dormitoryStatus, setDormitoryStatus] = useState('Off-Campus');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Mother');
  const [guardianContact, setGuardianContact] = useState('');
  const [email, setEmail] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [mustChangePassword, setMustChangePassword] = useState(true);

  const [enrolling, setEnrolling] = useState(false);
  const [enrollResult, setEnrollResult] = useState<EnrollStudentResult | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Bulk Enrollment CSV
  const [csvText, setCsvText] = useState('');
  const [csvDefaultPassword, setCsvDefaultPassword] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkReport, setBulkReport] = useState<{
    enrolledCount: number;
    errorCount: number;
    results: BulkEnrollRowResult[];
  } | null>(null);

  const kpis = useMemo(() => {
    const total = enrollments.length;
    const official = enrollments.filter((e) => e.enrollmentStatus === 'Officially Enrolled').length;
    const pendingOrHold = enrollments.filter(
      (e) => e.enrollmentStatus === 'Pending Verification' || e.enrollmentStatus === 'On Hold',
    ).length;
    const provisioned = enrollments.filter((e) => e.accountProvisioned).length;
    return { total, official, pendingOrHold, provisioned };
  }, [enrollments]);

  const filteredMasterlist = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (programFilter !== 'All' && e.degreeProgram !== programFilter) return false;
      if (yearFilter !== 'All' && e.yearLevel !== yearFilter) return false;
      if (statusFilter !== 'All' && e.enrollmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.studentId.toLowerCase().includes(q) ||
        e.enrollmentRef.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.municipality.toLowerCase().includes(q) ||
        e.guardianName.toLowerCase().includes(q) ||
        Object.values(e.customFields || {}).some((val) => String(val).toLowerCase().includes(q))
      );
    });
  }, [enrollments, searchQuery, programFilter, yearFilter, statusFilter]);

  if (authLoading) {
    return <div className="p-12 text-center text-[13.5px] text-slate-500">Verifying session...</div>;
  }

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#E8F2EC] text-[#0B2E21] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-[19px] font-bold text-slate-900">Sign In to Access Enrollment System</h1>
          <p className="text-[13.5px] text-slate-600">
            Administrators and Enrollment Officers can enroll students, monitor complete student records, and auto-generate portal accounts. Students can view their own official enrollment record.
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

  // Student-only view: Own Official Enrollment Record (COR Summary)
  if (!canManageEnrollment) {
    const myRecord = enrollments[0];
    return (
      <div className="max-w-4xl mx-auto px-4 lg:px-6 py-6 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[20px] font-bold text-slate-900">My Official Enrollment Record</h1>
            <p className="text-[12.5px] text-slate-500">
              {settings.currentAcademicYear} • {settings.currentSemester}
            </p>
          </div>
          {myRecord && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Enrollment Summary</span>
            </button>
          )}
        </div>

        {!myRecord ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-[13.5px] text-slate-600">
            No enrollment record found yet for your account ({currentUser.email}). Please contact the Registrar or OSA Office.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="font-mono text-[12px] text-[#0B2E21] font-semibold">{myRecord.enrollmentRef}</div>
                <h2 className="text-[18px] font-bold text-slate-900">{myRecord.fullName}</h2>
                <div className="font-mono text-[12.5px] text-slate-500">
                  Student ID: {myRecord.studentId} • {myRecord.email}
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-[12px] font-semibold ${getStatusPillClass(myRecord.enrollmentStatus)}`}>
                {myRecord.enrollmentStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Degree Program</div>
                <div className="font-semibold text-slate-900 mt-0.5">{myRecord.degreeProgram}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Year &amp; Section</div>
                <div className="font-semibold text-slate-900 mt-0.5">{myRecord.yearLevel} — Section {myRecord.section}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Units Enrolled</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">{myRecord.unitsEnrolled} units ({myRecord.studentType})</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Home Address</div>
                <div className="text-slate-700 mt-0.5">{myRecord.homeAddress || '—'}, {myRecord.municipality || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Guardian / Emergency Contact</div>
                <div className="text-slate-700 mt-0.5">
                  {myRecord.guardianName || '—'} {myRecord.guardianRelation ? `(${myRecord.guardianRelation})` : ''} • {myRecord.guardianContact || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Scholarship &amp; Dormitory</div>
                <div className="text-slate-700 mt-0.5">{myRecord.scholarshipTag || 'None'} • {myRecord.dormitoryStatus || 'Off-Campus'}</div>
              </div>
              {enabledCustomFields.map((field) => {
                const val = myRecord.customFields?.[field.key];
                if (!val) return null;
                return (
                  <div key={field.id}>
                    <div className="text-[11px] font-semibold uppercase text-slate-400">{field.label}</div>
                    <div className="text-slate-800 mt-0.5">{val}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrolling(true);
    setFeedback(null);
    setEnrollResult(null);
    setCopiedCreds(false);
    try {
      const result = await enrollStudent({
        studentId: studentId.trim() || undefined,
        firstName,
        middleName,
        lastName,
        gender,
        birthDate,
        email: email.trim() || undefined,
        contactNumber,
        homeAddress,
        municipality,
        degreeProgram,
        yearLevel,
        section,
        studentType,
        unitsEnrolled,
        enrollmentStatus,
        scholarshipTag,
        dormitoryStatus,
        guardianName,
        guardianRelation,
        guardianContact,
        customFields: customFieldValues,
        initialPassword: initialPassword.trim() || undefined,
        mustChangePassword,
      });
      setEnrollResult(result);
      setFeedback({
        type: 'success',
        text: result.accountCreated
          ? `Enrolled ${result.enrollment.fullName} (${result.enrollment.studentId}) and automatically generated their student login account!`
          : `Enrolled ${result.enrollment.fullName} (${result.enrollment.studentId}) and linked to their existing portal account.`,
      });
      // Reset fields for next student
      setFirstName('');
      setMiddleName('');
      setLastName('');
      setBirthDate('');
      setContactNumber('');
      setHomeAddress('');
      setStudentId('');
      setEmail('');
      setInitialPassword('');
      setGuardianName('');
      setGuardianContact('');
      setCustomFieldValues({});
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Enrollment failed.' });
    } finally {
      setEnrolling(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!enrollResult?.generatedCredentials) return;
    const c = enrollResult.generatedCredentials;
    const text = [
      `WVSU-CAF OSA CONNECT — STUDENT PORTAL CREDENTIALS`,
      `Name: ${enrollResult.enrollment.fullName}`,
      `Enrollment Ref: ${enrollResult.enrollment.enrollmentRef}`,
      `Program: ${enrollResult.enrollment.degreeProgram} (${enrollResult.enrollment.yearLevel})`,
      `Student ID: ${c.studentId}`,
      `WVSU Email: ${c.email}`,
      `Temporary Password: ${c.temporaryPassword}`,
      `(Student will be prompted to set a personal password on first sign-in.)`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 3000);
    } catch {
      // Fallback download if clipboard unavailable
      triggerTextDownload(`Credentials_${c.studentId}.txt`, text);
    }
  };

  const handleBulkEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkBusy(true);
    setBulkReport(null);
    setFeedback(null);
    try {
      const res = await bulkEnrollStudentsCsv(csvText, csvDefaultPassword);
      setBulkReport(res);
      setFeedback({
        type: res.errorCount === 0 ? 'success' : 'error',
        text: `Bulk enrollment completed: ${res.enrolledCount} student(s) enrolled with portal accounts provisioned, ${res.errorCount} error(s).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Bulk enrollment failed.' });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDownloadBulkCredentials = () => {
    if (!bulkReport) return;
    const header = 'full_name,student_id,email,temporary_password,status,message';
    const rows = bulkReport.results.map((r) =>
      [r.fullName, r.studentId, r.email, r.temporaryPassword || '(existing account)', r.status, r.message]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );
    triggerTextDownload('WVSU_CAF_Generated_Student_Credentials.csv', [header, ...rows].join('\n'), 'text/csv');
  };

  const handleExportMasterlist = () => {
    const header = [
      'Enrollment Ref',
      'Student ID',
      'Full Name',
      'Gender',
      'Email',
      'Contact Number',
      'Municipality',
      'Degree Program',
      'Year Level',
      'Section',
      'Student Type',
      'Units',
      'Status',
      'Scholarship',
      'Dormitory',
      'Guardian',
      'Guardian Contact',
      ...enabledCustomFields.map((f) => f.label),
    ];
    const rows = filteredMasterlist.map((e) => [
      e.enrollmentRef,
      e.studentId,
      e.fullName,
      e.gender,
      e.email,
      e.contactNumber,
      e.municipality,
      e.degreeProgram,
      e.yearLevel,
      e.section,
      e.studentType,
      String(e.unitsEnrolled),
      e.enrollmentStatus,
      e.scholarshipTag || 'None',
      e.dormitoryStatus || 'Off-Campus',
      e.guardianName,
      e.guardianContact,
      ...enabledCustomFields.map((f) => e.customFields?.[f.key] || ''),
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    triggerTextDownload('WVSU_CAF_Enrolled_Students_Masterlist.csv', csv, 'text/csv;charset=utf-8');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      await updateEnrollmentRecord(editingStudent.id, editingStudent);
      setFeedback({ type: 'success', text: `Updated student record for ${editingStudent.fullName}.` });
      setEditingStudent(null);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to save student changes.' });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteRecord = async (rec: EnrollmentRecord) => {
    const ok = window.confirm(
      `Remove enrollment record ${rec.enrollmentRef} for ${rec.fullName} (${rec.studentId})? (Their login account in Admin Settings will remain untouched unless deleted there.)`,
    );
    if (!ok) return;
    setFeedback(null);
    try {
      await deleteEnrollmentRecord(rec.id);
      setFeedback({ type: 'success', text: `Removed enrollment record for ${rec.fullName}.` });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to delete enrollment.' });
    }
  };

  return (
    <div className="flex flex-col">
      {/* Enterprise Header Bar */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 pt-5">
        <div className="max-w-7xl mx-auto flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
                  Enrollment &amp; Student Information System
                </h1>
                <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                  Auto-Login Provisioning
                </span>
              </div>
              <p className="text-[13px] text-slate-500 mt-0.5">
                Enroll students, monitor complete personal &amp; academic information, and automatically generate student portal login accounts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportMasterlist}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0B2E21]" />
                <span>Export Masterlist CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('enroll')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#E8B93C]" />
                <span>Enroll Student</span>
              </button>
            </div>
          </div>

          {/* Crisp Underlined Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto -mb-px" role="tablist">
            {[
              { id: 'masterlist', icon: Users, label: `Student Masterlist (${kpis.total})` },
              { id: 'enroll', icon: UserPlus, label: 'Enroll New Student' },
              { id: 'bulk', icon: Upload, label: 'Bulk Enroll CSV' },
              {
                id: 'fields',
                icon: SlidersHorizontal,
                label: `Custom Fields Builder (${enabledCustomFields.length})`,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id as EnrollmentTab)}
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

      {/* Main Content */}
      <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 flex flex-col gap-5">
        {/* 4 Monitoring KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Total Students Enrolled</span>
              <GraduationCap className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">{kpis.total}</div>
            <div className="text-[11.5px] text-slate-500">{settings.currentAcademicYear}</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Officially Enrolled</span>
              <ClipboardCheck className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-emerald-800 tabular-nums">{kpis.official}</div>
            <div className="text-[11.5px] text-emerald-700 font-medium">Verified active students</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Pending / On Hold</span>
              <BookOpen className="w-4 h-4 text-amber-700" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-amber-800 tabular-nums">{kpis.pendingOrHold}</div>
            <div className="text-[11.5px] text-slate-500">Requires OSA/Registrar check</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Active Portal Logins</span>
              <KeyRound className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">{kpis.provisioned}</div>
            <div className="text-[11.5px] text-emerald-700 font-medium">100% synced with Accounts</div>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-md px-4 py-3 border text-[13px] flex items-center justify-between gap-3 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button type="button" onClick={() => setFeedback(null)} className="underline text-[12px] cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: STUDENT MASTERLIST & MONITORING */}
        {activeTab === 'masterlist' && (
          <div className="flex flex-col gap-4">
            {/* Search & Filters */}
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2 relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, Student ID, email, town, or guardian..."
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] pl-9 pr-3 py-1.5"
                />
              </div>
              <select
                aria-label="Filter by Degree Program"
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="All">All Programs</option>
                {DEGREE_PROGRAMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                aria-label="Filter by Year Level"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="All">All Year Levels</option>
                {YEAR_LEVELS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <select
                aria-label="Filter by Enrollment Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | EnrollmentStatus)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="All">All Statuses</option>
                {ENROLLMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Masterlist Data Table */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-2.5">Student ID &amp; Full Name</th>
                    <th className="px-4 py-2.5">Program &amp; Load</th>
                    <th className="px-4 py-2.5">Portal Login Account</th>
                    <th className="px-4 py-2.5">Contact &amp; Guardian</th>
                    {tableCustomFields.map((cf) => (
                      <th key={cf.id} className="px-4 py-2.5 whitespace-nowrap">
                        {cf.label}
                      </th>
                    ))}
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Monitor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredMasterlist.length === 0 ? (
                    <tr>
                      <td colSpan={6 + tableCustomFields.length} className="px-4 py-8 text-center text-[13px] text-slate-500">
                        No enrolled students match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredMasterlist.map((rec) => (
                      <tr key={rec.id} className="align-top">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[13.5px] text-slate-900">{rec.fullName}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[11.5px] font-semibold text-[#0B2E21]">
                              {rec.studentId}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-[11px] text-slate-500">{rec.studentType}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[12.5px]">
                          <div className="font-semibold text-slate-800">{rec.degreeProgram}</div>
                          <div className="text-slate-500">
                            {rec.yearLevel} — Sec {rec.section} • <span className="font-mono">{rec.unitsEnrolled}u</span>
                          </div>
                          {rec.scholarshipTag && rec.scholarshipTag !== 'None' && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[10.5px] font-semibold">
                              {rec.scholarshipTag}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono text-[12px] text-slate-700">{rec.email}</div>
                          <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Auto-Provisioned Login
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-slate-600">
                          <div>{rec.contactNumber || '—'} • {rec.municipality || '—'}</div>
                          {rec.guardianName && (
                            <div className="text-slate-500 mt-0.5">
                              Guardian: {rec.guardianName} ({rec.guardianContact || '—'})
                            </div>
                          )}
                        </td>
                        {tableCustomFields.map((cf) => (
                          <td key={cf.id} className="px-4 py-3 text-[12px] text-slate-700 whitespace-nowrap">
                            {rec.customFields?.[cf.key] || '—'}
                          </td>
                        ))}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${getStatusPillClass(rec.enrollmentStatus)}`}>
                            {rec.enrollmentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingStudent(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:border-[#0B2E21] text-[#0B2E21] text-[11.5px] font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Info</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStudent({ ...rec })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:border-slate-400 text-slate-700 text-[11.5px] font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteRecord(rec)}
                              aria-label={`Remove ${rec.fullName}`}
                              className="p-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ENROLL NEW STUDENT + AUTO-GENERATE LOGIN ACCOUNT */}
        {activeTab === 'enroll' && (
          <div className="flex flex-col gap-5">
            {/* Generated Credentials Slip (appears immediately after enrolling) */}
            {enrollResult && (
              <div className="bg-emerald-50 border-2 border-emerald-500 rounded-lg p-5 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-[15.5px] font-bold text-emerald-950">
                        Student Enrolled &amp; Portal Account Generated!
                      </h3>
                      <p className="text-[12.5px] text-emerald-800">
                        Enrollment Reference: <strong className="font-mono">{enrollResult.enrollment.enrollmentRef}</strong> • {enrollResult.enrollment.fullName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {enrollResult.generatedCredentials && (
                      <button
                        type="button"
                        onClick={() => void handleCopyCredentials()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12px] font-semibold cursor-pointer"
                      >
                        {copiedCreds ? <Check className="w-3.5 h-3.5 text-[#E8B93C]" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCreds ? 'Copied!' : 'Copy Login Slip'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('masterlist')}
                      className="px-3 py-1.5 rounded-md bg-white border border-emerald-300 text-emerald-900 text-[12px] font-semibold cursor-pointer"
                    >
                      View in Masterlist →
                    </button>
                  </div>
                </div>

                {enrollResult.generatedCredentials ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-emerald-200 rounded-md p-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase text-slate-400">Student ID (Login)</div>
                      <div className="font-mono text-[15px] font-bold text-[#0B2E21] mt-0.5">
                        {enrollResult.generatedCredentials.studentId}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase text-slate-400">WVSU Email (Login)</div>
                      <div className="font-mono text-[14px] font-bold text-slate-900 mt-0.5 break-all">
                        {enrollResult.generatedCredentials.email}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase text-slate-400">Temporary Password</div>
                      <div className="font-mono text-[15px] font-bold text-rose-700 mt-0.5">
                        {enrollResult.generatedCredentials.temporaryPassword}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-[13px] text-emerald-900">
                    This student already had an active portal account (<strong>{enrollResult.enrollment.email}</strong>) which has been linked and updated with their new enrollment details.
                  </p>
                )}
              </div>
            )}

            <form
              onSubmit={handleEnrollSubmit}
              className="bg-white border border-slate-200 rounded-lg shadow-xs p-6 flex flex-col gap-6"
            >
              {/* Section 1: Personal Info */}
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-[14.5px] font-bold text-slate-900">1. Student Personal &amp; Contact Information</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-first" className="text-[12px] font-semibold text-slate-700">First Name *</label>
                    <input
                      id="enr-first"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g., Carlo"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-middle" className="text-[12px] font-semibold text-slate-700">Middle Name</label>
                    <input
                      id="enr-middle"
                      type="text"
                      value={middleName}
                      onChange={(e) => setMiddleName(e.target.value)}
                      placeholder="e.g., Santos"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-last" className="text-[12px] font-semibold text-slate-700">Last Name *</label>
                    <input
                      id="enr-last"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="e.g., Mendoza"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-gender" className="text-[12px] font-semibold text-slate-700">Gender</label>
                    <select
                      id="enr-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as EnrollmentRecord['gender'])}
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-dob" className="text-[12px] font-semibold text-slate-700">Birth Date</label>
                    <input
                      id="enr-dob"
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-phone" className="text-[12px] font-semibold text-slate-700">Mobile Number</label>
                    <input
                      id="enr-phone"
                      type="text"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="09XX-XXX-XXXX"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-addr" className="text-[12px] font-semibold text-slate-700">Barangay / Street Address</label>
                    <input
                      id="enr-addr"
                      type="text"
                      value={homeAddress}
                      onChange={(e) => setHomeAddress(e.target.value)}
                      placeholder="e.g., Brgy. Jayobo"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-muni" className="text-[12px] font-semibold text-slate-700">Municipality / Province</label>
                    <input
                      id="enr-muni"
                      type="text"
                      value={municipality}
                      onChange={(e) => setMunicipality(e.target.value)}
                      placeholder="e.g., Lambunao, Iloilo"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                </div>

                {getSectionCustomFields('Personal Information').length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                    {getSectionCustomFields('Personal Information').map((field) => (
                      <DynamicEnrollmentFieldInput
                        key={field.id}
                        field={field}
                        idPrefix="enr-cf"
                        value={customFieldValues[field.key] || ''}
                        onChange={(v) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: v }))}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Section 2: Academic Enrollment */}
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-[14.5px] font-bold text-slate-900">2. Academic Enrollment Details</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-stuid" className="text-[12px] font-semibold text-slate-700">
                      Student ID (Auto if blank)
                    </label>
                    <input
                      id="enr-stuid"
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="Auto: 2026-XXXX-CAF"
                      className="rounded-md border border-slate-300 bg-white font-mono text-[12.5px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-prog" className="text-[12px] font-semibold text-slate-700">Degree Program *</label>
                    <select
                      id="enr-prog"
                      value={degreeProgram}
                      onChange={(e) => setDegreeProgram(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    >
                      {DEGREE_PROGRAMS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-year" className="text-[12px] font-semibold text-slate-700">Year Level *</label>
                    <select
                      id="enr-year"
                      value={yearLevel}
                      onChange={(e) => setYearLevel(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    >
                      {YEAR_LEVELS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-sec" className="text-[12px] font-semibold text-slate-700">Section &amp; Units</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        id="enr-sec"
                        type="text"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                        placeholder="Sec A"
                        className="rounded-md border border-slate-300 bg-white text-[13px] px-2.5 py-2"
                      />
                      <input
                        aria-label="Units Enrolled"
                        type="number"
                        min={1}
                        max={30}
                        value={unitsEnrolled}
                        onChange={(e) => setUnitsEnrolled(Number(e.target.value))}
                        className="rounded-md border border-slate-300 bg-white font-mono text-[13px] px-2.5 py-2"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-type" className="text-[12px] font-semibold text-slate-700">Student Type</label>
                    <select
                      id="enr-type"
                      value={studentType}
                      onChange={(e) => setStudentType(e.target.value as StudentEnrollmentType)}
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    >
                      <option value="New / Freshman">New / Freshman</option>
                      <option value="Continuing">Continuing</option>
                      <option value="Transferee">Transferee</option>
                      <option value="Returning">Returning</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-status" className="text-[12px] font-semibold text-slate-700">Enrollment Status</label>
                    <select
                      id="enr-status"
                      value={enrollmentStatus}
                      onChange={(e) => setEnrollmentStatus(e.target.value as EnrollmentStatus)}
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    >
                      {ENROLLMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-sch" className="text-[12px] font-semibold text-slate-700">Scholarship Tag</label>
                    <input
                      id="enr-sch"
                      type="text"
                      value={scholarshipTag}
                      onChange={(e) => setScholarshipTag(e.target.value)}
                      placeholder="None / CHED TES / TDP"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-dorm" className="text-[12px] font-semibold text-slate-700">Dormitory / Housing</label>
                    <input
                      id="enr-dorm"
                      type="text"
                      value={dormitoryStatus}
                      onChange={(e) => setDormitoryStatus(e.target.value)}
                      placeholder="Off-Campus / Hall A Room 101"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                </div>

                {getSectionCustomFields('Academic & Program').length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                    {getSectionCustomFields('Academic & Program').map((field) => (
                      <DynamicEnrollmentFieldInput
                        key={field.id}
                        field={field}
                        idPrefix="enr-cf"
                        value={customFieldValues[field.key] || ''}
                        onChange={(v) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: v }))}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Section 3: Guardian Contact */}
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-[14.5px] font-bold text-slate-900">3. Parent / Guardian Emergency Contact</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-gname" className="text-[12px] font-semibold text-slate-700">Guardian Full Name</label>
                    <input
                      id="enr-gname"
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Parent / Guardian Name"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-grel" className="text-[12px] font-semibold text-slate-700">Relationship</label>
                    <input
                      id="enr-grel"
                      type="text"
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                      placeholder="Mother / Father / Guardian"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-gphone" className="text-[12px] font-semibold text-slate-700">Guardian Contact #</label>
                    <input
                      id="enr-gphone"
                      type="text"
                      value={guardianContact}
                      onChange={(e) => setGuardianContact(e.target.value)}
                      placeholder="09XX-XXX-XXXX"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                </div>

                {getSectionCustomFields('Guardian & Emergency').length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                    {getSectionCustomFields('Guardian & Emergency').map((field) => (
                      <DynamicEnrollmentFieldInput
                        key={field.id}
                        field={field}
                        idPrefix="enr-cf"
                        value={customFieldValues[field.key] || ''}
                        onChange={(v) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: v }))}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Dynamic Section: Additional Institutional Information (auto-shown when custom fields exist) */}
              {getSectionCustomFields('Additional Institutional Info').length > 0 && (
                <div className="flex flex-col gap-3.5">
                  <div className="border-b border-slate-200 pb-2 flex items-center justify-between gap-2">
                    <h2 className="text-[14.5px] font-bold text-slate-900">
                      Additional Institutional Information
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('fields')}
                      className="text-[12px] font-semibold text-[#0B2E21] hover:underline cursor-pointer"
                    >
                      Manage Fields
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {getSectionCustomFields('Additional Institutional Info').map((field) => (
                      <DynamicEnrollmentFieldInput
                        key={field.id}
                        field={field}
                        idPrefix="enr-cf"
                        value={customFieldValues[field.key] || ''}
                        onChange={(v) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: v }))}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Section 4: Automatic Student Portal Account Generation */}
              <div className="rounded-lg border border-[#0B2E21]/20 bg-[#F4F9F6] p-4 flex flex-col gap-3.5">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#0B2E21]" />
                  <h2 className="text-[14px] font-bold text-[#0B2E21]">
                    4. Automatic Student Portal Login Account Generation
                  </h2>
                </div>
                <p className="text-[12.5px] text-slate-600">
                  Leave Email and Temporary Password blank to let the system automatically generate an official WVSU email and unique password upon enrollment.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-email" className="text-[12px] font-semibold text-slate-700">
                      Institutional Email (Auto-generated if blank)
                    </label>
                    <input
                      id="enr-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Auto: firstname.lastname@wvsu.edu.ph"
                      className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enr-pwd" className="text-[12px] font-semibold text-slate-700">
                      Temporary Password (Auto-generated if blank)
                    </label>
                    <input
                      id="enr-pwd"
                      type="text"
                      value={initialPassword}
                      onChange={(e) => setInitialPassword(e.target.value)}
                      placeholder="Auto: WVSU@XXXX"
                      className="rounded-md border border-slate-300 bg-white font-mono text-[12.5px] px-3 py-2"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-[12.5px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mustChangePassword}
                    onChange={(e) => setMustChangePassword(e.target.checked)}
                  />
                  <span>Require student to set a personal password on first sign-in (recommended)</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="submit"
                  disabled={enrolling}
                  className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-md cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#E8B93C]" />
                  <span>{enrolling ? 'Enrolling & Generating Account...' : 'Enroll Student & Auto-Generate Account'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: BULK ENROLL & AUTO-GENERATE ACCOUNTS */}
        {activeTab === 'bulk' && (
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-6 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  Bulk Student Enrollment &amp; Automatic Login Provisioning
                </h2>
                <p className="text-[12.5px] text-slate-500">
                  Upload a Registrar CSV roster to enroll an entire section/batch and automatically generate each student&apos;s Student ID, WVSU email, and temporary password.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const extraCols = enabledCustomFields.map((f) => f.key);
                    const lines = SAMPLE_ENROLL_CSV.split('\n');
                    const dynamicCsv =
                      extraCols.length === 0
                        ? SAMPLE_ENROLL_CSV
                        : [
                            `${lines[0]},${extraCols.join(',')}`,
                            ...lines.slice(1).map((row) => `${row},${extraCols.map(() => '').join(',')}`),
                          ].join('\n');
                    triggerTextDownload('wvsu_caf_enrollment_template.csv', dynamicCsv, 'text/csv');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:border-[#0B2E21] text-[#0B2E21] text-[12px] font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const extraCols = enabledCustomFields.map((f) => f.key);
                    const lines = SAMPLE_ENROLL_CSV.split('\n');
                    const dynamicCsv =
                      extraCols.length === 0
                        ? SAMPLE_ENROLL_CSV
                        : [
                            `${lines[0]},${extraCols.join(',')}`,
                            ...lines.slice(1).map((row) => `${row},${extraCols.map(() => '').join(',')}`),
                          ].join('\n');
                    setCsvText(dynamicCsv);
                  }}
                  className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12px] font-semibold cursor-pointer"
                >
                  Load 3 Sample Students
                </button>
              </div>
            </div>

            <form onSubmit={handleBulkEnrollSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="bulk-enr-file" className="text-[12px] font-semibold text-slate-700">
                    Upload Enrollment CSV File (optional)
                  </label>
                  <input
                    id="bulk-enr-file"
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => setCsvText(String(reader.result || ''));
                      reader.readAsText(f);
                    }}
                    className="text-[12.5px] text-slate-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="bulk-enr-pwd" className="text-[12px] font-semibold text-slate-700">
                    Shared Default Password (leave blank to auto-generate unique password per student)
                  </label>
                  <input
                    id="bulk-enr-pwd"
                    type="text"
                    value={csvDefaultPassword}
                    onChange={(e) => setCsvDefaultPassword(e.target.value)}
                    placeholder="Auto-generate unique WVSU@XXXX per student"
                    className="rounded-md border border-slate-300 bg-white font-mono text-[12.5px] px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="bulk-enr-csv" className="text-[12px] font-semibold text-slate-700">
                  CSV Roster Data
                </label>
                <textarea
                  id="bulk-enr-csv"
                  rows={6}
                  required
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="first_name,middle_name,last_name,gender,birth_date,contact_number,home_address,municipality,degree_program,year_level,section,student_type,units_enrolled,guardian_name,guardian_relation,guardian_contact"
                  className="w-full rounded-md border border-slate-300 bg-white font-mono text-[12px] p-3"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={bulkBusy}
                  className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold px-4 py-2.5 rounded-md cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#E8B93C]" />
                  <span>{bulkBusy ? 'Enrolling Batch & Generating Accounts...' : 'Run Bulk Enrollment & Auto-Generate Accounts'}</span>
                </button>
              </div>
            </form>

            {bulkReport && (
              <div className="border-t border-slate-200 pt-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold text-slate-900">
                    Generated Student Accounts ({bulkReport.enrolledCount} Enrolled • {bulkReport.errorCount} Errors)
                  </h3>
                  <button
                    type="button"
                    onClick={handleDownloadBulkCredentials}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[12px] font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Generated Credentials CSV</span>
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Student Name</th>
                        <th className="px-3 py-2">Generated Student ID</th>
                        <th className="px-3 py-2">Login Email</th>
                        <th className="px-3 py-2">Temp Password</th>
                        <th className="px-3 py-2">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {bulkReport.results.map((r) => (
                        <tr key={`${r.row}-${r.email}`}>
                          <td className="px-3 py-2 font-mono text-[12px] text-slate-500">#{r.row}</td>
                          <td className="px-3 py-2 text-[12.5px] font-semibold text-slate-900">{r.fullName}</td>
                          <td className="px-3 py-2 font-mono text-[12px] text-[#0B2E21]">{r.studentId || '—'}</td>
                          <td className="px-3 py-2 font-mono text-[12px] text-slate-700">{r.email || '—'}</td>
                          <td className="px-3 py-2 font-mono text-[12px] font-bold text-rose-700">
                            {r.temporaryPassword || 'Existing account'}
                          </td>
                          <td className="px-3 py-2 text-[12px]">
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                r.status === 'enrolled'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-rose-50 text-rose-800'
                              }`}
                            >
                              {r.message}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SCALABLE CUSTOM ENROLLMENT FIELDS BUILDER */}
        {activeTab === 'fields' && (
          <EnrollmentCustomFieldsBuilder
            fields={allCustomFields}
            onSaveSchema={async (nextFields) => {
              await saveEnrollmentSchema(nextFields);
            }}
          />
        )}
      </div>

      {/* Complete Student Info Monitoring Modal */}
      {viewingStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden my-auto">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11.5px] font-semibold text-[#0B2E21]">
                  {viewingStudent.enrollmentRef} • {viewingStudent.studentId}
                </div>
                <h3 className="text-[17px] font-bold text-slate-900">{viewingStudent.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Enrollment Status</div>
                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${getStatusPillClass(viewingStudent.enrollmentStatus)}`}>
                  {viewingStudent.enrollmentStatus}
                </span>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Portal Login Account</div>
                <div className="font-mono text-[12.5px] text-slate-800 mt-1">{viewingStudent.email}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Degree Program &amp; Year</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {viewingStudent.degreeProgram} • {viewingStudent.yearLevel} (Sec {viewingStudent.section})
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Academic Load &amp; Term</div>
                <div className="text-slate-800 mt-0.5">
                  {viewingStudent.unitsEnrolled} units ({viewingStudent.studentType}) • {viewingStudent.academicYear}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Gender &amp; Birth Date</div>
                <div className="text-slate-800 mt-0.5">
                  {viewingStudent.gender} • {viewingStudent.birthDate || 'Not specified'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Mobile Contact</div>
                <div className="font-mono text-slate-800 mt-0.5">{viewingStudent.contactNumber || '—'}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] font-semibold uppercase text-slate-400">Home Address</div>
                <div className="text-slate-800 mt-0.5">
                  {[viewingStudent.homeAddress, viewingStudent.municipality].filter(Boolean).join(', ') || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Parent / Guardian</div>
                <div className="text-slate-800 mt-0.5">
                  {viewingStudent.guardianName || '—'} {viewingStudent.guardianRelation ? `(${viewingStudent.guardianRelation})` : ''}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Guardian Contact</div>
                <div className="font-mono text-slate-800 mt-0.5">{viewingStudent.guardianContact || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Scholarship &amp; Dormitory</div>
                <div className="text-slate-800 mt-0.5">
                  {viewingStudent.scholarshipTag || 'None'} • {viewingStudent.dormitoryStatus || 'Off-Campus'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Enrolled By</div>
                <div className="text-slate-800 mt-0.5">{viewingStudent.enrolledBy}</div>
              </div>
              {allCustomFields.map((cf) => {
                const val = viewingStudent.customFields?.[cf.key];
                if (!cf.enabled && !val) return null;
                return (
                  <div key={cf.id}>
                    <div className="text-[11px] font-semibold uppercase text-slate-400">{cf.label}</div>
                    <div className="text-slate-800 mt-0.5">{val || '—'}</div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = viewingStudent;
                  setViewingStudent(null);
                  setEditingStudent({ ...target });
                }}
                className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-800 text-[12.5px] font-semibold cursor-pointer"
              >
                Edit Student Info
              </button>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="px-3.5 py-1.5 rounded-md bg-[#0B2E21] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Record Modal */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-slate-900">Edit Student Enrollment &amp; Info</h3>
                <p className="font-mono text-[12px] text-slate-500">
                  {editingStudent.studentId} • {editingStudent.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">First Name</label>
                <input
                  type="text"
                  required
                  value={editingStudent.firstName}
                  onChange={(e) => setEditingStudent({ ...editingStudent, firstName: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Last Name</label>
                <input
                  type="text"
                  required
                  value={editingStudent.lastName}
                  onChange={(e) => setEditingStudent({ ...editingStudent, lastName: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Degree Program</label>
                <select
                  value={editingStudent.degreeProgram}
                  onChange={(e) => setEditingStudent({ ...editingStudent, degreeProgram: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                >
                  {DEGREE_PROGRAMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Year Level</label>
                <select
                  value={editingStudent.yearLevel}
                  onChange={(e) => setEditingStudent({ ...editingStudent, yearLevel: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                >
                  {YEAR_LEVELS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Enrollment Status</label>
                <select
                  value={editingStudent.enrollmentStatus}
                  onChange={(e) =>
                    setEditingStudent({ ...editingStudent, enrollmentStatus: e.target.value as EnrollmentStatus })
                  }
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                >
                  {ENROLLMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Units Enrolled</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={editingStudent.unitsEnrolled}
                  onChange={(e) => setEditingStudent({ ...editingStudent, unitsEnrolled: Number(e.target.value) })}
                  className="rounded-md border border-slate-300 font-mono px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Mobile Number</label>
                <input
                  type="text"
                  value={editingStudent.contactNumber}
                  onChange={(e) => setEditingStudent({ ...editingStudent, contactNumber: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Municipality</label>
                <input
                  type="text"
                  value={editingStudent.municipality}
                  onChange={(e) => setEditingStudent({ ...editingStudent, municipality: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Guardian Name</label>
                <input
                  type="text"
                  value={editingStudent.guardianName}
                  onChange={(e) => setEditingStudent({ ...editingStudent, guardianName: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Guardian Contact</label>
                <input
                  type="text"
                  value={editingStudent.guardianContact}
                  onChange={(e) => setEditingStudent({ ...editingStudent, guardianContact: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Scholarship Tag</label>
                <input
                  type="text"
                  value={editingStudent.scholarshipTag || ''}
                  onChange={(e) => setEditingStudent({ ...editingStudent, scholarshipTag: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-slate-700">Dormitory Status</label>
                <input
                  type="text"
                  value={editingStudent.dormitoryStatus || ''}
                  onChange={(e) => setEditingStudent({ ...editingStudent, dormitoryStatus: e.target.value })}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px]"
                />
              </div>
              {enabledCustomFields.length > 0 && (
                <>
                  <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-[#0B2E21]">
                      Custom Enrollment Fields
                    </div>
                  </div>
                  {enabledCustomFields.map((field) => (
                    <DynamicEnrollmentFieldInput
                      key={field.id}
                      field={field}
                      idPrefix="edit-cf"
                      value={editingStudent.customFields?.[field.key] || ''}
                      onChange={(v) =>
                        setEditingStudent({
                          ...editingStudent,
                          customFields: {
                            ...(editingStudent.customFields || {}),
                            [field.key]: v,
                          },
                        })
                      }
                    />
                  ))}
                </>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="px-3.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-[12.5px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-1.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
