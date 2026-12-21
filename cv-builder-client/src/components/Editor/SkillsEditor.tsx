import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bold,
  Eye,
  EyeOff,
  Filter,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { CvData, SkillEntry } from '../../types';
import cvService from '../../services/cv';
import { apiClient } from '../../services/api';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
  tailorBoldSkillIds?: string[];
  jobAdBoldEnabled?: boolean;
  onToggleJobAdBold?: (nextEnabled: boolean) => void;
}

const DEFAULT_CATEGORIES = [
  'Programming Languages',
  'Frameworks & Libraries',
  'Databases',
  'Cloud & Tools',
  'Testing & Quality',
  'Product & Process',
  'Additional Skills',
];

const ADD_NEW_CATEGORY_VALUE = '__ADD_NEW_CATEGORY__';

// Only true spelling/casing aliases of the EXACT same skill (never cross-link separate skills)
const ATS_VARIANT_GROUPS: string[][] = [
  ['Node.js', 'NodeJS', 'NODEJS', 'node.js', 'Node'],
  ['React', 'React.js', 'ReactJS', 'REACT'],
  ['Next.js', 'NextJS', 'next.js'],
  ['Vue', 'Vue.js', 'VueJS'],
  ['Angular', 'AngularJS'],
  ['JavaScript', 'JS', 'ECMAScript'],
  ['TypeScript', 'TS'],
  ['Python', 'Python 3'],
  ['PostgreSQL', 'Postgres', 'PSQL'],
  ['MongoDB', 'Mongo'],
  ['Express', 'Express.js', 'ExpressJS'],
  ['CI/CD', 'CICD', 'Continuous Integration'],
  ['Kubernetes', 'K8s'],
  ['Tailwind CSS', 'TailwindCSS', 'Tailwind'],
  ['REST API', 'RESTful APIs', 'REST'],
  ['GraphQL', 'GQL'],
  ['Docker', 'Containerization'],
  ['AWS', 'Amazon Web Services'],
  ['GCP', 'Google Cloud'],
  ['Microsoft Azure', 'Azure'],
  ['Agile/Scrum', 'Agile', 'Scrum'],
  ['UI/UX', 'UX/UI', 'User Experience'],
  ['C#', 'CSharp'],
  ['C++', 'CPP'],
  ['Go', 'Golang'],
];

function getAtsWordingOptions(
  skill: SkillEntry,
  allSkills: SkillEntry[],
): string[] {
  const canonicalLower = skill.name.trim().toLowerCase();
  const otherSkillNames = new Set(
    allSkills
      .filter((s) => s._id !== skill._id)
      .flatMap((s) => [s.name, s.displayName ?? ''])
      .map((n) => n.trim().toLowerCase())
      .filter(Boolean),
  );

  const options: string[] = [];
  const seenExact = new Set<string>();

  const pushIfValid = (val: string, allowOwn = false) => {
    const clean = val.trim();
    if (!clean || seenExact.has(clean)) return;
    // Never offer a variation that collides with another distinct skill's name
    if (!allowOwn && otherSkillNames.has(clean.toLowerCase())) return;
    seenExact.add(clean);
    options.push(clean);
  };

  pushIfValid(skill.name, true);
  if (skill.displayName) pushIfValid(skill.displayName, true);

  // Match ATS_VARIANT_GROUPS ONLY against the skill's own canonical name
  for (const group of ATS_VARIANT_GROUPS) {
    if (group.some((item) => item.toLowerCase() === canonicalLower)) {
      group.forEach((item) => pushIfValid(item));
    }
  }

  for (const kw of skill.keywords ?? []) {
    pushIfValid(kw);
  }

  return options;
}

