import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, GripVertical, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import type { CvData, ProjectEntry } from '../../types';
import cvService from '../../services/cv';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
}

const ProjectsEditor = ({ cvData, onCvUpdated }: Props) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [techStackText, setTechStackText] = useState('');
  const [url, setUrl] = useState('');
  const [adding, setAdding] = useState(false);

  // Edit modal state
  const [editingProj, setEditingProj] = useState<ProjectEntry | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editTechStack, setEditTechStack] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const projects = cvData.projects ?? [];

  const handleDrop = async (targetId: string) => {
    if (!cvData.id || !draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const ids = projects.map((p) => p._id ?? '').filter(Boolean);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextIds = [...ids];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);
    setDraggedId(null);

    const updated = await cvService.reorderSection(cvData.id, 'projects', nextIds);
    onCvUpdated(updated);
  };

  const openEditModal = (proj: ProjectEntry) => {
    setEditingProj(proj);
    setEditName(proj.name);
    setEditDesc(proj.description);
    setEditTechStack((proj.techStack ?? []).join(', '));
    setEditUrl(proj.url ?? '');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !editingProj?._id) return;
    setSavingEdit(true);
    try {
      const techStack = editTechStack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const updated = await cvService.updateSectionItem(
        cvData.id,
        'projects',
        editingProj._id,
        {
          name: editName.trim(),
          description: editDesc.trim(),
          techStack,
          url: editUrl.trim(),
        },
      );
      onCvUpdated(updated);
      setEditingProj(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !name.trim() || !description.trim()) return;
    setAdding(true);
    try {
      const techStack = techStackText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const updated = await cvService.addSectionItem<ProjectEntry>(
        cvData.id,
        'projects',
        {
          name: name.trim(),
          description: description.trim(),
          techStack,
          url: url.trim(),
          isVisible: true,
        },
      );
      onCvUpdated(updated);
      setName('');
      setDescription('');
      setTechStackText('');
      setUrl('');
    } finally {
      setAdding(false);
    }
  };

  const toggleVisible = async (project: ProjectEntry) => {
    if (!cvData.id || !project._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'projects',
      project._id,
      { isVisible: !project.isVisible },
    );
    onCvUpdated(updated);
  };

  const handleDelete = async (project: ProjectEntry) => {
    if (!cvData.id || !project._id) return;
    const updated = await cvService.deleteSectionItem(
      cvData.id,
      'projects',
      project._id,
    );
    onCvUpdated(updated);
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div>
        <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 700 }}>
          Projects
        </h3>
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Tag each project with its tech stack. Job Tailor automatically prioritizes and selects projects matching the job ad.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="card"
        style={{ display: 'grid', gap: '10px', background: 'var(--bg-subtle)' }}
      >
        <strong style={{ fontSize: '0.88rem' }}>Add Project</strong>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label className="field-label">Project Name</label>
            <input
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Data Pipeline Engine"
            />
          </div>
          <div>
            <label className="field-label">Tech Stack (comma-separated)</label>
            <input
              className="input"
              required
              value={techStackText}
              onChange={(e) => setTechStackText(e.target.value)}
              placeholder="e.g. Python, FastAPI, PostgreSQL, Docker"
            />
          </div>
        </div>
        <div>
          <label className="field-label">Project URL (optional)</label>
          <input
            className="input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/..."
          />
        </div>
        <div>
          <label className="field-label">Description</label>
          <textarea
            className="textarea"
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you built and the measurable impact..."
          />
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={adding}>
          <Plus size={14} /> Add Project
        </button>
      </form>

      <div style={{ display: 'grid', gap: '10px' }}>
        {projects.map((proj) => (
          <div
            key={proj._id}
            draggable
            onDragStart={() => setDraggedId(proj._id ?? null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => proj._id && void handleDrop(proj._id)}
            className={`card transition ${
              draggedId === proj._id ? 'opacity-50 ring-2 ring-indigo-400' : ''
            }`}
            style={{
              display: 'grid',
              gap: '6px',
              opacity: proj.isVisible ? 1 : 0.6,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="flex items-center gap-2">
                <span className="cursor-grab text-slate-400 hover:text-indigo-600" title="Drag to reorder">
                  <GripVertical size={15} />
                </span>
                <strong style={{ fontSize: '0.9rem' }}>{proj.name}</strong>
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditModal(proj)}
                  title="Edit project"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleVisible(proj)}
                >
                  {proj.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => handleDelete(proj)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {proj.techStack.map((tech, i) => (
                <span key={i} className="chip chip-accent">
                  {tech}
                </span>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {proj.description}
            </p>
          </div>
        ))}
      </div>

      {/* Edit Project Modal */}
      {editingProj && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Project"
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="m-0 text-base font-bold text-slate-900">
                Edit Project
              </h4>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingProj(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="grid gap-3">
              <div>
                <label className="field-label">Project Name</label>
                <input
                  className="input"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Tech Stack (comma-separated)</label>
                <input
                  className="input"
                  required
                  value={editTechStack}
                  onChange={(e) => setEditTechStack(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Project URL</label>
                <input
                  className="input"
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Description</label>
                <textarea
                  className="textarea"
                  rows={3}
                  required
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingProj(null)}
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

export default ProjectsEditor;
