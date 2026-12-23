import React, { useState } from 'react';
import { useOsa } from '../context/OsaContext';

type OrgTab = 'directory' | 'accreditation' | 'proposals';
type OrgFilter = 'all' | 'Academic' | 'Governance' | 'Environmental';

export function OrganizationsPage() {
  const {
    navigateTo,
    organizations,
    activityProposals,
    submitOrgAccreditation,
    submitActivityProposal,
  } = useOsa();

  const [activeTab, setActiveTab] = useState<OrgTab>('directory');
  const [catFilter, setCatFilter] = useState<OrgFilter>('all');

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

  const visibleOrgs = organizations.filter((o) => (catFilter === 'all' ? true : o.category === catFilter));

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
              <span className="material-symbols-outlined text-golden-yellow text-title-lg" aria-hidden="true">
                groups
              </span>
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
          className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-wrap items-center gap-gutter-sm"
          role="tablist"
          aria-label="Organization modules"
        >
          {[
            { id: 'directory', icon: 'groups', label: 'Recognized Directory' },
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
      </section>

      {/* TAB 1: Recognized Organizations Directory */}
      {activeTab === 'directory' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Recognized Student Organizations
                </h2>
                <p className="font-body text-body-lg text-on-surface-variant">
                  Active academic, socio-cultural, environmental, and student governance organizations for AY 2026–2027.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {(['all', 'Academic', 'Governance', 'Environmental'] as const).map((cat) => {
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {visibleOrgs.map((org) => (
                <article
                  key={org.id}
                  className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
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
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {org.status}
                      </span>
                    </div>
                    <h3 className="font-body text-title-lg text-primary">{org.name}</h3>
                    <p className="font-body text-body-md text-on-surface-variant">{org.description}</p>
                  </div>
                  <footer className="pt-gutter-sm border-t border-outline-variant font-body text-body-md text-on-surface-variant">
                    <span>{org.footerNote}</span>
                  </footer>
                </article>
              ))}
            </div>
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
    </div>
  );
}
