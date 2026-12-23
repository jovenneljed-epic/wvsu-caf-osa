import { GoogleGenAI } from '@google/genai';
import { SCHOLARSHIP_PROGRAMS } from '../src/data/initialData';
import type { PageId, UserAccount } from '../src/types/osa';
import type { OsaDataStore } from './store';

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantAction {
  label: string;
  page: PageId;
  anchor?: string;
}

export interface AssistantResponse {
  reply: string;
  engine: 'gemini' | 'live-db';
  sourcesQueried: string[];
  actions: AssistantAction[];
}

function isRealGeminiKey(key?: string): boolean {
  if (!key) return false;
  const k = key.trim();
  return k.length > 15 && !k.includes('MY_GEMINI_API_KEY') && !k.includes('YOUR_');
}

function extractSearchTerms(message: string): string[] {
  const stopWords = new Set([
    'what', 'where', 'when', 'which', 'who', 'how', 'why', 'is', 'are', 'was', 'were',
    'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'about', 'from',
    'can', 'could', 'would', 'should', 'will', 'please', 'tell', 'me', 'my', 'our',
    'we', 'us', 'you', 'your', 'they', 'them', 'their', 'he', 'she', 'it', 'this', 'that',
    'show', 'list', 'find', 'search', 'get', 'check', 'verify', 'lookup', 'look',
    'status', 'info', 'information', 'details', 'many', 'much', 'do', 'does', 'did',
    'have', 'has', 'had', 'any', 'all', 'there', 'here', 'right', 'now', 'currently',
    'today', 'latest', 'recent', 'help', 'desk', 'support', 'school', 'campus',
    'student', 'students', 'named', 'name', 'called', 'someone', 'person', 'exist', 'exists',
    'wvsu', 'caf', 'osa', 'system', 'database', 'record', 'records', 'enrolled', 'registered',
  ]);
  return message
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholeWord(text: string, phrase: string): boolean {
  const trimmed = phrase.trim();
  if (!trimmed) return false;
  return new RegExp(`\\b${escapeRegex(trimmed)}\\b`, 'i').test(text);
}

function extractQueriedPersonName(message: string): string | null {
  const patterns = [
    /(?:student|faculty|teacher|user|person|someone|account)\s+(?:named|called)\s+([a-z][a-z\s.'-]{1,50}?)(?:\?|$|\bin\b|\bfrom\b|\benrolled\b)/i,
    /(?:search|find|lookup|look up|check)\s+(?:for\s+)?(?:student|faculty|user)?\s*([a-z][a-z\s.'-]{1,50}?)(?:\?|$)/i,
    /(?:do we have|is there)\s+(?:a\s+)?(?:student|faculty|user)?\s*(?:named|called)?\s*([a-z][a-z\s.'-]{1,50}?)(?:\?|$|\benrolled\b|\bin\b)/i,
    /^is\s+([a-z][a-z\s.'-]{1,40}?)\s+(?:enrolled|registered|a student|in our)/i,
  ];
  for (const re of patterns) {
    const m = message.trim().match(re);
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/[?.!,]+$/, '').trim();
      const lower = candidate.toLowerCase();
      // Ignore generic non-name phrases
      if (
        candidate.length >= 2 &&
        !['a student', 'any student', 'students', 'student', 'faculty', 'scholarship', 'scholarships', 'dormitory', 'dorm', 'forms', 'resources'].includes(lower)
      ) {
        return candidate;
      }
    }
  }
  return null;
}

export async function handleAssistantQuery(
  store: OsaDataStore,
  user: UserAccount | null,
  message: string,
  history: AssistantMessage[] = [],
): Promise<AssistantResponse> {
  const cleanMsg = message.trim();
  if (!cleanMsg) {
    throw new Error('Please enter a question for the OSA Help Desk.');
  }

  // 1. Fetch real-time, strictly role-scoped live data from the active database (Supabase or Local DB)
  const live = await store.getBootstrapData(user);
  const isAdmin = Boolean(user && user.role === 'admin');
  const isFaculty = Boolean(user && user.role === 'faculty');
  const isStudent = Boolean(user && user.role === 'student');
  const allUsers = isAdmin ? await store.listUsers() : [];

  const q = cleanMsg.toLowerCase();
  const terms = extractSearchTerms(cleanMsg);
  const sources = new Set<string>();
  const actions: AssistantAction[] = [];

  const addAction = (label: string, page: PageId, anchor?: string) => {
    if (!actions.some((a) => a.page === page && a.anchor === anchor)) {
      actions.push({ label, page, anchor });
    }
  };

  // Compute live real-time aggregates
  const totalDormCapacity = live.dormitoryRooms.reduce((s, r) => s + r.capacity, 0) + 104;
  const totalDormOccupied = live.dormitoryRooms.reduce((s, r) => s + r.occupied, 0) + 96;
  const availableBeds = Math.max(0, totalDormCapacity - totalDormOccupied);
  const totalDownloads = live.resources.reduce((s, r) => s + (r.downloadCount || 0), 0);
  const topResources = [...live.resources]
    .sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0))
    .slice(0, 5);
  const pendingProposals = live.activityProposals.filter((p) => p.status === 'Under Evaluation');

  // Targeted real-time keyword matches across live database tables
  const matchedEnrollments = live.enrollments.filter((e) => {
    if (terms.length === 0) return false;
    const hay = `${e.fullName} ${e.studentId} ${e.enrollmentRef} ${e.email} ${e.degreeProgram} ${e.yearLevel} ${e.municipality} ${e.guardianName} ${e.scholarshipTag || ''}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });

  const matchedScholarships = live.scholarshipApplications.filter((s) => {
    if (terms.length === 0) return false;
    const hay = `${s.refNo} ${s.studentId} ${s.applicantName} ${s.scholarshipName} ${s.status} ${s.remarks}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });

  const matchedResources = live.resources.filter((r) => {
    if (terms.length === 0) return false;
    const hay = `${r.title} ${r.description || ''} ${r.categoryLabel} ${r.format} ${r.uploadedBy || ''}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });

  const matchedPersonnel = live.personnel.filter((p) => {
    if (terms.length === 0) return false;
    const hay = `${p.name} ${p.roleTitle} ${p.badgeLabel} ${p.description}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });

  const matchedOrgs = live.organizations.filter((o) => {
    if (terms.length === 0) return false;
    const hay = `${o.name} ${o.category} ${o.status} ${o.description}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });

  const matchedAnnouncements = live.announcements.filter((a) => {
    if (terms.length === 0) return false;
    const hay = `${a.title} ${a.category} ${a.summary}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  });

  // Score and match Admin-editable School Knowledge Base entries using whole-word matching
  const scoredKnowledge = live.knowledgeBase
    .map((kb) => {
      let score = 0;
      const titleLower = kb.title.toLowerCase();
      const kwList = kb.keywords
        .toLowerCase()
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const ansLower = kb.answer.toLowerCase();
      if (q.includes(titleLower)) score += 12;
      for (const kw of kwList) {
        if (kw.length >= 2 && hasWholeWord(q, kw)) score += 6;
      }
      for (const term of terms) {
        if (term.length >= 3 && hasWholeWord(titleLower, term)) score += 4;
        if (term.length >= 3 && kwList.some((kw) => hasWholeWord(kw, term))) score += 3;
        if (term.length >= 4 && hasWholeWord(ansLower, term)) score += 1;
      }
      return { kb, score };
    })
    .filter((item) => item.score >= 5)
    .sort((a, b) => b.score - a.score);

  const matchedKnowledge = scoredKnowledge.map((s) => s.kb);
  const queriedPersonName = extractQueriedPersonName(cleanMsg);
  if (matchedKnowledge.length > 0 && !queriedPersonName) {
    sources.add('knowledge_base');
  }

  // Track which tables are relevant for transparency badges & suggested navigation
  if (q.includes('enroll') || q.includes('masterlist') || q.includes('student') || matchedEnrollments.length > 0) {
    if (live.enrollments.length > 0) sources.add('enrollments');
    if (user) addAction(isAdmin || user.permissions.canManageEnrollment ? 'Open Enrollment & Students' : 'View My Enrollment Record', 'enrollment');
  }
  if (q.includes('scholar') || q.includes('tes') || q.includes('tdp') || q.includes('grant') || q.includes('sch-') || matchedScholarships.length > 0) {
    sources.add('scholarship_applications');
    addAction('Open Scholarship Desk', 'scholarships');
  }
  if (q.includes('download') || q.includes('resource') || q.includes('form') || q.includes('file') || q.includes('syllabus') || q.includes('handbook') || matchedResources.length > 0) {
    sources.add('resources');
    addAction('Open Campus Resources Hub', 'downloads');
  }
  if (q.includes('dorm') || q.includes('room') || q.includes('bed') || q.includes('housing')) {
    sources.add('dormitory_rooms');
    addAction('Open Dormitory System', 'dormitory');
  }
  if (q.includes('org') || q.includes('club') || q.includes('proposal') || q.includes('endorse') || matchedOrgs.length > 0) {
    sources.add('organizations');
    sources.add('activity_proposals');
    addAction(isFaculty ? 'Open Faculty Portal' : 'Open Organizations', isFaculty ? 'faculty-portal' : 'organizations');
  }
  if (q.includes('id') || q.includes('clearance') || q.includes('permit') || q.includes('good moral')) {
    sources.add('id_clearance_records');
    addAction('Open ID & Clearances', 'id-clearances');
  }
  if (q.includes('welfare') || q.includes('guidance') || q.includes('bully') || q.includes('hazing') || q.includes('counsel')) {
    sources.add('personnel');
    addAction('Open Welfare & Guidance', 'welfare');
  }
  if (q.includes('staff') || q.includes('head') || q.includes('coordinator') || q.includes('personnel') || q.includes('who') || q.includes('contact') || matchedPersonnel.length > 0) {
    sources.add('personnel');
    addAction('View About OSA & Personnel', 'about');
  }
  if (q.includes('announce') || q.includes('memo') || q.includes('news') || q.includes('deadline') || matchedAnnouncements.length > 0) {
    sources.add('announcements');
    addAction('View Official Advisories', 'home', 'announcements');
  }
  if (isAdmin && (q.includes('account') || q.includes('user') || q.includes('faculty') || q.includes('suspend') || q.includes('pending') || q.includes('setting'))) {
    sources.add('profiles');
    sources.add('system_settings');
    addAction('Open Admin Accounts & Settings', 'admin-dashboard');
  }
  if (sources.size === 0) {
    sources.add('announcements');
    sources.add('personnel');
    sources.add('resources');
  }

  // 2. If GEMINI_API_KEY is configured, answer using real Gemini AI grounded in the live DB snapshot!
  const apiKey = process.env.GEMINI_API_KEY;
  if (isRealGeminiKey(apiKey)) {
    try {
      const ai = new GoogleGenAI({ apiKey: apiKey! });

      const liveContext = {
        institution: {
          name: 'West Visayas State University — College of Agriculture and Forestry (WVSU-CAF)',
          office: 'Office of Student Affairs (OSA)',
          location: 'Barangay Jayobo, Lambunao, Iloilo',
          officeHours: 'Monday – Friday, 8:00 AM – 5:00 PM (No Noon Break)',
          email: 'cafosa@wvsu.edu.ph',
          academicYear: live.settings.currentAcademicYear,
          semester: live.settings.currentSemester,
          databaseMode: live.backend.mode,
        },
        currentUser: user
          ? {
              fullName: user.fullName,
              role: user.role,
              email: user.email,
              studentId: user.studentId,
              employeeId: user.employeeId,
              programOrDepartment: user.programOrDepartment,
              yearLevel: user.yearLevel,
              dormAssignment: user.dormAssignment,
            }
          : { role: 'guest', note: 'Visitor is not signed in' },
        liveSummary: {
          publishedAnnouncementsCount: live.announcements.length,
          openScholarshipPrograms: SCHOLARSHIP_PROGRAMS.map((p) => ({ title: p.title, deadline: p.deadline, eligibility: p.eligibility })),
          dormitoryAvailableBeds: availableBeds,
          dormitoryRooms: live.dormitoryRooms,
          organizations: live.organizations.map((o) => ({ name: o.name, category: o.category, status: o.status })),
          personnel: live.personnel.map((p) => ({ name: p.name, roleTitle: p.roleTitle, email: p.email })),
          resourcesTotalCount: live.resources.length,
          resourcesTotalDownloads: totalDownloads,
          topResources: topResources.map((r) => ({
            title: r.title,
            category: r.categoryLabel,
            format: r.format,
            downloads: r.downloadCount,
            uploadedBy: r.uploadedBy,
          })),
          matchedResources: matchedResources.slice(0, 6).map((r) => ({
            title: r.title,
            category: r.categoryLabel,
            format: r.format,
            size: r.size,
            downloads: r.downloadCount,
            uploadedBy: r.uploadedBy,
          })),
          announcements: live.announcements.slice(0, 6).map((a) => ({
            title: a.title,
            category: a.category,
            date: a.date,
            summary: a.summary,
          })),
          schoolKnowledgeBase: live.knowledgeBase.map((k) => ({
            title: k.title,
            category: k.category,
            keywords: k.keywords,
            answer: k.answer,
          })),
          activityProposals: live.activityProposals.slice(0, 8),
          enrollmentsVisibleToUserCount: live.enrollments.length,
          enrollments: (matchedEnrollments.length > 0 ? matchedEnrollments : live.enrollments).slice(0, 15).map((e) => ({
            ref: e.enrollmentRef,
            studentId: e.studentId,
            fullName: e.fullName,
            email: e.email,
            program: e.degreeProgram,
            yearLevel: e.yearLevel,
            section: e.section,
            units: e.unitsEnrolled,
            status: e.enrollmentStatus,
            scholarship: e.scholarshipTag,
            dormitory: e.dormitoryStatus,
            municipality: e.municipality,
            guardian: e.guardianName ? `${e.guardianName} (${e.guardianContact})` : '',
          })),
          scholarshipApplicationsVisibleToUser: (matchedScholarships.length > 0 ? matchedScholarships : live.scholarshipApplications).slice(0, 12).map((s) => ({
            refNo: s.refNo,
            studentId: s.studentId,
            applicantName: s.applicantName,
            scholarshipName: s.scholarshipName,
            status: s.status,
            remarks: s.remarks,
            dateSubmitted: s.dateSubmitted,
            files: s.files,
          })),
          userNotifications: live.notifications.slice(0, 6),
          userPortalRequests: live.portalRequests.slice(0, 8),
          ...(isAdmin
            ? {
                adminAccountStats: {
                  totalUsers: allUsers.length,
                  students: allUsers.filter((u) => u.role === 'student').length,
                  faculty: allUsers.filter((u) => u.role === 'faculty').length,
                  admins: allUsers.filter((u) => u.role === 'admin').length,
                  pendingApproval: allUsers.filter((u) => u.status === 'pending').length,
                  suspended: allUsers.filter((u) => u.status === 'suspended').length,
                },
                systemSettings: {
                  allowSelfRegistration: live.settings.allowSelfRegistration,
                  requireAdminApproval: live.settings.requireAdminApproval,
                  allowedEmailDomains: live.settings.allowedEmailDomains,
                },
              }
            : {}),
        },
      };

      const systemInstruction = `You are the official WVSU-CAF School AI Chatbot & OSA Help Desk Assistant for West Visayas State University — College of Agriculture and Forestry (Lambunao, Iloilo).
Always respond in clear, polite, professional English.
Answer using ONLY the live real-time database and School Knowledge Base provided below. Be accurate, concise, and helpful.
- Never invent student records, reference numbers, or policies not present in the live data.
- Respect role privacy: only discuss records present in the provided liveContext (which is already strictly filtered for the signed-in user's role).
- Format answers cleanly with short paragraphs or bullet points. Include exact Reference Numbers, Student IDs, download counts, or deadlines when relevant.
- If a guest asks about personal records (like their scholarship status or enrollment), politely instruct them to sign in via Portal Sign In.

LIVE REAL-TIME DATABASE CONTEXT:
${JSON.stringify(liveContext, null, 2)}`;

      const recentHistory = history
        .slice(-6)
        .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`)
        .join('\n');

      const prompt = recentHistory
        ? `${recentHistory}\nUser: ${cleanMsg}\nAssistant:`
        : cleanMsg;

      const result = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.2,
        },
      });

      const text = result.text?.trim();
      if (text) {
        return {
          reply: text,
          engine: 'gemini',
          sourcesQueried: Array.from(sources),
          actions: actions.slice(0, 3),
        };
      }
    } catch (err) {
      console.warn('[OSA AI Assistant] Gemini API fallback to Live DB engine:', err);
    }
  }

  // 3. Real-Time Live Database Help Desk Engine (instant, zero-latency fallback when GEMINI_API_KEY is unset)
  const sections: string[] = [];

  // A. Specific reference number lookup (SCH-..., ENR-..., ACT-..., ID-..., PRM-..., REQ-...)
  const refMatch = cleanMsg.match(/\b(SCH|ENR|ACT|DRM|ID|PRM|REQ|ORG)-\d{4}-\d+\b/i);
  if (refMatch) {
    const ref = refMatch[0].toUpperCase();
    const sch = live.scholarshipApplications.find((s) => s.refNo.toUpperCase() === ref);
    const enr = live.enrollments.find((e) => e.enrollmentRef.toUpperCase() === ref);
    const prop = live.activityProposals.find((p) => p.refNo.toUpperCase() === ref);
    const idc = live.idClearanceRecords.find((c) => c.refNo.toUpperCase() === ref);
    const req = live.portalRequests.find((r) => r.refNo.toUpperCase() === ref);

    if (sch) {
      sections.push(
        `**Scholarship Application \`${sch.refNo}\`**\n- **Applicant:** ${sch.applicantName} (${sch.studentId})\n- **Program:** ${sch.scholarshipName}\n- **Status:** **${sch.status}**\n- **Remarks:** ${sch.remarks}\n- **Date Submitted:** ${sch.dateSubmitted}`,
      );
    } else if (enr) {
      sections.push(
        `**Enrollment Record \`${enr.enrollmentRef}\`**\n- **Student:** ${enr.fullName} (\`${enr.studentId}\`)\n- **Program:** ${enr.degreeProgram} — ${enr.yearLevel} (Sec ${enr.section}, ${enr.unitsEnrolled} units)\n- **Status:** **${enr.enrollmentStatus}**\n- **Email:** ${enr.email}`,
      );
    } else if (prop) {
      sections.push(
        `**Activity Proposal \`${prop.refNo}\`**\n- **Title:** ${prop.title}\n- **Schedule/Venue:** ${prop.scheduleAndVenue}\n- **Adviser Endorsement:** ${prop.adviserEndorsement}\n- **Status:** **${prop.status}**`,
      );
    } else if (idc) {
      sections.push(
        `**ID / Clearance Record \`${idc.refNo}\`**\n- **Applicant:** ${idc.applicant}\n- **Service:** ${idc.serviceType}\n- **Status:** **${idc.status}** (Logged ${idc.dateLogged})`,
      );
    } else if (req) {
      sections.push(
        `**Service Request \`${req.refNo}\`**\n- **Service:** ${req.service}\n- **Status:** **${req.status}** (Submitted ${req.dateSubmitted})`,
      );
    } else {
      sections.push(
        `I searched the live database for **\`${ref}\`** under your current access level, and no matching record was found.${!user ? ' If this is your personal record, please sign in first.' : ''}`,
      );
    }
  }

  // A1. Dedicated Student / Person Lookup (checked BEFORE Knowledge Base!)
  if (sections.length === 0 && queriedPersonName) {
    const nameTokens = queriedPersonName
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    // First check public OSA Personnel directory in case they asked about an OSA staff member
    const staffMatches = live.personnel.filter((p) => {
      const hay = `${p.name} ${p.roleTitle}`.toLowerCase();
      return nameTokens.every((t) => hay.includes(t));
    });

    if (staffMatches.length > 0 && !q.includes('student')) {
      sources.clear();
      sources.add('personnel');
      sections.push(
        `**OSA Personnel Match for "${queriedPersonName}":**\n${staffMatches
          .map((p) => `- **${p.name}** — ${p.roleTitle} (${p.email})`)
          .join('\n')}`,
      );
      addAction('View About OSA & Personnel', 'about');
    } else if (!user) {
      sources.clear();
      sources.add('privacy_policy');
      sections.push(
        `For student privacy protection (**RA 10173 — Data Privacy Act**), I cannot search or disclose student names or enrollment records while in **Public Desk** mode.\n\nPlease **sign in as an OSA Administrator or authorized Enrollment Officer** to search student records like **"${queriedPersonName}"**.`,
      );
      addAction('Sign In to Portal', 'login');
    } else if (!isAdmin && !user.permissions.canManageEnrollment) {
      // Student or standard faculty: only check if they asked about themselves
      const selfHay = `${user.fullName} ${user.studentId || ''} ${user.email}`.toLowerCase();
      const isSelf = nameTokens.length > 0 && nameTokens.every((t) => selfHay.includes(t));
      if (isSelf && live.enrollments.length > 0) {
        const mine = live.enrollments[0];
        sources.clear();
        sources.add('enrollments');
        sections.push(
          `**Your Official Enrollment Record (${mine.enrollmentRef}):**\n- **Name:** ${mine.fullName} (\`${mine.studentId}\`)\n- **Program:** ${mine.degreeProgram} — ${mine.yearLevel}\n- **Status:** **${mine.enrollmentStatus}**`,
        );
      } else {
        sources.clear();
        sources.add('privacy_policy');
        sections.push(
          `Your current account (**${user.role.toUpperCase()}**) does not have permission to search other students' records under **RA 10173**. Only OSA Administrators and authorized Enrollment Officers can search the campus student masterlist.`,
        );
      }
    } else {
      // Admin or authorized Enrollment Officer: search BOTH live enrollments AND user accounts!
      sources.clear();
      sources.add('enrollments');
      if (isAdmin) sources.add('profiles');

      const exactEnr = live.enrollments.filter((e) => {
        const hay = `${e.fullName} ${e.firstName} ${e.middleName || ''} ${e.lastName} ${e.studentId} ${e.email}`.toLowerCase();
        return nameTokens.length > 0 && nameTokens.every((t) => hay.includes(t));
      });

      const exactUsers = allUsers.filter((u) => {
        const hay = `${u.fullName} ${u.studentId || ''} ${u.employeeId || ''} ${u.email}`.toLowerCase();
        return nameTokens.length > 0 && nameTokens.every((t) => hay.includes(t));
      });

      if (exactEnr.length > 0) {
        sections.push(
          `**Yes — found ${exactEnr.length} enrolled student record(s) matching "${queriedPersonName}":**\n${exactEnr
            .map(
              (e) =>
                `- **${e.fullName}** (\`${e.studentId}\`) — ${e.degreeProgram}, ${e.yearLevel} (Sec ${e.section}) • **${e.enrollmentStatus}** • ${e.email}`,
            )
            .join('\n')}`,
        );
        addAction('Open Enrollment & Students', 'enrollment');
      } else if (exactUsers.length > 0) {
        sections.push(
          `**Found ${exactUsers.length} portal account(s) matching "${queriedPersonName}":**\n${exactUsers
            .map(
              (u) =>
                `- **${u.fullName}** (${u.role.toUpperCase()} • \`${u.studentId || u.employeeId || 'No ID'}\`) — ${u.programOrDepartment} • Status: **${u.status}** • ${u.email}`,
            )
            .join('\n')}`,
        );
        addAction('Open Admin Accounts & Settings', 'admin-dashboard');
      } else {
        sections.push(
          `**No — no student or user account named "${queriedPersonName}" was found** in the live database.\n\nCurrently enrolled students in the database: **${live.enrollments.length}** (${live.enrollments.map((e) => e.fullName).join(', ') || 'none'}). You can enroll **${queriedPersonName}** and auto-generate their login account under **Enrollment & Students**.`,
        );
        addAction('Enroll New Student', 'enrollment');
      }
    }
  }

  // A2. High-confidence School Knowledge Base match (admissions, degree programs, vision/mission, uniform, grading, custom admin FAQs)
  const topKb = scoredKnowledge[0];
  const isPureLiveCountQuery =
    q.includes('how many') ||
    q.includes('my enrollment') ||
    q.includes('my scholarship') ||
    q.includes('most downloaded') ||
    q.includes('pending') ||
    q.includes('endorsement') ||
    q.includes('search student') ||
    q.includes('top downloaded') ||
    q.includes('dormitory beds') ||
    q.includes('available beds');

  if (sections.length === 0 && topKb && !isPureLiveCountQuery && topKb.score >= 5) {
    const primary = topKb.kb;
    sections.push(`**${primary.title}** *(${primary.category})*\n${primary.answer}`);
    if (scoredKnowledge.length > 1 && scoredKnowledge[1].score >= 6) {
      const secondary = scoredKnowledge[1].kb;
      sections.push(`**Related — ${secondary.title}**\n${secondary.answer}`);
    }
    if (primary.category === 'Admissions & Enrollment') {
      addAction('Open Enrollment System', 'enrollment');
    } else if (primary.category === 'Campus Policies') {
      addAction('View About OSA', 'about');
    } else if (primary.category === 'Campus Life & Directions') {
      addAction('Contact OSA', 'contact');
    }
  }

  // B. Enrollment & Student Masterlist queries
  if (
    sections.length === 0 &&
    (q.includes('enroll') || q.includes('masterlist') || q.includes('how many student') || (matchedEnrollments.length > 0 && (isAdmin || user?.permissions.canManageEnrollment)))
  ) {
    if (!user) {
      sections.push(
        `To check your **Enrollment Record** or student portal credentials, please sign in via **Portal Sign In** using your Student ID (e.g., \`2024-0142-CAF\`) or WVSU email.`,
      );
      addAction('Sign In to Portal', 'login');
    } else if (isStudent) {
      const mine = live.enrollments[0];
      if (mine) {
        sections.push(
          `**Your Official Enrollment Record (${mine.enrollmentRef})**\n- **Name:** ${mine.fullName} (\`${mine.studentId}\`)\n- **Program:** ${mine.degreeProgram} — ${mine.yearLevel} (Section ${mine.section})\n- **Load:** ${mine.unitsEnrolled} units (${mine.studentType}) • ${mine.academicYear}, ${mine.semester}\n- **Status:** **${mine.enrollmentStatus}**\n- **Scholarship / Dorm:** ${mine.scholarshipTag || 'None'} • ${mine.dormitoryStatus || 'Off-Campus'}`,
        );
      } else {
        sections.push(
          `No enrollment record is linked to your account (**${user.email}**) yet. Please visit the OSA / Registrar window for verification.`,
        );
      }
    } else {
      const targetList = matchedEnrollments.length > 0 ? matchedEnrollments : live.enrollments;
      const officialCount = live.enrollments.filter((e) => e.enrollmentStatus === 'Officially Enrolled').length;
      const lines = targetList.slice(0, 6).map(
        (e) =>
          `- **${e.fullName}** (\`${e.studentId}\`) — ${e.degreeProgram} ${e.yearLevel} • **${e.enrollmentStatus}** • ${e.email}`,
      );
      sections.push(
        `**Live Enrollment Database (${live.enrollments.length} total • ${officialCount} Officially Enrolled):**\n${lines.join('\n')}${targetList.length > 6 ? `\n*...and ${targetList.length - 6} more in Student Masterlist.*` : ''}`,
      );
    }
  }

  // C. Scholarship queries
  if (
    sections.length === 0 &&
    (q.includes('scholar') || q.includes('tes') || q.includes('tdp') || q.includes('grant') || q.includes('stipend'))
  ) {
    if (user && live.scholarshipApplications.length > 0) {
      const pending = live.scholarshipApplications.filter(
        (a) => a.status !== 'Approved' && a.status !== 'Disapproved',
      );
      const list = (matchedScholarships.length > 0 ? matchedScholarships : live.scholarshipApplications).slice(0, 5);
      const rows = list.map(
        (s) =>
          `- **\`${s.refNo}\`** — ${s.applicantName} • ${s.scholarshipName} → **${s.status}** (${s.remarks})`,
      );
      sections.push(
        `**Live Scholarship Applications (${live.scholarshipApplications.length} visible • ${pending.length} active/pending):**\n${rows.join('\n')}`,
      );
    } else {
      const progs = SCHOLARSHIP_PROGRAMS.map(
        (p) => `- **${p.title}** (${p.badgeLabel}) — ${p.deadline}`,
      );
      sections.push(
        `**Available WVSU-CAF Scholarship Programs (${SCHOLARSHIP_PROGRAMS.length}):**\n${progs.join('\n')}\n\nYou can submit your application and upload PDF/JPG requirements online under **Scholarships**.`,
      );
    }
  }

  // D. Campus Resources & Downloads queries
  if (
    sections.length === 0 &&
    (q.includes('download') || q.includes('resource') || q.includes('form') || q.includes('handbook') || q.includes('syllabus') || q.includes('most popular') || matchedResources.length > 0)
  ) {
    const list = matchedResources.length > 0 ? matchedResources.slice(0, 5) : topResources.slice(0, 5);
    const rows = list.map(
      (r) =>
        `- **${r.title}** (${r.format} • ${r.size}) — **${r.downloadCount} downloads** *(by ${r.uploadedBy || 'OSA'})*`,
    );
    sections.push(
      `**Campus Resources Hub (${live.resources.length} files • ${totalDownloads.toLocaleString()} total downloads):**\n${rows.join('\n')}`,
    );
  }

  // E. Dormitory queries
  if (sections.length === 0 && (q.includes('dorm') || q.includes('bed') || q.includes('room') || q.includes('housing'))) {
    const roomLines = live.dormitoryRooms.map(
      (r) => `- **${r.room}** (${r.hall}): ${r.occupied}/${r.capacity} occupied`,
    );
    sections.push(
      `**Live Campus Dormitory Status:**\n- **Estimated Available Slots:** **${availableBeds} beds** across Hall A & Hall B\n- **Dormitory In-Charge:** Carlo Laru-an (Dorm Matron) & Jhon Sthephen L. Larroza\n- **Sample Monitored Rooms:**\n${roomLines.join('\n')}`,
    );
  }

  // F. Organizations & Faculty Proposals queries
  if (sections.length === 0 && (q.includes('org') || q.includes('proposal') || q.includes('endorse') || q.includes('club'))) {
    const propLines = (pendingProposals.length > 0 ? pendingProposals : live.activityProposals)
      .slice(0, 4)
      .map((p) => `- **\`${p.refNo}\`** — ${p.title} (${p.scheduleAndVenue}) → **${p.status}** (${p.adviserEndorsement})`);
    const orgLines = live.organizations.map((o) => `- **${o.name}** (${o.category}) — ${o.status}`);
    sections.push(
      `**Student Organizations (${live.organizations.length}):**\n${orgLines.join('\n')}\n\n**Activity Proposals (${pendingProposals.length} pending endorsement):**\n${propLines.join('\n')}`,
    );
  }

  // G. Admin Accounts & System Stats queries
  if (
    sections.length === 0 &&
    isAdmin &&
    (q.includes('account') || q.includes('user') || q.includes('faculty') || q.includes('pending') || q.includes('suspend') || q.includes('audit'))
  ) {
    const stuCount = allUsers.filter((u) => u.role === 'student').length;
    const facCount = allUsers.filter((u) => u.role === 'faculty').length;
    const admCount = allUsers.filter((u) => u.role === 'admin').length;
    const pendCount = allUsers.filter((u) => u.status === 'pending').length;
    const suspCount = allUsers.filter((u) => u.status === 'suspended').length;
    sections.push(
      `**Live Portal Accounts Summary (${allUsers.length} total):**\n- **Students:** ${stuCount} | **Faculty:** ${facCount} | **Admins:** ${admCount}\n- **Pending Approval:** ${pendCount} | **Suspended:** ${suspCount}\n- **Self-Registration:** ${live.settings.allowSelfRegistration ? 'Enabled' : 'Disabled (Admin-Controlled)'}\n- **Database Mode:** ${live.backend.mode === 'supabase' ? 'Supabase Cloud' : 'Local Dev Mode'}`,
    );
  }

  // H. Personnel / Contact / Office Hours / Help Desk procedures
  if (
    sections.length === 0 &&
    (q.includes('who') || q.includes('staff') || q.includes('head') || q.includes('coordinator') || q.includes('contact') || q.includes('hour') || q.includes('location') || q.includes('where') || matchedPersonnel.length > 0)
  ) {
    const people = (matchedPersonnel.length > 0 ? matchedPersonnel : live.personnel).map(
      (p) => `- **${p.name}** — ${p.roleTitle} (${p.email})`,
    );
    sections.push(
      `**WVSU-CAF Office of Student Affairs Directory:**\n${people.join('\n')}\n\n**Office Hours & Location:** Monday – Friday, 8:00 AM – 5:00 PM • Barangay Jayobo, Lambunao, Iloilo • \`cafosa@wvsu.edu.ph\``,
    );
  }

  // I. Announcements / Deadlines
  if (sections.length === 0 && (q.includes('announce') || q.includes('deadline') || q.includes('memo') || q.includes('news') || matchedAnnouncements.length > 0)) {
    const list = (matchedAnnouncements.length > 0 ? matchedAnnouncements : live.announcements).slice(0, 4);
    const rows = list.map((a) => `- **${a.title}** (${a.category} • ${a.date}): ${a.summary}`);
    sections.push(`**Latest Official OSA Advisories (${live.announcements.length}):**\n${rows.join('\n')}`);
  }

  // J. ID / Clearances / Welfare Desk Help
  if (sections.length === 0 && (q.includes('id') || q.includes('clearance') || q.includes('permit') || q.includes('good moral'))) {
    sections.push(
      `**Student ID, Clearances & Off-Campus Permits Help Desk:**\n- Submit New/Lost Student ID requests or Off-Campus Research Permits online under **ID & Clearances**.\n- Bring your printed Certificate of Registration (COR) and tracking reference to **OSA Window 1** (Mon–Fri, 8:00 AM – 5:00 PM).\n- Currently tracked clearance records visible to you: **${live.idClearanceRecords.length}**.`,
    );
  }

  if (sections.length === 0 && (q.includes('welfare') || q.includes('guidance') || q.includes('counsel') || q.includes('bully') || q.includes('hazing'))) {
    sections.push(
      `**Student Welfare & Protection Desk (Confidential — RA 10173 & RA 11053):**\n- **Guidance Facilitator:** Chriztine E. Sibag (\`cafosa@wvsu.edu.ph\`)\n- You can file an **anonymous welfare report** or schedule an **in-person / online guidance referral** directly under **Welfare & Guidance**.`,
    );
  }

  // K. Default general help overview with live stats
  if (sections.length === 0) {
    sections.push(
      `Welcome to the **WVSU-CAF OSA Live Help Desk** (${live.settings.currentAcademicYear} • ${live.settings.currentSemester}). Here is a real-time snapshot I can search for you:\n- **Announcements:** ${live.announcements.length} published advisories\n- **Scholarships:** ${SCHOLARSHIP_PROGRAMS.length} open programs${user ? ` (${live.scholarshipApplications.length} application(s) in your view)` : ''}\n- **Campus Resources:** ${live.resources.length} downloadable files (${totalDownloads.toLocaleString()} total downloads)\n- **Dormitory:** ~${availableBeds} beds available\n${user && live.enrollments.length > 0 ? `- **Enrollment Records:** ${live.enrollments.length} record(s) accessible\n` : ''}\nTry asking me for a **student name**, **reference number** (e.g., \`SCH-2026-0142\`), **enrollment count**, **most downloaded resource**, **scholarship deadline**, or **OSA office contact**.`,
    );
  }

  return {
    reply: sections.join('\n\n'),
    engine: 'live-db',
    sourcesQueried: Array.from(sources),
    actions: actions.slice(0, 3),
  };
}
