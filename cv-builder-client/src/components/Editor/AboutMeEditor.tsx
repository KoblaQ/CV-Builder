import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import type { AboutMeEntry, CvData } from '../../types';
import cvService from '../../services/cv';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
}

const AboutMeEditor = ({ cvData, onCvUpdated }: Props) => {
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [adding, setAdding] = useState(false);

  // Edit modal state
  const [editingItem, setEditingItem] = useState<AboutMeEntry | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditModal = (item: AboutMeEntry) => {
    setEditingItem(item);
    setEditRole(item.role);
    setEditDescription(item.description);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !editingItem?._id) return;
    setSavingEdit(true);
    try {
      const updated = await cvService.updateSectionItem(
        cvData.id,
        'aboutMe',
        editingItem._id,
        {
          role: editRole.trim(),
          description: editDescription.trim(),
        },
      );
      onCvUpdated(updated);
      setEditingItem(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !role.trim() || !description.trim()) return;
    setAdding(true);
    try {
      const updated = await cvService.addSectionItem<AboutMeEntry>(
        cvData.id,
        'aboutMe',
        {
          role: role.trim(),
          description: description.trim(),
          isVisible: true,
        },
      );
      onCvUpdated(updated);
      setRole('');
      setDescription('');
    } finally {
      setAdding(false);
    }
  };

  const toggleVisible = async (item: AboutMeEntry) => {
    if (!cvData.id || !item._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'aboutMe',
      item._id,
      { isVisible: !item.isVisible },
    );
    onCvUpdated(updated);
  };

  const handleDelete = async (item: AboutMeEntry) => {
    if (!cvData.id || !item._id) return;
    const updated = await cvService.deleteSectionItem(
      cvData.id,
      'aboutMe',
      item._id,
    );
    onCvUpdated(updated);
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div>
        <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 700 }}>
          Professional Summaries (Role Versions)
        </h3>
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Create or edit summaries for different target roles (e.g. Software Developer vs Product Manager). Job Tailor automatically picks the best match.
        </p>
      </div>

      <div style={{ display: 'grid', gap: '10px' }}>
        {(cvData.aboutMe ?? []).map((item) => (
          <div
            key={item._id}
            className="card"
            style={{
              display: 'grid',
              gap: '8px',
              opacity: item.isVisible ? 1 : 0.65,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: '0.9rem' }}>{item.role}</strong>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditModal(item)}
                  title="Edit summary"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleVisible(item)}
                >
                  {item.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                  {item.isVisible ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => handleDelete(item)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
              {item.description}
            </p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleAdd}
        className="card"
        style={{ display: 'grid', gap: '10px', background: 'var(--bg-subtle)' }}
      >
        <strong style={{ fontSize: '0.88rem' }}>Add New Summary</strong>
        <div>
          <label className="field-label">Target Role</label>
          <input
            className="input"
            required
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Product Manager"
          />
        </div>
        <div>
          <label className="field-label">Summary Text</label>
          <textarea
            className="textarea"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write a concise summary tailored to this role..."
          />
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={adding}>
          <Plus size={14} /> Add Summary
        </button>
      </form>

      {/* Edit Summary Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Summary"
        >
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="m-0 text-base font-bold text-slate-900">
                Edit Summary
              </h4>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingItem(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="grid gap-3">
              <div>
                <label className="field-label">Target Role</label>
                <input
                  className="input"
                  required
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Summary Text</label>
                <textarea
                  className="textarea leading-relaxed"
                  rows={8}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingItem(null)}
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

export default AboutMeEditor;
