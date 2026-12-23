import React, { useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Edit3, Loader2, Trash2, Upload } from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import type { PersonnelMember } from '../types/osa';

export function AboutPage() {
  const {
    navigateTo,
    personnel,
    updatePersonnelMember,
    uploadPersonnelPhoto,
    removePersonnelPhoto,
    hasPermission,
  } = useOsa();
  const canEditPersonnel = hasPermission('canManagePersonnel');
  const [adminEditMode, setAdminEditMode] = useState(false);
  const [editingMember, setEditingMember] = useState<PersonnelMember | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [editNotice, setEditNotice] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const headMember = personnel.find((p) => p.isHead) || personnel[0];
  const staffMembers = personnel.filter((p) => p.id !== headMember?.id);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditError(null);
    try {
      await updatePersonnelMember(editingMember);
      setEditNotice(`Updated directory profile for ${editingMember.name}.`);
      setEditingMember(null);
      setTimeout(() => setEditNotice(null), 4000);
    } catch (err: any) {
      setEditError(err?.message || 'Unable to save personnel changes.');
    }
  };

  const handlePhotoUpload = async (person: PersonnelMember, file: File | null) => {
    if (!file) return;
    setUploadingId(person.id);
    setEditError(null);
    setEditNotice(null);
    try {
      const photoUrl = await uploadPersonnelPhoto(person.id, file);
      if (editingMember && editingMember.id === person.id) {
        setEditingMember({ ...editingMember, photoUrl });
      }
      setEditNotice(`Updated official portrait photo for ${person.name}.`);
      setTimeout(() => setEditNotice(null), 4000);
    } catch (err: any) {
      setEditError(err?.message || 'Failed to upload portrait photo.');
    } finally {
      setUploadingId(null);
    }
  };

  const handlePhotoRemove = async (person: PersonnelMember) => {
    setUploadingId(person.id);
    setEditError(null);
    setEditNotice(null);
    try {
      await removePersonnelPhoto(person.id);
      if (editingMember && editingMember.id === person.id) {
        setEditingMember({ ...editingMember, photoUrl: null });
      }
      setEditNotice(`Removed portrait photo for ${person.name}.`);
      setTimeout(() => setEditNotice(null), 4000);
    } catch (err: any) {
      setEditError(err?.message || 'Failed to remove portrait photo.');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div>
      {/* Page Header Banner */}
      <section className="bg-primary text-on-primary border-b border-primary-container">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-sm flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-xs text-golden-yellow font-body text-label-md">
            <button type="button" onClick={() => navigateTo('home')} className="hover:underline cursor-pointer">
              Home
            </button>
            <span aria-hidden="true">/</span>
            <span>About OSA</span>
          </div>
          <div className="max-w-3xl flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
              About the Office of Student Affairs
            </h1>
            <p className="font-body text-body-lg text-golden-tint max-w-prose text-pretty">
              Serving as the dedicated student development, welfare, and support arm of West Visayas State University — College of Agriculture and Forestry in Barangay Jayobo, Lambunao, Iloilo.
            </p>
          </div>
        </div>
      </section>

      {/* Vision & Mission Section */}
      <section className="py-section-sm lg:py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {/* Vision Card */}
            <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-11 h-11 rounded bg-surface-variant text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    visibility
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-primary">University Vision</h2>
              </div>
              <p className="font-headline text-title-lg text-on-surface text-pretty">
                “A global research university that shapes generations.”
              </p>
            </article>

            {/* Mission Card */}
            <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-11 h-11 rounded bg-golden-tint text-on-secondary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    flag
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-primary">University Mission</h2>
              </div>
              <p className="font-body text-body-lg text-on-surface text-pretty">
                We empower lifelong learners as agents of value — delivering impactful research, responsive extension programs, and compassionate healthcare services.
              </p>
            </article>
          </div>

          {/* Core Values */}
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Institutional Core Values
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                The guiding principles that shape every student program, policy, and service at WVSU-CAF.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
                <div className="w-10 h-10 rounded bg-surface-variant text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    workspace_premium
                  </span>
                </div>
                <h3 className="font-body text-title-lg text-primary">Excellence</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  WVSU continually produces quality research and service-oriented professionals.
                </p>
              </article>

              <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
                <div className="w-10 h-10 rounded bg-golden-tint text-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    lightbulb
                  </span>
                </div>
                <h3 className="font-body text-title-lg text-primary">Creativity and Innovation</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  The institution is the hub in the development and enhancement of creative works and discovery of innovative ideas.
                </p>
              </article>

              <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
                <div className="w-10 h-10 rounded bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    volunteer_activism
                  </span>
                </div>
                <h3 className="font-body text-title-lg text-primary">Service</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  WVSU commits to provide quality service to student-clients, partner-communities and organizations to actively participate in national transformation.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* Goals & Objectives */}
      <section className="py-section-sm bg-surface-container-low border-y border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              OSA Goals &amp; Objectives
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
              Aligning student welfare, leadership formation, and accessible digital services for the CAF community.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
              <span className="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">
                check_circle
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-body text-title-md text-on-surface">Holistic Student Development</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Foster ethical leadership, civic responsibility, and active participation in recognized student organizations and campus governance.
                </p>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
              <span className="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">
                check_circle
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-body text-title-md text-on-surface">Equitable Scholarship &amp; Aid</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Ensure transparent, timely processing of government and institutional scholarships, grants, and student financial assistance.
                </p>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
              <span className="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">
                check_circle
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-body text-title-md text-on-surface">Student Welfare &amp; Safe Campus</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Uphold student rights, anti-bullying and anti-hazing safeguards, confidential guidance referrals, and safe dormitory living.
                </p>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
              <span className="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">
                check_circle
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-body text-title-md text-on-surface">Responsive Digital Transactions</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Streamline student IDs, clearances, activity permits, and official forms with clear tracking and Data Privacy Act compliance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Organizational Structure & Personnel Directory */}
      <section className="py-section-sm lg:py-section-lg bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Organizational Structure &amp; Personnel Directory
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
                Meet the WVSU-CAF Office of Student Affairs team serving students, advisers, and campus organizations.
              </p>
            </div>
            {canEditPersonnel && (
              <button
                type="button"
                onClick={() => setAdminEditMode((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md font-body text-label-lg border transition-colors duration-150 ease-out self-start md:self-auto cursor-pointer ${
                  adminEditMode
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-lowest text-primary border-outline-variant hover:border-primary'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>{adminEditMode ? 'Done Editing Photos & Profiles' : 'Manage Photos & Profiles'}</span>
              </button>
            )}
          </div>

          {canEditPersonnel && adminEditMode && (
            <div className="bg-[#E8F2EC] border border-[#0B2E21]/20 text-[#0B2E21] rounded-md px-4 py-2.5 text-[12.5px] flex items-center gap-2">
              <Upload className="w-4 h-4 shrink-0" />
              <span>
                <strong>Admin Edit Mode Active:</strong> Click the <strong>Upload Photo</strong> button on any personnel card in the Organizational Chart below to upload or replace their portrait (JPG, PNG, or WebP, up to 5 MB).
              </span>
            </div>
          )}

          {editNotice && (
            <div className="bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-md p-3.5 flex items-center gap-2.5 text-[13px]">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{editNotice}</span>
            </div>
          )}

          {editError && (
            <div className="bg-rose-50 text-rose-900 border border-rose-200 rounded-md p-3.5 flex items-center justify-between gap-2.5 text-[13px]">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{editError}</span>
              </div>
              <button type="button" onClick={() => setEditError(null)} className="underline text-[12px] cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {/* Visual Organizational Chart */}
          <div className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg lg:p-gutter-xl flex flex-col items-center gap-gutter-lg">
            {/* Level 1: Head, OSA */}
            {headMember && (
              <div className="w-full max-w-sm bg-primary text-on-primary rounded-lg p-6 shadow-sm text-center flex flex-col items-center gap-2.5">
                <div className="relative">
                  {headMember.photoUrl ? (
                    <img
                      src={headMember.photoUrl}
                      alt={headMember.name}
                      className="w-20 h-20 rounded-full object-cover object-top ring-2 ring-[#E8B93C] bg-[#144432]"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-[#164231] ring-2 ring-[#E8B93C]/70 text-[#E8B93C] font-headline text-[22px] font-bold flex items-center justify-center">
                      {headMember.initials}
                    </div>
                  )}

                  {canEditPersonnel && adminEditMode && (
                    <label
                      className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#E8B93C] hover:bg-[#F2C752] text-[#1C1400] shadow-md flex items-center justify-center cursor-pointer transition-colors"
                      title={`Upload portrait for ${headMember.name}`}
                    >
                      {uploadingId === headMember.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4" />
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingId === headMember.id}
                        onChange={(e) => {
                          void handlePhotoUpload(headMember, e.target.files?.[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>

                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm">
                  Office Head
                </span>
                <h3 className="font-headline text-title-lg text-on-primary">{headMember.name}</h3>
                <p className="font-body text-body-md text-golden-tint">{headMember.roleTitle}</p>

                {canEditPersonnel && adminEditMode && (
                  <div className="pt-1 flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-[11.5px] font-semibold cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>{headMember.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingId === headMember.id}
                        onChange={(e) => {
                          void handlePhotoUpload(headMember, e.target.files?.[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {headMember.photoUrl && (
                      <button
                        type="button"
                        onClick={() => void handlePhotoRemove(headMember)}
                        disabled={uploadingId === headMember.id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/25 hover:bg-rose-500/40 text-rose-100 text-[11.5px] font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Connector Indicator */}
            <div className="w-0.5 h-6 bg-outline-variant" aria-hidden="true" />

            {/* Level 2: Coordinators, Facilitator, Dorm Matron & Medical Services */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
              {staffMembers.map((member) => {
                const orgChartTag =
                  member.badgeLabel === 'Guidance'
                    ? 'Guidance & Welfare'
                    : member.badgeLabel === 'Medical'
                    ? 'Medical Services'
                    : member.roleTitle.includes('Scholarship')
                    ? 'Scholarships'
                    : member.roleTitle.includes('Student Services')
                    ? 'Student Services'
                    : member.badgeLabel;
                return (
                  <div
                    key={`chart-${member.id}`}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 text-center flex flex-col items-center gap-2 shadow-xs"
                  >
                    <div className="relative">
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="w-16 h-16 rounded-full object-cover object-top ring-2 ring-[#0B2E21]/15 bg-slate-100"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-[#E8F2EC] text-[#0B2E21] ring-1 ring-[#0B2E21]/15 font-headline text-[17px] font-bold flex items-center justify-center">
                          {member.initials}
                        </div>
                      )}

                      {canEditPersonnel && adminEditMode && (
                        <label
                          className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0B2E21] hover:bg-[#144432] text-[#E8B93C] shadow-md flex items-center justify-center cursor-pointer transition-colors"
                          title={`Upload portrait for ${member.name}`}
                        >
                          {uploadingId === member.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Camera className="w-3.5 h-3.5" />
                          )}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={uploadingId === member.id}
                            onChange={(e) => {
                              void handlePhotoUpload(member, e.target.files?.[0] || null);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>

                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-variant text-primary font-body text-label-sm">
                      {orgChartTag}
                    </span>
                    <h4 className="font-body text-title-md text-on-surface leading-snug">{member.name}</h4>
                    <p className="font-body text-body-sm text-on-surface-variant leading-snug">
                      {member.roleTitle.replace(' — Medical Services', '')}
                    </p>

                    {canEditPersonnel && adminEditMode && (
                      <div className="pt-1 flex flex-wrap items-center justify-center gap-1.5">
                        <label className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:border-[#0B2E21] text-[#0B2E21] text-[11px] font-semibold cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>{member.photoUrl ? 'Change' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={uploadingId === member.id}
                            onChange={(e) => {
                              void handlePhotoUpload(member, e.target.files?.[0] || null);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {member.photoUrl && (
                          <button
                            type="button"
                            onClick={() => void handlePhotoRemove(member)}
                            disabled={uploadingId === member.id}
                            aria-label={`Remove photo for ${member.name}`}
                            className="inline-flex items-center p-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                            title="Remove photo"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inline Profile Editor Modal */}
          {editingMember && (
            <form
              onSubmit={handleSaveEdit}
              className="bg-surface-container-lowest border-2 border-primary rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                <h3 className="font-headline text-title-lg text-primary">
                  Edit Personnel Profile — {editingMember.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="text-on-surface-variant hover:text-on-surface font-body text-label-md cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {/* Photo Upload Row inside Edit Form */}
              <div className="flex flex-wrap items-center gap-4 p-3.5 rounded-md bg-slate-50 border border-slate-200">
                {editingMember.photoUrl ? (
                  <img
                    src={editingMember.photoUrl}
                    alt={editingMember.name}
                    className="w-16 h-16 rounded-full object-cover object-top ring-2 ring-[#0B2E21]/20"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#0B2E21] text-[#E8B93C] font-bold text-[18px] flex items-center justify-center">
                    {editingMember.initials}
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <div className="text-[12.5px] font-semibold text-slate-800">Official Portrait Photo</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-slate-300 hover:border-[#0B2E21] text-[12px] font-semibold text-slate-800 cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-[#0B2E21]" />
                      <span>
                        {uploadingId === editingMember.id
                          ? 'Uploading...'
                          : editingMember.photoUrl
                          ? 'Replace Photo'
                          : 'Upload Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingId === editingMember.id}
                        onChange={(e) => {
                          void handlePhotoUpload(editingMember, e.target.files?.[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {editingMember.photoUrl && (
                      <button
                        type="button"
                        onClick={() => void handlePhotoRemove(editingMember)}
                        disabled={uploadingId === editingMember.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[12px] font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Photo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-body text-label-lg text-on-surface">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editingMember.name}
                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-body text-label-lg text-on-surface">Role Title</label>
                  <input
                    type="text"
                    required
                    value={editingMember.roleTitle}
                    onChange={(e) => setEditingMember({ ...editingMember, roleTitle: e.target.value })}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </div>
                <div className="md:col-span-2 flex flex-col gap-gutter-xs">
                  <label className="font-body text-label-lg text-on-surface">Responsibility Summary</label>
                  <textarea
                    rows={2}
                    required
                    value={editingMember.description}
                    onChange={(e) => setEditingMember({ ...editingMember, description: e.target.value })}
                    className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-gutter-md py-gutter-sm rounded border border-outline-variant text-on-surface-variant font-body text-label-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* Detailed Personnel Directory Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {personnel.map((person) => (
              <article
                key={person.id}
                className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex items-start gap-gutter-md">
                  {person.photoUrl ? (
                    <img
                      src={person.photoUrl}
                      alt={person.name}
                      className="w-14 h-14 rounded-full object-cover object-top shrink-0 ring-2 ring-[#0B2E21]/15"
                    />
                  ) : (
                    <div
                      className={`w-14 h-14 rounded-full ${
                        person.isHead ? 'bg-primary' : 'bg-primary-container'
                      } text-on-primary flex items-center justify-center shrink-0 font-headline text-title-md`}
                    >
                      {person.initials}
                    </div>
                  )}
                  <div className="flex flex-col gap-gutter-xs flex-1">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-body text-title-lg text-on-surface">{person.name}</h3>
                      <span
                        className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-md ${
                          person.badgeVariant === 'golden'
                            ? 'bg-golden-tint text-on-secondary-container'
                            : 'bg-surface-variant text-primary'
                        }`}
                      >
                        {person.badgeLabel}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-primary">{person.roleTitle}</p>
                    <p className="font-body text-body-md text-on-surface-variant">{person.description}</p>
                  </div>
                </div>
                <footer className="pt-gutter-sm border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                  <a
                    href={`mailto:${person.email}`}
                    className="inline-flex items-center gap-gutter-xs font-body text-body-md text-primary hover:underline"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      mail
                    </span>
                    <span>{person.email}</span>
                  </a>
                  {adminEditMode && (
                    <button
                      type="button"
                      onClick={() => setEditingMember({ ...person })}
                      className="inline-flex items-center gap-1 font-body text-label-md text-primary hover:underline cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Profile &amp; Photo</span>
                    </button>
                  )}
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Office Hours & Location Summary */}
      <section className="py-section-sm bg-surface-container-low border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
            <span className="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">
              location_on
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-body text-title-md text-on-surface">Campus Location</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                WVSU College of Agriculture and Forestry, Barangay Jayobo, Lambunao, Iloilo
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
            <span className="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">
              schedule
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-body text-title-md text-on-surface">Office Hours</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Monday – Friday, 8:00 AM – 5:00 PM (Except Declared Holidays)
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
            <span className="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">
              mail
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-body text-title-md text-on-surface">Official Email</h3>
              <a href="mailto:cafosa@wvsu.edu.ph" className="font-body text-body-md text-primary hover:underline">
                cafosa@wvsu.edu.ph
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
