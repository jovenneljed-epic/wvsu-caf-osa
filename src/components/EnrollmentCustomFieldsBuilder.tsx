import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  EnrollmentCustomField,
  EnrollmentFieldSection,
  EnrollmentFieldType,
} from '../types/osa';

export const ENROLLMENT_FIELD_SECTIONS: EnrollmentFieldSection[] = [
  'Personal Information',
  'Academic & Program',
  'Guardian & Emergency',
  'Additional Institutional Info',
];

const FIELD_TYPES: { value: EnrollmentFieldType; label: string }[] = [
  { value: 'text', label: 'Short Text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date Picker' },
  { value: 'select', label: 'Dropdown Select' },
  { value: 'textarea', label: 'Long Text / Notes' },
  { value: 'checkbox', label: 'Yes / No Checkbox' },
];

const SCHOOL_PRESET_FIELDS: Omit<EnrollmentCustomField, 'id'>[] = [
  {
    key: 'lrn',
    label: 'Learner Reference Number (LRN)',
    section: 'Academic & Program',
    type: 'text',
    placeholder: '12-digit DepEd LRN',
    required: false,
    showInTable: true,
    enabled: true,
  },
  {
    key: 'blood_type',
    label: 'Blood Type',
    section: 'Personal Information',
    type: 'select',
    options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
    required: false,
    showInTable: false,
    enabled: true,
  },
  {
    key: 'religion',
    label: 'Religion',
    section: 'Personal Information',
    type: 'text',
    placeholder: 'e.g., Roman Catholic',
    required: false,
    showInTable: false,
    enabled: true,
  },
  {
    key: 'previous_school',
    label: 'Last School Attended',
    section: 'Academic & Program',
    type: 'text',
    placeholder: 'Senior High School / Previous College',
    required: false,
    showInTable: false,
    enabled: true,
  },
  {
    key: 'four_ps_id',
    label: '4Ps / Pantawid Household ID',
    section: 'Additional Institutional Info',
    type: 'text',
    placeholder: 'Leave blank if N/A',
    required: false,
    showInTable: false,
    enabled: true,
  },
  {
    key: 'special_classification',
    label: 'IP / PWD / Solo Parent Tag',
    section: 'Additional Institutional Info',
    type: 'select',
    options: ['None', 'Indigenous Peoples (IP)', 'Person with Disability (PWD)', 'Solo Parent', 'Working Student'],
    required: false,
    showInTable: true,
    enabled: true,
  },
  {
    key: 'civil_status',
    label: 'Civil Status',
    section: 'Personal Information',
    type: 'select',
    options: ['Single', 'Married', 'Widowed', 'Separated'],
    required: false,
    showInTable: false,
    enabled: true,
  },
];

function slugifyFieldKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

/**
 * Reusable dynamic field input rendered inside both "Enroll New Student"
 * and "Edit Student Record" forms.
 */
export function DynamicEnrollmentFieldInput({
  field,
  value,
  onChange,
  idPrefix = 'dyn',
}: {
  field: EnrollmentCustomField;
  value: string;
  onChange: (nextVal: string) => void;
  idPrefix?: string;
}) {
  const inputId = `${idPrefix}-${field.key}`;

  if (field.type === 'checkbox') {
    const checked = value === 'Yes' || value === 'true';
    return (
      <div className="flex flex-col justify-end gap-1">
        <span className="text-[12px] font-semibold text-slate-700">
          {field.label}
          {field.required ? ' *' : ''}
        </span>
        <label
          htmlFor={inputId}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-800 cursor-pointer"
        >
          <input
            id={inputId}
            type="checkbox"
            checked={checked}
            required={field.required}
            onChange={(e) => onChange(e.target.checked ? 'Yes' : 'No')}
            className="w-4 h-4 accent-[#0B2E21]"
          />
          <span>{checked ? 'Yes' : 'No'}</span>
        </label>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
      <label htmlFor={inputId} className="text-[12px] font-semibold text-slate-700">
        {field.label}
        {field.required ? ' *' : ''}
      </label>

      {field.type === 'select' ? (
        <select
          id={inputId}
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2 text-slate-900"
        >
          <option value="">-- Select {field.label} --</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea
          id={inputId}
          rows={2}
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
          className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2 text-slate-900"
        />
      ) : (
        <input
          id={inputId}
          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || ''}
          className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2 text-slate-900"
        />
      )}
    </div>
  );
}

interface EnrollmentCustomFieldsBuilderProps {
  fields: EnrollmentCustomField[];
  onSaveSchema: (nextFields: EnrollmentCustomField[]) => Promise<void>;
}

