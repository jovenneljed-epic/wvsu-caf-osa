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

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholeWord(text: string, phrase: string): boolean {
  const trimmed = phrase.trim();
  if (!trimmed) return false;
  return new RegExp(`\\b${escapeRegex(trimmed)}\\b`, 'i').test(text);
}

function hasAnyWord(text: string, words: string[]): boolean {
  return words.some((w) => hasWholeWord(text, w));
}

function extractSearchTerms(message: string): string[] {
  const stopWords = new Set([
    'what', 'where', 'when', 'which', 'who', 'how', 'why', 'is', 'are', 'was', 'were',
    'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'about', 'from',
    'can', 'could', 'would', 'should', 'will', 'please', 'pls', 'tell', 'me', 'my', 'our',
    'we', 'us', 'you', 'your', 'they', 'them', 'their', 'he', 'she', 'it', 'this', 'that',
    'show', 'list', 'find', 'search', 'get', 'check', 'verify', 'lookup', 'look', 'give',
    'status', 'info', 'information', 'details', 'many', 'much', 'do', 'does', 'did',
    'have', 'has', 'had', 'any', 'all', 'there', 'here', 'right', 'now', 'currently',
    'today', 'latest', 'recent', 'upcoming', 'next', 'new', 'help', 'desk', 'support',
    'school', 'campus', 'college', 'university', 'student', 'students', 'named', 'name',
    'called', 'someone', 'person', 'exist', 'exists', 'wvsu', 'caf', 'osa', 'system',
    'database', 'record', 'records', 'enrolled', 'registered', 'need', 'want', 'know',
  ]);
  return message
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));
}

