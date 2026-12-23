import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Paperclip,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { triggerTextDownload } from '../data/initialData';
import type {
  ScholarshipAttachment,
  ScholarshipProgram,
  ScholarshipStatus,
} from '../types/osa';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type SchTab = 'browse' | 'track' | 'coordinator';

const STATUS_OPTIONS: ScholarshipStatus[] = [
  'Submitted',
  'Under Review',
  'For Compliance',
  'Approved',
  'Disapproved',
];

function getStatusBadgeClass(status: ScholarshipStatus): string {
  switch (status) {
    case 'Approved':
      return 'bg-success-container text-on-success-container';
    case 'For Compliance':
      return 'bg-warning-container text-on-warning-container';
    case 'Disapproved':
      return 'bg-error-container text-on-error-container';
    default:
      return 'bg-surface-variant text-primary';
  }
}

export function ScholarshipsPage() {
  const {
    navigateTo,
    currentUser,
    hasPermission,
    settings,
    scholarshipPrograms,
    scholarshipApplications,
    createScholarshipProgram,
    updateScholarshipProgram,
    deleteScholarshipProgram,
    uploadScholarshipProgramFile,
    removeScholarshipProgramFile,
    downloadScholarshipProgramFile,
    submitScholarshipApplication,
    openScholarshipAttachment,
    updateScholarshipStatus,
  } = useOsa();

  const canCoordinateScholarships = hasPermission('canManageScholarships');
  const [activeTab, setActiveTab] = useState<SchTab>('browse');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);

  // Scholarship Programs CRUD state
  const [programSearch, setProgramSearch] = useState('');
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<ScholarshipProgram | null>(null);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerBadgeLabel, setOfferBadgeLabel] = useState('Open for Application');
  const [offerBadgeVariant, setOfferBadgeVariant] = useState<ScholarshipProgram['badgeVariant']>('success');
  const [offerDeadline, setOfferDeadline] = useState('');
  const [offerDescription, setOfferDescription] = useState('');
  const [offerEligibility, setOfferEligibility] = useState('');
  const [offerRequirements, setOfferRequirements] = useState('');
  const [offerDownloadLabel, setOfferDownloadLabel] = useState('Application Form & Checklist');
  const [offerFile, setOfferFile] = useState<File | null>(null);
  const [removeExistingOfferFile, setRemoveExistingOfferFile] = useState(false);
  const [uploadingOfferId, setUploadingOfferId] = useState<string | null>(null);
  const [savingOffer, setSavingOffer] = useState(false);
  const [deletingOffer, setDeletingOffer] = useState<ScholarshipProgram | null>(null);
  const [deletingOfferBusy, setDeletingOfferBusy] = useState(false);
  const [offerFeedback, setOfferFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Application form state (pre-filled for logged-in students)
  const [studentId, setStudentId] = useState(currentUser?.studentId || '');
  const [applicantName, setApplicantName] = useState(currentUser?.fullName || '');
  const [programAndYear, setProgramAndYear] = useState(
    currentUser?.programOrDepartment
      ? `${currentUser.programOrDepartment}${currentUser.yearLevel ? ` — ${currentUser.yearLevel}` : ''}`
      : 'BS Agriculture — 2nd Year',
  );
  const [scholarshipName, setScholarshipName] = useState(
    scholarshipPrograms[0]?.title || 'CHED Tertiary Education Subsidy (TES)',
  );

  useEffect(() => {
    if (
      scholarshipPrograms.length > 0 &&
      !scholarshipPrograms.some((p) => p.title === scholarshipName)
    ) {
      setScholarshipName(scholarshipPrograms[0].title);
    }
  }, [scholarshipPrograms, scholarshipName]);

  const visiblePrograms = useMemo(() => {
    const q = programSearch.trim().toLowerCase();
    if (!q) return scholarshipPrograms;
    return scholarshipPrograms.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.badgeLabel.toLowerCase().includes(q) ||
        p.deadline.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.eligibility.toLowerCase().includes(q) ||
        p.requirements.toLowerCase().includes(q),
    );
  }, [scholarshipPrograms, programSearch]);

  const showOfferToast = (type: 'success' | 'error', text: string) => {
    setOfferFeedback({ type, text });
    setTimeout(() => {
      setOfferFeedback((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  };

  const openAddOfferModal = () => {
    setEditingOffer(null);
    setOfferTitle('');
    setOfferBadgeLabel('Open for Application');
    setOfferBadgeVariant('success');
    setOfferDeadline('Deadline: TBA');
    setOfferDescription('');
    setOfferEligibility('');
    setOfferRequirements('');
    setOfferDownloadLabel('Application Form & Checklist');
    setOfferFile(null);
    setRemoveExistingOfferFile(false);
    setOfferModalOpen(true);
  };

  const openEditOfferModal = (prog: ScholarshipProgram) => {
    setEditingOffer(prog);
    setOfferTitle(prog.title);
    setOfferBadgeLabel(prog.badgeLabel);
    setOfferBadgeVariant(prog.badgeVariant);
    setOfferDeadline(prog.deadline);
    setOfferDescription(prog.description);
    setOfferEligibility(prog.eligibility);
    setOfferRequirements(prog.requirements);
    setOfferDownloadLabel(prog.downloadLabel);
    setOfferFile(null);
    setRemoveExistingOfferFile(false);
    setOfferModalOpen(true);
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOffer(true);
    try {
      const payload = {
        title: offerTitle.trim(),
        badgeLabel: offerBadgeLabel.trim() || 'Open for Application',
        badgeVariant: offerBadgeVariant,
        deadline: offerDeadline.trim() || 'Deadline: TBA',
        description: offerDescription.trim(),
        eligibility: offerEligibility.trim(),
        requirements: offerRequirements.trim(),
        downloadLabel: offerDownloadLabel.trim() || 'Application Form & Checklist',
      };
      if (editingOffer) {
        const updated = await updateScholarshipProgram(editingOffer.id, payload);
        if (offerFile) {
          await uploadScholarshipProgramFile(updated.id, offerFile);
        } else if (removeExistingOfferFile && editingOffer.formStoragePath) {
          await removeScholarshipProgramFile(updated.id);
        }
        showOfferToast(
          'success',
          offerFile
            ? `Updated "${updated.title}" and imported "${offerFile.name}".`
            : `Updated scholarship offer "${updated.title}".`,
        );
      } else {
        const created = await createScholarshipProgram(payload);
        if (offerFile) {
          await uploadScholarshipProgramFile(created.id, offerFile);
        }
        showOfferToast(
          'success',
          offerFile
            ? `Added "${created.title}" with imported file "${offerFile.name}" — now live for students!`
            : `Added new scholarship offer "${created.title}" — now live for students!`,
        );
      }
      setOfferModalOpen(false);
      setEditingOffer(null);
      setOfferFile(null);
      setRemoveExistingOfferFile(false);
    } catch (err: any) {
      showOfferToast('error', err?.message || 'Unable to save scholarship program.');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleQuickImportOfferFile = async (prog: ScholarshipProgram, file: File | null) => {
    if (!file) return;
    setUploadingOfferId(prog.id);
    try {
      await uploadScholarshipProgramFile(prog.id, file);
      showOfferToast('success', `Imported "${file.name}" for "${prog.title}". Students can now download it!`);
    } catch (err: any) {
      showOfferToast('error', err?.message || 'Failed to import PDF or file.');
    } finally {
      setUploadingOfferId(null);
    }
  };

  const handleConfirmDeleteOffer = async () => {
    if (!deletingOffer) return;
    setDeletingOfferBusy(true);
    try {
      await deleteScholarshipProgram(deletingOffer.id);
      showOfferToast('success', `Deleted scholarship offer "${deletingOffer.title}".`);
      setDeletingOffer(null);
    } catch (err: any) {
      showOfferToast('error', err?.message || 'Unable to delete scholarship offer.');
    } finally {
      setDeletingOfferBusy(false);
    }
  };
  const [selectedRawFiles, setSelectedRawFiles] = useState<File[]>([]);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitConfirm, setSubmitConfirm] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Tracker search
  const [trackerQuery, setTrackerQuery] = useState('');

  // Coordinator review edits (draft status + remarks per application)
  const [draftStatuses, setDraftStatuses] = useState<Record<string, ScholarshipStatus>>({});
  const [draftRemarks, setDraftRemarks] = useState<Record<string, string>>({});
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [coordNotice, setCoordNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleOpenFile = async (appId: string, att: ScholarshipAttachment, download = false) => {
    setFileError(null);
    try {
      await openScholarshipAttachment(appId, att, download);
    } catch (err: any) {
      setFileError(err?.message || 'Unable to open attachment.');
    }
  };

  const handleSelectScholarship = (title: string) => {
    setScholarshipName(title);
    document.getElementById('apply-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDownloadForm = async (prog: ScholarshipProgram, preview = false) => {
    try {
      await downloadScholarshipProgramFile(prog, preview);
      setDownloadNotice(
        preview
          ? `Opened "${prog.formFileName || prog.downloadLabel}" in a new tab.`
          : `Downloaded "${prog.formFileName || `${prog.title} — ${prog.downloadLabel}`}".`,
      );
      setTimeout(() => setDownloadNotice(null), 4000);
    } catch (err: any) {
      showOfferToast('error', err?.message || 'Unable to download scholarship form.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = e.target.files ? Array.from(e.target.files) : [];
    if (incoming.length === 0) return;
    setSubmitError(null);
    setSelectedRawFiles((prev) => {
      const merged = [...prev, ...incoming].slice(0, 5);
      return merged;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveSelectedFile = (index: number) => {
    setSelectedRawFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitConfirm(null);
    setSubmittingApp(true);
    try {
      const refNo = await submitScholarshipApplication({
        studentId: studentId.trim(),
        applicantName: applicantName.trim(),
        programAndYear,
        scholarshipName,
        files: selectedRawFiles.map((f) => f.name),
        rawFiles: selectedRawFiles,
      });
      setSubmitConfirm(
        `Application submitted successfully with ${selectedRawFiles.length} uploaded document(s). Reference Number: ${refNo} (${scholarshipName}). Track status and coordinator remarks under Application Tracker.`,
      );
      if (!currentUser?.studentId) setStudentId('');
      if (!currentUser?.fullName) setApplicantName('');
      setSelectedRawFiles([]);
      setPrivacyConsent(false);
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to submit scholarship application.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleSaveCoordinatorReview = async (appId: string, refNo: string, currentStatus: ScholarshipStatus, currentRemarks: string) => {
    const nextStatus = draftStatuses[appId] ?? currentStatus;
    const nextRemarks = draftRemarks[appId] ?? currentRemarks;
    setSavingRowId(appId);
    setCoordNotice(null);
    try {
      await updateScholarshipStatus(appId, nextStatus, nextRemarks);
      setCoordNotice(
        `Saved review for ${refNo}: status set to "${nextStatus}" and notification sent to the student.`,
      );
      setTimeout(() => setCoordNotice(null), 4500);
    } catch (err: any) {
      setFileError(err?.message || 'Unable to save review.');
    } finally {
      setSavingRowId(null);
    }
  };

  const filteredTracker = useMemo(() => {
    const q = trackerQuery.trim().toLowerCase();
    if (!q) return scholarshipApplications;
    return scholarshipApplications.filter(
      (app) =>
        app.refNo.toLowerCase().includes(q) ||
        app.applicantName.toLowerCase().includes(q) ||
        app.scholarshipName.toLowerCase().includes(q) ||
        app.status.toLowerCase().includes(q),
    );
  }, [scholarshipApplications, trackerQuery]);

  const metrics = useMemo(() => {
    const total = scholarshipApplications.length;
    const underReview = scholarshipApplications.filter(
      (a) => a.status === 'Under Review' || a.status === 'Submitted',
    ).length;
    const forCompliance = scholarshipApplications.filter((a) => a.status === 'For Compliance').length;
    const approved = scholarshipApplications.filter((a) => a.status === 'Approved').length;
    return { total, underReview, forCompliance, approved };
  }, [scholarshipApplications]);

  const handleExportCsv = () => {
    const header = ['Reference No.', 'Student ID', 'Applicant', 'Program', 'Scholarship', 'Status', 'Date Submitted', 'Remarks'];
    const rows = scholarshipApplications.map((a) => [
      a.refNo,
      a.studentId,
      a.applicantName,
      a.programAndYear,
      a.scholarshipName,
      a.status,
      a.dateSubmitted,
      a.remarks,
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    triggerTextDownload('WVSU_CAF_OSA_Scholarship_Applications_2026.csv', csv, 'text/csv;charset=utf-8');
    setCoordNotice('Exported Scholarship Applications CSV report.');
    setTimeout(() => setCoordNotice(null), 4000);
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
            <span>Scholarships</span>
          </div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
            <div className="max-w-3xl flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
                Scholarship Management System
              </h1>
              <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
                Explore available grants, verify eligibility and documentary requirements, submit online applications, and track review statuses in real time.
              </p>
            </div>
            <div className="bg-primary-container border border-outline-variant rounded-md px-gutter-md py-gutter-sm flex items-center gap-gutter-sm self-start lg:self-auto">
              <span className="material-symbols-outlined text-golden-yellow text-title-lg" aria-hidden="true">
                support_agent
              </span>
              <div className="flex flex-col">
                <span className="font-body text-label-md text-golden-yellow">Scholarship Coordinator</span>
                <span className="font-body text-body-md text-on-primary">Ella Mae L. Larupay • cafosa@wvsu.edu.ph</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role / Workflow Switcher Bar */}
      <section className="bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Scholarship workflow views">
            {[
              { id: 'browse', icon: 'school', label: 'Available Scholarships & Apply' },
              { id: 'track', icon: 'track_changes', label: 'Application Tracker' },
              ...(canCoordinateScholarships
                ? [{ id: 'coordinator', icon: 'fact_check', label: 'Coordinator Review Desk' }]
                : []),
            ].map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id as SchTab)}
                  className={`inline-flex items-center gap-gutter-xs h-10 px-gutter-md rounded font-body text-label-lg transition-colors duration-150 cursor-pointer ${
                    selected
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
          <span className="font-body text-label-md text-on-surface-variant">
            {settings.currentAcademicYear} • {settings.currentSemester}
          </span>
        </div>
      </section>

      {/* TAB 1: Available Scholarships & Online Application */}
      {activeTab === 'browse' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Available Scholarship Programs ({scholarshipPrograms.length})
                </h2>
                <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                  Review eligibility criteria, benefits, documentary requirements, and filing deadlines before submitting your online application.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={programSearch}
                    onChange={(e) => setProgramSearch(e.target.value)}
                    placeholder="Search scholarship offers..."
                    className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-200 bg-white text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0B2E21] focus:outline-none"
                  />
                </div>
                {canCoordinateScholarships && (
                  <button
                    type="button"
                    onClick={openAddOfferModal}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4 text-[#E8B93C]" />
                    <span>Add Scholarship Offer</span>
                  </button>
                )}
              </div>
            </div>

            {offerFeedback && (
              <div
                className={`rounded-md border px-4 py-3 text-[13px] font-medium flex items-center justify-between gap-3 ${
                  offerFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  {offerFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                  )}
                  <span>{offerFeedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOfferFeedback(null)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label="Dismiss notice"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {downloadNotice && (
              <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                  file_download_done
                </span>
                <span className="font-body text-body-md">{downloadNotice}</span>
              </div>
            )}

            {visiblePrograms.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-10 text-center flex flex-col items-center gap-3">
                <Award className="w-8 h-8 text-slate-300" />
                <p className="text-[14px] font-medium text-slate-700">
                  No scholarship offers match your search.
                </p>
                {canCoordinateScholarships && (
                  <button
                    type="button"
                    onClick={openAddOfferModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#E8B93C]" />
                    <span>Add Scholarship Offer</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
                {visiblePrograms.map((sch) => (
                  <article
                    key={sch.id}
                    className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <span
                          role="status"
                          className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md ${
                            sch.badgeVariant === 'success'
                              ? 'bg-success-container text-on-success-container'
                              : sch.badgeVariant === 'golden'
                              ? 'bg-golden-tint text-on-secondary-container'
                              : 'bg-surface-variant text-primary'
                          }`}
                        >
                          {sch.badgeLabel}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {sch.deadline}
                        </span>
                      </div>
                      <h3 className="font-headline text-headline-md text-primary">{sch.title}</h3>
                      <p className="font-body text-body-md text-on-surface-variant">{sch.description}</p>
                      <div className="pt-gutter-xs flex flex-col gap-gutter-xs font-body text-body-md text-on-surface">
                        <p>
                          <strong className="text-primary">Eligibility:</strong> {sch.eligibility}
                        </p>
                        <p>
                          <strong className="text-primary">Requirements:</strong> {sch.requirements}
                        </p>
                      </div>
                    </div>
                    <footer className="pt-gutter-md border-t border-outline-variant flex flex-col gap-3">
                      {sch.formFileName && (
                        <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-[12px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-3.5 h-3.5 text-[#0B2E21] shrink-0" />
                            <span className="font-medium text-slate-800 truncate">{sch.formFileName}</span>
                            {sch.formFileSize && (
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                ({sch.formFileSize})
                              </span>
                            )}
                          </div>
                          {(sch.formMimeType?.includes('pdf') || sch.formMimeType?.startsWith('image/')) && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadForm(sch, true)}
                              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0B2E21] hover:underline shrink-0 cursor-pointer"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => handleSelectScholarship(sch.title)}
                          className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-md rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                        >
                          <span>Apply Online</span>
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            arrow_forward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadForm(sch, false)}
                          className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-primary hover:underline cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            download
                          </span>
                          <span>{sch.downloadLabel}</span>
                        </button>
                      </div>

                      {canCoordinateScholarships && (
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#0B2E21]/30 bg-[#E8F2EC] hover:bg-[#DCECE2] text-[12px] font-semibold text-[#0B2E21] transition-colors cursor-pointer">
                            {uploadingOfferId === sch.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {uploadingOfferId === sch.id
                                ? 'Importing...'
                                : sch.formFileName
                                  ? 'Replace PDF / File'
                                  : 'Import PDF / File'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.txt,.csv"
                              disabled={uploadingOfferId === sch.id}
                              onChange={(e) => {
                                const f = e.target.files?.[0] || null;
                                e.target.value = '';
                                void handleQuickImportOfferFile(sch, f);
                              }}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => openEditOfferModal(sch)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#0B2E21] text-[12px] font-semibold text-slate-700 hover:text-[#0B2E21] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit Offer</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingOffer(sch)}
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

            {/* Online Scholarship Application Form */}
            <div
              id="apply-form"
              className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg"
            >
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Online Scholarship Application
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Complete the fields below and attach your supporting documents. A unique tracking reference number will be issued upon submission.
                </p>
              </div>

              <form onSubmit={handleApplicationSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Student ID Number</span>
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., 2024-0142-CAF"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Full Name</span>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Last Name, First Name, Middle Initial"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Degree Program &amp; Year Level</span>
                  <select
                    value={programAndYear}
                    onChange={(e) => setProgramAndYear(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="BS Agriculture — 2nd Year">BS Agriculture — 2nd Year</option>
                    <option value="BS Forestry — 3rd Year">BS Forestry — 3rd Year</option>
                    <option value="BS Agribusiness — 1st Year">BS Agribusiness — 1st Year</option>
                    <option value="BS Agricultural & Biosystems Engineering — 4th Year">
                      BS Agricultural &amp; Biosystems Engineering — 4th Year
                    </option>
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-on-surface">Scholarship Program</span>
                  <select
                    value={scholarshipName}
                    onChange={(e) => setScholarshipName(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {scholarshipPrograms.map((p) => (
                      <option key={p.id} value={p.title}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="md:col-span-2 flex flex-col gap-2">
                  <label htmlFor="sch-file-upload" className="font-body text-label-md text-on-surface">
                    Supporting Documents (PDF, JPG, PNG, DOC/DOCX — max 5 files, 10 MB each)
                  </label>
                  <div className="rounded-md border border-dashed border-slate-300 bg-slate-50/70 p-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="sch-file-upload"
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-slate-300 hover:border-[#0B2E21] text-[12.5px] font-semibold text-slate-800 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#0B2E21]" />
                        <span>Choose Files to Upload</span>
                      </label>
                      <input
                        ref={fileInputRef}
                        id="sch-file-upload"
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <span className="text-[12px] text-slate-500">
                        {selectedRawFiles.length} / 5 files attached
                      </span>
                    </div>

                    {selectedRawFiles.length === 0 ? (
                      <p className="text-[12.5px] text-slate-500">
                        Upload your Certificate of Registration (COR), Certified Grade Slip, and required indigency or endorsement forms. Files are stored securely for OSA Coordinator verification.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {selectedRawFiles.map((file, idx) => (
                          <div
                            key={`${file.name}-${idx}`}
                            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-[12px] text-slate-800"
                          >
                            <Paperclip className="w-3.5 h-3.5 text-[#0B2E21] shrink-0" />
                            <span className="font-medium max-w-[200px] truncate">{file.name}</span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {formatBytes(file.size)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSelectedFile(idx)}
                              aria-label={`Remove ${file.name}`}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {submitError && (
                  <div className="md:col-span-2 rounded-md bg-rose-50 border border-rose-200 text-rose-900 px-3.5 py-2.5 text-[13px] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="md:col-span-2 flex items-start gap-gutter-sm pt-gutter-xs">
                  <input
                    id="privacy-consent"
                    type="checkbox"
                    required
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="mt-1 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <label htmlFor="privacy-consent" className="font-body text-body-md text-on-surface-variant">
                    I consent to the collection and processing of my personal and academic records by WVSU-CAF OSA in accordance with the Philippine Data Privacy Act of 2012 (RA 10173).
                  </label>
                </div>

                <div className="md:col-span-2 flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
                  <button
                    type="submit"
                    disabled={submittingApp}
                    className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 px-gutter-lg rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>
                      {submittingApp ? 'Uploading & Submitting...' : 'Submit Scholarship Application'}
                    </span>
                  </button>
                </div>
              </form>

              {submitConfirm && (
                <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-md flex items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      check_circle
                    </span>
                    <span className="font-body text-body-md">{submitConfirm}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('track')}
                    className="shrink-0 font-body text-label-lg text-primary hover:underline cursor-pointer"
                  >
                    View in Tracker
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: Application Status Tracker */}
      {activeTab === 'track' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Application Status Tracker
                </h2>
                <p className="font-body text-body-lg text-on-surface-variant">
                  Monitor your scholarship evaluation across Submitted, Under Review, For Compliance, Approved, and Disapproved stages.
                </p>
              </div>
              <div className="w-full md:w-80 relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 pointer-events-none"
                >
                  search
                </span>
                <input
                  type="search"
                  value={trackerQuery}
                  onChange={(e) => setTrackerQuery(e.target.value)}
                  placeholder="Search Reference # or Name..."
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md pl-10 pr-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Reference No.
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Applicant
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Scholarship Program
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Documents
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Status
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-body text-label-md text-on-surface-variant">
                      Coordinator Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filteredTracker.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-gutter-md py-gutter-lg font-body text-body-md text-on-surface-variant">
                        No applications matched “{trackerQuery}”.
                      </td>
                    </tr>
                  ) : (
                    filteredTracker.map((app) => (
                      <tr key={app.id}>
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-primary tabular-nums whitespace-nowrap">
                          {app.refNo}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface">
                          {app.applicantName}
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant">
                          {app.scholarshipName}
                        </td>
                        <td className="px-gutter-md py-gutter-md">
                          {app.attachments && app.attachments.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {app.attachments.map((att) => (
                                <button
                                  key={att.id}
                                  type="button"
                                  onClick={() => void handleOpenFile(app.id, att, false)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E8F2EC] hover:bg-[#DCECE2] text-[#0B2E21] text-[11.5px] font-semibold cursor-pointer"
                                  title={`Open ${att.name}`}
                                >
                                  <FileText className="w-3 h-3 shrink-0" />
                                  <span className="max-w-[130px] truncate">{att.name}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                                </button>
                              ))}
                            </div>
                          ) : app.files && app.files.length > 0 ? (
                            <span className="text-[12px] text-slate-500">{app.files.join(', ')}</span>
                          ) : (
                            <span className="text-[12px] text-slate-400">None</span>
                          )}
                        </td>
                        <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md ${getStatusBadgeClass(
                              app.status,
                            )}`}
                          >
                            {app.status}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant">
                          {app.remarks}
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

      {/* TAB 3: Coordinator Review Desk */}
      {activeTab === 'coordinator' && (
        <section className="py-section-sm lg:py-section-lg bg-surface">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  Coordinator Review Desk
                </h2>
                <p className="font-body text-body-lg text-on-surface-variant">
                  Verify documentary requirements, update application statuses, record remarks, and export summary reports.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-gutter-xs h-10 bg-primary text-on-primary hover:bg-primary-container px-gutter-md rounded font-body text-label-lg transition-colors duration-150 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  download
                </span>
                <span>Export CSV Report</span>
              </button>
            </div>

            {coordNotice && (
              <div className="bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-md p-gutter-md flex items-center gap-gutter-sm text-[13px]">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{coordNotice}</span>
              </div>
            )}

            {fileError && (
              <div className="bg-rose-50 text-rose-900 border border-rose-200 rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm text-[13px]">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{fileError}</span>
                </div>
                <button type="button" onClick={() => setFileError(null)} className="underline text-[12px] cursor-pointer">
                  Dismiss
                </button>
              </div>
            )}

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Total Applications</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary tabular-nums">
                  {metrics.total}
                </span>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Under Review</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary tabular-nums">
                  {metrics.underReview}
                </span>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">For Compliance</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-warning tabular-nums">
                  {metrics.forCompliance}
                </span>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
                <span className="font-body text-label-md text-on-surface-variant">Approved Grantees</span>
                <span className="font-headline text-headline-lg-mobile lg:text-headline-lg text-success tabular-nums">
                  {metrics.approved}
                </span>
              </div>
            </div>

            {/* Coordinator Action Table */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant">
                    <th className="px-gutter-md py-gutter-sm">Ref #</th>
                    <th className="px-gutter-md py-gutter-sm">Student &amp; Grant</th>
                    <th className="px-gutter-md py-gutter-sm">Supporting Documents</th>
                    <th className="px-gutter-md py-gutter-sm">Review Decision &amp; Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {scholarshipApplications.map((app) => {
                    const currentStatus = draftStatuses[app.id] ?? app.status;
                    const currentRemarks = draftRemarks[app.id] ?? app.remarks;
                    const isDirty = currentStatus !== app.status || currentRemarks !== app.remarks;
                    const isSaving = savingRowId === app.id;
                    return (
                      <tr key={`coord-${app.id}`} className="align-top">
                        <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-primary tabular-nums whitespace-nowrap">
                          <div>{app.refNo}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{app.dateSubmitted}</div>
                        </td>
                        <td className="px-gutter-md py-gutter-md">
                          <div className="font-semibold text-[13.5px] text-slate-900">{app.applicantName}</div>
                          <div className="font-mono text-[11.5px] text-slate-500">{app.studentId}</div>
                          <div className="text-[12.5px] text-[#0B2E21] font-medium mt-1">{app.scholarshipName}</div>
                        </td>
                        <td className="px-gutter-md py-gutter-md min-w-[200px]">
                          {app.attachments && app.attachments.length > 0 ? (
                            <div className="flex flex-col gap-1.5">
                              {app.attachments.map((att) => (
                                <div
                                  key={att.id}
                                  className="inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-[12px]"
                                >
                                  <button
                                    type="button"
                                    onClick={() => void handleOpenFile(app.id, att, false)}
                                    className="inline-flex items-center gap-1.5 text-[#0B2E21] hover:underline font-semibold min-w-0 cursor-pointer"
                                    title={`Preview ${att.name}`}
                                  >
                                    <FileText className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate max-w-[140px]">{att.name}</span>
                                  </button>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="font-mono text-[10.5px] text-slate-400">
                                      {formatBytes(att.size)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => void handleOpenFile(app.id, att, true)}
                                      aria-label={`Download ${att.name}`}
                                      title="Download file"
                                      className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : app.files && app.files.length > 0 ? (
                            <div className="text-[12px] text-slate-500">
                              {app.files.join(', ')}
                              <div className="text-[11px] text-slate-400">(Filename only — legacy record)</div>
                            </div>
                          ) : (
                            <span className="text-[12px] text-slate-400 italic">No files attached</span>
                          )}
                        </td>
                        <td className="px-gutter-md py-gutter-md min-w-[290px]">
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Update status for ${app.refNo}`}
                                value={currentStatus}
                                onChange={(e) =>
                                  setDraftStatuses((prev) => ({
                                    ...prev,
                                    [app.id]: e.target.value as ScholarshipStatus,
                                  }))
                                }
                                className="flex-1 rounded-md border border-slate-300 bg-white text-slate-900 text-[12.5px] font-medium px-2.5 py-1.5"
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() =>
                                  void handleSaveCoordinatorReview(app.id, app.refNo, app.status, app.remarks)
                                }
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                  isDirty
                                    ? 'bg-[#0B2E21] hover:bg-[#144432] text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                                }`}
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{isSaving ? 'Saving...' : 'Save & Notify'}</span>
                              </button>
                            </div>
                            <textarea
                              aria-label={`Coordinator remarks for ${app.refNo}`}
                              rows={2}
                              value={currentRemarks}
                              onChange={(e) =>
                                setDraftRemarks((prev) => ({ ...prev, [app.id]: e.target.value }))
                              }
                              placeholder="Enter compliance remarks, missing documents, or approval note..."
                              className="w-full rounded-md border border-slate-300 bg-white text-slate-800 text-[12.5px] px-2.5 py-1.5"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ADD / EDIT SCHOLARSHIP OFFER MODAL */}
      {offerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sch-offer-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 bg-[#0B2E21] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E8B93C]" />
                <h3 id="sch-offer-modal-title" className="text-[15px] font-bold">
                  {editingOffer ? 'Edit Scholarship Offer' : 'Add New Scholarship Offer'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOfferModalOpen(false)}
                className="p-1 rounded text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="p-5 overflow-y-auto flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="sch-offer-title" className="text-[12.5px] font-semibold text-slate-800">
                  Scholarship Program Title *
                </label>
                <input
                  id="sch-offer-title"
                  type="text"
                  required
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="e.g., DOST-SEI Undergraduate Agriculture Scholarship"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="sch-offer-badge" className="text-[12.5px] font-semibold text-slate-800">
                    Status Badge *
                  </label>
                  <input
                    id="sch-offer-badge"
                    type="text"
                    required
                    value={offerBadgeLabel}
                    onChange={(e) => setOfferBadgeLabel(e.target.value)}
                    placeholder="Open for Application"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="sch-offer-variant" className="text-[12.5px] font-semibold text-slate-800">
                    Badge Color
                  </label>
                  <select
                    id="sch-offer-variant"
                    value={offerBadgeVariant}
                    onChange={(e) =>
                      setOfferBadgeVariant(e.target.value as ScholarshipProgram['badgeVariant'])
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                  >
                    <option value="success">Green (Open / Active)</option>
                    <option value="golden">Gold (Merit / Special)</option>
                    <option value="neutral">Slate (Partner / Closed)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="sch-offer-deadline" className="text-[12.5px] font-semibold text-slate-800">
                    Filing Deadline *
                  </label>
                  <input
                    id="sch-offer-deadline"
                    type="text"
                    required
                    value={offerDeadline}
                    onChange={(e) => setOfferDeadline(e.target.value)}
                    placeholder="Deadline: Mar 15, 2027"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sch-offer-desc" className="text-[12.5px] font-semibold text-slate-800">
                  Program Overview / Benefits *
                </label>
                <textarea
                  id="sch-offer-desc"
                  rows={2}
                  required
                  value={offerDescription}
                  onChange={(e) => setOfferDescription(e.target.value)}
                  placeholder="Describe grant coverage, stipend benefits, and sponsoring agency..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sch-offer-elig" className="text-[12.5px] font-semibold text-slate-800">
                  Eligibility Criteria *
                </label>
                <textarea
                  id="sch-offer-elig"
                  rows={2}
                  required
                  value={offerEligibility}
                  onChange={(e) => setOfferEligibility(e.target.value)}
                  placeholder="Who may apply (GWA, degree programs, residency, financial criteria)..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sch-offer-req" className="text-[12.5px] font-semibold text-slate-800">
                  Documentary Requirements *
                </label>
                <textarea
                  id="sch-offer-req"
                  rows={2}
                  required
                  value={offerRequirements}
                  onChange={(e) => setOfferRequirements(e.target.value)}
                  placeholder="e.g., Certificate of Registration (COR), Certified Grade Slip, Barangay Indigency..."
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="sch-offer-dl" className="text-[12.5px] font-semibold text-slate-800">
                  Downloadable Form / Checklist Label
                </label>
                <input
                  id="sch-offer-dl"
                  type="text"
                  value={offerDownloadLabel}
                  onChange={(e) => setOfferDownloadLabel(e.target.value)}
                  placeholder="Application Form & Checklist"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0B2E21] focus:outline-none"
                />
              </div>

              {/* Import Real PDF / Official Form File */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[12.5px] font-semibold text-slate-800">
                  Import PDF or Official Form File (PDF, DOCX, XLSX, PNG/JPG — max 25 MB)
                </span>
                <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-3.5 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="sch-offer-file-input"
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-slate-300 hover:border-[#0B2E21] text-[12.5px] font-semibold text-[#0B2E21] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{offerFile ? 'Change Selected File' : 'Import PDF / File'}</span>
                    </label>
                    <input
                      ref={modalFileInputRef}
                      id="sch-offer-file-input"
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.txt,.csv"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        if (f) {
                          setOfferFile(f);
                          setRemoveExistingOfferFile(false);
                        }
                      }}
                      className="hidden"
                    />
                    <span className="text-[11.5px] text-slate-500">
                      Students download this file directly from the scholarship card
                    </span>
                  </div>

                  {offerFile ? (
                    <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded px-3 py-2 text-[12px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="font-semibold text-emerald-950 truncate">{offerFile.name}</span>
                        <span className="font-mono text-[11px] text-emerald-700 shrink-0">
                          ({formatBytes(offerFile.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOfferFile(null);
                          if (modalFileInputRef.current) modalFileInputRef.current.value = '';
                        }}
                        className="text-rose-700 hover:underline font-semibold shrink-0 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : editingOffer?.formFileName && !removeExistingOfferFile ? (
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded px-3 py-2 text-[12px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-[#0B2E21] shrink-0" />
                        <span className="font-medium text-slate-800 truncate">
                          Current file: {editingOffer.formFileName}
                        </span>
                        {editingOffer.formFileSize && (
                          <span className="font-mono text-[11px] text-slate-500 shrink-0">
                            ({editingOffer.formFileSize})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setRemoveExistingOfferFile(true)}
                        className="text-rose-700 hover:underline font-semibold shrink-0 cursor-pointer"
                      >
                        Remove File
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOfferModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOffer}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold cursor-pointer"
                >
                  {savingOffer && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingOffer ? 'Save Changes' : 'Add Scholarship Offer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SCHOLARSHIP OFFER CONFIRMATION MODAL */}
      {deletingOffer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sch-delete-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-rose-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                <h3 id="sch-delete-modal-title" className="text-[15px] font-bold">
                  Delete Scholarship Offer
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeletingOffer(null)}
                className="p-1 rounded text-white/75 hover:text-white cursor-pointer"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-4">
              <p className="text-[13.5px] text-slate-700 leading-relaxed">
                Are you sure you want to remove{' '}
                <strong className="text-slate-900">{deletingOffer.title}</strong> from the Available Scholarship Programs? Existing student applications already submitted for this program will remain preserved in the tracker.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeletingOffer(null)}
                  className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingOfferBusy}
                  onClick={() => void handleConfirmDeleteOffer()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-[13px] font-semibold cursor-pointer"
                >
                  {deletingOfferBusy && <Loader2 className="w-4 h-4 animate-spin" />}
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
