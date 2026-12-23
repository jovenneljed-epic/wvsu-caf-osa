import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Bot,
  Building2,
  ChevronRight,
  ClipboardList,
  Download,
  FileCheck2,
  GraduationCap,
  Headphones,
  HeartHandshake,
  Home,
  IdCard,
  Info,
  LayoutGrid,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  Phone,
  Power,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { ASSETS } from '../data/initialData';
import type { PageId } from '../types/osa';
import { OsaAssistantWidget } from './OsaAssistantWidget';

interface SidebarItem {
  label: string;
  page: PageId;
  anchor?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  page: PageId;
  anchor?: string;
}

const PAGE_TITLES: Record<PageId, string> = {
  home: 'Campus Overview',
  about: 'About OSA & Directory',
  services: 'Student Services Hub',
  enrollment: 'Enrollment & Student Masterlist',
  scholarships: 'Scholarship Management',
  organizations: 'Student Organizations',
  dormitory: 'Dormitory Management',
  'id-clearances': 'Student ID & Clearances',
  welfare: 'Welfare & Guidance Center',
  downloads: 'Campus Resources Hub',
  chatbot: 'School AI Chatbot',
  contact: 'Contact OSA',
  login: 'Portal Authentication',
  'login-student': 'Student Login',
  'login-faculty': 'Faculty & Staff Login',
  'login-admin': 'OSA Administrator Login',
  'student-portal': 'Student Portal',
  'faculty-portal': 'Faculty & Adviser Portal',
  'admin-dashboard': 'Administrator Console',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    currentPage,
    pendingAnchor,
    navigateTo,
    announcements,
    scholarshipPrograms,
    organizations,
    personnel,
    notifications,
    enrollments,
    resources,
    currentUser,
    hasPermission,
    canAccessAdminConsole,
    settings,
    backend,
    logout,
    updateSystemSettings,
  } = useOsa();

  const [commandOpen, setCommandOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [restoringOnline, setRestoringOnline] = useState(false);

  const publishedAnnCount = useMemo(
    () => announcements.filter((a) => a.status === 'Published').length,
    [announcements],
  );
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNav = (page: PageId, anchor?: string) => {
    navigateTo(page, anchor);
    setMobileOpen(false);
    setCommandOpen(false);
    setSearchQuery('');
  };

  const portalNav: SidebarItem[] = [
    { label: 'Overview', page: 'home', icon: Home },
    { label: 'Announcements', page: 'home', anchor: 'announcements', icon: Megaphone, badge: publishedAnnCount },
    { label: 'About OSA', page: 'about', icon: Info },
    { label: 'Campus Resources', page: 'downloads', icon: Download },
    { label: 'School AI Chatbot', page: 'chatbot', icon: Bot, badge: 'AI' },
    { label: 'Contact OSA', page: 'contact', icon: Phone },
  ];

  const servicesNav: SidebarItem[] = [
    { label: 'All Services', page: 'services', icon: LayoutGrid },
    {
      label: hasPermission('canManageEnrollment') ? 'Enrollment & Students' : 'My Enrollment Record',
      page: 'enrollment',
      icon: ClipboardList,
      badge: hasPermission('canManageEnrollment') && enrollments.length > 0 ? enrollments.length : undefined,
    },
    { label: 'Scholarships', page: 'scholarships', icon: Award },
    { label: 'Organizations', page: 'organizations', icon: Users },
    { label: 'Dormitory', page: 'dormitory', icon: Building2 },
    { label: 'ID & Clearances', page: 'id-clearances', icon: IdCard },
    { label: 'Welfare & Guidance', page: 'welfare', icon: HeartHandshake },
  ];

  const workspaceNav: SidebarItem[] = useMemo(() => {
    if (!currentUser) {
      return [
        { label: 'Student Login', page: 'login-student', icon: GraduationCap },
        { label: 'Faculty & Staff Login', page: 'login-faculty', icon: UserCheck },
        { label: 'Administrator Login', page: 'login-admin', icon: ShieldCheck },
      ];
    }
    const items: SidebarItem[] = [];
    if (currentUser.role === 'student') {
      items.push({
        label: 'Student Portal',
        page: 'student-portal',
        icon: GraduationCap,
        badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
      });
    }
    if (currentUser.role === 'faculty' || currentUser.role === 'admin') {
      items.push({
        label: 'Faculty & Adviser Portal',
        page: 'faculty-portal',
        icon: UserCheck,
      });
    }
    if (canAccessAdminConsole) {
      items.push({
        label: currentUser.role === 'admin' ? 'Admin & Account Settings' : 'OSA Coordinator Console',
        page: 'admin-dashboard',
        icon: currentUser.role === 'admin' ? Settings : ShieldCheck,
      });
    }
    return items;
  }, [currentUser, canAccessAdminConsole, unreadNotifCount]);

  const searchResults = useMemo<SearchResultItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const pool: SearchResultItem[] = [
      { id: 'pg-home', title: 'Campus Overview', subtitle: 'Services, announcements, calendar & office information', category: 'Portal', page: 'home' },
      { id: 'pg-about', title: 'About OSA & Personnel Directory', subtitle: 'Vision, Mission, Core Values & Organizational Chart', category: 'Portal', page: 'about' },
      { id: 'pg-services', title: 'Student Services Hub', subtitle: 'Scholarships, Welfare, Dormitory, IDs & Clearances', category: 'Services', page: 'services' },
      { id: 'pg-enr', title: 'Enrollment & Student Information System', subtitle: 'Student masterlist, complete monitoring & auto-generated login accounts', category: 'Enrollment', page: 'enrollment' },
      { id: 'pg-sch', title: 'Scholarship Management System', subtitle: 'Browse programs, submit applications & track status', category: 'System', page: 'scholarships' },
      { id: 'pg-org', title: 'Student Organizations', subtitle: 'Recognized directory, accreditation & activity proposals', category: 'System', page: 'organizations' },
      { id: 'pg-dorm', title: 'Dormitory Management', subtitle: 'Housing guidelines, applications & room occupancy', category: 'System', page: 'dormitory' },
      { id: 'pg-id', title: 'Student ID & Clearances', subtitle: 'New/Lost ID, Off-Campus Permits & status monitor', category: 'System', page: 'id-clearances' },
      { id: 'pg-welfare', title: 'Welfare & Guidance Center', subtitle: 'Anti-Hazing, Welfare Reports & Guidance Referrals', category: 'Support', page: 'welfare' },
      { id: 'pg-downloads', title: 'Campus Resources Hub', subtitle: 'Official forms, syllabi, checklists & live download tracking', category: 'Forms', page: 'downloads' },
      { id: 'pg-chatbot', title: 'WVSU-CAF School AI Chatbot', subtitle: '24/7 campus AI Q&A, live database search & Knowledge Base Manager', category: 'AI Chatbot', page: 'chatbot' },
      { id: 'pg-contact', title: 'Contact OSA', subtitle: 'Office hours, Lambunao campus address & inquiry form', category: 'Portal', page: 'contact' },
      ...(currentUser
        ? [
            ...(currentUser.role === 'student'
              ? [{ id: 'pg-stu', title: 'My Student Portal', subtitle: 'Profile, notifications & service request history', category: 'Account', page: 'student-portal' as PageId }]
              : []),
            ...(currentUser.role === 'faculty' || currentUser.role === 'admin'
              ? [{ id: 'pg-fac', title: 'Faculty & Adviser Portal', subtitle: 'Activity proposal endorsements & referrals', category: 'Account', page: 'faculty-portal' as PageId }]
              : []),
            ...(canAccessAdminConsole
              ? [{ id: 'pg-adm', title: 'Administrator Console & Settings', subtitle: 'User accounts, CSV import, announcements, reports & logs', category: 'Admin', page: 'admin-dashboard' as PageId }]
              : []),
          ]
        : [
            { id: 'pg-login-stu', title: 'Student Login', subtitle: 'Sign in with Student ID or WVSU email', category: 'Login', page: 'login-student' as PageId },
            { id: 'pg-login-fac', title: 'Faculty & Staff Login', subtitle: 'Sign in with Employee ID or staff email', category: 'Login', page: 'login-faculty' as PageId },
            { id: 'pg-login-adm', title: 'OSA Administrator Login', subtitle: 'Restricted administrative console sign-in', category: 'Login', page: 'login-admin' as PageId },
          ]),
      ...announcements.map((a) => ({
        id: a.id,
        title: a.title,
        subtitle: a.summary,
        category: a.category,
        page: 'home' as PageId,
        anchor: 'announcements',
      })),
      ...scholarshipPrograms.map((s) => ({
        id: s.id,
        title: s.title,
        subtitle: `${s.deadline} — ${s.eligibility}`,
        category: 'Scholarship',
        page: 'scholarships' as PageId,
      })),
      ...organizations.map((o) => ({
        id: o.id,
        title: o.name,
        subtitle: o.description,
        category: o.category,
        page: 'organizations' as PageId,
      })),
      ...resources.map((d) => ({
        id: d.id,
        title: d.title,
        subtitle: `${d.format} • ${d.downloadCount || 0} downloads • Updated ${d.updated}`,
        category: d.categoryLabel,
        page: 'downloads' as PageId,
      })),
      ...personnel.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.roleTitle} — ${p.email}`,
        category: 'Personnel',
        page: 'about' as PageId,
      })),
    ];

    if (!q) return pool.slice(0, 7);
    return pool
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [searchQuery, announcements, organizations, personnel, resources, currentUser, canAccessAdminConsole]);

  const isItemActive = (item: SidebarItem) => {
    if (item.anchor) {
      return currentPage === item.page && pendingAnchor === item.anchor;
    }
    if (item.page === 'home') {
      return currentPage === 'home' && !pendingAnchor;
    }
    return currentPage === item.page;
  };

  const userInitials = useMemo(() => {
    if (!currentUser) return 'GU';
    return currentUser.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }, [currentUser]);

  const renderSidebarGroup = (title: string, items: SidebarItem[]) => (
    <div className="flex flex-col gap-0.5">
      <div className="px-3 pb-1.5 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#84A999]">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item);
        return (
          <button
            key={`${title}-${item.page}-${item.label}`}
            type="button"
            onClick={() => handleNav(item.page, item.anchor)}
            className={`group relative w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
              active
                ? 'bg-[#164231] text-white'
                : 'text-[#C6DDD3] hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            {active && (
              <span
                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#E8B93C]"
                aria-hidden="true"
              />
            )}
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-[#E8B93C]' : 'text-[#84A999] group-hover:text-[#D1E7DD]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10.5px] font-mono font-semibold tabular-nums ${
                  active
                    ? 'bg-[#E8B93C] text-[#1C1400]'
                    : 'bg-white/10 text-[#D1E7DD]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B2E21] text-white select-none">
      {/* Institutional Crest Header */}
      <div className="py-3 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
        >
          <img
            src={ASSETS.officialSeal}
            srcSet={ASSETS.officialSealSrcSet}
            alt="WVSU-CAF Official Seal"
            className="w-12 h-12 rounded-full object-contain bg-white p-0.5 shrink-0 ring-2 ring-[#E8B93C]/70 shadow-sm"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-display text-[15px] font-bold tracking-tight text-white leading-tight truncate">
              WVSU-CAF OSA
            </span>
            <span className="text-[11px] text-[#9CC0B0] tracking-wide truncate">
              Student Affairs System
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1 rounded text-[#9CC0B0] hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto px-2.5 py-3 flex flex-col gap-3">
        {renderSidebarGroup('Campus Portal', portalNav)}
        {renderSidebarGroup('Student Services', servicesNav)}
        {renderSidebarGroup('Account & Workspace', workspaceNav)}
      </nav>

      {/* Sidebar Account Footer */}
      <div className="p-3 border-t border-white/10 bg-[#08241A] shrink-0">
        {currentUser ? (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                handleNav(
                  currentUser.role === 'admin'
                    ? 'admin-dashboard'
                    : currentUser.role === 'faculty'
                    ? 'faculty-portal'
                    : 'student-portal',
                )
              }
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-md bg-[#164231] border border-[#E8B93C]/40 text-[#E8B93C] text-[12px] font-bold flex items-center justify-center shrink-0">
                {userInitials}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[12.5px] font-semibold text-white truncate">
                  {currentUser.fullName}
                </span>
                <span className="text-[10.5px] text-[#9CC0B0] uppercase tracking-wider truncate">
                  {currentUser.role} • {currentUser.studentId || currentUser.employeeId || 'Active'}
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-md text-[#9CC0B0] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('login-student')}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#E8B93C] hover:bg-[#F2C752] text-[#1C1400] font-semibold text-[12.5px] py-2 px-3 rounded-md transition-colors cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Student Login</span>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleNav('login-faculty')}
                className="inline-flex items-center justify-center gap-1 bg-white/10 hover:bg-white/15 text-[#D1E7DD] font-semibold text-[11px] py-1.5 px-2 rounded transition-colors cursor-pointer"
              >
                <UserCheck className="w-3 h-3 text-[#E8B93C]" />
                <span>Faculty</span>
              </button>
              <button
                type="button"
                onClick={() => handleNav('login-admin')}
                className="inline-flex items-center justify-center gap-1 bg-white/10 hover:bg-white/15 text-[#D1E7DD] font-semibold text-[11px] py-1.5 px-2 rounded transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3 text-[#E8B93C]" />
                <span>Admin</span>
              </button>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[10.5px] text-[#84A999]">
              <FileCheck2 className="w-3 h-3" />
              <span>RA 10173 Data Privacy Compliant</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F8] text-[#0F172A] font-body">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 border-r border-[#143E2D] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Application Shell */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Admin-Only Live Banner when System Maintenance / Shutdown Mode is Active */}
        {settings.maintenanceMode && currentUser?.role === 'admin' && (
          <div className="bg-rose-900 text-white border-b border-rose-950 px-4 py-2 text-[12.5px] font-medium flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Power className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>SYSTEM MAINTENANCE / SHUTDOWN ACTIVE:</strong> Students, faculty, and visitors currently see the maintenance page. Only OSA Administrators can access the portal.
              </span>
            </div>
            <button
              type="button"
              disabled={restoringOnline}
              onClick={async () => {
                setRestoringOnline(true);
                try {
                  await updateSystemSettings({ maintenanceMode: false });
                } finally {
                  setRestoringOnline(false);
                }
              }}
              className="shrink-0 inline-flex items-center gap-1.5 bg-white text-rose-900 hover:bg-rose-50 disabled:opacity-60 px-3 py-1 rounded text-[12px] font-semibold cursor-pointer"
            >
              <span>{restoringOnline ? 'Restoring…' : 'Restore System Online'}</span>
            </button>
          </div>
        )}

        {/* Optional Admin-Configured Portal Notice Strip */}
        {settings.portalNotice && (
          <div className="bg-[#FFFBEB] text-[#92400E] border-b border-[#FDE68A] px-4 py-1.5 text-[12.5px] font-medium flex items-center justify-center gap-2">
            <Megaphone className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
            <span>{settings.portalNotice}</span>
          </div>
        )}

        {/* Top Utility Command Bar (Laravel / Modern PHP Style) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              <button
                type="button"
                onClick={() => handleNav('home')}
                className="text-slate-500 hover:text-[#0B2E21] font-medium hidden sm:inline cursor-pointer"
              >
                WVSU-CAF OSA
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
              <span className="font-semibold text-slate-900 truncate">
                {PAGE_TITLES[currentPage] || 'Portal'}
              </span>
            </nav>
          </div>

          {/* Right: Command Search + Academic Term + Auth Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-slate-500 text-[12.5px] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden md:inline">Quick search...</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-500">
                Ctrl K
              </kbd>
            </button>

            {/* AI Help Desk Trigger */}
            <button
              type="button"
              onClick={() => setAssistantOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[#0B2E21]/25 bg-[#E8F2EC] hover:bg-[#DCECE2] text-[#0B2E21] text-[12px] font-semibold transition-colors cursor-pointer"
              title="Open OSA AI Help Desk"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Help Desk AI</span>
            </button>

            {/* Term Pill */}
            <div className="hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-slate-50 border border-slate-200 text-[11.5px] font-medium text-slate-600">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backend.mode === 'mssql' || backend.mode === 'supabase' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                title={
                  backend.mode === 'mssql'
                    ? `Connected to Somee SQL Server (${backend.mssqlDatabase || 'Live'})`
                    : backend.mode === 'supabase'
                      ? 'Connected to Supabase Cloud'
                      : 'Running in Local Dev Mode'
                }
              />
              <span>
                {settings.currentAcademicYear} • {settings.currentSemester}
              </span>
            </div>

            {/* Notifications shortcut for signed-in students */}
            {currentUser && currentUser.role === 'student' && (
              <button
                type="button"
                onClick={() => handleNav('student-portal')}
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
            )}

            {/* Auth Quick Actions — Separated Student, Faculty & Staff, and Admin Login */}
            {!currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleNav('login-student')}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-[#E8B93C]" />
                  <span>Student</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('login-faculty')}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-200 bg-white hover:border-[#0B2E21] text-slate-700 hover:text-[#0B2E21] text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Faculty &amp; Staff</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('login-admin')}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-200 bg-slate-50 hover:border-slate-400 text-slate-700 text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0B2E21]" />
                  <span>Admin</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {canAccessAdminConsole && currentPage !== 'admin-dashboard' && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin-dashboard')}
                    className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[#0B2E21]/20 bg-[#E8F2EC] text-[#0B2E21] hover:bg-[#DCECE2] text-[12px] font-semibold transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>{currentUser.role === 'admin' ? 'Admin' : 'Console'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    handleNav(
                      currentUser.role === 'admin'
                        ? 'admin-dashboard'
                        : currentUser.role === 'faculty'
                        ? 'faculty-portal'
                        : 'student-portal',
                    )
                  }
                  className="inline-flex items-center gap-2 h-8 pl-1.5 pr-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[12.5px] font-medium text-slate-800 cursor-pointer"
                >
                  <span className="w-5 h-5 rounded bg-[#0B2E21] text-[#E8B93C] text-[10px] font-bold flex items-center justify-center">
                    {userInitials}
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {currentUser.fullName.split(' ')[0]}
                  </span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main View Area */}
        <main className="flex-1">{children}</main>

        {/* Clean Compact Institutional Footer */}
        <footer className="mt-auto border-t border-slate-200 bg-white px-4 lg:px-6 py-4">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-[12px] text-slate-500">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-semibold text-slate-700">
                WVSU-CAF (Lambunao, Iloilo)
              </span>
              <span>Mon–Fri, 8:00 AM – 5:00 PM</span>
              <a href="mailto:cafosa@wvsu.edu.ph" className="text-[#0B2E21] hover:underline font-medium">
                cafosa@wvsu.edu.ph
              </a>
            </div>
            <div className="text-[11.5px] text-slate-400 whitespace-nowrap">
              © 2026 Office of Student Affairs • RA 10173 Compliant
            </div>
          </div>
        </footer>
      </div>

      {/* Modern Command Palette Search Modal (Ctrl+K) */}
      {commandOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-4"
          onClick={() => setCommandOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick Command Search"
        >
          <div
            className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to module, scholarship, form, organization, or personnel..."
                className="flex-1 bg-transparent border-0 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 focus:shadow-none!"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-mono text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {searchResults.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-slate-500">
                  No results matching &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => handleNav(res.page, res.anchor)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-slate-900 truncate">{res.title}</div>
                      <div className="text-[12px] text-slate-500 truncate">{res.subtitle}</div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                      {res.category}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Real-Time Database AI Help Desk Widget */}
      <OsaAssistantWidget open={assistantOpen} onToggle={setAssistantOpen} />
    </div>
  );
}
