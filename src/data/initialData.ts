import type {
  ActivityProposal,
  AnnouncementItem,
  AuditLogEntry,
  DormitoryRoom,
  DownloadDocument,
  IdClearanceRecord,
  PersonnelMember,
  PortalNotification,
  PortalServiceRequest,
  ScholarshipApplication,
  ScholarshipProgram,
  StudentOrganization,
} from '../types/osa';

export const ASSETS = {
  officialSeal: '/images/wvsu-caf-logo-256.png',
  officialSealHiRes: '/images/wvsu-caf-logo-512.png',
  officialSealSrcSet: '/images/wvsu-caf-logo-256.png 1x, /images/wvsu-caf-logo-512.png 2x',
  heroCampusBanner: '/images/wvsu-caf-inas-building.jpg',
  activityLeadershipSummit: '/images/wvsu-caf-inas-building.jpg',
  activityForestryPlanting: '/images/campus-activity.jpg',
  newsAgriFair: '/images/campus-activity.jpg',
  galleryCampusQuad: '/images/wvsu-caf-inas-building.jpg',
  galleryDormitoryHall: '/images/wvsu-caf-inas-building.jpg',
};

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-1',
    title: 'TES & Institutional Scholarship Renewal Guidelines',
    category: 'Scholarship',
    date: 'Dec 15, 2026',
    summary:
      'Continuing grantees must upload their certified grade slip and Certificate of Registration via the Student Portal on or before Jan 15, 2027.',
    attachmentLabel: 'Download Checklist (PDF)',
    status: 'Published',
  },
  {
    id: 'ann-2',
    title: 'Call for Student Organization Accreditation Renewal',
    category: 'Organizations',
    date: 'Dec 12, 2026',
    summary:
      'Recognized academic and socio-cultural organizations are advised to submit updated officer rosters, adviser endorsements, and annual action plans.',
    attachmentLabel: 'Accreditation Packet (DOCX)',
    status: 'Published',
  },
  {
    id: 'ann-3',
    title: 'Second Semester Campus Dormitory Application Schedule',
    category: 'Dormitory',
    date: 'Dec 09, 2026',
    summary:
      'Online applications for available male and female dormitory slots open next month. Priority is given to students from distant municipalities.',
    attachmentLabel: 'Housing Guidelines (PDF)',
    status: 'Published',
  },
];

export const SCHOLARSHIP_PROGRAMS: ScholarshipProgram[] = [
  {
    id: 'sch-tes',
    title: 'CHED Tertiary Education Subsidy (TES)',
    badgeLabel: 'Open for Application',
    badgeVariant: 'success',
    deadline: 'Deadline: Jan 15, 2027',
    description:
      'National government financial assistance under RA 10931 supporting qualified students from low-income households enrolled in priority degree programs.',
    eligibility:
      'Bonafide WVSU-CAF student, Listahanan 2.0 / DSWD-certified or verified financial need.',
    requirements:
      'Certificate of Registration (COR), Certified Grade Slip, Certificate of Indigency, Valid Student ID.',
    downloadLabel: 'Checklist (PDF)',
  },
  {
    id: 'sch-tdp',
    title: 'CHED Tulong Dunong Program (TDP)',
    badgeLabel: 'Open for Application',
    badgeVariant: 'success',
    deadline: 'Deadline: Jan 20, 2027',
    description:
      'Semestral educational stipend for deserving undergraduate students in agriculture, forestry, and allied fields.',
    eligibility:
      'Filipino citizen, enrolled full-time at WVSU-CAF, combined family income within threshold.',
    requirements:
      'Accomplished TDP Form, Certificate of Enrollment, Parents ITR or Tax Exemption.',
    downloadLabel: 'TDP Form (PDF)',
  },
  {
    id: 'sch-aes',
    title: 'WVSU Academic Excellence Scholarship',
    badgeLabel: 'Merit-Based',
    badgeVariant: 'golden',
    deadline: 'Deadline: Jan 25, 2027',
    description:
      'Institutional recognition and financial incentive for top-performing CAF scholars maintaining high general weighted averages.',
    eligibility:
      'GWA of 1.75 or better, full academic load, no failing or incomplete grades, good moral character.',
    requirements:
      'Certified True Copy of Grades, Dean Endorsement, Certificate of Good Moral Character.',
    downloadLabel: 'Guidelines (PDF)',
  },
  {
    id: 'sch-asst',
    title: 'CAF Agriculture & Forestry Student Assistantship',
    badgeLabel: 'College Grant',
    badgeVariant: 'neutral',
    deadline: 'Deadline: Jan 30, 2027',
    description:
      'Part-time campus assistantship and stipend program for students assisting in college laboratories, nurseries, and OSA offices.',
    eligibility:
      'At least 2nd Year standing, no pending disciplinary record, available 10 hours/week.',
    requirements:
      'Application Letter, Class Schedule, Adviser Endorsement, OSA Interview.',
    downloadLabel: 'Application Form (DOCX)',
  },
];

