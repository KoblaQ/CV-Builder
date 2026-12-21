import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type { CustomSectionEntry, CustomSectionItem, CvData } from '../../types';
import cvService from '../../services/cv';
import BulletListEditor from './BulletListEditor';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
}

const BUILTIN_SECTIONS: { key: string; label: string }[] = [
  { key: 'aboutMe', label: 'Profile / Summary' },
  { key: 'workExperience', label: 'Work Experience' },
  { key: 'skills', label: 'Skills & Languages' },
  { key: 'projects', label: 'Projects' },
  { key: 'education', label: 'Education' },
  { key: 'certificates', label: 'Certifications' },
];

const SectionsManager = ({ cvData, onCvUpdated }: Props) => {
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [addingSection, setAddingSection] = useState(false);

  // Adding an item inside a custom section
  const [activeCustomId, setActiveCustomId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState('');
  const [itemSubtitle, setItemSubtitle] = useState('');
  const [itemDate, setItemDate] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemBullets, setItemBullets] = useState<string[]>([]);

  const visibility = cvData.sectionVisibility ?? {};
  const isSectionVisible = (key: string) => visibility[key] !== false;

  const toggleBuiltinSection = async (key: string) => {
    if (!cvData.id) return;
    const nextVisibility = {
      ...visibility,
      [key]: !isSectionVisible(key),
    };
    const updated = await cvService.updateMeta(cvData.id, {
      sectionVisibility: nextVisibility,
    });
    onCvUpdated(updated);
  };

  const handleAddCustomSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !newSectionTitle.trim()) return;
    setAddingSection(true);
    try {
      const updated = await cvService.addSectionItem<CustomSectionEntry>(
        cvData.id,
        'customSections',
        {
          title: newSectionTitle.trim(),
          isVisible: true,
          items: [],
        },
      );
      onCvUpdated(updated);
      setNewSectionTitle('');
    } finally {
      setAddingSection(false);
    }
  };

  const toggleCustomSectionVisible = async (section: CustomSectionEntry) => {
    if (!cvData.id || !section._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'customSections',
      section._id,
      { isVisible: !section.isVisible },
    );
    onCvUpdated(updated);
  };

  const deleteCustomSection = async (section: CustomSectionEntry) => {
    if (!cvData.id || !section._id) return;
    const updated = await cvService.deleteSectionItem(
      cvData.id,
      'customSections',
      section._id,
    );
    onCvUpdated(updated);
  };

  const handleAddItemToCustomSection = async (
    e: FormEvent,
    section: CustomSectionEntry,
  ) => {
    e.preventDefault();
    if (!cvData.id || !section._id || !itemTitle.trim()) return;

    const newItem: CustomSectionItem = {
      title: itemTitle.trim(),
      subtitle: itemSubtitle.trim() || undefined,
      dateRange: itemDate.trim() || undefined,
      description: itemDesc.trim() || undefined,
      bullets: itemBullets.map((b) => b.trim()).filter(Boolean),
    };

    const updated = await cvService.updateSectionItem(
      cvData.id,
      'customSections',
      section._id,
      { items: [...(section.items ?? []), newItem] },
    );
    onCvUpdated(updated);
    setItemTitle('');
    setItemSubtitle('');
    setItemDate('');
    setItemDesc('');
    setItemBullets([]);
    setActiveCustomId(null);
  };

  const handleDeleteItemFromCustomSection = async (
    section: CustomSectionEntry,
    index: number,
  ) => {
    if (!cvData.id || !section._id) return;
    const nextItems = (section.items ?? []).filter((_, i) => i !== index);
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'customSections',
      section._id,
      { items: nextItems },
    );
    onCvUpdated(updated);
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      {/* Built-in Sections Visibility */}
      <section style={{ display: 'grid', gap: '10px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 700 }}>
            CV Sections Visibility
          </h3>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Hide any built-in section completely from both the live CV preview and the exported PDF.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          {BUILTIN_SECTIONS.map((sec) => {
            const visible = isSectionVisible(sec.key);
            return (
              <div
                key={sec.key}
                className="card"
                style={{
                  padding: '10px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  opacity: visible ? 1 : 0.6,
                }}
              >
                <strong style={{ fontSize: '0.88rem' }}>{sec.label}</strong>
                <button
                  type="button"
                  className={`btn btn-sm ${visible ? 'btn-secondary' : 'btn-ghost'}`}
                  onClick={() => toggleBuiltinSection(sec.key)}
                >
                  {visible ? <Eye size={14} /> : <EyeOff size={14} />}
                  {visible ? 'Visible' : 'Hidden'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Sections */}
      <section style={{ display: 'grid', gap: '12px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 700 }}>
            Custom Sections
          </h3>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Add custom sections tailored to your career (e.g. Volunteering, Publications, Awards, Leadership, Speaking).
          </p>
        </div>

        <form onSubmit={handleAddCustomSection} className="flex gap-2">
          <input
            className="input"
            required
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            placeholder="New section title (e.g. Volunteering, Publications, Awards)"
          />
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={addingSection}
          >
            <Plus size={14} /> Add Section
          </button>
        </form>

        <div style={{ display: 'grid', gap: '12px' }}>
          {(cvData.customSections ?? []).map((section) => (
            <div
              key={section._id}
              className="card"
              style={{
                display: 'grid',
                gap: '10px',
                opacity: section.isVisible ? 1 : 0.6,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
                  {section.title}
                </strong>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setActiveCustomId(
                        activeCustomId === section._id
                          ? null
                          : (section._id ?? null),
                      )
                    }
                  >
                    <Plus size={13} /> Add Item
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => toggleCustomSectionVisible(section)}
                    title={section.isVisible ? 'Hide section' : 'Show section'}
                  >
                    {section.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => deleteCustomSection(section)}
                    title="Delete section"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {(section.items ?? []).length > 0 && (
                <div className="grid gap-2">
                  {section.items.map((item, idx) => (
                    <div
                      key={item._id ?? idx}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/70"
                    >
                      <div>
                        <strong>{item.title}</strong>
                        {item.subtitle && (
                          <span className="text-slate-500"> · {item.subtitle}</span>
                        )}
                        {item.dateRange && (
                          <span className="ml-2 text-slate-400">({item.dateRange})</span>
                        )}
                        {item.description && (
                          <p className="mb-0 mt-1 text-slate-600 dark:text-slate-300">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm !px-1.5"
                        onClick={() =>
                          handleDeleteItemFromCustomSection(section, idx)
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {activeCustomId === section._id && (
                <form
                  onSubmit={(e) => handleAddItemToCustomSection(e, section)}
                  className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      className="input"
                      required
                      value={itemTitle}
                      onChange={(e) => setItemTitle(e.target.value)}
                      placeholder="Title (e.g. Tech Mentor)"
                    />
                    <input
                      className="input"
                      value={itemSubtitle}
                      onChange={(e) => setItemSubtitle(e.target.value)}
                      placeholder="Organization / Subtitle (optional)"
                    />
                  </div>
                  <input
                    className="input"
                    value={itemDate}
                    onChange={(e) => setItemDate(e.target.value)}
                    placeholder="Date range (e.g. 01/2024 – present)"
                  />
                  <textarea
                    className="textarea"
                    rows={2}
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Short description (optional)"
                  />
                  <BulletListEditor
                    label="Bullet Points (optional)"
                    bullets={itemBullets}
                    onChange={setItemBullets}
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="btn btn-primary btn-sm">
                      Save Item
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveCustomId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default SectionsManager;
