import { useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CvData,
  WorkExperienceEntry,
  WorkExperienceVersion,
} from '../../types';
import cvService from '../../services/cv';
import BulletListEditor from './BulletListEditor';
import MonthYearPicker from './MonthYearPicker';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
}

const ExperienceEditor = ({ cvData, onCvUpdated }: Props) => {
  const [companyName, setCompanyName] = useState('');
  const [position, setPosition] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bullets, setBullets] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);

  // Drag-and-drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Edit Experience Modal state
  const [editingExp, setEditingExp] = useState<WorkExperienceEntry | null>(null);
  const [editCompany, setEditCompany] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editBullets, setEditBullets] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Version drawer & editing state per experience ID
  const [expandedVariantsId, setExpandedVariantsId] = useState<string | null>(
    null,
  );
  const [versionTargetId, setVersionTargetId] = useState<string | null>(null);
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null);
  const [versionName, setVersionName] = useState('');
  const [versionPosition, setVersionPosition] = useState('');
  const [versionKeywords, setVersionKeywords] = useState('');
  const [versionBullets, setVersionBullets] = useState<string[]>([]);

  const experiences = cvData.workExperience ?? [];

  const handleDrop = async (targetId: string) => {
    if (!cvData.id || !draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const ids = experiences.map((e) => e._id ?? '').filter(Boolean);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextIds = [...ids];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);
    setDraggedId(null);

    const updated = await cvService.reorderSection(
      cvData.id,
      'workExperience',
      nextIds,
    );
    onCvUpdated(updated);
  };

  const openEditModal = (exp: WorkExperienceEntry) => {
    setEditingExp(exp);
    setEditCompany(exp.companyName);
    setEditPosition(exp.position);
    setEditStartDate(exp.startDate);
    setEditEndDate(exp.endDate ?? '');
    setEditBullets([...(exp.jobDescription ?? [])]);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !editingExp?._id) return;
    setSavingEdit(true);
    try {
      const cleanedBullets = editBullets.map((b) => b.trim()).filter(Boolean);

      const updatedVersions = (editingExp.versions ?? []).map((v) =>
        v._id && v._id === editingExp.activeVersionId
          ? {
              ...v,
              position: editPosition.trim(),
              jobDescription: cleanedBullets,
            }
          : v,
      );

      const updated = await cvService.updateSectionItem(
        cvData.id,
        'workExperience',
        editingExp._id,
        {
          companyName: editCompany.trim(),
          position: editPosition.trim(),
          startDate: editStartDate.trim(),
          endDate: editEndDate.trim() || undefined,
          jobDescription: cleanedBullets,
          versions: updatedVersions,
        },
      );
      onCvUpdated(updated);
      setEditingExp(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddExperience = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !companyName.trim() || !position.trim()) return;
    setAdding(true);
    try {
      const cleanedBullets = bullets.map((b) => b.trim()).filter(Boolean);

      const defaultVersion: WorkExperienceVersion = {
        versionName: position.trim(),
        position: position.trim(),
        keywords: [],
        jobDescription: cleanedBullets,
      };

      const updated = await cvService.addSectionItem<WorkExperienceEntry>(
        cvData.id,
        'workExperience',
        {
          companyName: companyName.trim(),
          position: position.trim(),
          startDate: startDate.trim(),
          endDate: endDate.trim() || undefined,
          jobDescription: cleanedBullets,
          isVisible: true,
          versions: [defaultVersion],
        },
      );
      onCvUpdated(updated);
      setCompanyName('');
      setPosition('');
      setStartDate('');
      setEndDate('');
      setBullets([]);
    } finally {
      setAdding(false);
    }
  };

  const handleSwitchVersion = async (expId: string, versionId: string) => {
    if (!cvData.id) return;
    const updated = await cvService.switchExperienceVersion(
      cvData.id,
      expId,
      versionId,
    );
    onCvUpdated(updated);
  };

  const openVersionForm = (
    exp: WorkExperienceEntry,
    version?: WorkExperienceVersion,
  ) => {
    setVersionTargetId(exp._id ?? null);
    if (version) {
      setEditingVersionId(version._id ?? null);
      setVersionName(version.versionName);
      setVersionPosition(version.position ?? exp.position);
      setVersionKeywords((version.keywords ?? []).join(', '));
      setVersionBullets([...(version.jobDescription ?? [])]);
    } else {
      setEditingVersionId(null);
      setVersionName('');
      setVersionPosition(exp.position);
      setVersionKeywords('');
      setVersionBullets([]);
    }
  };

  const handleSaveVersion = async (e: FormEvent, exp: WorkExperienceEntry) => {
    e.preventDefault();
    if (!cvData.id || !exp._id || !versionName.trim()) return;

    const cleanedBullets = versionBullets.map((b) => b.trim()).filter(Boolean);
    const payload: WorkExperienceVersion = {
      ...(editingVersionId ? { _id: editingVersionId } : {}),
      versionName: versionName.trim(),
      position: versionPosition.trim() || exp.position,
      keywords: versionKeywords
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean),
      jobDescription: cleanedBullets,
    };

    const existingVersions = exp.versions ?? [];
    const updatedVersions = editingVersionId
      ? existingVersions.map((v) => (v._id === editingVersionId ? payload : v))
      : [...existingVersions, payload];

    const isEditingActive =
      editingVersionId && exp.activeVersionId === editingVersionId;

    const updated = await cvService.updateSectionItem(
      cvData.id,
      'workExperience',
      exp._id,
      {
        versions: updatedVersions,
        ...(isEditingActive
          ? {
              position: payload.position || exp.position,
              jobDescription: payload.jobDescription,
            }
          : {}),
      },
    );
    onCvUpdated(updated);
    setVersionTargetId(null);
    setEditingVersionId(null);
  };

  const toggleVisible = async (exp: WorkExperienceEntry) => {
    if (!cvData.id || !exp._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'workExperience',
      exp._id,
      { isVisible: !exp.isVisible },
    );
    onCvUpdated(updated);
  };

  const handleDelete = async (exp: WorkExperienceEntry) => {
    if (!cvData.id || !exp._id) return;
    const updated = await cvService.deleteSectionItem(
      cvData.id,
      'workExperience',
      exp._id,
    );
    onCvUpdated(updated);
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div>
        <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 700 }}>
          Work Experience & Role Versions
        </h3>
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Drag cards to reorder, edit individual bullet tasks, or maintain multiple role versions (e.g. &ldquo;Software Engineering&rdquo; vs &ldquo;Product Management&rdquo;).
        </p>
      </div>

      <div style={{ display: 'grid', gap: '12px' }}>
        {experiences.map((exp) => (
          <div
            key={exp._id}
            draggable
            onDragStart={() => setDraggedId(exp._id ?? null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => exp._id && void handleDrop(exp._id)}
            className={`card transition ${
              draggedId === exp._id ? 'opacity-50 ring-2 ring-indigo-400' : ''
            }`}
            style={{
              display: 'grid',
              gap: '10px',
              opacity: exp.isVisible ? 1 : 0.65,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div className="flex items-start gap-2">
                <span
                  className="mt-1 cursor-grab text-slate-400 hover:text-indigo-600"
                  title="Drag to reorder"
                >
                  <GripVertical size={16} />
                </span>
                <div>
                  <strong style={{ fontSize: '0.94rem' }}>{exp.position}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {exp.companyName} · {exp.startDate} – {exp.endDate || 'present'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    expandedVariantsId === exp._id
                      ? 'btn-primary'
                      : 'btn-secondary'
                  }`}
                  onClick={() =>
                    setExpandedVariantsId(
                      expandedVariantsId === exp._id
                        ? null
                        : (exp._id ?? null),
                    )
                  }
                  title="Manage role-specific versions of this job (e.g. Software Dev vs Product Manager)"
                >
                  <Layers size={13} />
                  {(exp.versions ?? []).length > 1
                    ? `${(exp.versions ?? []).length} Variants`
                    : 'Variants'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditModal(exp)}
                  title="Edit experience"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleVisible(exp)}
                  title={exp.isVisible ? 'Hide on CV' : 'Show on CV'}
                >
                  {exp.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => handleDelete(exp)}
                  title="Delete experience"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            {/* Collapsible Role Variants Drawer (hidden by default to keep editing clean) */}
            {expandedVariantsId === exp._id && (
              <div className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Role Variants — keep different bullet sets for the same job (e.g. Engineering vs Product Management)
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                  {(exp.versions ?? []).map((ver) => {
                    const isActive = Boolean(ver._id && exp.activeVersionId === ver._id);
                    return (
                      <div key={ver._id ?? ver.versionName} className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => exp._id && ver._id && handleSwitchVersion(exp._id, ver._id)}
                        >
                          {ver.versionName}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm !px-1.5"
                          onClick={() => openVersionForm(exp, ver)}
                          title={`Edit "${ver.versionName}" variant`}
                        >
                          <Pencil size={11} />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      versionTargetId === exp._id && !editingVersionId
                        ? setVersionTargetId(null)
                        : openVersionForm(exp)
                    }
                  >
                    <Plus size={12} /> Add Variant
                  </button>
                </div>
              </div>
            )}

            {/* Current bullets preview with visible bullet points */}
            {exp.jobDescription.length > 0 && (
              <ul className="m-0 list-disc space-y-1 pl-6 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {exp.jobDescription.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}

            {/* Add / Edit Version Form */}
            {versionTargetId === exp._id && (
              <form
                onSubmit={(e) => handleSaveVersion(e, exp)}
                style={{
                  padding: '12px',
                  background: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <strong style={{ fontSize: '0.84rem' }}>
                  {editingVersionId ? 'Edit Version' : `New Version for ${exp.companyName}`}
                </strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div>
                    <label className="field-label">Version Label</label>
                    <input
                      className="input"
                      required
                      value={versionName}
                      onChange={(e) => setVersionName(e.target.value)}
                      placeholder="e.g. Product Management"
                    />
                  </div>
                  <div>
                    <label className="field-label">Role Title Override</label>
                    <input
                      className="input"
                      value={versionPosition}
                      onChange={(e) => setVersionPosition(e.target.value)}
                      placeholder={exp.position}
                    />
                  </div>
                </div>
                <div>
                  <label className="field-label">Target Keywords (comma-separated)</label>
                  <input
                    className="input"
                    value={versionKeywords}
                    onChange={(e) => setVersionKeywords(e.target.value)}
                    placeholder="e.g. roadmap, agile, stakeholder, jira, kpi"
                  />
                </div>

                <BulletListEditor
                  label="Version Tasks / Achievements"
                  bullets={versionBullets}
                  onChange={setVersionBullets}
                />

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Save size={13} /> Save Version
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setVersionTargetId(null);
                      setEditingVersionId(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>

      {/* Add New Work Experience */}
      <form
        onSubmit={handleAddExperience}
        className="card"
        style={{ display: 'grid', gap: '12px', background: 'var(--bg-subtle)' }}
      >
        <strong style={{ fontSize: '0.9rem' }}>Add Work Experience</strong>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label className="field-label">Company Name</label>
            <input
              className="input"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Corp · Helsinki"
            />
          </div>
          <div>
            <label className="field-label">Position / Title</label>
            <input
              className="input"
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Software Developer"
            />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <MonthYearPicker
            label="Start Date"
            value={startDate}
            onChange={setStartDate}
            required
          />
          <MonthYearPicker
            label="End Date"
            value={endDate}
            onChange={setEndDate}
            allowPresent
          />
        </div>

        <BulletListEditor
          label="Tasks & Achievements"
          bullets={bullets}
          onChange={setBullets}
        />

        <button type="submit" className="btn btn-primary btn-sm" disabled={adding}>
          <Plus size={14} /> Add Experience
        </button>
      </form>

      {/* Edit Experience Modal */}
      {editingExp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Work Experience"
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="m-0 text-base font-bold text-slate-900">
                Edit Work Experience
              </h4>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingExp(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="grid gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="field-label">Company Name</label>
                  <input
                    className="input"
                    required
                    value={editCompany}
                    onChange={(e) => setEditCompany(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Position / Title</label>
                  <input
                    className="input"
                    required
                    value={editPosition}
                    onChange={(e) => setEditPosition(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MonthYearPicker
                  label="Start Date"
                  value={editStartDate}
                  onChange={setEditStartDate}
                  required
                />
                <MonthYearPicker
                  label="End Date"
                  value={editEndDate}
                  onChange={setEditEndDate}
                  allowPresent
                />
              </div>

              <BulletListEditor
                label="Tasks & Achievements"
                bullets={editBullets}
                onChange={setEditBullets}
              />

              <div className="mt-2 flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingExp(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={savingEdit}
                >
                  <Save size={14} /> {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExperienceEditor;