export const INITIAL_SCHOLARSHIP_APPLICATIONS: ScholarshipApplication[] = [
  {
    id: 'sa-1',
    refNo: 'SCH-2026-0142',
    studentId: '2024-0142-CAF',
    applicantName: 'Maria Clara Santos (BS Agriculture)',
    programAndYear: 'BS Agriculture — 3rd Year',
    scholarshipName: 'CHED Tertiary Education Subsidy (TES)',
    status: 'For Compliance',
    remarks: 'Please re-upload signed Certificate of Registration.',
    dateSubmitted: 'Dec 15, 2026',
  },
  {
    id: 'sa-2',
    refNo: 'SCH-2026-0139',
    studentId: '2023-0088-CAF',
    applicantName: 'Rafael D. Villanueva (BS Forestry)',
    programAndYear: 'BS Forestry — 4th Year',
    scholarshipName: 'WVSU Academic Excellence Scholarship',
    status: 'Approved',
    remarks: 'Verified GWA 1.42. Endorsed for stipend release.',
    dateSubmitted: 'Dec 11, 2026',
  },
  {
    id: 'sa-3',
    refNo: 'SCH-2026-0134',
    studentId: '2025-0211-CAF',
    applicantName: 'Angela M. Bautista (BS Agribusiness)',
    programAndYear: 'BS Agribusiness — 2nd Year',
    scholarshipName: 'CHED Tulong Dunong Program (TDP)',
    status: 'Under Review',
    remarks: 'Documents queued for committee verification.',
    dateSubmitted: 'Dec 09, 2026',
  },
];

export const INITIAL_PERSONNEL: PersonnelMember[] = [
  {
    id: 'pers-1',
    initials: 'CL',
    name: 'Charie T. Lanada',
    roleTitle: 'Head, Office of Student Affairs',
    badgeLabel: 'OSA Head',
    badgeVariant: 'golden',
    description:
      'Oversees student affairs administration, policy implementation, student welfare governance, and institutional coordination.',
    email: 'cafosa@wvsu.edu.ph',
    isHead: true,
  },
  {
    id: 'pers-2',
    initials: 'JL',
    name: 'Jhon Sthephen L. Larroza',
    roleTitle: 'Student Services Coordinator',
    badgeLabel: 'Coordinator',
    badgeVariant: 'neutral',
    description:
      'Coordinates student organizations, activity proposals, student IDs, clearances, and campus engagement programs.',
    email: 'cafosa@wvsu.edu.ph',
  },
  {
    id: 'pers-3',
    initials: 'EL',
    name: 'Ella Mae L. Larupay',
    roleTitle: 'Scholarship Coordinator',
    badgeLabel: 'Coordinator',
    badgeVariant: 'neutral',
    description:
      'Manages scholarship applications, documentary verification, grantee compliance monitoring, and financial aid reporting.',
    email: 'cafosa@wvsu.edu.ph',
  },
  {
    id: 'pers-4',
    initials: 'CS',
    name: 'Chriztine E. Sibag',
    roleTitle: 'Guidance Facilitator',
    badgeLabel: 'Guidance',
    badgeVariant: 'neutral',
    description:
      'Provides confidential student counseling, psychosocial support referrals, wellness advocacy, and grievance assistance.',
    email: 'cafosa@wvsu.edu.ph',
  },
  {
    id: 'pers-5',
    initials: 'CL',
    name: 'Carlo Laru-an',
    roleTitle: 'Dorm Matron',
    badgeLabel: 'Dormitory',
    badgeVariant: 'neutral',
    description:
      'Oversees campus dormitory operations, resident welfare, room assignments, and residential house rules compliance.',
    email: 'cafosa@wvsu.edu.ph',
  },
  {
    id: 'pers-6',
    initials: 'DA',
    name: 'Darlen Alcantara',
    roleTitle: 'Nurse II — Medical Services',
    badgeLabel: 'Medical',
    badgeVariant: 'neutral',
    description:
      'Manages campus clinic consultations, fit-to-travel medical clearances, first-aid response, and student health programs.',
    email: 'cafosa@wvsu.edu.ph',
  },
];