const SkillsEditor = ({
  cvData,
  onCvUpdated,
  tailorBoldSkillIds = [],
  jobAdBoldEnabled = true,
  onToggleJobAdBold,
}: Props) => {
  // Collapsible Add Skill panel
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('Programming Languages');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [addingCustomCategory, setAddingCustomCategory] = useState(false);
  const [keywordsText, setKeywordsText] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [actionWarning, setActionWarning] = useState<string | null>(null);

  // Categories fetched from DB + local CV
  const [dbCategories, setDbCategories] = useState<string[]>([]);

  // Search, filter & priority state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [priorityCategory, setPriorityCategory] = useState<string>('NONE');

  // Inline "+ Add Variation" state per skill ID
  const [variantInputSkillId, setVariantInputSkillId] = useState<string | null>(
    null,
  );
  const [newVariantText, setNewVariantText] = useState('');

  // Edit modal state
  const [editingSkill, setEditingSkill] = useState<SkillEntry | null>(null);
  const [editName, setEditName] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAddingCustomCategory, setEditAddingCustomCategory] =
    useState(false);
  const [editCustomCategoryInput, setEditCustomCategoryInput] = useState('');
  const [editKeywords, setEditKeywords] = useState('');
  const [editNewVariant, setEditNewVariant] = useState('');
  const [editVisible, setEditVisible] = useState(true);
  const [editBold, setEditBold] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const skillsList = useMemo(() => cvData.skills ?? [], [cvData.skills]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data } = await apiClient.get<{ name: string }[]>(
          '/skillsCategories',
        );
        if (Array.isArray(data)) {
          setDbCategories(data.map((c) => c.name).filter(Boolean));
        }
      } catch {
        // Fallback silently to defaults + CV categories
      }
    };
    void loadCategories();
  }, []);

  const availableCategories = useMemo(() => {
    const set = new Set<string>([
      ...DEFAULT_CATEGORIES,
      ...dbCategories,
      ...skillsList.map((s) => s.categoryId).filter(Boolean),
    ]);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [dbCategories, skillsList]);

  const persistCategoryIfNew = async (catName: string) => {
    const trimmed = catName.trim();
    if (!trimmed) return;
    if (!dbCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setDbCategories((prev) => [...prev, trimmed]);
      try {
        await apiClient.post('/skillsCategories', { name: trimmed });
      } catch {
        // Non-blocking
      }
    }
  };

  const findConflictingSkill = (
    candidate: string,
    ignoreSkillId?: string,
  ): SkillEntry | undefined => {
    const lower = candidate.trim().toLowerCase();
    return skillsList.find(
      (s) =>
        s._id !== ignoreSkillId &&
        (s.name.toLowerCase() === lower ||
          (s.displayName && s.displayName.toLowerCase() === lower)),
    );
  };

  // Filter (matching skill name, displayName, category, AND variations), sort A-Z, split Visible vs Hidden
  const { visibleSkills, hiddenSkills } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = skillsList.filter((skill) => {
      if (filterCategory !== 'ALL' && skill.categoryId !== filterCategory) {
        return false;
      }
      if (!q) return true;
      const atsOptions = getAtsWordingOptions(skill, skillsList);
      const haystack = [
        skill.name,
        skill.displayName ?? '',
        skill.categoryId,
        ...(skill.keywords ?? []),
        ...atsOptions,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sortFn = (a: SkillEntry, b: SkillEntry) => {
      if (priorityCategory !== 'NONE') {
        const aPrio = a.categoryId === priorityCategory ? 1 : 0;
        const bPrio = b.categoryId === priorityCategory ? 1 : 0;
        if (aPrio !== bPrio) return bPrio - aPrio;
      }
      return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    };

    const visible = filtered.filter((s) => s.isVisible).sort(sortFn);
    const hidden = filtered.filter((s) => !s.isVisible).sort(sortFn);
    return { visibleSkills: visible, hiddenSkills: hidden };
  }, [skillsList, searchQuery, filterCategory, priorityCategory]);

  const openEditModal = (skill: SkillEntry) => {
    setEditingSkill(skill);
    setEditName(skill.name);
    setEditDisplayName(skill.displayName || skill.name);
    setEditCategory(skill.categoryId);
    setEditAddingCustomCategory(false);
    setEditCustomCategoryInput('');
    setEditKeywords((skill.keywords ?? []).join(', '));
    setEditNewVariant('');
    setEditVisible(skill.isVisible);
    setEditBold(Boolean(skill.isBold));
    setEditError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !editingSkill?._id || !editName.trim()) return;
    setEditError(null);

    const finalName = editName.trim();
    const finalDisplay = editDisplayName.trim() || finalName;

    const nameConflict = findConflictingSkill(finalName, editingSkill._id);
    if (nameConflict) {
      setEditError(`Another skill ("${nameConflict.name}") already uses "${finalName}".`);
      return;
    }
    const displayConflict = findConflictingSkill(finalDisplay, editingSkill._id);
    if (displayConflict) {
      setEditError(
        `Another skill ("${displayConflict.name}") already displays as "${finalDisplay}".`,
      );
      return;
    }

    setSavingEdit(true);
    try {
      const finalCategory = editAddingCustomCategory
        ? editCustomCategoryInput.trim() || 'Additional Skills'
        : editCategory.trim() || 'Additional Skills';

      if (editAddingCustomCategory && editCustomCategoryInput.trim()) {
        await persistCategoryIfNew(editCustomCategoryInput.trim());
      }

      const keywords = editKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      if (!keywords.some((k) => k.toLowerCase() === finalDisplay.toLowerCase())) {
        keywords.push(finalDisplay);
      }

      const updated = await cvService.updateSectionItem(
        cvData.id,
        'skills',
        editingSkill._id,
        {
          name: finalName,
          displayName: finalDisplay,
          categoryId: finalCategory,
          keywords,
          isVisible: editVisible,
          isBold: editBold,
        },
      );
      onCvUpdated(updated);
      setEditingSkill(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const trimmed = name.trim();
    if (!cvData.id || !trimmed) return;

    const conflict = findConflictingSkill(trimmed);
    if (conflict) {
      setAddError(
        `"${trimmed}" already exists under skill "${conflict.name}". Search for it below to edit.`,
      );
      return;
    }

    const finalCategory = addingCustomCategory
      ? customCategoryInput.trim() || 'Additional Skills'
      : categoryId.trim() || 'Additional Skills';

    setAdding(true);
    try {
      if (addingCustomCategory && customCategoryInput.trim()) {
        await persistCategoryIfNew(customCategoryInput.trim());
        setCategoryId(finalCategory);
        setAddingCustomCategory(false);
        setCustomCategoryInput('');
      }

      const keywords = keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const updated = await cvService.addSectionItem<SkillEntry>(
        cvData.id,
        'skills',
        {
          name: trimmed,
          displayName: trimmed,
          categoryId: finalCategory,
          keywords: keywords.length > 0 ? keywords : [trimmed.toLowerCase()],
          isVisible: true,
          isBold: false,
        },
      );
      onCvUpdated(updated);
      setName('');
      setKeywordsText('');
      setShowAddForm(false);
    } finally {
      setAdding(false);
    }
  };

  const handleChangeDisplayWording = async (
    skill: SkillEntry,
    nextDisplayName: string,
  ) => {
    setActionWarning(null);
    if (!cvData.id || !skill._id) return;

    const conflict = findConflictingSkill(nextDisplayName, skill._id);
    if (conflict) {
      setActionWarning(
        `Cannot display "${skill.name}" as "${nextDisplayName}" because "${conflict.name}" already exists as its own skill.`,
      );
      return;
    }

    const updated = await cvService.updateSectionItem(
      cvData.id,
      'skills',
      skill._id,
      { displayName: nextDisplayName },
    );
    onCvUpdated(updated);
  };

  const handleAddInlineVariant = async (skill: SkillEntry) => {
    setActionWarning(null);
    const trimmed = newVariantText.trim();
    if (!cvData.id || !skill._id || !trimmed) return;

    const conflict = findConflictingSkill(trimmed, skill._id);
    if (conflict) {
      setActionWarning(
        `"${trimmed}" already exists as a separate skill ("${conflict.name}"). Variations cannot duplicate another skill.`,
      );
      return;
    }

    const existingKeywords = skill.keywords ?? [];
    const nextKeywords = existingKeywords.some(
      (k) => k.toLowerCase() === trimmed.toLowerCase(),
    )
      ? existingKeywords
      : [...existingKeywords, trimmed];

    const updated = await cvService.updateSectionItem(
      cvData.id,
      'skills',
      skill._id,
      {
        keywords: nextKeywords,
        displayName: trimmed,
      },
    );
    onCvUpdated(updated);
    setNewVariantText('');
    setVariantInputSkillId(null);
  };

  const toggleVisible = async (skill: SkillEntry) => {
    if (!cvData.id || !skill._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'skills',
      skill._id,
      { isVisible: !skill.isVisible },
    );
    onCvUpdated(updated);
  };

  const toggleBold = async (skill: SkillEntry) => {
    if (!cvData.id || !skill._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'skills',
      skill._id,
      { isBold: !skill.isBold },
    );
    onCvUpdated(updated);
  };

  const handleDelete = async (skill: SkillEntry) => {
    if (!cvData.id || !skill._id) return;
    const updated = await cvService.deleteSectionItem(
      cvData.id,
      'skills',
      skill._id,
    );
    onCvUpdated(updated);
  };

  const renderSkillRow = (skill: SkillEntry) => {
    const wordingOptions = getAtsWordingOptions(skill, skillsList);
    const activeDisplay = skill.displayName || skill.name;
    const hasCustomDisplay =
      activeDisplay.trim() !== skill.name.trim();
    const isAddingVariant = variantInputSkillId === skill._id;

    // If user is searching and the match came from a variation rather than skill.name, show which variation matched
    const q = searchQuery.trim().toLowerCase();
    const matchedVariation =
      q && !skill.name.toLowerCase().includes(q)
        ? wordingOptions.find((opt) => opt.toLowerCase().includes(q))
        : undefined;

    return (
      <div
        key={skill._id}
        className="card"
        style={{
          padding: '10px 12px',
          display: 'grid',
          gap: '8px',
          opacity: skill.isVisible ? 1 : 0.65,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <div className="min-w-0 flex-1">
            {/* Always show the canonical skill.name so a skill never disappears or gets confused */}
            <div className="flex flex-wrap items-center gap-2">
              <strong style={{ fontSize: '0.88rem' }}>{skill.name}</strong>
              <span className="chip chip-accent">{skill.categoryId}</span>
              {hasCustomDisplay && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
                  Shown on CV as: {activeDisplay}
                  <button
                    type="button"
                    onClick={() =>
                      void handleChangeDisplayWording(skill, skill.name)
                    }
                    title={`Reset CV display back to "${skill.name}"`}
                    className="ml-0.5 inline-flex hover:opacity-75"
                  >
                    <RotateCcw size={10} />
                  </button>
                </span>
              )}
              {matchedVariation && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  Matches variation: &ldquo;{matchedVariation}&rdquo;
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                CV wording:
              </span>
              <select
                className="select !w-auto !py-0.5 !pl-2 !pr-6 !text-xs"
                value={activeDisplay}
                onChange={(e) =>
                  void handleChangeDisplayWording(skill, e.target.value)
                }
                aria-label={`CV wording for ${skill.name}`}
              >
                {wordingOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-ghost btn-sm !px-1.5 !py-0.5 !text-[11px]"
                onClick={() => {
                  setVariantInputSkillId(
                    isAddingVariant ? null : (skill._id ?? null),
                  );
                  setNewVariantText('');
                  setActionWarning(null);
                }}
                title="Add another spelling/ATS variation for this skill"
              >
                <Plus size={11} /> Add Variation
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              className={`btn btn-sm ${skill.isBold ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => toggleBold(skill)}
              title={skill.isBold ? 'Remove emphasis on CV' : 'Emphasize on CV'}
            >
              <Bold size={13} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openEditModal(skill)}
              title="Edit skill"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => toggleVisible(skill)}
              title={skill.isVisible ? 'Hide on CV' : 'Show on CV'}
            >
              {skill.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => handleDelete(skill)}
              title="Delete skill"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {isAddingVariant && (
          <div className="flex items-center gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
            <input
              className="input !py-1 !text-xs"
              value={newVariantText}
              onChange={(e) => setNewVariantText(e.target.value)}
              placeholder={`Add spelling variation for ${skill.name} (e.g. ${skill.name.toUpperCase()})`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddInlineVariant(skill);
                }
              }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm !py-1"
              disabled={!newVariantText.trim()}
              onClick={() => void handleAddInlineVariant(skill)}
            >
              Save
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm !py-1"
              onClick={() => setVariantInputSkillId(null)}
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'grid', gap: '14px' }}>
      {/* Header Row with Collapsible "+ Add Skill" Button */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 style={{ margin: '0 0 2px', fontSize: '1.05rem', fontWeight: 700 }}>
            Skills & ATS Wording
          </h3>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Search by skill or variation, filter by category, or add new skills.
          </p>
        </div>

        <button
          type="button"
          className={`btn btn-sm ${showAddForm ? 'btn-secondary' : 'btn-primary'}`}
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setAddError(null);
          }}
        >
          {showAddForm ? <X size={14} /> : <Plus size={14} />}
          {showAddForm ? 'Close' : 'Add Skill'}
        </button>
      </div>

      {actionWarning && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
          <span>{actionWarning}</span>
          <button
            type="button"
            onClick={() => setActionWarning(null)}
            className="shrink-0"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Collapsible Add Skill Form (only shown when "+ Add Skill" is clicked) */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="card"
          style={{ display: 'grid', gap: '10px', background: 'var(--bg-subtle)' }}
        >
          <strong style={{ fontSize: '0.88rem' }}>Add New Skill</strong>
          {addError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
              {addError}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label className="field-label">Skill Name</label>
              <input
                className="input"
                required
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setAddError(null);
                }}
                placeholder="e.g. Node.js"
              />
            </div>
            <div>
              <label className="field-label">Category</label>
              {!addingCustomCategory ? (
                <select
                  className="select"
                  value={categoryId}
                  onChange={(e) => {
                    if (e.target.value === ADD_NEW_CATEGORY_VALUE) {
                      setAddingCustomCategory(true);
                      setCustomCategoryInput('');
                    } else {
                      setCategoryId(e.target.value);
                    }
                  }}
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value={ADD_NEW_CATEGORY_VALUE}>
                    + Add new category...
                  </option>
                </select>
              ) : (
                <div className="flex gap-1.5">
                  <input
                    className="input"
                    required
                    autoFocus
                    value={customCategoryInput}
                    onChange={(e) => setCustomCategoryInput(e.target.value)}
                    placeholder="New category name"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setAddingCustomCategory(false)}
                    title="Back to category list"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div>
            <label className="field-label">
              Spelling Variations (optional, comma-separated)
            </label>
            <input
              className="input"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="e.g. Node.js, NodeJS, node.js"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={adding}>
              <Plus size={14} /> Save Skill
            </button>
          </div>
        </form>
      )}

      {tailorBoldSkillIds.length > 0 && onToggleJobAdBold && (
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <span className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={jobAdBoldEnabled}
              onChange={(e) => onToggleJobAdBold(e.target.checked)}
            />
            Emphasize the {tailorBoldSkillIds.length} skill
            {tailorBoldSkillIds.length === 1 ? '' : 's'} matched from your last job ad
          </span>
          <span className="chip">{jobAdBoldEnabled ? 'ON' : 'OFF'}</span>
        </label>
      )}

      {/* Search & Category Filter / Prioritize Controls */}
      <div className="card grid gap-2.5" style={{ padding: '12px' }}>
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input !pl-9 !pr-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search skills or variations (e.g. React, NodeJS, Golang)..."
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 items-end gap-2">
          <div>
            <label className="field-label !flex min-h-[18px] items-center gap-1">
              <Filter size={11} /> Filter by Category
            </label>
            <select
              className="select !py-1.5 !text-xs"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="ALL">All Categories ({skillsList.length})</option>
              {availableCategories.map((cat) => {
                const count = skillsList.filter((s) => s.categoryId === cat).length;
                if (count === 0) return null;
                return (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="field-label !flex min-h-[18px] items-center gap-1">
              Show Category First
            </label>
            <select
              className="select !py-1.5 !text-xs"
              value={priorityCategory}
              onChange={(e) => setPriorityCategory(e.target.value)}
            >
              <option value="NONE">Alphabetical (A–Z)</option>
              {availableCategories.map((cat) => {
                const count = skillsList.filter((s) => s.categoryId === cat).length;
                if (count === 0) return null;
                return (
                  <option key={cat} value={cat}>
                    Prioritize: {cat}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {/* Visible Skills Section (Alphabetical) */}
      <div style={{ display: 'grid', gap: '8px' }}>
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
          <span>Visible on CV ({visibleSkills.length})</span>
          <span className="font-normal normal-case text-slate-400">
            {priorityCategory !== 'NONE'
              ? `${priorityCategory} first, then A–Z`
              : 'Sorted A–Z'}
          </span>
        </div>

        {visibleSkills.length > 0 ? (
          visibleSkills.map(renderSkillRow)
        ) : (
          <p className="m-0 rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            No visible skills match your current search or filter.
          </p>
        )}
      </div>

      {/* Clear Demarcation Before Hidden / Inventory Skills */}
      {hiddenSkills.length > 0 && (
        <div style={{ display: 'grid', gap: '8px' }}>
          <div className="my-2 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-300 dark:bg-slate-700" />
            <span className="rounded-full border border-slate-300 bg-slate-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Hidden / Inventory Skills ({hiddenSkills.length})
            </span>
            <div className="h-px flex-1 bg-slate-300 dark:bg-slate-700" />
          </div>

          {hiddenSkills.map(renderSkillRow)}
        </div>
      )}

      {/* Edit Skill Modal */}
      {editingSkill && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Skill"
        >
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">
                Edit Skill — {editingSkill.name}
              </h4>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingSkill(null)}
              >
                <X size={16} />
              </button>
            </div>

            {editError && (
              <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="grid gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="field-label">Skill Name (in your list)</label>
                  <input
                    className="input"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Category</label>
                  {!editAddingCustomCategory ? (
                    <select
                      className="select"
                      value={editCategory}
                      onChange={(e) => {
                        if (e.target.value === ADD_NEW_CATEGORY_VALUE) {
                          setEditAddingCustomCategory(true);
                          setEditCustomCategoryInput('');
                        } else {
                          setEditCategory(e.target.value);
                        }
                      }}
                    >
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      <option value={ADD_NEW_CATEGORY_VALUE}>
                        + Add new category...
                      </option>
                    </select>
                  ) : (
                    <div className="flex gap-1.5">
                      <input
                        className="input"
                        required
                        autoFocus
                        value={editCustomCategoryInput}
                        onChange={(e) =>
                          setEditCustomCategoryInput(e.target.value)
                        }
                        placeholder="New category name"
                      />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditAddingCustomCategory(false)}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="field-label">
                  CV Display Wording (optional spelling override)
                </label>
                <input
                  className="input"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  placeholder="Same as skill name by default"
                />
                {getAtsWordingOptions(editingSkill, skillsList).length > 1 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {getAtsWordingOptions(editingSkill, skillsList).map(
                      (variant) => (
                        <button
                          key={variant}
                          type="button"
                          className={`btn btn-sm !py-0.5 !text-xs ${
                            editDisplayName === variant
                              ? 'btn-primary'
                              : 'btn-secondary'
                          }`}
                          onClick={() => setEditDisplayName(variant)}
                        >
                          {variant}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="field-label">Add Another Spelling Variation</label>
                <div className="flex gap-2">
                  <input
                    className="input"
                    value={editNewVariant}
                    onChange={(e) => setEditNewVariant(e.target.value)}
                    placeholder="e.g. NodeJS or node.js"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!editNewVariant.trim()}
                    onClick={() => {
                      const v = editNewVariant.trim();
                      if (!v) return;
                      const conflict = findConflictingSkill(v, editingSkill._id);
                      if (conflict) {
                        setEditError(
                          `"${v}" already exists as a separate skill ("${conflict.name}").`,
                        );
                        return;
                      }
                      const currentList = editKeywords
                        .split(',')
                        .map((k) => k.trim())
                        .filter(Boolean);
                      if (
                        !currentList.some(
                          (k) => k.toLowerCase() === v.toLowerCase(),
                        )
                      ) {
                        setEditKeywords([...currentList, v].join(', '));
                      }
                      setEditDisplayName(v);
                      setEditNewVariant('');
                      setEditError(null);
                    }}
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="field-label">
                  All Matching Variations / Keywords (comma-separated)
                </label>
                <input
                  className="input"
                  value={editKeywords}
                  onChange={(e) => setEditKeywords(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={editVisible}
                    onChange={(e) => setEditVisible(e.target.checked)}
                  />
                  Visible on CV
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={editBold}
                    onChange={(e) => setEditBold(e.target.checked)}
                  />
                  Emphasize on CV
                </label>
              </div>

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditingSkill(null)}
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

export default SkillsEditor;
