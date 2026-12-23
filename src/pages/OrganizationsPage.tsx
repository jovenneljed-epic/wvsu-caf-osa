import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import type {
  OrganizationCategory,
  OrganizationStatus,
  StudentOrganization,
} from '../types/osa';

type OrgTab = 'directory' | 'accreditation' | 'proposals';
type OrgFilter = 'all' | OrganizationCategory;

const ORG_CATEGORIES: OrganizationCategory[] = [
  'Academic',
  'Governance',
  'Environmental',
  'Socio-Cultural',
  'Sports & Recreation',
];

const ORG_STATUSES: OrganizationStatus[] = ['Accredited', 'Renewal Review', 'Suspended'];

export function OrganizationsPage() {
  const {
    navigateTo,
    organizations,
    activityProposals,
    settings,
    hasPermission,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    submitOrgAccreditation,
    submitActivityProposal,
  } = useOsa();

  const canManageOrgs = hasPermission('canManageOrganizations');

  const [activeTab, setActiveTab] = useState<OrgTab>('directory');
  const [catFilter, setCatFilter] = useState<OrgFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // CRUD Modal state (Add / Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<StudentOrganization | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<OrganizationCategory>('Academic');
  const [formStatus, setFormStatus] = useState<OrganizationStatus>('Accredited');
  const [formDescription, setFormDescription] = useState('');
  const [formFooterNote, setFormFooterNote] = useState('');
  const [savingOrg, setSavingOrg] = useState(false);

  // Delete confirmation modal
  const [deletingTarget, setDeletingTarget] = useState<StudentOrganization | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Accreditation form
  const [orgName, setOrgName] = useState('');
  const [appType, setAppType] = useState('Annual Accreditation Renewal');
  const [accFiles, setAccFiles] = useState<string[]>([]);
  const [accConfirm, setAccConfirm] = useState<string | null>(null);

  // Proposal form
  const [propTitle, setPropTitle] = useState('');
  const [propVenue, setPropVenue] = useState('');
  const [propSummary, setPropSummary] = useState('');
  const [propConfirm, setPropConfirm] = useState<string | null>(null);

  const visibleOrgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return organizations.filter((o) => {
      if (catFilter !== 'all' && o.category !== catFilter) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.footerNote.toLowerCase().includes(q)
      );
    });
  }, [organizations, catFilter, searchQuery]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  };

  const openAddModal = () => {
    setEditingOrg(null);
    setFormName('');
    setFormCategory('Academic');
    setFormStatus('Accredited');
    setFormDescription('');
    setFormFooterNote(`Adviser: Assigned Faculty Adviser • ${settings.currentAcademicYear}`);
    setModalOpen(true);
  };

  const openEditModal = (org: StudentOrganization) => {
    setEditingOrg(org);
    setFormName(org.name);
    setFormCategory(org.category);
    setFormStatus(org.status);
    setFormDescription(org.description);
    setFormFooterNote(org.footerNote);
    setModalOpen(true);
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      if (editingOrg) {
        const updated = await updateOrganization(editingOrg.id, {
          name: formName.trim(),
          category: formCategory,
          status: formStatus,
          description: formDescription.trim(),
          footerNote: formFooterNote.trim(),
        });
        showToast('success', `Updated organization "${updated.name}" successfully.`);
      } else {
        const created = await createOrganization({
          name: formName.trim(),
          category: formCategory,
          status: formStatus,
          description: formDescription.trim(),
          footerNote: formFooterNote.trim(),
        });
        showToast('success', `Added "${created.name}" to the Recognized Student Organizations directory.`);
      }
      setModalOpen(false);
      setEditingOrg(null);
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to save organization.');
    } finally {
      setSavingOrg(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeletingBusy(true);
    try {
      await deleteOrganization(deletingTarget.id);
      showToast('success', `Deleted organization "${deletingTarget.name}".`);
      setDeletingTarget(null);
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to delete organization.');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleAccreditationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = await submitOrgAccreditation(orgName.trim(), appType);
    setAccConfirm(`Accreditation packet submitted for ${orgName.trim()}. Reference Number: ${refNo}.`);
    setOrgName('');
    setAccFiles([]);
  };

  const handleProposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = await submitActivityProposal(propTitle.trim(), propVenue.trim());
    setPropConfirm(`Activity proposal submitted for adviser endorsement. Reference Number: ${refNo}.`);
    setPropTitle('');
    setPropVenue('');
    setPropSummary('');
  };

  return (
    <div>
      {/* Page Header Banner */}
      <section className="bg-primary text-on-primary border-b border-primary-container">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs text-golden-yellow font-body text-label-md">
            <button type="button" onClick={() => navigateTo('home')} className="hover:underline cursor-pointer">
              Home
            </button>
            <span aria-hidden="true">/</span>
            <button type="button" onClick={() => navigateTo('services')} className="hover:underline cursor-pointer">
              Student Services
            </button>
            <span aria-hidden="true">/</span>
            <span>Organizations</span>
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
            <div className="max-w-3xl flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
                Student Organization Management System
              </h1>
              <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
                Directory of recognized campus organizations, online accreditation and renewal applications, activity proposal submissions, and accomplishment reporting.
              </p>
            </div>
            <div className="bg-primary-container border border-outline-variant rounded-md px-gutter-md py-gutter-sm flex items-center gap-gutter-sm self-start lg:self-auto">
              <Users className="w-5 h-5 text-golden-yellow shrink-0" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="font-body text-label-md text-golden-yellow">Student Services Coordinator</span>
                <span className="font-body text-body-md text-on-primary">
                  Jhon Sthephen L. Larroza • cafosa@wvsu.edu.ph
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Tabs */}
      <section className="bg-surface-container-low border-b border-outline-variant">
        <div
          className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
          role="tablist"
          aria-label="Organization modules"
        >
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {[
              { id: 'directory', icon: 'groups', label: `Recognized Directory (${organizations.length})` },
              { id: 'accreditation', icon: 'verified', label: 'Accreditation & Renewal' },
              { id: 'proposals', icon: 'event_note', label: 'Activity Proposals & Reports' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id as OrgTab)}
                  className={`inline-flex items-center gap-gutter-xs h-10 px-gutter-md rounded font-body text-label-lg cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {canManageOrgs && activeTab === 'directory' && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E8B93C]" />
              <span>Add Organization</span>
            </button>
          )}
        </div>
      </section>

      {/* TAB 1: Recognized Organizations Directory (Full CRUD) */}
      {activeTab === 'directory' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-6">
            {/* Feedback Banner */}
            {feedback && (
              <div
                className={`rounded-md border px-4 py-3 text-[13px] font-medium flex items-center justify-between gap-3 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Header + Filter & Search Toolbar */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                    Recognized Student Organizations
                  </h2>
                  <p className="font-body text-body-lg text-on-surface-variant">
                    Active academic, socio-cultural, environmental, sports, and student governance organizations for {settings.currentAcademicYear}.
                  </p>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search organization or adviser..."
                    className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0B2E21] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {(['all', ...ORG_CATEGORIES] as const).map((cat) => {
                    const active = catFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCatFilter(cat)}
                        className={`px-gutter-md py-gutter-xs rounded-full font-body text-label-md cursor-pointer ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary'
                        }`}
                      >
                        {cat === 'all' ? 'All' : cat}
                      </button>
                    );
                  })}
                </div>

                <span className="font-mono text-[12px] text-slate-500">
                  Showing {visibleOrgs.length} of {organizations.length} organization(s)
                </span>
              </div>
            </div>

            {visibleOrgs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center flex flex-col items-center gap-3">
                <Users className="w-8 h-8 text-slate-300" />
                <p className="text-[14px] font-medium text-slate-700">
                  No student organizations match your current filter.
                </p>
                {canManageOrgs && (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#E8B93C]" />
                    <span>Add First Organization</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                {visibleOrgs.map((org) => (
                  <article
                    key={org.id}
                    className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md hover:border-[#0B2E21]/30 transition-colors"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span
                          className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md ${
                            org.category === 'Governance'
                              ? 'bg-golden-tint text-on-secondary-container'
                              : 'bg-surface-variant text-primary'
                          }`}
                        >
                          {org.category}
                        </span>
                        <span
                          className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md ${
                            org.status === 'Accredited'
                              ? 'bg-success-container text-on-success-container'
                              : org.status === 'Suspended'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {org.status}
                        </span>
                      </div>
                      <h3 className="font-body text-title-lg text-primary">{org.name}</h3>
                      <p className="font-body text-body-md text-on-surface-variant">{org.description}</p>
                    </div>

                    <footer className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-2.5">
                      <span className="font-body text-body-md text-on-surface-variant">
                        {org.footerNote}
                      </span>

                      {canManageOrgs && (
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(org)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#0B2E21] text-[12px] font-semibold text-slate-700 hover:text-[#0B2E21] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTarget(org)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-[12px] font-semibold text-rose-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: Accreditation & Renewal Application */}
      {activeTab === 'accreditation' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Organization Accreditation &amp; Renewal
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Submit officer rosters, Constitution &amp; Bylaws, Annual Action Plans, and Accomplishment Reports for OSA evaluation.
                </p>
              </div>

              <form onSubmit={handleAccreditationSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Organization Name</span>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., CAF Forestry & Watershed Guild"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Application Type</span>
                  <select
                    value={appType}
                    onChange={(e) => setAppType(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none"
                  >
                    <option value="Annual Accreditation Renewal">Annual Accreditation Renewal</option>
                    <option value="New Student Organization Accreditation">
                      New Student Organization Accreditation
                    </option>
                  </select>
                </label>

                <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">
                    Accreditation Packet (Constitution, Officer Roster, Action Plan — PDF/DOCX)
                  </span>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => {
                      const files = e.target.files ? Array.from(e.target.files).map((f) => f.name) : [];
                      setAccFiles(files);
                    }}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                  {accFiles.length > 0 && (
                    <span className="font-body text-body-md text-on-surface-variant">
                      Selected: {accFiles.join(', ')}
                    </span>
                  )}
                </label>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-lg rounded font-body text-label-lg cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>Submit Accreditation Application</span>
                  </button>
                </div>
              </form>

              {accConfirm && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md font-body text-body-md">
                  {accConfirm}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Activity Proposals & Accomplishment Monitoring */}
      {activeTab === 'proposals' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Submit Activity Proposal
              </h2>
              <form onSubmit={handleProposalSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Activity Title</span>
                  <input
                    type="text"
                    required
                    value={propTitle}
                    onChange={(e) => setPropTitle(e.target.value)}
                    placeholder="e.g., Campus Seed Exchange & Agro-Workshop"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Proposed Schedule &amp; Venue</span>
                  <input
                    type="text"
                    required
                    value={propVenue}
                    onChange={(e) => setPropVenue(e.target.value)}
                    placeholder="e.g., Feb 18, 2027 • CAF Multipurpose Hall"
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </label>
                <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Objectives, Participants &amp; Budget Summary</span>
                  <textarea
                    rows={3}
                    required
                    value={propSummary}
                    onChange={(e) => setPropSummary(e.target.value)}
                    placeholder="Outline activity objectives, target participants, and budget breakdown..."
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </label>
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-lg rounded font-body text-label-lg cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>Submit for Adviser &amp; OSA Review</span>
                  </button>
                </div>
              </form>
              {propConfirm && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md font-body text-body-md">
                  {propConfirm}
                </div>
              )}
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Ref No.</th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Proposed Activity
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Adviser Endorsement
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      OSA Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {activityProposals.map((item) => (
                    <tr key={item.id}>
                      <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-primary tabular-nums">
                        {item.refNo}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface">
                        <div>{item.title}</div>
                        <div className="text-on-surface-variant text-label-md">{item.scheduleAndVenue}</div>
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-success">
                        {item.adviserEndorsement}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <span
                          className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md ${
                            item.status === 'Approved'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-surface-variant text-primary'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ADD / EDIT ORGANIZATION MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="org-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 bg-[#0B2E21] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#E8B93C]" />
                <h3 id="org-modal-title" className="text-[15px] font-bold">
                  {editingOrg ? 'Edit Student Organization' : 'Add New Student Organization'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrg} className="p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="org-name" className="text-[12.5px] font-semibold text-slate-800">
                  Organization Name *
                </label>
                <input
                  id="org-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., WVSU-CAF Young Farmers Association"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="org-category" className="text-[12.5px] font-semibold text-slate-800">
                    Category *
                  </label>
                  <select
                    id="org-category"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as OrganizationCategory)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                  >
                    {ORG_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="org-status" className="text-[12.5px] font-semibold text-slate-800">
                    Accreditation Status *
                  </label>
                  <select
                    id="org-status"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as OrganizationStatus)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                  >
                    {ORG_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="org-desc" className="text-[12.5px] font-semibold text-slate-800">
                  Description &amp; Mandate *
                </label>
                <textarea
                  id="org-desc"
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Describe the organization's mission, target students, and core campus programs..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="org-footer" className="text-[12.5px] font-semibold text-slate-800">
                  Faculty Adviser / Status Note
                </label>
                <input
                  id="org-footer"
                  type="text"
                  value={formFooterNote}
                  onChange={(e) => setFormFooterNote(e.target.value)}
                  placeholder="e.g., Adviser: Prof. Juan Dela Cruz • AY 2026–2027 Renewal Verified"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOrg}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold cursor-pointer"
                >
                  {savingOrg && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingOrg ? 'Save Changes' : 'Add Organization'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="org-delete-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-rose-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                <h3 id="org-delete-title" className="text-[15px] font-bold">
                  Delete Student Organization
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeletingTarget(null)}
                className="p-1 rounded text-white/75 hover:text-white cursor-pointer"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-4">
              <p className="text-[13.5px] text-slate-700 leading-relaxed">
                Are you sure you want to permanently remove{' '}
                <strong className="text-slate-900">{deletingTarget.name}</strong> from the Recognized Student Organizations directory? This action is logged and cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingTarget(null)}
                  className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingBusy}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-[13px] font-semibold cursor-pointer"
                >
                  {deletingBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Delete Permanently</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