export const INITIAL_ORGANIZATIONS: StudentOrganization[] = [
  {
    id: 'org-1',
    name: 'CAF University Student Council',
    category: 'Governance',
    status: 'Accredited',
    description:
      'Official student government representing all undergraduate degree programs in the College of Agriculture and Forestry.',
    footerNote: 'Adviser: Assigned Faculty Adviser • cafosa@wvsu.edu.ph',
  },
  {
    id: 'org-2',
    name: 'CAF Agro-Society',
    category: 'Academic',
    status: 'Accredited',
    description:
      'Academic organization for BS Agriculture and Agribusiness students promoting sustainable farming and extension outreach.',
    footerNote: 'AY 2026–2027 Renewal Verified',
  },
  {
    id: 'org-3',
    name: 'Forestry & Watershed Guild',
    category: 'Environmental',
    status: 'Renewal Review',
    description:
      'Student-led conservation organization spearheading native tree-planting, nursery stewardship, and biodiversity seminars.',
    footerNote: 'Pending updated Annual Action Plan',
  },
];

export const INITIAL_ACTIVITY_PROPOSALS: ActivityProposal[] = [
  {
    id: 'act-1',
    refNo: 'ACT-2026-0071',
    title: 'CAF Green Campus Tree-Planting & Eco-Drive',
    scheduleAndVenue: 'Feb 04, 2027 • CAF Forestry Reserve',
    adviserEndorsement: 'Endorsed',
    status: 'Approved',
  },
  {
    id: 'act-2',
    refNo: 'ACT-2026-0074',
    title: 'Student Leaders Orientation & Governance Forum',
    scheduleAndVenue: 'Jan 12, 2027 • CAF Multipurpose Hall',
    adviserEndorsement: 'Endorsed',
    status: 'Under Evaluation',
  },
];

export const INITIAL_DORMITORY_ROOMS: DormitoryRoom[] = [
  {
    id: 'room-104',
    room: 'Room 104',
    hall: 'Hall A — Female',
    occupied: 4,
    capacity: 4,
    moveInDate: 'Aug 12, 2026',
  },
  {
    id: 'room-204',
    room: 'Room 204',
    hall: 'Hall B — Male',
    occupied: 3,
    capacity: 4,
    moveInDate: 'Aug 14, 2026',
  },
];

export const INITIAL_ID_CLEARANCE_RECORDS: IdClearanceRecord[] = [
  {
    id: 'idc-1',
    refNo: 'ID-2026-0089',
    applicant: 'Rafael Mendoza (BS Agriculture)',
    serviceType: 'New Student ID',
    dateLogged: 'Dec 15, 2026',
    status: 'Ready for Claiming',
    statusVariant: 'success',
  },
  {
    id: 'idc-2',
    refNo: 'PRM-2026-0411',
    applicant: 'CAF Forestry Society',
    serviceType: 'Off-Campus Fieldwork Permit',
    dateLogged: 'Dec 14, 2026',
    status: 'For Dean Endorsement',
    statusVariant: 'warning',
  },
  {
    id: 'idc-3',
    refNo: 'ID-2026-0094',
    applicant: 'Clarisse Villanueva (BS Forestry)',
    serviceType: 'Lost ID Replacement',
    dateLogged: 'Dec 12, 2026',
    status: 'Printing in Progress',
    statusVariant: 'neutral',
  },
  {
    id: 'idc-4',
    refNo: 'PRM-2026-0418',
    applicant: 'BS Agriculture 4A Research Group',
    serviceType: 'Off-Campus Research Permit',
    dateLogged: 'Dec 10, 2026',
    status: 'Cleared',
    statusVariant: 'success',
  },
];

