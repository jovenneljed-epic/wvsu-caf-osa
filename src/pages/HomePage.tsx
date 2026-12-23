import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  HeartHandshake,
  IdCard,
  LogIn,
  Mail,
  MapPin,
  Megaphone,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import {
  ASSETS,
  buildOfficialFormTemplate,
  SCHOLARSHIP_PROGRAMS,
  triggerTextDownload,
} from '../data/initialData';
import type { PageId } from '../types/osa';

interface ServiceShortcut {
  title: string;
  desc: string;
  page: PageId;
  tag: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SERVICE_SHORTCUTS: ServiceShortcut[] = [
  {
    title: 'Scholarship Management',
    desc: 'CHED TES, TDP, and Academic Excellence grants — apply online and monitor compliance.',
    page: 'scholarships',
    tag: '4 Programs',
    icon: Award,
  },
  {
    title: 'Student Organizations',
    desc: 'Recognized campus roster, annual accreditation renewal, and activity proposals.',
    page: 'organizations',
    tag: 'Accreditation',
    icon: Users,
  },
  {
    title: 'Campus Dormitory',
    desc: 'Residence hall guidelines, housing slot applications, and bed occupancy monitor.',
    page: 'dormitory',
    tag: 'Hall A & B',
    icon: Building2,
  },
  {
    title: 'Student ID & Clearances',
    desc: 'New/lost Student ID issuance, Good Moral certificates, and off-campus permits.',
    page: 'id-clearances',
    tag: 'Window 1',
    icon: IdCard,
  },
  {
    title: 'Welfare & Guidance Center',
    desc: 'Confidential counseling referrals, RA 11053 Anti-Hazing, and safe reporting.',
    page: 'welfare',
    tag: 'Confidential',
    icon: HeartHandshake,
  },
  {
    title: 'Official Forms & Handbook',
    desc: 'Download verified PDF/DOCX OSA checklists, endorsement templates, and policies.',
    page: 'downloads',
    tag: 'Repository',
    icon: FileText,
  },
];

const CAMPUS_CALENDAR = [
  { month: 'JAN', day: '15', title: 'CHED TES & Institutional Renewal Deadline', location: 'Scholarship Desk / Portal' },
  { month: 'JAN', day: '20', title: 'CHED TDP Semestral Filing Cutoff', location: 'OSA Window 2' },
  { month: 'JAN', day: '24', title: 'Student Org Accreditation Orientation', location: 'CAF Multi-Purpose Hall' },
  { month: 'FEB', day: '03', title: 'Anti-Hazing (RA 11053) Campus Seminar', location: 'CAF Auditorium' },
];

export function HomePage() {
  const { navigateTo, announcements, organizations, dormitoryRooms, settings, currentUser } = useOsa();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'Scholarship' | 'Dormitory' | 'Organizations'>('all');
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const publishedAnnouncements = useMemo(
    () => announcements.filter((item) => item.status === 'Published'),
    [announcements],
  );

  const visibleAnnouncements = useMemo(
    () =>
      publishedAnnouncements.filter((item) =>
        selectedCategory === 'all' ? true : item.category === selectedCategory,
      ),
    [publishedAnnouncements, selectedCategory],
  );

  const accreditedOrgCount = useMemo(
    () => organizations.filter((o) => o.status === 'Accredited').length,
    [organizations],
  );

  const availableBeds = useMemo(() => {
    const cap = dormitoryRooms.reduce((sum, r) => sum + r.capacity, 0);
    const occ = dormitoryRooms.reduce((sum, r) => sum + r.occupied, 0);
    return Math.max(0, cap - occ) + 8;
  }, [dormitoryRooms]);

  const handleAttachmentDownload = (label: string) => {
    const filename = label.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') + '.txt';
    triggerTextDownload(filename, buildOfficialFormTemplate(label));
    setDownloadToast(`Downloaded "${label}" successfully.`);
    setTimeout(() => setDownloadToast(null), 3500);
  };

  const openMyPortal = () => {
    if (!currentUser) {
      navigateTo('login');
    } else if (currentUser.role === 'admin') {
      navigateTo('admin-dashboard');
    } else if (currentUser.role === 'faculty') {
      navigateTo('faculty-portal');
    } else {
      navigateTo('student-portal');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 flex flex-col gap-6">
      {/* Editorial Split Institutional Masthead */}
      <section className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Crisp Institutional Masthead */}
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11.5px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Official Student Affairs Portal</span>
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[11px] font-medium">
                {settings.currentAcademicYear} • {settings.currentSemester}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={ASSETS.officialSealHiRes}
                srcSet={ASSETS.officialSealSrcSet}
                alt="WVSU-CAF Official Seal"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-contain bg-white p-0.5 ring-2 ring-[#0B2E21]/15 shadow-sm shrink-0"
              />
              <h1 className="font-display text-[26px] sm:text-[32px] leading-[1.15] font-bold text-slate-900 tracking-tight">
                Office of Student Affairs Information System
              </h1>
            </div>

            <p className="text-[14px] leading-relaxed text-slate-600 max-w-xl">
              West Visayas State University — College of Agriculture and Forestry (Lambunao, Iloilo).
              Manage scholarships, student organization accreditations, campus dormitory slots, clearances, and welfare support in one institutional workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {currentUser ? (
              <button
                type="button"
                onClick={openMyPortal}
                className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2.5 rounded-md transition-colors cursor-pointer"
              >
                <GraduationCap className="w-4 h-4 text-[#E8B93C]" />
                <span>
                  Open My{' '}
                  {currentUser.role === 'admin'
                    ? 'Admin Console'
                    : currentUser.role === 'faculty'
                      ? 'Faculty Portal'
                      : 'Student Portal'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('login-student')}
                  className="inline-flex items-center gap-2 bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold px-4 py-2.5 rounded-md transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 text-[#E8B93C]" />
                  <span>Student Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('login-faculty')}
                  className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-[#0B2E21] border border-[#0B2E21]/30 hover:border-[#0B2E21] text-[13px] font-semibold px-3.5 py-2.5 rounded-md transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Faculty &amp; Staff</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('login-admin')}
                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-[13px] font-semibold px-3.5 py-2.5 rounded-md transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#0B2E21]" />
                  <span>Admin Login</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => navigateTo('services')}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-slate-300 text-[13px] font-semibold px-4 py-2.5 rounded-md transition-colors cursor-pointer"
            >
              <span>Browse Services</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('downloads')}
              className="inline-flex items-center gap-1.5 text-[#0B2E21] hover:underline text-[13px] font-semibold px-2 py-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Official Forms</span>
            </button>
          </div>
        </div>

        {/* Right: Framed Authentic Campus Photograph */}
        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#0B2E21]">
          <img
            src={ASSETS.heroCampusBanner}
            alt="WVSU-CAF INAS Building — West Visayas State University College of Agriculture and Forestry, Lambunao, Iloilo"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B2E21]/80 via-[#0B2E21]/10 to-transparent" />
          <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#E8B93C]">
                Barangay Jayobo, Lambunao, Iloilo
              </div>
              <div className="text-[13.5px] font-semibold leading-snug">
                WVSU-CAF INAS Building
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-white/15 backdrop-blur-xs text-[11px] font-medium">
              <Clock className="w-3 h-3 text-[#E8B93C]" />
              <span>8AM–5PM</span>
            </span>
          </div>
        </div>
      </section>

      {/* 4 Live Institutional KPI Tiles */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => navigateTo('scholarships')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-4 shadow-xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Scholarship Programs</span>
            <Award className="w-4 h-4 text-[#0B2E21]" />
          </div>
          <div className="mt-2 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
            {SCHOLARSHIP_PROGRAMS.length}
          </div>
          <div className="mt-0.5 text-[11.5px] text-emerald-700 font-medium">CHED TES, TDP &amp; Merit Open</div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('organizations')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-4 shadow-xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Recognized Orgs</span>
            <Users className="w-4 h-4 text-[#0B2E21]" />
          </div>
          <div className="mt-2 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
            {accreditedOrgCount} / {organizations.length}
          </div>
          <div className="mt-0.5 text-[11.5px] text-slate-500">Accredited for current AY</div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('dormitory')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-4 shadow-xs transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Dormitory Slots</span>
            <Building2 className="w-4 h-4 text-[#0B2E21]" />
          </div>
          <div className="mt-2 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
            {availableBeds}
          </div>
          <div className="mt-0.5 text-[11.5px] text-slate-500">Beds open across Hall A &amp; B</div>
        </button>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Official Advisories</span>
            <Megaphone className="w-4 h-4 text-[#9A6B06]" />
          </div>
          <div className="mt-2 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
            {publishedAnnouncements.length}
          </div>
          <div className="mt-0.5 text-[11.5px] text-slate-500">Active campus memoranda</div>
        </div>
      </section>

      {/* Main 12-Col Bento Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Service Modules + Official Advisories */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Student Services Quick Directory */}
          <section className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">OSA Online Service Modules</h2>
                <p className="text-[12px] text-slate-500">Select a unit to submit applications, permits, or view guidelines.</p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('services')}
                className="text-[12px] font-semibold text-[#0B2E21] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-slate-200">
              {SERVICE_SHORTCUTS.map((svc) => {
                const Icon = svc.icon;
                return (
                  <button
                    key={svc.title}
                    type="button"
                    onClick={() => navigateTo(svc.page)}
                    className="group bg-white hover:bg-slate-50 p-4 text-left flex items-start gap-3.5 transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-md bg-[#E8F2EC] text-[#0B2E21] group-hover:bg-[#0B2E21] group-hover:text-[#E8B93C] flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <h3 className="text-[13.5px] font-semibold text-slate-900 group-hover:text-[#0B2E21]">
                          {svc.title}
                        </h3>
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                          {svc.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-slate-500 leading-snug line-clamp-2">
                        {svc.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Official Announcements & Memoranda Bulletin */}
          <section
            id="announcements"
            className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-slate-900">Official Advisories &amp; Memoranda</h2>
                <p className="text-[12px] text-slate-500">Verified updates published by the Office of Student Affairs.</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {(['all', 'Scholarship', 'Organizations', 'Dormitory'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#0B2E21] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {cat === 'all' ? 'All' : cat}
                  </button>
                ))}
              </div>
            </div>

            {downloadToast && (
              <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-[12.5px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{downloadToast}</span>
              </div>
            )}

            <div className="divide-y divide-slate-200">
              {visibleAnnouncements.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-slate-500">
                  No published advisories under this category.
                </div>
              ) : (
                visibleAnnouncements.map((item) => (
                  <article key={item.id} className="p-5 hover:bg-slate-50/60 transition-colors flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                          {item.category}
                        </span>
                        <span className="font-mono text-[11.5px] text-slate-500">{item.date}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAttachmentDownload(item.attachmentLabel)}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0B2E21] hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{item.attachmentLabel}</span>
                      </button>
                    </div>
                    <h3 className="text-[14.5px] font-bold text-slate-900">{item.title}</h3>
                    <p className="text-[13px] text-slate-600 leading-relaxed">{item.summary}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Campus Calendar, Activity Spotlight, & Office Info */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Upcoming Deadlines & Activities */}
          <section
            id="activities"
            className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#0B2E21]" />
                <span>Upcoming Deadlines &amp; Events</span>
              </h2>
            </div>

            <div className="divide-y divide-slate-100">
              {CAMPUS_CALENDAR.map((ev) => (
                <div key={ev.title} className="p-3.5 flex items-start gap-3">
                  <div className="w-11 shrink-0 rounded-md border border-slate-200 bg-slate-50 text-center py-1">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#0B2E21]">
                      {ev.month}
                    </div>
                    <div className="font-mono text-[15px] font-bold text-slate-900 leading-tight">
                      {ev.day}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-slate-900 leading-snug">{ev.title}</div>
                    <div className="text-[11.5px] text-slate-500 mt-0.5">{ev.location}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Campus Community Spotlight (Real Local Photo) */}
          <section className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
            <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
              <img
                src={ASSETS.activityForestryPlanting}
                alt="WVSU-CAF students participating in campus reforestation and agricultural extension"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9A6B06]">
                Student Engagement Highlight
              </span>
              <h3 className="text-[14px] font-bold text-slate-900">
                Forestry &amp; Agro-Ecology Campus Stewardship
              </h3>
              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                Recognized WVSU-CAF student organizations coordinate community tree-planting and agricultural extension activities with Faculty Adviser endorsement.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('organizations')}
                className="self-start text-[12px] font-semibold text-[#0B2E21] hover:underline inline-flex items-center gap-1 pt-1 cursor-pointer"
              >
                <span>Submit Activity Proposal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* OSA Office Desk Summary */}
          <section className="bg-white border border-slate-200 rounded-lg shadow-xs p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <h2 className="text-[14px] font-bold text-slate-900">OSA Office Desk</h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Open Mon–Fri
              </span>
            </div>
            <ul className="flex flex-col gap-2.5 text-[12.5px] text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#0B2E21] shrink-0 mt-0.5" />
                <span>WVSU-CAF Campus, Barangay Jayobo, Lambunao, Iloilo</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#0B2E21] shrink-0 mt-0.5" />
                <span>Monday – Friday, 8:00 AM – 5:00 PM (No Noon Break)</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-[#0B2E21] shrink-0 mt-0.5" />
                <a href="mailto:cafosa@wvsu.edu.ph" className="text-[#0B2E21] font-medium hover:underline">
                  cafosa@wvsu.edu.ph
                </a>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="w-full py-2 rounded-md border border-slate-200 hover:border-[#0B2E21] text-slate-800 hover:text-[#0B2E21] text-[12.5px] font-semibold transition-colors cursor-pointer"
            >
              Send Direct Inquiry
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