export function EnrollmentCustomFieldsBuilder({
  fields,
  onSaveSchema,
}: EnrollmentCustomFieldsBuilderProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [section, setSection] = useState<EnrollmentFieldSection>('Additional Institutional Info');
  const [type, setType] = useState<EnrollmentFieldType>('text');
  const [placeholder, setPlaceholder] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [required, setRequired] = useState(false);
  const [showInTable, setShowInTable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setKey('');
    setKeyTouched(false);
    setSection('Additional Institutional Info');
    setType('text');
    setPlaceholder('');
    setOptionsText('');
    setRequired(false);
    setShowInTable(false);
  };

  const persist = async (next: EnrollmentCustomField[], msg: string) => {
    setSaving(true);
    setLocalNotice(null);
    try {
      await onSaveSchema(next);
      setLocalNotice(msg);
      setTimeout(() => setLocalNotice((c) => (c === msg ? null : c)), 4500);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) return;
    const cleanKey = slugifyFieldKey(key.trim() || cleanLabel) || `custom_${Date.now()}`;
    const parsedOptions =
      type === 'select'
        ? optionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : [];

    if (editingId) {
      const next = fields.map((f) =>
        f.id === editingId
          ? {
              ...f,
              label: cleanLabel,
              key: cleanKey,
              section,
              type,
              placeholder: placeholder.trim(),
              options: parsedOptions,
              required,
              showInTable,
            }
          : f,
      );
      await persist(next, `Updated enrollment field "${cleanLabel}".`);
    } else {
      const created: EnrollmentCustomField = {
        id: `fld-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
        key: cleanKey,
        label: cleanLabel,
        section,
        type,
        placeholder: placeholder.trim(),
        options: parsedOptions,
        required,
        showInTable,
        enabled: true,
      };
      await persist([...fields, created], `Added enrollment field "${cleanLabel}" — now live in forms, masterlist & CSV!`);
    }
    resetForm();
  };

  const handleAddPreset = async (preset: Omit<EnrollmentCustomField, 'id'>) => {
    if (fields.some((f) => f.key === preset.key)) {
      setLocalNotice(`"${preset.label}" is already in your enrollment schema.`);
      return;
    }
    const created: EnrollmentCustomField = {
      ...preset,
      id: `fld-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
    };
    await persist([...fields, created], `Added preset field "${preset.label}" to your enrollment form.`);
  };

  const handleStartEdit = (f: EnrollmentCustomField) => {
    setEditingId(f.id);
    setLabel(f.label);
    setKey(f.key);
    setKeyTouched(true);
    setSection(f.section);
    setType(f.type);
    setPlaceholder(f.placeholder || '');
    setOptionsText((f.options || []).join(', '));
    setRequired(f.required);
    setShowInTable(Boolean(f.showInTable));
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[index], next[target]] = [next[target], next[index]];
    await persist(next, 'Reordered custom enrollment fields.');
  };

  const handleToggleEnabled = async (f: EnrollmentCustomField) => {
    const next = fields.map((item) =>
      item.id === f.id ? { ...item, enabled: !item.enabled } : item,
    );
    await persist(
      next,
      `${!f.enabled ? 'Enabled' : 'Disabled'} field "${f.label}". Existing student values remain safely preserved.`,
    );
  };

  const handleToggleTable = async (f: EnrollmentCustomField) => {
    const next = fields.map((item) =>
      item.id === f.id ? { ...item, showInTable: !item.showInTable } : item,
    );
    await persist(
      next,
      `${!f.showInTable ? 'Pinned' : 'Hidden'} "${f.label}" in the Student Masterlist table.`,
    );
  };

  const handleDelete = async (f: EnrollmentCustomField) => {
    const ok = window.confirm(
      `Remove custom field "${f.label}" from the Enrollment form? (Historical values already saved on student records are preserved safely in the database.)`,
    );
    if (!ok) return;
    const next = fields.filter((item) => item.id !== f.id);
    await persist(next, `Removed field "${f.label}" from active enrollment forms.`);
    if (editingId === f.id) resetForm();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 5 Cols: Add / Edit Custom Field Form + Quick Presets */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-lg shadow-xs p-5 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0B2E21]" />
              <h2 className="text-[15px] font-bold text-slate-900">
                {editingId ? 'Edit Enrollment Field' : 'Add Scalable Custom Field'}
              </h2>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-[12px] text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>

          <p className="text-[12.5px] text-slate-500">
            Any field you add here automatically appears in <strong>Enroll New Student</strong>, <strong>Edit Student</strong>, <strong>Student Masterlist search</strong>, <strong>CSV Export</strong>, and <strong>Bulk CSV Import</strong> — no coding or SQL changes needed.
          </p>

          <div className="flex flex-col gap-1">
            <label htmlFor="cf-label" className="text-[12px] font-semibold text-slate-700">
              Field Label *
            </label>
            <input
              id="cf-label"
              type="text"
              required
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (!keyTouched) setKey(slugifyFieldKey(e.target.value));
              }}
              placeholder="e.g., Learner Reference Number (LRN)"
              className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="cf-key" className="text-[12px] font-semibold text-slate-700">
                CSV / Database Key
              </label>
              <input
                id="cf-key"
                type="text"
                value={key}
                onChange={(e) => {
                  setKeyTouched(true);
                  setKey(e.target.value);
                }}
                placeholder="auto_generated_key"
                className="rounded-md border border-slate-300 bg-slate-50 font-mono text-[12px] px-3 py-2"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="cf-type" className="text-[12px] font-semibold text-slate-700">
                Input Type
              </label>
              <select
                id="cf-type"
                value={type}
                onChange={(e) => setType(e.target.value as EnrollmentFieldType)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="cf-section" className="text-[12px] font-semibold text-slate-700">
              Form Section
            </label>
            <select
              id="cf-section"
              value={section}
              onChange={(e) => setSection(e.target.value as EnrollmentFieldSection)}
              className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
            >
              {ENROLLMENT_FIELD_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {type === 'select' ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="cf-opts" className="text-[12px] font-semibold text-slate-700">
                Dropdown Options (comma-separated) *
              </label>
              <input
                id="cf-opts"
                type="text"
                required
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                placeholder="e.g., A+, A-, B+, B-, O+, O-, AB+"
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              />
            </div>
          ) : type !== 'checkbox' && type !== 'date' ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="cf-placeholder" className="text-[12px] font-semibold text-slate-700">
                Placeholder Hint (Optional)
              </label>
              <input
                id="cf-placeholder"
                type="text"
                value={placeholder}
                onChange={(e) => setPlaceholder(e.target.value)}
                placeholder="Helpful example for enrollment staff..."
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-[12.5px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
                className="w-4 h-4 accent-[#0B2E21]"
              />
              <span>Required field when enrolling new students</span>
            </label>
            <label className="inline-flex items-center gap-2 text-[12.5px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showInTable}
                onChange={(e) => setShowInTable(e.target.checked)}
                className="w-4 h-4 accent-[#0B2E21]"
              />
              <span>Pin as a visible column in Student Masterlist table</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold px-4 py-2.5 rounded-md cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 text-[#E8B93C]" />}
            <span>{editingId ? 'Save Field Changes' : 'Add Field to Enrollment Form'}</span>
          </button>
        </form>

        {/* Quick 1-Click School Field Presets */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#0B2E21]">
            <Sparkles className="w-3.5 h-3.5 text-[#9A6B06]" />
            <span>Quick-Add University Presets</span>
          </div>
          <p className="text-[12px] text-slate-500">
            Click any common Philippine university field below to add it instantly:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SCHOOL_PRESET_FIELDS.map((preset) => {
              const exists = fields.some((f) => f.key === preset.key);
              return (
                <button
                  key={preset.key}
                  type="button"
                  disabled={saving || exists}
                  onClick={() => void handleAddPreset(preset)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors ${
                    exists
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-default'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-[#0B2E21] hover:text-[#0B2E21] cursor-pointer'
                  }`}
                >
                  {exists ? <CheckCircle2 className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 7 Cols: Active Custom Enrollment Schema List */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-slate-900">
              Active Custom Enrollment Fields ({fields.length})
            </h3>
            <p className="text-[12px] text-slate-500">
              Stored live in your Somee SQL Server schema — reorder, edit, toggle, or pin to Masterlist anytime.
            </p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-[#E8F2EC] text-[#0B2E21] font-semibold">
            {fields.filter((f) => f.enabled).length} Enabled
          </span>
        </div>

        {localNotice && (
          <div className="mx-5 mt-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2.5 text-[12.5px] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{localNotice}</span>
          </div>
        )}

        <div className="p-5 flex flex-col gap-3">
          {fields.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center flex flex-col items-center gap-2">
              <SlidersHorizontal className="w-7 h-7 text-slate-300" />
              <div className="text-[13.5px] font-semibold text-slate-700">No custom enrollment fields yet</div>
              <p className="text-[12.5px] text-slate-500 max-w-md">
                Core student fields (Name, ID, Program, Year, Address, Guardian, Login Account) are built in. Use the form or click any preset on the left to add extra fields like <strong>LRN</strong>, <strong>Blood Type</strong>, <strong>Religion</strong>, or <strong>4Ps ID</strong>.
              </p>
            </div>
          ) : (
            fields.map((f, idx) => (
              <div
                key={f.id}
                className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  f.enabled ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-65'
                }`}
              >
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[13.5px] text-slate-900">{f.label}</span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {f.key}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E8F2EC] text-[#0B2E21] font-semibold">
                      {f.type}
                    </span>
                    {f.required && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                        Required
                      </span>
                    )}
                    {f.showInTable && (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                        <Table2 className="w-3 h-3" />
                        <span>Masterlist Column</span>
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-slate-500">
                    Section: <strong className="text-slate-700">{f.section}</strong>
                    {f.type === 'select' && f.options && f.options.length > 0 && (
                      <span> • Options: {f.options.join(', ')}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={saving || idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    title="Move up"
                    className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 text-slate-600 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || idx === fields.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    title="Move down"
                    className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 text-slate-600 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleToggleTable(f)}
                    title={f.showInTable ? 'Unpin from Masterlist table' : 'Pin as Masterlist table column'}
                    className={`p-1.5 rounded border cursor-pointer ${
                      f.showInTable
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleToggleEnabled(f)}
                    title={f.enabled ? 'Disable field' : 'Enable field'}
                    className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                  >
                    {f.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleStartEdit(f)}
                    title="Edit field"
                    className="p-1.5 rounded border border-slate-200 bg-white hover:border-[#0B2E21] text-slate-700 hover:text-[#0B2E21] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete(f)}
                    title="Delete field"
                    className="p-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
