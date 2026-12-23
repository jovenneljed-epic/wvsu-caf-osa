import React, { useEffect, useState } from 'react';
import { useOsa } from '../context/OsaContext';
import { buildOfficialFormTemplate, triggerTextDownload } from '../data/initialData';

type WelfareTab = 'report' | 'guidance';

export function WelfarePage() {
  const { navigateTo, pendingAnchor, clearPendingAnchor, submitPortalRequest, logAuditEvent } = useOsa();

  const [activeTab, setActiveTab] = useState<WelfareTab>('report');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Tab 1: Confidential Welfare Report
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [reportCategory, setReportCategory] = useState('Anti-Bullying / Harassment Concern');
  const [incidentDetails, setIncidentDetails] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportConsent, setReportConsent] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  // Tab 2: Guidance Referral
  const [studentName, setStudentName] = useState('');
  const [studentProgram, setStudentProgram] = useState('');
  const [consultationMode, setConsultationMode] = useState('In-Person at Guidance Office');
  const [referralReason, setReferralReason] = useState('');
  const [guidanceFeedback, setGuidanceFeedback] = useState<string | null>(null);

  const scrollToForms = () => {
    const el = document.getElementById('welfare-forms');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (pendingAnchor === 'guidance') {
      setActiveTab('guidance');
      setTimeout(scrollToForms, 80);
      clearPendingAnchor();
    } else if (pendingAnchor === 'report' || pendingAnchor === 'welfare-forms') {
      setActiveTab('report');
      setTimeout(scrollToForms, 80);
      clearPendingAnchor();
    }
  }, [pendingAnchor, clearPendingAnchor]);

  const handleDownloadDocument = (filename: string, docTitle: string) => {
    triggerTextDownload(filename, buildOfficialFormTemplate(docTitle));
    setDownloadNotice(`Downloading ${docTitle} from WVSU-CAF OSA repository.`);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = `WLF-2026-${Math.floor(100 + Math.random() * 899)}`;
    const label = isAnonymous ? 'Confidential Anonymous Report' : reporterName.trim() || 'Student Report';
    await submitPortalRequest('Student Welfare Report', `${refNo} — ${reportCategory} (${label})`);
    await logAuditEvent(`Logged confidential welfare case ${refNo} (${reportCategory})`, 'Guidance Intake', 'Guidance Facilitator');
    setReportFeedback(
      `Confidential welfare report logged under Reference ${refNo}. Guidance Facilitator Chriztine E. Sibag will initiate private review under RA 10173 safeguards.`,
    );
    setReporterName('');
    setReporterContact('');
    setIncidentDetails('');
    setReportDescription('');
    setReportConsent(false);
  };

  const handleGuidanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refNo = `GDC-2026-${Math.floor(100 + Math.random() * 899)}`;
    await submitPortalRequest('Guidance Referral', `${refNo} — ${consultationMode} (${studentName.trim()})`);
    await logAuditEvent(`Scheduled guidance referral ${refNo} (${consultationMode})`, 'Guidance Intake', 'Guidance Facilitator');
    setGuidanceFeedback(
      `Guidance consultation request submitted under Reference ${refNo} (${consultationMode}). You will receive confirmation via your WVSU email or Student Portal.`,
    );
    setStudentName('');
    setStudentProgram('');
    setReferralReason('');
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
            <span>Student Welfare &amp; Protection</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg">
            <div className="max-w-3xl flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
                Student Welfare &amp; Protection Center
              </h1>
              <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
                Confidential guidance services, Anti-Hazing (RA 11053) and Anti-Bullying advocacy, grievance mediation, and safe campus reporting.
              </p>
            </div>

            <div className="bg-primary-container border border-outline-variant rounded-md p-gutter-md flex items-center gap-gutter-md shrink-0">
              <div className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  health_and_safety
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-body text-label-md text-golden-yellow">Guidance Facilitator</span>
                <span className="font-body text-body-md text-on-primary">Chriztine E. Sibag • cafosa@wvsu.edu.ph</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Confidentiality & Immediate Assistance Banner */}
      <section className="py-gutter-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-md">
          <div className="bg-warning-container text-on-warning-container border border-secondary rounded-md p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
            <div className="flex items-start gap-gutter-md max-w-3xl">
              <span className="material-symbols-outlined text-headline-md shrink-0 mt-0.5" aria-hidden="true">
                shield_lock
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-title-lg">Confidentiality &amp; Immediate Assistance</h2>
                <p className="font-body text-body-md">
                  All welfare disclosures, safety reports, and counseling referrals are handled strictly in confidence by authorized OSA Guidance personnel under RA 10173 (Data Privacy Act of 2012).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('report');
                scrollToForms();
              }}
              className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                lock
              </span>
              <span>Submit Confidential Report</span>
            </button>
          </div>

          {downloadNotice && (
            <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                  download_done
                </span>
                <span className="font-body text-body-md">{downloadNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setDownloadNotice(null)}
                className="font-body text-label-md underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Policies & Advocacy Grid */}
      <section className="pb-section-sm bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-secondary uppercase tracking-wider">
              Campus Safeguards &amp; Policies
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              Student Rights, Protections &amp; Institutional Manuals
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            {/* Card 1 */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="w-10 h-10 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      menu_book
                    </span>
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-variant text-primary font-body text-label-sm">
                    Official Policy
                  </span>
                </div>
                <h3 className="font-headline text-title-lg text-primary">
                  WVSU Student Handbook &amp; Code of Conduct
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Comprehensive reference on student rights, academic integrity, campus behavioral standards, disciplinary due process, and campus residency rules.
                </p>
              </div>
              <div className="pt-gutter-sm border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadDocument('WVSU_Student_Handbook_and_Code_of_Conduct.txt', 'WVSU Student Handbook (PDF)')
                  }
                  className="inline-flex items-center gap-gutter-xs text-primary hover:underline font-body text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    download
                  </span>
                  <span>Download Student Handbook (PDF)</span>
                </button>
              </div>
            </article>

            {/* Card 2 */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="w-10 h-10 rounded bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      gpp_maybe
                    </span>
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container font-body text-label-sm">
                    Zero Tolerance
                  </span>
                </div>
                <h3 className="font-headline text-title-lg text-primary">Anti-Hazing Act (RA 11053) Compliance</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Strict enforcement prohibiting any physical or psychological initiation rites across all campus organizations, fraternities, and student groups.
                </p>
              </div>
              <div className="pt-gutter-sm border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('report');
                    setReportCategory('Anti-Hazing / Safety Violation');
                    scrollToForms();
                  }}
                  className="inline-flex items-center gap-gutter-xs text-primary hover:underline font-body text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    report
                  </span>
                  <span>Report Safety Concern</span>
                </button>
              </div>
            </article>

            {/* Card 3 */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="w-10 h-10 rounded bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      diversity_3
                    </span>
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container font-body text-label-sm">
                    Safe Campus
                  </span>
                </div>
                <h3 className="font-headline text-title-lg text-primary">Anti-Bullying &amp; Safe Spaces Advocacy</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Ensuring a respectful, inclusive learning community free from harassment, cyberbullying, discrimination, and gender-based misconduct (RA 11313).
                </p>
              </div>
              <div className="pt-gutter-sm border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('guidance');
                    scrollToForms();
                  }}
                  className="inline-flex items-center gap-gutter-xs text-primary hover:underline font-body text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    support_agent
                  </span>
                  <span>Request Guidance Support</span>
                </button>
              </div>
            </article>

            {/* Card 4 */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <span className="w-10 h-10 rounded bg-golden-tint text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      balance
                    </span>
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-golden-tint text-primary font-body text-label-sm">
                    Due Process
                  </span>
                </div>
                <h3 className="font-headline text-title-lg text-primary">Student Grievance &amp; Mediation Procedures</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Structured channels for formal student complaints, academic or administrative mediation, and Student Welfare Committee hearings.
                </p>
              </div>
              <div className="pt-gutter-sm border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadDocument('WVSU_CAF_Student_Grievance_Form.txt', 'Student Grievance & Mediation Form (PDF)')
                  }
                  className="inline-flex items-center gap-gutter-xs text-primary hover:underline font-body text-label-lg cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    download
                  </span>
                  <span>Grievance Form (PDF)</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Interactive Reporting & Guidance Referral Desk */}
      <section id="welfare-forms" className="py-section-sm lg:py-section-lg bg-surface-container-low border-t border-outline-variant">
        <div className="max-w-4xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-secondary uppercase tracking-wider">
              Confidential Intake Desk
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              Submit a Welfare Report or Guidance Referral
            </h2>
          </div>

          <div className="flex flex-wrap gap-gutter-xs" role="tablist" aria-label="Welfare Intake Options">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'report'}
              onClick={() => setActiveTab('report')}
              className={`px-gutter-md py-gutter-sm rounded font-body text-label-lg inline-flex items-center gap-gutter-xs transition-colors duration-150 cursor-pointer ${
                activeTab === 'report'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                shield
              </span>
              <span>Confidential Welfare Report</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'guidance'}
              onClick={() => setActiveTab('guidance')}
              className={`px-gutter-md py-gutter-sm rounded font-body text-label-lg inline-flex items-center gap-gutter-xs transition-colors duration-150 cursor-pointer ${
                activeTab === 'guidance'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                psychology
              </span>
              <span>Guidance Referral</span>
            </button>
          </div>

          {/* Tab 1: Confidential Welfare Report */}
          {activeTab === 'report' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-lg text-primary">Confidential Welfare &amp; Safety Report</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Submit a concern anonymously or with your contact information for immediate follow-up by the Guidance Office.
                </p>
              </div>

              {reportFeedback && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                    verified_user
                  </span>
                  <span className="font-body text-body-md">{reportFeedback}</span>
                </div>
              )}

              <form onSubmit={handleReportSubmit} className="flex flex-col gap-gutter-md">
                <label className="flex items-start gap-gutter-sm bg-surface-container-low border border-outline-variant rounded p-gutter-md cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="mt-1 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-primary">Submit Anonymously</span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Your identity will not be recorded. Uncheck only if you prefer direct callback or mediation updates.
                    </span>
                  </div>
                </label>

                {!isAnonymous && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="welfare-reporter-name" className="font-body text-label-lg text-on-surface">
                        Your Name (Optional)
                      </label>
                      <input
                        id="welfare-reporter-name"
                        type="text"
                        value={reporterName}
                        onChange={(e) => setReporterName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="welfare-reporter-contact" className="font-body text-label-lg text-on-surface">
                        WVSU Email or Mobile Number
                      </label>
                      <input
                        id="welfare-reporter-contact"
                        type="text"
                        value={reporterContact}
                        onChange={(e) => setReporterContact(e.target.value)}
                        placeholder="e.g., student@wvsu.edu.ph"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <label htmlFor="welfare-category" className="font-body text-label-lg text-on-surface">
                      Report Category
                    </label>
                    <select
                      id="welfare-category"
                      value={reportCategory}
                      onChange={(e) => setReportCategory(e.target.value)}
                      className="w-full max-w-full min-w-0 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="Anti-Bullying / Harassment Concern">Anti-Bullying / Harassment Concern</option>
                      <option value="Anti-Hazing / Safety Violation">Anti-Hazing / Safety Violation</option>
                      <option value="Student Grievance / Due Process">Student Grievance / Due Process</option>
                      <option value="Student Welfare & Emergency Assistance">
                        Student Welfare &amp; Emergency Assistance
                      </option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="welfare-incident-details" className="font-body text-label-lg text-on-surface">
                      Incident Date &amp; Location
                    </label>
                    <input
                      id="welfare-incident-details"
                      type="text"
                      required
                      value={incidentDetails}
                      onChange={(e) => setIncidentDetails(e.target.value)}
                      placeholder="e.g., Dec 14, 2026 • CAF Dormitory Quadrangle"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="welfare-description" className="font-body text-label-lg text-on-surface">
                    Detailed Description
                  </label>
                  <textarea
                    id="welfare-description"
                    rows={4}
                    required
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Describe what happened, individuals involved (if known), and immediate support needed..."
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <label className="flex items-start gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={reportConsent}
                    onChange={(e) => setReportConsent(e.target.checked)}
                    className="mt-1 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="font-body text-body-md text-on-surface-variant">
                    I understand this report will be reviewed confidentially by the WVSU-CAF Guidance Facilitator and OSA Head in compliance with RA 10173.
                  </span>
                </label>

                <div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>Submit Confidential Report</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab 2: Guidance Referral */}
          {activeTab === 'guidance' && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-lg text-primary">Request Guidance Counseling or Referral</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Book a private one-on-one session or submit a peer/adviser wellness referral with Guidance Facilitator Chriztine E. Sibag.
                </p>
              </div>

              {guidanceFeedback && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-body text-body-md">{guidanceFeedback}</span>
                </div>
              )}

              <form onSubmit={handleGuidanceSubmit} className="flex flex-col gap-gutter-md">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="guidance-student-name" className="font-body text-label-lg text-on-surface">
                      Student Name / Referrer Name
                    </label>
                    <input
                      id="guidance-student-name"
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g., Maria Clara Santos"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="guidance-program" className="font-body text-label-lg text-on-surface">
                      Student ID or Degree Program
                    </label>
                    <input
                      id="guidance-program"
                      type="text"
                      required
                      value={studentProgram}
                      onChange={(e) => setStudentProgram(e.target.value)}
                      placeholder="e.g., 2024-0142-CAF • BS Agriculture"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <label htmlFor="guidance-mode" className="font-body text-label-lg text-on-surface">
                    Consultation Mode
                  </label>
                  <select
                    id="guidance-mode"
                    value={consultationMode}
                    onChange={(e) => setConsultationMode(e.target.value)}
                    className="w-full max-w-full min-w-0 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="In-Person at Guidance Office">In-Person at Guidance Office</option>
                    <option value="Confidential Online Consultation">Confidential Online Consultation</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="guidance-reason" className="font-body text-label-lg text-on-surface">
                    Reason for Referral / Preferred Schedule
                  </label>
                  <textarea
                    id="guidance-reason"
                    rows={4}
                    required
                    value={referralReason}
                    onChange={(e) => setReferralReason(e.target.value)}
                    placeholder="Share preferred day/time and brief context (academic stress, personal support, wellness check-in)..."
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      event_available
                    </span>
                    <span>Submit Guidance Referral</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
