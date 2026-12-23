import React, { useEffect, useMemo, useState } from 'react';
import { useOsa } from '../context/OsaContext';
import { buildOfficialFormTemplate, triggerTextDownload } from '../data/initialData';

type IdClearanceTab = 'student-id' | 'permits' | 'status';

export function IdClearancesPage() {
  const {
    navigateTo,
    pendingAnchor,
    clearPendingAnchor,
    idClearanceRecords,
    submitIdRequest,
    submitPermitRequest,
  } = useOsa();

  const [activeTab, setActiveTab] = useState<IdClearanceTab>('student-id');

  useEffect(() => {
    if (pendingAnchor === 'permits') {
      setActiveTab('permits');
      clearPendingAnchor();
    } else if (pendingAnchor === 'id-services') {
      setActiveTab('student-id');
      clearPendingAnchor();
    } else if (pendingAnchor === 'status') {
      setActiveTab('status');
      clearPendingAnchor();
    }
  }, [pendingAnchor, clearPendingAnchor]);

  // Student ID form state
  const [idName, setIdName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [idProgram, setIdProgram] = useState('');
  const [idType, setIdType] = useState('New Student ID');
  const [idNotes, setIdNotes] = useState('');
  const [idConsent, setIdConsent] = useState(false);
  const [idFeedback, setIdFeedback] = useState<string | null>(null);

  // Off-Campus Permit form state
  const [permitLead, setPermitLead] = useState('');
  const [permitOrg, setPermitOrg] = useState('');
  const [permitActivity, setPermitActivity] = useState('');
  const [permitDates, setPermitDates] = useState('');
  const [permitCount, setPermitCount] = useState('');
  const [permitConsent, setPermitConsent] = useState(false);
  const [permitFeedback, setPermitFeedback] = useState<string | null>(null);

  // Status Monitor filter
  const [statusQuery, setStatusQuery] = useState('');

  const handleIdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refCode = await submitIdRequest({
      name: idName.trim(),
      studentNumber: idNumber.trim(),
      program: idProgram || 'WVSU-CAF',
      requestType: idType,
    });
    setIdFeedback(
      `Reference ${refCode} created for ${idName.trim()} (${idType}). Present your COR at OSA Window 1 during office hours.`,
    );
    setIdName('');
    setIdNumber('');
    setIdProgram('');
    setIdNotes('');
    setIdConsent(false);
  };

  const handlePermitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const refCode = await submitPermitRequest({
      leadName: permitLead.trim(),
      org: permitOrg.trim(),
      activity: permitActivity.trim(),
    });
    setPermitFeedback(
      `Reference ${refCode} logged for ${permitOrg.trim()} (${permitActivity.trim()}). Track Dean endorsement under the Application Status Monitor tab.`,
    );
    setPermitLead('');
    setPermitOrg('');
    setPermitActivity('');
    setPermitDates('');
    setPermitCount('');
    setPermitConsent(false);
  };

  const filteredRecords = useMemo(() => {
    const q = statusQuery.trim().toLowerCase();
    if (!q) return idClearanceRecords;
    return idClearanceRecords.filter(
      (r) =>
        r.refNo.toLowerCase().includes(q) ||
        r.applicant.toLowerCase().includes(q) ||
        r.serviceType.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q),
    );
  }, [idClearanceRecords, statusQuery]);

  const handleDownloadReplacementForm = () => {
    triggerTextDownload(
      'Parental_Consent_and_ID_Replacement_Form.txt',
      buildOfficialFormTemplate('Parental Consent & Student ID Replacement Form (DOCX)'),
    );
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
            <span>ID &amp; Clearances</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg">
            <div className="max-w-3xl flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
                Student ID Services &amp; Clearances
              </h1>
              <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
                Apply for new or replacement university IDs, file off-campus academic activity permits, and track your clearance status online.
              </p>
            </div>

            <div className="bg-primary-container border border-outline-variant rounded-md p-gutter-md flex items-center gap-gutter-md shrink-0">
              <div className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  badge
                </span>
              </div>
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

      {/* Interactive 3-Tab Navigation */}
      <section className="bg-surface-container-low border-b border-outline-variant">
        <div
          className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-sm flex flex-wrap items-center gap-gutter-xs"
          role="tablist"
          aria-label="ID and Clearance Workflows"
        >
          {[
            { id: 'student-id', icon: 'credit_card', label: 'Student ID Services' },
            { id: 'permits', icon: 'assignment_turned_in', label: 'Off-Campus Permits & Clearances' },
            { id: 'status', icon: 'fact_check', label: 'Application Status Monitor' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id as IdClearanceTab)}
                className={`px-gutter-md py-gutter-sm rounded font-body text-label-lg inline-flex items-center gap-gutter-xs transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary'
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

      {/* Tab 1: Student ID Services */}
      {activeTab === 'student-id' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            {/* Left Column: Procedures & Requirements */}
            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-secondary uppercase tracking-wider">
                  ID Issuance Guide
                </span>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                  Procedures &amp; Requirements
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Prepare the required documents below before submitting your online ID request. Claiming is handled at the OSA Counter, Barangay Jayobo, Lambunao, Iloilo.
                </p>
              </div>

              <div className="flex flex-col gap-gutter-md">
                <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-headline text-title-md text-primary">
                      New Student ID (Freshmen / Transferees)
                    </span>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-variant text-primary font-body text-label-sm">
                      No Fee
                    </span>
                  </div>
                  <ul className="list-disc pl-5 font-body text-body-md text-on-surface-variant flex flex-col gap-gutter-xs">
                    <li>Official Certificate of Registration (COR) for current semester</li>
                    <li>1x1 recent ID photo (white background, formal attire)</li>
                    <li>On-site photo capture and signature validation at OSA Window 1</li>
                  </ul>
                </div>

                <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-headline text-title-md text-primary">Replacement (Damaged / Faded ID)</span>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-body text-label-sm">
                      Surrender Old ID
                    </span>
                  </div>
                  <ul className="list-disc pl-5 font-body text-body-md text-on-surface-variant flex flex-col gap-gutter-xs">
                    <li>Surrender the damaged or unreadable University ID card</li>
                    <li>Current Certificate of Registration (COR)</li>
                    <li>Accomplished ID Replacement Form</li>
                  </ul>
                </div>

                <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-headline text-title-md text-primary">Lost ID Replacement</span>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container font-body text-label-sm">
                      Affidavit Required
                    </span>
                  </div>
                  <ul className="list-disc pl-5 font-body text-body-md text-on-surface-variant flex flex-col gap-gutter-xs">
                    <li>Notarized Affidavit of Loss</li>
                    <li>Official Receipt of replacement fee from the Campus Cashier</li>
                    <li>Current Certificate of Registration (COR)</li>
                  </ul>
                </div>
              </div>

              <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">
                  schedule
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-primary">Claiming &amp; Validation Schedule</span>
                  <span className="font-body text-body-md text-on-surface-variant">
                    Monday – Friday, 8:00 AM – 5:00 PM • Processing takes 3–5 working days after document verification.
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Online Student ID Request Form */}
            <div className="lg:col-span-7">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-md flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                    Online Student ID Request
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Submit your application details to receive a queue reference number and schedule your OSA counter verification.
                  </p>
                </div>

                {idFeedback && (
                  <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-start gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                      check_circle
                    </span>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-lg">Student ID Request Logged</span>
                      <span className="font-body text-body-md">{idFeedback}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleIdSubmit} className="flex flex-col gap-gutter-md">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="id-student-name" className="font-body text-label-lg text-on-surface">
                        Full Name
                      </label>
                      <input
                        id="id-student-name"
                        type="text"
                        required
                        value={idName}
                        onChange={(e) => setIdName(e.target.value)}
                        placeholder="e.g., Juan Dela Cruz"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="id-student-number" className="font-body text-label-lg text-on-surface">
                        Student ID Number
                      </label>
                      <input
                        id="id-student-number"
                        type="text"
                        required
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        placeholder="e.g., 2026-CAF-0142"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-mono text-mono-sm px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <label htmlFor="id-program" className="font-body text-label-lg text-on-surface">
                        Degree Program &amp; Year
                      </label>
                      <select
                        id="id-program"
                        required
                        value={idProgram}
                        onChange={(e) => setIdProgram(e.target.value)}
                        className="w-full max-w-full min-w-0 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="">Select program...</option>
                        <option value="BS Agriculture — 1st Year">BS Agriculture — 1st Year</option>
                        <option value="BS Agriculture — 2nd Year">BS Agriculture — 2nd Year</option>
                        <option value="BS Agriculture — 3rd Year">BS Agriculture — 3rd Year</option>
                        <option value="BS Agriculture — 4th Year">BS Agriculture — 4th Year</option>
                        <option value="BS Forestry — 1st Year">BS Forestry — 1st Year</option>
                        <option value="BS Forestry — 2nd Year">BS Forestry — 2nd Year</option>
                        <option value="BS Forestry — 3rd Year">BS Forestry — 3rd Year</option>
                        <option value="BS Forestry — 4th Year">BS Forestry — 4th Year</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <label htmlFor="id-request-type" className="font-body text-label-lg text-on-surface">
                        Request Category
                      </label>
                      <select
                        id="id-request-type"
                        required
                        value={idType}
                        onChange={(e) => setIdType(e.target.value)}
                        className="w-full max-w-full min-w-0 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="New Student ID">New Student ID</option>
                        <option value="Replacement (Damaged ID)">Replacement (Damaged ID)</option>
                        <option value="Lost ID Replacement">Lost ID Replacement</option>
                        <option value="Semester Sticker Validation">Semester Sticker Validation</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="id-notes" className="font-body text-label-lg text-on-surface">
                      Additional Details / Preferred Counter Visit
                    </label>
                    <textarea
                      id="id-notes"
                      rows={3}
                      value={idNotes}
                      onChange={(e) => setIdNotes(e.target.value)}
                      placeholder="Specify preferred date/time for photo capture or document verification..."
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <label className="flex items-start gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={idConsent}
                      onChange={(e) => setIdConsent(e.target.checked)}
                      className="mt-1 rounded border-outline-variant text-primary focus:ring-primary"
                    />
                    <span className="font-body text-body-md text-on-surface-variant">
                      I certify that the information above is accurate and consent to its processing by WVSU-CAF OSA in accordance with the Philippine Data Privacy Act of 2012 (RA 10173).
                    </span>
                  </label>

                  <div className="pt-gutter-xs flex flex-wrap items-center gap-gutter-md">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        send
                      </span>
                      <span>Submit ID Request</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadReplacementForm}
                      className="font-body text-label-lg text-primary hover:underline inline-flex items-center gap-gutter-xs cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        download
                      </span>
                      <span>Download ID Replacement Form</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: Off-Campus Permits & Clearances */}
      {activeTab === 'permits' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            {/* Left Column: Documentary Checklist */}
            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-secondary uppercase tracking-wider">
                  CHED &amp; University Compliance
                </span>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                  Off-Campus Documentary Checklist
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  All off-campus academic field trips, research immersions, and student organization travels must be cleared at least seven (7) working days prior to departure.
                </p>
              </div>

              <div className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant">
                <div className="p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg text-success shrink-0" aria-hidden="true">
                    check_box
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">
                      1. Notarized Parental / Guardian Consent
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Signed by parent or legal guardian for each participating student.
                    </span>
                  </div>
                </div>
                <div className="p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg text-success shrink-0" aria-hidden="true">
                    check_box
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">
                      2. University Clinic Medical Clearance
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Fit-to-travel medical certificate issued within 14 days of departure.
                    </span>
                  </div>
                </div>
                <div className="p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg text-success shrink-0" aria-hidden="true">
                    check_box
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">3. Adviser &amp; Dean Endorsement</span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Signed endorsement from the Faculty Adviser and College Dean.
                    </span>
                  </div>
                </div>
                <div className="p-gutter-md flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg text-success shrink-0" aria-hidden="true">
                    check_box
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-lg text-on-surface">
                      4. Detailed Itinerary &amp; Emergency Roster
                    </span>
                    <span className="font-body text-body-md text-on-surface-variant">
                      Complete travel schedule, vehicle details, and emergency contact list.
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigateTo('downloads')}
                className="inline-flex items-center justify-center gap-gutter-xs bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low px-gutter-md py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  folder_open
                </span>
                <span>Open Downloads &amp; Forms Center</span>
              </button>
            </div>

            {/* Right Column: Off-Campus Permit Application Form */}
            <div className="lg:col-span-7">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
                <div className="border-b border-outline-variant pb-gutter-md flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                    Off-Campus Permit Application
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Register an upcoming field trip, research activity, or off-campus representation for OSA clearance tracking.
                  </p>
                </div>

                {permitFeedback && (
                  <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-start gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                      check_circle
                    </span>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-lg">Permit Application Logged</span>
                      <span className="font-body text-body-md">{permitFeedback}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handlePermitSubmit} className="flex flex-col gap-gutter-md">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="permit-lead-name" className="font-body text-label-lg text-on-surface">
                        Lead Student / Organizer
                      </label>
                      <input
                        id="permit-lead-name"
                        type="text"
                        required
                        value={permitLead}
                        onChange={(e) => setPermitLead(e.target.value)}
                        placeholder="e.g., Maria Santos"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="permit-org" className="font-body text-label-lg text-on-surface">
                        Organization / Class Section
                      </label>
                      <input
                        id="permit-org"
                        type="text"
                        required
                        value={permitOrg}
                        onChange={(e) => setPermitOrg(e.target.value)}
                        placeholder="e.g., CAF Forestry Society / BSF-3A"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="permit-activity" className="font-body text-label-lg text-on-surface">
                      Activity Title &amp; Destination
                    </label>
                    <input
                      id="permit-activity"
                      type="text"
                      required
                      value={permitActivity}
                      onChange={(e) => setPermitActivity(e.target.value)}
                      placeholder="e.g., Watershed Assessment Fieldwork — Janiuay, Iloilo"
                      className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="permit-dates" className="font-body text-label-lg text-on-surface">
                        Travel Dates
                      </label>
                      <input
                        id="permit-dates"
                        type="text"
                        required
                        value={permitDates}
                        onChange={(e) => setPermitDates(e.target.value)}
                        placeholder="e.g., Jan 18 – Jan 20, 2027"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="permit-count" className="font-body text-label-lg text-on-surface">
                        Number of Student Participants
                      </label>
                      <input
                        id="permit-count"
                        type="number"
                        min={1}
                        required
                        value={permitCount}
                        onChange={(e) => setPermitCount(e.target.value)}
                        placeholder="e.g., 28"
                        className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={permitConsent}
                      onChange={(e) => setPermitConsent(e.target.checked)}
                      className="mt-1 rounded border-outline-variant text-primary focus:ring-primary"
                    />
                    <span className="font-body text-body-md text-on-surface-variant">
                      I confirm that all parental consents and medical clearances will be submitted to OSA prior to departure in compliance with RA 10173.
                    </span>
                  </label>

                  <div className="pt-gutter-xs">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary px-gutter-lg py-gutter-sm rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        assignment_turned_in
                      </span>
                      <span>Submit Permit Application</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tab 3: Application Status Monitor */}
      {activeTab === 'status' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                  Application Status Monitor
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Track Student ID requests and Off-Campus Activity Permits by reference number or applicant name.
                </p>
              </div>

              <div className="w-full sm:w-80 relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 pointer-events-none"
                >
                  search
                </span>
                <input
                  type="search"
                  value={statusQuery}
                  onChange={(e) => setStatusQuery(e.target.value)}
                  placeholder="Search ID-2026-... or PRM-2026-..."
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md pl-10 pr-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Reference
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Applicant / Lead
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Service Type
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Date Logged
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-gutter-md py-gutter-lg font-body text-body-md text-on-surface-variant">
                        No records matched “{statusQuery}”.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => (
                      <tr key={rec.id}>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-primary">{rec.refNo}</td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface">
                          {rec.applicant}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant">
                          {rec.serviceType}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {rec.dateLogged}
                        </td>
                        <td className="px-gutter-md py-gutter-md">
                          <span
                            className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm ${
                              rec.statusVariant === 'success'
                                ? 'bg-success-container text-on-success-container'
                                : rec.statusVariant === 'warning'
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-surface-variant text-primary'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