export const INITIAL_NOTIFICATIONS: PortalNotification[] = [
  {
    id: 'notif-1',
    category: 'Scholarship Compliance',
    categoryVariant: 'secondary',
    date: 'Dec 16',
    message: 'Re-upload your signed Certificate of Registration for SCH-2026-0142.',
    unread: true,
  },
  {
    id: 'notif-2',
    category: 'Upcoming Event',
    categoryVariant: 'primary',
    date: 'Jan 12',
    message: 'Student Leaders Orientation & Governance Forum at CAF Multipurpose Hall.',
    unread: true,
  },
  {
    id: 'notif-3',
    category: 'ID Ready',
    categoryVariant: 'success',
    date: 'Dec 14',
    message: 'Your replacement Student ID (ID-2026-0089) is ready for claiming at OSA.',
    unread: true,
  },
];

export const INITIAL_PORTAL_REQUESTS: PortalServiceRequest[] = [
  {
    id: 'pr-1',
    refNo: 'SCH-2026-0142',
    service: 'CHED TES Scholarship Renewal',
    dateSubmitted: 'Dec 15, 2026',
    status: 'For Compliance',
    statusVariant: 'warning',
  },
  {
    id: 'pr-2',
    refNo: 'REQ-2026-0411',
    service: 'Off-Campus Field Research Permit',
    dateSubmitted: 'Dec 12, 2026',
    status: 'Under Review',
    statusVariant: 'neutral',
  },
  {
    id: 'pr-3',
    refNo: 'ID-2026-0089',
    service: 'Replacement Student Identification Card',
    dateSubmitted: 'Dec 05, 2026',
    status: 'Ready for Claiming',
    statusVariant: 'success',
  },
];

export const DOWNLOAD_DOCUMENTS: DownloadDocument[] = [
  {
    id: 'doc-1',
    title: 'CHED TES & Tulong Dunong Documentary Checklist',
    description: 'Complete list of verified requirements and renewal steps for CHED scholarship grantees.',
    category: 'Scholarships',
    categoryLabel: 'Scholarships',
    audience: 'All Students & Faculty',
    format: 'PDF',
    size: '420 KB',
    updated: 'Dec 15, 2026',
    downloadName: 'CHED_TES_Tulong_Dunong_Checklist.txt',
    uploadedBy: 'Ella Mae L. Larupay',
    uploadedByRole: 'Scholarship Coordinator',
    downloadCount: 148,
    lastDownloadedAt: '2026-12-22 15:20',
    recentDownloaders: [
      { name: 'Maria Clara Santos', role: 'STUDENT', timestamp: '2026-12-22 15:20' },
      { name: 'Juan M. Dela Cruz', role: 'STUDENT', timestamp: '2026-12-21 10:05' },
    ],
  },
  {
    id: 'doc-2',
    title: 'Student Organization Accreditation & Renewal Packet',
    description: 'Official forms for officer rosters, constitution review, and adviser endorsement.',
    category: 'Organizations',
    categoryLabel: 'Organizations',
    audience: 'All Students & Faculty',
    format: 'DOCX',
    size: '680 KB',
    updated: 'Dec 12, 2026',
    downloadName: 'Organization_Accreditation_Packet.txt',
    uploadedBy: 'Jhon Sthephen L. Larroza',
    uploadedByRole: 'Student Services Coordinator',
    downloadCount: 64,
    lastDownloadedAt: '2026-12-20 14:10',
    recentDownloaders: [
      { name: 'Prof. Ramon D. Villanueva', role: 'FACULTY', timestamp: '2026-12-20 14:10' },
    ],
  },
  {
    id: 'doc-3',
    title: 'Activity Proposal & Budget Liquidation Template',
    description: 'Standardized activity proposal and financial liquidation workbook for campus events.',
    category: 'Organizations',
    categoryLabel: 'Organizations',
    audience: 'All Students & Faculty',
    format: 'XLSX',
    size: '310 KB',
    updated: 'Dec 10, 2026',
    downloadName: 'Activity_Proposal_Budget_Template.txt',
    uploadedBy: 'Jhon Sthephen L. Larroza',
    uploadedByRole: 'Student Services Coordinator',
    downloadCount: 89,
    lastDownloadedAt: '2026-12-21 09:45',
    recentDownloaders: [],
  },
  {
    id: 'doc-4',
    title: 'Campus Dormitory Housing Application & House Rules',
    description: 'Housing admission packet, curfew guidelines, and resident agreement for Hall A & B.',
    category: 'Dormitory',
    categoryLabel: 'Dormitory',
    audience: 'Students Only',
    format: 'PDF',
    size: '510 KB',
    updated: 'Dec 09, 2026',
    downloadName: 'Dormitory_Application_House_Rules.txt',
    uploadedBy: 'Carlo Laru-an',
    uploadedByRole: 'Dormitory Matron',
    downloadCount: 112,
    lastDownloadedAt: '2026-12-22 08:30',
    recentDownloaders: [],
  },
  {
    id: 'doc-5',
    title: 'Off-Campus Academic Activity & Research Permit Form',
    description: 'Required clearance and safety checklist for field trips, farm visits, and off-campus research.',
    category: 'Permits',
    categoryLabel: 'Permits & IDs',
    audience: 'All Students & Faculty',
    format: 'PDF',
    size: '390 KB',
    updated: 'Dec 06, 2026',
    downloadName: 'Off_Campus_Activity_Permit.txt',
    uploadedBy: 'Charie T. Lanada',
    uploadedByRole: 'OSA Administrator',
    downloadCount: 73,
    lastDownloadedAt: '2026-12-19 16:00',
    recentDownloaders: [],
  },
  {
    id: 'doc-6',
    title: 'Parental Consent & Student ID Replacement Form',
    description: 'Affidavit of loss guide, parental consent waiver, and Student ID request slip.',
    category: 'Permits',
    categoryLabel: 'Permits & IDs',
    audience: 'Students Only',
    format: 'DOCX',
    size: '245 KB',
    updated: 'Dec 02, 2026',
    downloadName: 'Parental_Consent_ID_Form.txt',
    uploadedBy: 'Charie T. Lanada',
    uploadedByRole: 'OSA Administrator',
    downloadCount: 95,
    lastDownloadedAt: '2026-12-22 11:15',
    recentDownloaders: [],
  },
  {
    id: 'doc-7',
    title: 'WVSU Student Handbook & Code of Conduct',
    description: 'Official institutional handbook covering student rights, responsibilities, and RA 11053 safeguards.',
    category: 'Policies',
    categoryLabel: 'Welfare & Policies',
    audience: 'All Students & Faculty',
    format: 'PDF',
    size: '2.4 MB',
    updated: 'Aug 15, 2026',
    downloadName: 'WVSU_Student_Handbook.txt',
    uploadedBy: 'Charie T. Lanada',
    uploadedByRole: 'OSA Administrator',
    downloadCount: 312,
    lastDownloadedAt: '2026-12-22 16:40',
    recentDownloaders: [
      { name: 'Maria Clara Santos', role: 'STUDENT', timestamp: '2026-12-22 16:40' },
    ],
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    timestamp: '2026-12-17 08:14',
    personnel: 'Ella Mae L. Larupay',
    role: 'Scholarship Coordinator',
    action: 'Updated SCH-2026-0142 status to For Compliance',
  },
  {
    id: 'log-2',
    timestamp: '2026-12-16 16:42',
    personnel: 'Charie T. Lanada',
    role: 'OSA Head',
    action: 'Published TES & Institutional Scholarship Renewal Guidelines',
  },
];

