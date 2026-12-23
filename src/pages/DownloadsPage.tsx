import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  History,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { triggerTextDownload } from '../data/initialData';
import type { DownloadDocument, ResourceAudience, ResourceCategory } from '../types/osa';

type ResourceFilter = 'All' | ResourceCategory;
type SortMode = 'newest' | 'popular' | 'title';

const FILTER_OPTIONS: { id: ResourceFilter; label: string }[] = [
  { id: 'All', label: 'All Resources' },
  { id: 'Academic', label: 'Academic & Syllabi' },
  { id: 'Scholarships', label: 'Scholarships' },
  { id: 'Organizations', label: 'Organizations' },
  { id: 'Dormitory', label: 'Dormitory' },
  { id: 'Permits', label: 'Permits & IDs' },
  { id: 'Policies', label: 'Welfare & Policies' },
  { id: 'Forms', label: 'Forms & Templates' },
];

const CATEGORY_OPTIONS: { value: ResourceCategory; label: string }[] = [
  { value: 'Academic', label: 'Academic & Syllabi' },
  { value: 'Scholarships', label: 'Scholarships' },
  { value: 'Organizations', label: 'Organizations' },
  { value: 'Dormitory', label: 'Dormitory' },
  { value: 'Permits', label: 'Permits & IDs' },
  { value: 'Policies', label: 'Welfare & Policies' },
  { value: 'Forms', label: 'Forms & Templates' },
];

function getFileIcon(format: string) {
  const f = format.toUpperCase();
  if (f.includes('XLS') || f.includes('CSV')) return FileSpreadsheet;
  if (f.includes('PNG') || f.includes('JPG') || f.includes('JPEG') || f.includes('WEBP')) return FileImage;
  if (f.includes('ZIP') || f.includes('RAR')) return FileArchive;
  return FileText;
}

function canInlinePreview(doc: DownloadDocument): boolean {
  if (!doc.storagePath) return false;
  const f = doc.format.toUpperCase();
  return f === 'PDF' || f === 'PNG' || f === 'JPG' || f === 'JPEG' || f === 'WEBP';
}