function extractQueriedPersonName(message: string): string | null {
  const lowerMsg = message.trim().toLowerCase();
  // Do NOT treat role/office questions ("who is the head of osa", "who is scholarship coordinator") as a student lookup
  if (
    hasAnyWord(lowerMsg, [
      'head', 'coordinator', 'matron', 'nurse', 'facilitator', 'director', 'dean',
      'adviser', 'advisor', 'in charge', 'in-charge', 'staff', 'personnel', 'officer',
    ])
  ) {
    return null;
  }

  const patterns = [
    /(?:student|faculty|teacher|user|person|someone|account)\s+(?:named|called)\s+([a-z][a-z\s.'-]{1,50}?)(?:\?|$|\bin\b|\bfrom\b|\benrolled\b)/i,
    /(?:search|find|lookup|look up|check)\s+(?:for\s+)?(?:student|faculty|user)\s+([a-z][a-z\s.'-]{1,50}?)(?:\?|$)/i,
    /(?:do we have|is there)\s+(?:a\s+)?(?:student|faculty|user)\s*(?:named|called)?\s*([a-z][a-z\s.'-]{1,50}?)(?:\?|$|\benrolled\b|\bin\b)/i,
    /^is\s+([a-z][a-z\s.'-]{1,40}?)\s+(?:enrolled|registered|a student|in our)/i,
    /^who\s+is\s+([a-z][a-z\s.'-]{2,45}?)(?:\?|$)/i,
  ];

  const ignoredCandidates = new Set([
    'a student', 'any student', 'students', 'student', 'faculty', 'scholarship',
    'scholarships', 'dormitory', 'dorm', 'forms', 'resources', 'events', 'upcoming events',
    'announcements', 'osa', 'wvsu', 'wvsu-caf', 'the', 'this', 'that', 'available',
    'open', 'here', 'there', 'responsible', 'handling',
  ]);

  for (const re of patterns) {
    const m = message.trim().match(re);
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/[?.!,]+$/, '').trim();
      const lower = candidate.toLowerCase();
      if (candidate.length >= 2 && !ignoredCandidates.has(lower) && !lower.startsWith('the ')) {
        return candidate;
      }
    }
  }
  return null;
}

function isGreetingOrThanks(q: string): 'greeting' | 'thanks' | null {
  const cleaned = q.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|greetings|kumusta|musta)(\s+(there|ai|osa|bot|assistant|help desk))?$/i.test(cleaned)) {
    return 'greeting';
  }
  if (/^(thanks|thank you|thx|ty|maraming salamat|salamat)(\s+(so much|a lot|very much))?$/i.test(cleaned)) {
    return 'thanks';
  }
  return null;
}

function formatBackendModeLabel(mode: string): string {
  if (mode === 'mssql') return 'Somee MS SQL Server (Live)';
  if (mode === 'supabase') return 'Supabase Cloud PostgreSQL';
  return 'Local School Database';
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

  // 1. Fetch real-time, strictly role-scoped live data from the active database (Somee MSSQL, Supabase, or Local DB)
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
  const approvedActivities = live.activityProposals.filter((p) => p.status === 'Approved');
  const publishedAnnouncements = live.announcements.filter((a) => a.status === 'Published');

  // Strict whole-word targeted matchers across live database tables (prevents substring false positives!)
  const matchedEnrollments = live.enrollments.filter((e) => {
    if (terms.length === 0) return false;
    const customText = e.customFields ? Object.values(e.customFields).join(' ') : '';
    const hay = `${e.fullName} ${e.studentId} ${e.enrollmentRef} ${e.email} ${e.degreeProgram} ${e.yearLevel} ${e.municipality} ${e.guardianName} ${e.scholarshipTag || ''} ${customText}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  const matchedScholarships = live.scholarshipApplications.filter((s) => {
    if (terms.length === 0) return false;
    const hay = `${s.refNo} ${s.studentId} ${s.applicantName} ${s.scholarshipName} ${s.status}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  // Match resources ONLY on title, category, or format (NOT random words inside descriptions like "events"!)
  const matchedResources = live.resources.filter((r) => {
    if (terms.length === 0) return false;
    const hay = `${r.title} ${r.categoryLabel} ${r.format} ${r.downloadName}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  const matchedPersonnel = live.personnel.filter((p) => {
    if (terms.length === 0) return false;
    const hay = `${p.name} ${p.roleTitle} ${p.badgeLabel}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  const matchedOrgs = live.organizations.filter((o) => {
    if (terms.length === 0) return false;
    const hay = `${o.name} ${o.category} ${o.status}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  const matchedAnnouncements = publishedAnnouncements.filter((a) => {
    if (terms.length === 0) return false;
    const hay = `${a.title} ${a.category} ${a.summary}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  const matchedActivities = live.activityProposals.filter((ap) => {
    if (terms.length === 0) return false;
    const hay = `${ap.refNo} ${ap.title} ${ap.scheduleAndVenue} ${ap.status}`;
    return terms.some((t) => t.length >= 3 && hasWholeWord(hay, t));
  });

  // Score and match Admin-editable School Knowledge Base entries using strict whole-word matching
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
      if (q.includes(titleLower)) score += 14;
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
    .filter((item) => item.score >= 6)
    .sort((a, b) => b.score - a.score);

  const queriedPersonName = extractQueriedPersonName(cleanMsg);

  // 2. If GEMINI_API_KEY is configured, answer using real Gemini AI grounded in the live DB snapshot!
  const apiKey = process.env.GEMINI_API_KEY;
  if (isRealGeminiKey(apiKey)) {
    try {
      const ai = new GoogleGenAI({ apiKey: apiKey! });

      const liveContext = {
        institution: {
          name: 'West Visayas State University — College of Agriculture and Forestry (WVSU-CAF)',
          office: 'Office of Student Affairs (OSA)',
          location: 'Barangay Jayobo, Lambunao, Iloilo (INAS Building)',
          officeHours: 'Monday – Friday, 8:00 AM – 5:00 PM (No Noon Break)',
          email: 'cafosa@wvsu.edu.ph',
          academicYear: live.settings.currentAcademicYear,
          semester: live.settings.currentSemester,
          databaseMode: formatBackendModeLabel(live.backend.mode),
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
          publishedAnnouncements: publishedAnnouncements.slice(0, 8).map((a) => ({
            title: a.title,
            category: a.category,
            date: a.date,
            summary: a.summary,
          })),
          campusEventsAndActivities: live.activityProposals.slice(0, 10).map((ap) => ({
            refNo: ap.refNo,
            title: ap.title,
            scheduleAndVenue: ap.scheduleAndVenue,
            status: ap.status,
            adviserEndorsement: ap.adviserEndorsement,
          })),
          openScholarshipPrograms: SCHOLARSHIP_PROGRAMS.map((p) => ({
            title: p.title,
            deadline: p.deadline,
            eligibility: p.eligibility,
          })),
          dormitoryAvailableBeds: availableBeds,
          dormitoryRooms: live.dormitoryRooms,
          organizations: live.organizations.map((o) => ({
            name: o.name,
            category: o.category,
            status: o.status,
          })),
          personnel: live.personnel.map((p) => ({
            name: p.name,
            roleTitle: p.roleTitle,
            email: p.email,
          })),
          resourcesTotalCount: live.resources.length,
          resourcesTotalDownloads: totalDownloads,
          topResources: topResources.map((r) => ({
            title: r.title,
            category: r.categoryLabel,
            format: r.format,
            downloads: r.downloadCount,
            uploadedBy: r.uploadedBy,
          })),
          schoolKnowledgeBase: live.knowledgeBase.map((k) => ({
            title: k.title,
            category: k.category,
            keywords: k.keywords,
            answer: k.answer,
          })),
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
          })),
          scholarshipApplicationsVisibleToUser: (matchedScholarships.length > 0 ? matchedScholarships : live.scholarshipApplications).slice(0, 12).map((s) => ({
            refNo: s.refNo,
            studentId: s.studentId,
            applicantName: s.applicantName,
            scholarshipName: s.scholarshipName,
            status: s.status,
            remarks: s.remarks,
            dateSubmitted: s.dateSubmitted,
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
- Never invent student records, events, reference numbers, or policies not present in the live data.
- Respect role privacy: only discuss records present in the provided liveContext (which is already strictly filtered for the signed-in user's role).
- Format answers cleanly with short paragraphs or bullet points. Include exact Reference Numbers, Student IDs, dates, venues, download counts, or deadlines when relevant.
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
          sourcesQueried: ['live_database', 'knowledge_base'],
          actions: actions.slice(0, 3),
        };
      }
    } catch (err) {
      console.warn('[OSA AI Assistant] Gemini API fallback to Live DB engine:', err);
    }
  }

  // 3. Real-Time Live Database & Knowledge Base Help Desk Engine (strict intent routing)
  const sections: string[] = [];

  // --- PRIORITY 1: Friendly Greetings & Thanks ---
  const smallTalk = isGreetingOrThanks(q);
  if (smallTalk === 'greeting') {
    sources.add('help_desk');
    const firstName = user ? `, ${user.fullName.split(' ')[0]}` : '';
    sections.push(
      `Hello${firstName}! Welcome to the **WVSU-CAF School AI & OSA Help Desk** (${live.settings.currentAcademicYear} • ${live.settings.currentSemester}).\n\nI can answer questions directly from our live school database — try asking about:\n- **Upcoming events & campus announcements**\n- **Scholarship programs, deadlines, or application status**\n- **Degree programs, admissions, uniform, or campus policies**\n- **Dormitory bed availability, organizations, or ID/clearances**\n- **Downloadable forms & campus resources**`,
    );
    addAction('View Campus Overview', 'home');
  } else if (smallTalk === 'thanks') {
    sources.add('help_desk');
    sections.push(
      `You're welcome! Let me know anytime if you need help with WVSU-CAF announcements, scholarships, enrollment, dormitory housing, campus resources, or OSA services.`,
    );
  }

  // --- PRIORITY 2: Exact Reference Number Lookup (SCH-..., ENR-..., ACT-..., DRM-..., ID-..., PRM-..., REQ-..., ORG-...) ---
  const refMatch = cleanMsg.match(/\b(SCH|ENR|ACT|DRM|ID|PRM|REQ|ORG)-\d{4}-\d+\b/i);
  if (sections.length === 0 && refMatch) {
    const ref = refMatch[0].toUpperCase();
    const sch = live.scholarshipApplications.find((s) => s.refNo.toUpperCase() === ref);
    const enr = live.enrollments.find((e) => e.enrollmentRef.toUpperCase() === ref);
    const prop = live.activityProposals.find((p) => p.refNo.toUpperCase() === ref);
    const dorm = live.dormitoryApplications.find((d) => d.refNo.toUpperCase() === ref);
    const idc = live.idClearanceRecords.find((c) => c.refNo.toUpperCase() === ref);
    const req = live.portalRequests.find((r) => r.refNo.toUpperCase() === ref);

    if (sch) {
      sources.add('scholarship_applications');
      sections.push(
        `**Scholarship Application \`${sch.refNo}\`**\n- **Applicant:** ${sch.applicantName} (${sch.studentId})\n- **Program:** ${sch.scholarshipName}\n- **Status:** **${sch.status}**\n- **Remarks:** ${sch.remarks}\n- **Date Submitted:** ${sch.dateSubmitted}`,
      );
      addAction('Open Scholarship Desk', 'scholarships');
    } else if (enr) {
      sources.add('enrollments');
      sections.push(
        `**Enrollment Record \`${enr.enrollmentRef}\`**\n- **Student:** ${enr.fullName} (\`${enr.studentId}\`)\n- **Program:** ${enr.degreeProgram} — ${enr.yearLevel} (Sec ${enr.section}, ${enr.unitsEnrolled} units)\n- **Status:** **${enr.enrollmentStatus}**\n- **Email:** ${enr.email}`,
      );
      addAction('Open Enrollment & Students', 'enrollment');
    } else if (prop) {
      sources.add('activity_proposals');
      sections.push(
        `**Activity Proposal \`${prop.refNo}\`**\n- **Title:** ${prop.title}\n- **Schedule & Venue:** ${prop.scheduleAndVenue}\n- **Adviser Endorsement:** ${prop.adviserEndorsement}\n- **Status:** **${prop.status}**`,
      );
      addAction('View Student Organizations & Activities', 'organizations');
    } else if (dorm) {
      sources.add('dormitory_applications');
      sections.push(
        `**Dormitory Application \`${dorm.refNo}\`**\n- **Applicant:** ${dorm.applicantName} (${dorm.studentId})\n- **Preferred Hall:** ${dorm.preferredHall} (${dorm.municipality})\n- **Status:** **${dorm.status}** (Submitted ${dorm.dateSubmitted})`,
      );
      addAction('Open Dormitory System', 'dormitory');
    } else if (idc) {
      sources.add('id_clearance_records');
      sections.push(
        `**ID / Clearance Record \`${idc.refNo}\`**\n- **Applicant:** ${idc.applicant}\n- **Service:** ${idc.serviceType}\n- **Status:** **${idc.status}** (Logged ${idc.dateLogged})`,
      );
      addAction('Open ID & Clearances', 'id-clearances');
    } else if (req) {
      sources.add('portal_requests');
      sections.push(
        `**Service Request \`${req.refNo}\`**\n- **Service:** ${req.service}\n- **Status:** **${req.status}** (Submitted ${req.dateSubmitted})`,
      );
      addAction('Open Student Portal', 'student-portal');
    } else {
      sources.add('live_database');
      sections.push(
        `I searched the live database for reference number **\`${ref}\`** under your current access level, and no matching record was found.${!user ? ' If this is your personal record, please sign in via **Portal Sign In** first.' : ''}`,
      );
      if (!user) addAction('Sign In to Portal', 'login');
    }
  }

  // --- PRIORITY 3: Dedicated Student / Person Name Lookup (RA 10173 Privacy Enforced) ---
  if (sections.length === 0 && queriedPersonName) {
    const nameTokens = queriedPersonName
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    const staffMatches = live.personnel.filter((p) => {
      const hay = `${p.name} ${p.roleTitle}`.toLowerCase();
      return nameTokens.length > 0 && nameTokens.every((t) => hay.includes(t));
    });

    if (staffMatches.length > 0 && !hasWholeWord(q, 'student')) {
      sources.add('personnel');
      sections.push(
        `**OSA Personnel Match for "${queriedPersonName}":**\n${staffMatches
          .map((p) => `- **${p.name}** — ${p.roleTitle} (\`${p.email}\`)`)
          .join('\n')}`,
      );
      addAction('View About OSA & Personnel', 'about');
    } else if (!user) {
      sources.add('privacy_policy');
      sections.push(
        `For student privacy protection (**RA 10173 — Data Privacy Act**), I cannot search or disclose student names or enrollment records while in **Public Desk** mode.\n\nPlease **sign in as an OSA Administrator or authorized Enrollment Officer** to search student records like **"${queriedPersonName}"**.`,
      );
      addAction('Sign In to Portal', 'login');
    } else if (!isAdmin && !user.permissions.canManageEnrollment) {
      const selfHay = `${user.fullName} ${user.studentId || ''} ${user.email}`.toLowerCase();
      const isSelf = nameTokens.length > 0 && nameTokens.every((t) => selfHay.includes(t));
      if (isSelf && live.enrollments.length > 0) {
        const mine = live.enrollments[0];
        sources.add('enrollments');
        sections.push(
          `**Your Official Enrollment Record (${mine.enrollmentRef}):**\n- **Name:** ${mine.fullName} (\`${mine.studentId}\`)\n- **Program:** ${mine.degreeProgram} — ${mine.yearLevel}\n- **Status:** **${mine.enrollmentStatus}**`,
        );
        addAction('View My Enrollment Record', 'enrollment');
      } else {
        sources.add('privacy_policy');
        sections.push(
          `Your current account (**${user.role.toUpperCase()}**) does not have permission to search other students' records under **RA 10173**. Only OSA Administrators and authorized Enrollment Officers can search the campus student masterlist.`,
        );
      }
    } else {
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

  // --- PRIORITY 4: Upcoming Events, Campus Activities, Announcements & Deadlines ---
  const wantsEvents = hasAnyWord(q, [
    'event', 'events', 'activity', 'activities', 'calendar', 'schedule', 'scheduled',
    'seminar', 'summit', 'assembly', 'fair', 'celebration', 'happening', 'upcoming',
  ]);
  const wantsAnnouncements = hasAnyWord(q, [
    'announcement', 'announcements', 'advisory', 'advisories', 'memo', 'memorandum',
    'news', 'updates', 'deadline', 'deadlines', 'notice', 'notices',
  ]);
  const wantsTemplateExplicitly = hasAnyWord(q, [
    'template', 'templates', 'form', 'forms', 'download', 'downloads', 'file', 'files', 'xlsx', 'docx', 'pdf',
  ]);

  if (sections.length === 0 && (wantsEvents || wantsAnnouncements) && !wantsTemplateExplicitly) {
    if (wantsEvents) {
      sources.add('activity_proposals');
      sources.add('announcements');

      const eventList = matchedActivities.length > 0
        ? matchedActivities
        : approvedActivities.length > 0
          ? approvedActivities
          : live.activityProposals;

      if (eventList.length > 0) {
        const eventLines = eventList.slice(0, 6).map(
          (ap) =>
            `- **${ap.title}** (\`${ap.refNo}\`) — ${ap.scheduleAndVenue} • Status: **${ap.status}**`,
        );
        sections.push(
          `**Upcoming & Scheduled Campus Events / Activities (${eventList.length}):**\n${eventLines.join('\n')}`,
        );
      } else {
        sections.push(
          `There are currently **no scheduled student activities** posted in the live database.`,
        );
      }

      if (publishedAnnouncements.length > 0) {
        const annLines = publishedAnnouncements.slice(0, 3).map(
          (a) => `- **${a.title}** (${a.category} • ${a.date}) — ${a.summary}`,
        );
        sections.push(`**Related Official OSA Advisories & Deadlines:**\n${annLines.join('\n')}`);
      }

      addAction('View Student Activities', 'organizations');
      addAction('View Official Advisories', 'home', 'announcements');
    } else {
      sources.add('announcements');
      const list = (matchedAnnouncements.length > 0 ? matchedAnnouncements : publishedAnnouncements).slice(0, 5);
      if (list.length > 0) {
        const rows = list.map((a) => `- **${a.title}** (${a.category} • ${a.date}): ${a.summary}`);
        sections.push(
          `**Latest Official OSA Announcements (${publishedAnnouncements.length} published):**\n${rows.join('\n')}`,
        );
      } else {
        sections.push('There are currently no published announcements in the live database.');
      }
      addAction('View Official Advisories', 'home', 'announcements');
    }
  }

  // --- PRIORITY 5: High-Confidence School Knowledge Base Match (Courses/Programs, Vision/Mission, Uniform, Grading, Directions, Admin Custom FAQs) ---
  const topKb = scoredKnowledge[0];
  const isLiveOperationalCountOrStatus =
    hasAnyWord(q, [
      'how many', 'count', 'total', 'pending', 'most downloaded', 'top downloaded',
      'available beds', 'dormitory beds', 'my enrollment', 'my scholarship',
      'masterlist', 'endorsement', 'proposals', 'suspended', 'audit',
    ]) ||
    q.includes('my status') ||
    q.includes('my application');

  if (sections.length === 0 && topKb && !isLiveOperationalCountOrStatus) {
    sources.add('knowledge_base');
    const primary = topKb.kb;
    sections.push(`**${primary.title}** *(${primary.category})*\n${primary.answer}`);
    if (scoredKnowledge.length > 1 && scoredKnowledge[1].score >= 8) {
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

  // --- PRIORITY 6: Enrollment & Student Masterlist ---
  if (
    sections.length === 0 &&
    (hasAnyWord(q, ['enroll', 'enrollment', 'enrolled', 'masterlist', 'units', 'cor']) ||
      q.includes('how many student') ||
      q.includes('student list') ||
      q.includes('list of students'))
  ) {
    sources.add('enrollments');
    if (!user) {
      sections.push(
        `To view your **Enrollment Record** or check student credentials, please sign in via **Portal Sign In** using your Student ID (e.g., \`2024-0142-CAF\`) or WVSU email.\n\nIf you are asking about **freshman or transferee admission requirements**, ask me *"What are the enrollment requirements?"*`,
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
      addAction('View My Enrollment Record', 'enrollment');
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
      addAction('Open Enrollment & Students', 'enrollment');
    }
  }

  // --- PRIORITY 7: Scholarships & Financial Aid ---
  if (
    sections.length === 0 &&
    hasAnyWord(q, ['scholarship', 'scholarships', 'scholar', 'tes', 'tdp', 'ched', 'grant', 'grants', 'stipend', 'tulong', 'dunong', 'financial'])
  ) {
    sources.add('scholarship_applications');
    addAction('Open Scholarship Desk', 'scholarships');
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
        `**Available WVSU-CAF Scholarship Programs (${SCHOLARSHIP_PROGRAMS.length}):**\n${progs.join('\n')}\n\nSubmit your application and upload PDF/JPG supporting documents online under **Scholarships**.`,
      );
    }
  }

  // --- PRIORITY 8: Campus Resources & Downloadable Files ---
  if (
    sections.length === 0 &&
    (hasAnyWord(q, [
      'download', 'downloads', 'downloaded', 'resource', 'resources', 'form', 'forms',
      'template', 'templates', 'file', 'files', 'handbook', 'syllabus', 'checklist',
      'packet', 'pdf', 'docx', 'xlsx', 'document', 'documents',
    ]) ||
      q.includes('most popular'))
  ) {
    sources.add('resources');
    addAction('Open Campus Resources Hub', 'downloads');
    const list = matchedResources.length > 0 ? matchedResources.slice(0, 5) : topResources.slice(0, 5);
    const rows = list.map(
      (r) =>
        `- **${r.title}** (${r.format} • ${r.size}) — **${r.downloadCount} downloads** *(by ${r.uploadedBy || 'OSA'})*`,
    );
    sections.push(
      `**Campus Resources Hub (${live.resources.length} files • ${totalDownloads.toLocaleString()} total downloads):**\n${rows.join('\n')}`,
    );
  }

  // --- PRIORITY 9: Dormitory & Campus Housing ---
  if (
    sections.length === 0 &&
    hasAnyWord(q, ['dorm', 'dormitory', 'bed', 'beds', 'room', 'rooms', 'housing', 'matron', 'hall'])
  ) {
    sources.add('dormitory_rooms');
    addAction('Open Dormitory System', 'dormitory');
    const roomLines = live.dormitoryRooms.map(
      (r) => `- **${r.room}** (${r.hall}): ${r.occupied}/${r.capacity} occupied`,
    );
    sections.push(
      `**Live Campus Dormitory Status:**\n- **Estimated Available Slots:** **${availableBeds} beds** across Hall A & Hall B\n- **Dormitory In-Charge:** Carlo Laru-an (Dorm Matron) & Jhon Sthephen L. Larroza\n- **Monitored Rooms:**\n${roomLines.join('\n')}`,
    );
  }

  // --- PRIORITY 10: Student Organizations & Activity Proposals ---
  if (
    sections.length === 0 &&
    (hasAnyWord(q, ['organization', 'organizations', 'org', 'orgs', 'club', 'clubs', 'accreditation', 'proposal', 'proposals', 'endorse', 'endorsement']) ||
      matchedOrgs.length > 0)
  ) {
    sources.add('organizations');
    sources.add('activity_proposals');
    addAction(isFaculty ? 'Open Faculty Portal' : 'Open Organizations', isFaculty ? 'faculty-portal' : 'organizations');
    const propLines = (pendingProposals.length > 0 ? pendingProposals : live.activityProposals)
      .slice(0, 4)
      .map((p) => `- **\`${p.refNo}\`** — ${p.title} (${p.scheduleAndVenue}) → **${p.status}** (${p.adviserEndorsement})`);
    const orgLines = (matchedOrgs.length > 0 ? matchedOrgs : live.organizations).map(
      (o) => `- **${o.name}** (${o.category}) — ${o.status}`,
    );
    sections.push(
      `**Recognized Student Organizations (${live.organizations.length}):**\n${orgLines.join('\n')}\n\n**Activity Proposals (${pendingProposals.length} pending endorsement):**\n${propLines.join('\n')}`,
    );
  }

  // --- PRIORITY 11: Student ID, Clearances, Good Moral & Off-Campus Permits ---
  if (
    sections.length === 0 &&
    (hasAnyWord(q, ['clearance', 'clearances', 'permit', 'permits', 'moral', 'id']) ||
      q.includes('good moral') ||
      q.includes('lost id') ||
      q.includes('student id') ||
      q.includes('off-campus'))
  ) {
    sources.add('id_clearance_records');
    addAction('Open ID & Clearances', 'id-clearances');
    sections.push(
      `**Student ID, Clearances & Off-Campus Permits Help Desk:**\n- Submit New/Lost Student ID requests, Good Moral Clearance requests, or Off-Campus Research Permits online under **ID & Clearances**.\n- Bring your printed Certificate of Registration (COR) and tracking reference to **OSA Window 1** (Mon–Fri, 8:00 AM – 5:00 PM).\n- Currently tracked clearance records visible to you: **${live.idClearanceRecords.length}**.`,
    );
  }

  // --- PRIORITY 12: Student Welfare, Guidance, Bullying & Anti-Hazing ---
  if (
    sections.length === 0 &&
    hasAnyWord(q, ['welfare', 'guidance', 'counsel', 'counseling', 'bully', 'bullying', 'hazing', 'harassment', 'mental', 'abuse', 'complaint'])
  ) {
    sources.add('personnel');
    addAction('Open Welfare & Guidance', 'welfare');
    sections.push(
      `**Student Welfare & Protection Desk (Confidential — RA 10173 & RA 11053):**\n- **Guidance Facilitator:** Chriztine E. Sibag (\`cafosa@wvsu.edu.ph\`)\n- You can file an **anonymous welfare/incident report** or schedule an **in-person or online guidance counseling referral** directly under **Welfare & Guidance**.`,
    );
  }

  // --- PRIORITY 13: Login, Password, Self-Registration & Admin Account Stats ---
  if (
    sections.length === 0 &&
    hasAnyWord(q, ['login', 'signin', 'password', 'forgot', 'reset', 'register', 'registration', 'signup', 'account', 'accounts', 'user', 'users', 'pending', 'suspended', 'audit', 'faculty'])
  ) {
    if (isAdmin && hasAnyWord(q, ['account', 'accounts', 'user', 'users', 'faculty', 'pending', 'suspended', 'audit', 'database', 'settings'])) {
      sources.add('profiles');
      sources.add('system_settings');
      const stuCount = allUsers.filter((u) => u.role === 'student').length;
      const facCount = allUsers.filter((u) => u.role === 'faculty').length;
      const admCount = allUsers.filter((u) => u.role === 'admin').length;
      const pendCount = allUsers.filter((u) => u.status === 'pending').length;
      const suspCount = allUsers.filter((u) => u.status === 'suspended').length;
      sections.push(
        `**Live Portal Accounts Summary (${allUsers.length} total):**\n- **Students:** ${stuCount} | **Faculty:** ${facCount} | **Admins:** ${admCount}\n- **Pending Approval:** ${pendCount} | **Suspended:** ${suspCount}\n- **Self-Registration:** ${live.settings.allowSelfRegistration ? 'Enabled' : 'Disabled (Admin-Controlled)'}\n- **Database Mode:** ${formatBackendModeLabel(live.backend.mode)}`,
      );
      addAction('Open Admin Accounts & Settings', 'admin-dashboard');
    } else {
      sources.add('system_settings');
      sections.push(
        `**WVSU-CAF Portal Account & Sign-In Help:**\n- Sign in using your **Student ID** (e.g., \`2024-0142-CAF\`), **Employee ID**, or **institutional email** (\`@wvsu.edu.ph\`).\n- **Self-Registration Status:** ${live.settings.allowSelfRegistration ? 'Currently **Enabled** on the Portal Sign-In page.' : 'Currently **Admin-Controlled** — student accounts are auto-generated during enrollment or provisioned by the OSA Administrator.'}\n- **Forgot Password?** Contact the OSA Administrator (\`cafosa@wvsu.edu.ph\`) or visit **OSA Window 1** for a secure password reset.`,
      );
      addAction('Open Portal Sign In', 'login');
    }
  }

  // --- PRIORITY 14: Academic Year, Semester, or Live Database / System Status ---
  if (
    sections.length === 0 &&
    (hasAnyWord(q, ['semester', 'term', 'database', 'somee', 'sql', 'server']) ||
      q.includes('academic year') ||
      q.includes('school year'))
  ) {
    sources.add('system_settings');
    sections.push(
      `**WVSU-CAF Portal Term & Live System Status:**\n- **Current Academic Term:** **${live.settings.currentAcademicYear} • ${live.settings.currentSemester}**\n- **Active Database:** **${formatBackendModeLabel(live.backend.mode)}**${live.backend.mssqlDatabase ? ` (\`${live.backend.mssqlDatabase}\`)` : ''}\n- **System Status:** ${live.settings.maintenanceMode ? 'Maintenance Mode Active' : 'Online & Operational'}`,
    );
  }

  // --- PRIORITY 15: OSA Personnel, Staff Directory, Office Hours, Location & Contact ---
  if (
    sections.length === 0 &&
    (hasAnyWord(q, ['staff', 'head', 'coordinator', 'personnel', 'directory', 'contact', 'email', 'phone', 'hour', 'hours', 'open', 'location', 'address', 'office', 'inas', 'lambunao', 'matron', 'nurse', 'facilitator']) ||
      matchedPersonnel.length > 0)
  ) {
    sources.add('personnel');
    addAction('View About OSA & Personnel', 'about');
    addAction('Contact OSA', 'contact');
    const people = (matchedPersonnel.length > 0 ? matchedPersonnel : live.personnel).map(
      (p) => `- **${p.name}** — ${p.roleTitle} (\`${p.email}\`)`,
    );
    sections.push(
      `**WVSU-CAF Office of Student Affairs Directory:**\n${people.join('\n')}\n\n**Office Hours & Location:** Monday – Friday, 8:00 AM – 5:00 PM (No Noon Break) • WVSU-CAF INAS Building, Barangay Jayobo, Lambunao, Iloilo • \`cafosa@wvsu.edu.ph\``,
    );
  }

  // --- PRIORITY 16: Direct Title Match Fallback (only when user typed a specific announcement/activity/resource title) ---
  if (sections.length === 0 && matchedAnnouncements.length > 0) {
    sources.add('announcements');
    const rows = matchedAnnouncements.slice(0, 4).map((a) => `- **${a.title}** (${a.category} • ${a.date}): ${a.summary}`);
    sections.push(`**Matching Official OSA Announcements:**\n${rows.join('\n')}`);
    addAction('View Official Advisories', 'home', 'announcements');
  }

  if (sections.length === 0 && matchedActivities.length > 0) {
    sources.add('activity_proposals');
    const rows = matchedActivities.slice(0, 4).map((ap) => `- **${ap.title}** (\`${ap.refNo}\`) — ${ap.scheduleAndVenue} • **${ap.status}**`);
    sections.push(`**Matching Campus Activities & Events:**\n${rows.join('\n')}`);
    addAction('Open Organizations & Activities', 'organizations');
  }

  if (sections.length === 0 && matchedResources.length > 0) {
    sources.add('resources');
    const rows = matchedResources.slice(0, 4).map(
      (r) => `- **${r.title}** (${r.format} • ${r.size}) — **${r.downloadCount} downloads**`,
    );
    sections.push(`**Matching Campus Resources:**\n${rows.join('\n')}`);
    addAction('Open Campus Resources Hub', 'downloads');
  }

  // --- FINAL HONEST FALLBACK (never return an unrelated random record!) ---
  if (sections.length === 0) {
    sources.add('help_desk');
    sections.push(
      `I didn't find a specific record or knowledge article matching **"${cleanMsg}"** in the live WVSU-CAF database.\n\nHere are things I can look up accurately right now (${live.settings.currentAcademicYear} • ${live.settings.currentSemester}):\n- **Upcoming events & advisories** (*"upcoming events"*, *"latest announcements"*)\n- **Scholarships & deadlines** (*"available scholarships"*, *"check SCH-2026-0142"*)\n- **Campus policies & programs** (*"what courses are offered?"*, *"uniform policy"*)\n- **Student services** (*"available dormitory beds"*, *"how to get a student ID or good moral clearance"*)\n- **Downloadable files** (*"most downloaded forms"*, *"scholarship checklist"*)\n- **OSA directory & contact** (*"who is the OSA head?"*, *"office hours"*)${isAdmin ? '\n- **Admin tools:** You can also add custom Q&A topics anytime under **Teach AI — Knowledge Base**.' : ''}`,
    );
    addAction('Browse Student Services', 'services');
  }

  return {
    reply: sections.join('\n\n'),
    engine: 'live-db',
    sourcesQueried: Array.from(sources),
    actions: actions.slice(0, 3),
  };
}