export function triggerTextDownload(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function buildOfficialFormTemplate(docName: string): string {
  return [
    'WEST VISAYAS STATE UNIVERSITY — COLLEGE OF AGRICULTURE AND FORESTRY',
    'Barangay Jayobo, Lambunao, Iloilo | Office of Student Affairs (cafosa@wvsu.edu.ph)',
    '================================================================================',
    `DOCUMENT: ${docName}`,
    'ACADEMIC YEAR: 2026–2027 (Second Semester)',
    'DATA PRIVACY NOTICE: Protected under the Philippine Data Privacy Act of 2012 (RA 10173).',
    '================================================================================',
    '',
    '1. APPLICANT / ORGANIZATION DETAILS',
    '   - Full Name / Org Name : __________________________________________________',
    '   - Student ID No.       : ______________________   Degree/Year: ____________',
    '   - WVSU Email / Contact : __________________________________________________',
    '',
    '2. REQUIRED ATTACHMENTS & ENDORSEMENTS',
    '   [ ] Official Certificate of Registration (COR)',
    '   [ ] Certified Grade Slip / Supporting Verification Document',
    '   [ ] Adviser / Coordinator Endorsement',
    '',
    '3. SUBMISSION INSTRUCTIONS',
    '   Submit completed packet online via WVSU-CAF OSA CONNECT or at OSA Window 1',
    '   (Monday – Friday, 8:00 AM – 5:00 PM).',
    '',
    'Verified by: Office of Student Affairs, WVSU-CAF Lambunao',
  ].join('\n');
}