export function DownloadsPage() {
  const {
    currentUser,
    resources,
    uploadCampusResource,
    downloadCampusResource,
    deleteCampusResource,
  } = useOsa();

  const canUploadResources = Boolean(
    currentUser &&
      currentUser.status === 'active' &&
      (currentUser.role === 'admin' || currentUser.role === 'faculty'),
  );

  const [selectedCategory, setSelectedCategory] = useState<ResourceFilter>('All');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  // Upload drawer/panel state
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadCategory, setUploadCategory] = useState<ResourceCategory>('Academic');
  const [uploadAudience, setUploadAudience] = useState<ResourceAudience>('All Students & Faculty');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Activity log modal & feedback
  const [inspectResource, setInspectResource] = useState<DownloadDocument | null>(null);
  const [busyDownloadId, setBusyDownloadId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live Monitoring KPIs
  const metrics = useMemo(() => {
    const totalResources = resources.length;
    const totalDownloads = resources.reduce((sum, r) => sum + (r.downloadCount || 0), 0);
    const mostPopular = [...resources].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0))[0] || null;
    const uniqueUploaders = new Set(resources.map((r) => r.uploadedBy || 'OSA')).size;
    const maxDownloads = Math.max(1, mostPopular?.downloadCount || 1);
    return { totalResources, totalDownloads, mostPopular, uniqueUploaders, maxDownloads };
  }, [resources]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = resources.filter((doc) => {
      const matchesCat = selectedCategory === 'All' || doc.category === selectedCategory;
      const matchesQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        (doc.description || '').toLowerCase().includes(q) ||
        doc.categoryLabel.toLowerCase().includes(q) ||
        doc.format.toLowerCase().includes(q) ||
        (doc.uploadedBy || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortMode === 'popular') {
      return [...list].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0));
    }
    if (sortMode === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [resources, selectedCategory, searchQuery, sortMode]);

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    setUploadFile(file);
    if (!uploadTitle.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setUploadTitle(cleanName);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setNotice({ type: 'error', text: 'Please select or drag-and-drop a file to upload.' });
      return;
    }
    setUploading(true);
    setNotice(null);
    try {
      const created = await uploadCampusResource({
        title: uploadTitle.trim() || uploadFile.name,
        description: uploadDescription.trim(),
        category: uploadCategory,
        audience: uploadAudience,
        file: uploadFile,
      });
      setNotice({
        type: 'success',
        text: `Published "${created.title}" (${created.format} • ${created.size}) to the Campus Resources Hub.`,
      });
      setUploadTitle('');
      setUploadDescription('');
      setUploadFile(null);
      setShowUploadPanel(false);
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Unable to upload file.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: DownloadDocument, preview = false) => {
    setBusyDownloadId(doc.id);
    setNotice(null);
    try {
      await downloadCampusResource(doc, preview);
      setNotice({
        type: 'success',
        text: preview
          ? `Opened preview for "${doc.title}" (download count updated).`
          : `Downloading "${doc.downloadName}" (download count updated).`,
      });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Unable to download resource.' });
    } finally {
      setBusyDownloadId(null);
    }
  };

  const handleDelete = async (doc: DownloadDocument) => {
    const ok = window.confirm(`Permanently delete resource "${doc.title}"?`);
    if (!ok) return;
    setNotice(null);
    try {
      await deleteCampusResource(doc.id);
      setNotice({ type: 'success', text: `Deleted resource "${doc.title}".` });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Unable to delete resource.' });
    }
  };

  const handleExportAnalytics = () => {
    const header = ['Title', 'Category', 'Format', 'Size', 'Audience', 'Uploaded By', 'Updated', 'Total Downloads', 'Last Downloaded'];
    const rows = resources.map((r) => [
      r.title,
      r.categoryLabel,
      r.format,
      r.size,
      r.audience || 'All Students & Faculty',
      r.uploadedBy || 'OSA',
      r.updated,
      String(r.downloadCount || 0),
      r.lastDownloadedAt || 'Never',
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    triggerTextDownload('WVSU_CAF_Resources_Download_Analytics.csv', csv, 'text/csv;charset=utf-8');
  };

  return (
    <div className="flex flex-col">
      {/* Crisp Enterprise Header Bar */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
                Campus Resources &amp; Downloads Hub
              </h1>
              <span className="px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                Live Download Monitoring
              </span>
            </div>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Central repository for lecture materials, official OSA forms, syllabi, checklists, and campus manuals — uploadable by Admins &amp; Faculty, downloadable by Students.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canUploadResources && (
              <>
                <button
                  type="button"
                  onClick={handleExportAnalytics}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-semibold cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-[#0B2E21]" />
                  <span>Export Stats CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowUploadPanel((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0B2E21] hover:bg-[#144432] text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  {showUploadPanel ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4 text-[#E8B93C]" />}
                  <span>{showUploadPanel ? 'Close Uploader' : 'Upload Resource'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 flex flex-col gap-5">
        {/* 4 Live Resource Monitoring KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Total Resources</span>
              <FolderOpen className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
              {metrics.totalResources}
            </div>
            <div className="text-[11.5px] text-slate-500">Verified downloadable files</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Total Downloads</span>
              <Download className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-emerald-800 tabular-nums">
              {metrics.totalDownloads.toLocaleString()}
            </div>
            <div className="text-[11.5px] text-emerald-700 font-medium">Tracked in real time</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Most Downloaded</span>
              <TrendingUp className="w-4 h-4 text-[#9A6B06]" />
            </div>
            <div className="mt-1.5 text-[13.5px] font-bold text-slate-900 truncate" title={metrics.mostPopular?.title}>
              {metrics.mostPopular ? metrics.mostPopular.title : '—'}
            </div>
            <div className="text-[11.5px] font-mono text-[#9A6B06] font-semibold mt-0.5">
              {metrics.mostPopular ? `${metrics.mostPopular.downloadCount} downloads` : 'No downloads yet'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between text-[12px] font-semibold text-slate-500">
              <span>Faculty &amp; Admin Uploaders</span>
              <Users className="w-4 h-4 text-[#0B2E21]" />
            </div>
            <div className="mt-1.5 font-mono text-[24px] font-bold text-slate-900 tabular-nums">
              {metrics.uniqueUploaders}
            </div>
            <div className="text-[11.5px] text-slate-500">Contributing offices &amp; faculty</div>
          </div>
        </div>

        {/* Admin & Faculty Drag-and-Drop Upload Panel */}
        {canUploadResources && showUploadPanel && (
          <form
            onSubmit={handleUploadSubmit}
            className="bg-white border-2 border-[#0B2E21]/30 rounded-lg shadow-sm p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-slate-900">Upload New Campus Resource</h2>
                <p className="text-[12.5px] text-slate-500">
                  Publish study guides, syllabi, forms, memos, or spreadsheets (PDF, DOCX, XLSX, PPTX, JPG, PNG, ZIP — up to 25 MB).
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">
                Uploading as {currentUser?.fullName}
              </span>
            </div>

            {/* Drag & Drop File Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFilePick(e.dataTransfer.files?.[0] || null);
              }}
              className={`rounded-lg border-2 border-dashed p-5 text-center transition-colors ${
                dragActive
                  ? 'border-[#0B2E21] bg-[#E8F2EC]/50'
                  : 'border-slate-300 bg-slate-50/70'
              }`}
            >
              <input
                ref={fileInputRef}
                id="resource-file-input"
                type="file"
                onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                className="hidden"
              />
              {uploadFile ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-slate-200 text-[13px] font-semibold text-slate-900">
                    <FileText className="w-4 h-4 text-[#0B2E21]" />
                    <span>{uploadFile.name}</span>
                    <span className="font-mono text-[11.5px] text-slate-400">
                      ({(uploadFile.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="text-[12px] font-semibold text-rose-700 hover:underline cursor-pointer"
                  >
                    Remove file
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload className="w-6 h-6 text-[#0B2E21]" />
                  <div className="text-[13px] text-slate-700">
                    Drag and drop a file here, or{' '}
                    <label
                      htmlFor="resource-file-input"
                      className="text-[#0B2E21] font-bold hover:underline cursor-pointer"
                    >
                      browse your computer
                    </label>
                  </div>
                  <div className="text-[11.5px] text-slate-400">
                    Supports PDF, DOCX, XLSX, PPTX, Images, CSV, TXT, ZIP (max 25 MB)
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-3 md:col-span-1 flex flex-col gap-1">
                <label htmlFor="res-title" className="text-[12px] font-semibold text-slate-700">
                  Resource Title *
                </label>
                <input
                  id="res-title"
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g., AGRI 101 Soil Science Lab Manual"
                  className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="res-cat" className="text-[12px] font-semibold text-slate-700">
                  Category
                </label>
                <select
                  id="res-cat"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as ResourceCategory)}
                  className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="res-audience" className="text-[12px] font-semibold text-slate-700">
                  Who Can Download
                </label>
                <select
                  id="res-audience"
                  value={uploadAudience}
                  onChange={(e) => setUploadAudience(e.target.value as ResourceAudience)}
                  className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
                >
                  <option value="All Students & Faculty">All Students &amp; Faculty</option>
                  <option value="Students Only">Students Only</option>
                  <option value="Faculty & Staff">Faculty &amp; Staff Only</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="res-desc" className="text-[12px] font-semibold text-slate-700">
                Short Description / Instructions (Optional)
              </label>
              <input
                id="res-desc"
                type="text"
                value={uploadDescription}
                onChange={(e) => setUploadDescription(e.target.value)}
                placeholder="Brief summary of what this file contains or how students should use it..."
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUploadPanel(false)}
                className="px-3.5 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-[12.5px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#E8B93C]" />
                <span>{uploading ? 'Uploading...' : 'Upload & Publish Resource'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Notice Toast */}
        {notice && (
          <div
            className={`rounded-md px-4 py-3 border text-[13px] flex items-center justify-between gap-3 ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
            <button type="button" onClick={() => setNotice(null)} className="underline text-[12px] cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Filter, Sort & Search Controls */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Resource Category Filter">
            {FILTER_OPTIONS.map((opt) => {
              const active = selectedCategory === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedCategory(opt.id)}
                  className={`px-2.5 py-1 rounded text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B2E21] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search resources by title, uploader, description, or file format..."
                aria-label="Search campus resources"
                className="w-full rounded-md border border-slate-300 bg-white text-[13px] pl-9 pr-3 py-1.5"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="res-sort" className="text-[12px] font-semibold text-slate-500">
                Sort:
              </label>
              <select
                id="res-sort"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="rounded-md border border-slate-300 bg-white text-[12.5px] font-medium px-2.5 py-1.5"
              >
                <option value="newest">Newest First</option>
                <option value="popular">Most Downloaded</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Multifunctional Resources Table with Live Download Monitoring */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="px-4 py-2.5">Resource &amp; Uploader</th>
                <th className="px-4 py-2.5">Category &amp; Access</th>
                <th className="px-4 py-2.5">File Info</th>
                <th className="px-4 py-2.5">Downloads</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredDocuments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[13px] text-slate-500">
                    No campus resources matched your search or category filter.
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((doc) => {
                  const Icon = getFileIcon(doc.format);
                  const canDelete =
                    currentUser &&
                    (currentUser.role === 'admin' ||
                      (currentUser.role === 'faculty' && doc.uploadedById === currentUser.id));
                  const barPct = Math.min(
                    100,
                    Math.max(4, Math.round(((doc.downloadCount || 0) / metrics.maxDownloads) * 100)),
                  );

                  return (
                    <tr key={doc.id} className="align-top">
                      <td className="px-4 py-3.5 max-w-md">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-md bg-[#E8F2EC] text-[#0B2E21] flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-slate-900 leading-snug">
                              {doc.title}
                            </div>
                            {doc.description && (
                              <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-2">
                                {doc.description}
                              </p>
                            )}
                            <div className="text-[11px] text-slate-400 mt-1">
                              Uploaded by <span className="font-medium text-slate-600">{doc.uploadedBy || 'OSA'}</span>
                              {doc.uploadedByRole ? ` (${doc.uploadedByRole})` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                          {doc.categoryLabel}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {doc.audience || 'All Students & Faculty'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-[12px] font-semibold text-slate-800">
                          {doc.format} • {doc.size}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 mt-0.5">{doc.updated}</div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap min-w-[145px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[12.5px] font-bold text-[#0B2E21] tabular-nums">
                            {doc.downloadCount || 0}
                          </span>
                          {canUploadResources && (
                            <button
                              type="button"
                              onClick={() => setInspectResource(doc)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0B2E21] cursor-pointer"
                              title="View recent download log"
                            >
                              <History className="w-3 h-3" />
                              <span>Log</span>
                            </button>
                          )}
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mt-1.5">
                          <div
                            className="h-full bg-[#0B2E21] rounded-full transition-all duration-300"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <div className="text-[10.5px] text-slate-400 mt-1">
                          {doc.lastDownloadedAt ? `Last: ${doc.lastDownloadedAt}` : 'No downloads yet'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canInlinePreview(doc) && (
                            <button
                              type="button"
                              disabled={busyDownloadId === doc.id}
                              onClick={() => void handleDownload(doc, true)}
                              title="Preview in new tab"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:border-[#0B2E21] text-slate-700 hover:text-[#0B2E21] text-[12px] font-semibold cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyDownloadId === doc.id}
                            onClick={() => void handleDownload(doc, false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[12px] font-semibold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#E8B93C]" />
                            <span>{busyDownloadId === doc.id ? 'Fetching...' : 'Download'}</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(doc)}
                              aria-label={`Delete ${doc.title}`}
                              title="Delete resource"
                              className="p-1.5 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Download Activity Log Modal (Admin & Faculty) */}
      {inspectResource && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  Download Monitoring Log
                </div>
                <h3 className="text-[15.5px] font-bold text-slate-900 truncate">
                  {inspectResource.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectResource(null)}
                className="p-1.5 rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-400">Total Downloads</div>
                  <div className="font-mono text-[22px] font-bold text-[#0B2E21] tabular-nums">
                    {inspectResource.downloadCount || 0}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-400">Last Activity</div>
                  <div className="font-mono text-[13px] font-semibold text-slate-800 mt-1">
                    {inspectResource.lastDownloadedAt || 'No downloads yet'}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="text-[12px] font-semibold text-slate-700">Recent Downloads</div>
                {!inspectResource.recentDownloaders || inspectResource.recentDownloaders.length === 0 ? (
                  <p className="text-[12.5px] text-slate-500 py-4 text-center border border-slate-200 rounded-md">
                    No individual downloader entries logged yet.
                  </p>
                ) : (
                  <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100">
                    {inspectResource.recentDownloaders.map((entry, idx) => (
                      <div key={`${entry.timestamp}-${idx}`} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px]">
                        <div>
                          <span className="font-semibold text-slate-900">{entry.name}</span>
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {entry.role}
                          </span>
                        </div>
                        <span className="font-mono text-[11.5px] text-slate-400">{entry.timestamp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectResource(null)}
                className="px-4 py-1.5 rounded-md bg-[#0B2E21] text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
