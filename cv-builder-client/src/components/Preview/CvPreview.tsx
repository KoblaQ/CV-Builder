import { useEffect, useMemo, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import type { CvData, EditorTab, SkillEntry } from '../../types';

export interface PageFitInfo {
  fitsOnePage: boolean;
  percentUsed: number;
}

interface CvPreviewProps {
  cvData: CvData;
  focusSection?: EditorTab | 'all';
  compact?: boolean;
  onSelectSection?: (tab: EditorTab) => void;
  onReorderSections?: (newOrder: string[]) => void;
  onFitChange?: (info: PageFitInfo) => void;
}

const DEFAULT_SECTION_ORDER = [
  'aboutMe',
  'workExperience',
  'skills',
  'projects',
  'education',
  'certificates',
];

// 297mm A4 height at 96dpi ≈ 1122.5px
const A4_HEIGHT_PX = 1123;

const formatDisplayUrl = (url: string): string => {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
};

const toSafeExternalHref = (url: string): string | undefined => {
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const CvPreview = ({
  cvData,
  focusSection = 'all',
  compact = false,
  onSelectSection,
  onReorderSections,
  onFitChange,
}: CvPreviewProps) => {
  const { personalInfo } = cvData;
  const paperRef = useRef<HTMLDivElement | null>(null);
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const sectionVisibility = cvData.sectionVisibility ?? {};
  const isSectionEnabled = (key: string) => sectionVisibility[key] !== false;

  const sectionClass = (tab: EditorTab) => {
    const visibility =
      focusSection === 'all' || focusSection === tab
        ? ''
        : 'cv-section-screen-hidden';
    const clickable = onSelectSection ? 'cv-clickable-section' : '';
    return `${visibility} ${clickable}`.trim();
  };

  // Build ordered list of section keys (built-in + custom)
  const orderedSectionKeys = useMemo(() => {
    const customKeys = (cvData.customSections ?? [])
      .filter((s) => s._id)
      .map((s) => `custom:${s._id}`);
    const allKeys = [...DEFAULT_SECTION_ORDER, ...customKeys];

    const saved = cvData.sectionOrder ?? [];
    if (saved.length === 0) return allKeys;

    const validSaved = saved.filter((k) => allKeys.includes(k));
    const missing = allKeys.filter((k) => !validSaved.includes(k));
    return [...validSaved, ...missing];
  }, [cvData.sectionOrder, cvData.customSections]);

  const canDragSections =
    focusSection === 'all' && Boolean(onReorderSections);

  const handleSectionDrop = (targetKey: string) => {
    if (!draggedKey || draggedKey === targetKey || !onReorderSections) {
      setDraggedKey(null);
      setDragOverKey(null);
      return;
    }

    const fromIdx = orderedSectionKeys.indexOf(draggedKey);
    const toIdx = orderedSectionKeys.indexOf(targetKey);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextOrder = [...orderedSectionKeys];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);

    setDraggedKey(null);
    setDragOverKey(null);
    onReorderSections(nextOrder);
  };

  // Measure full A4 page fit whenever content or density changes
  useEffect(() => {
    const el = paperRef.current;
    if (!el || !onFitChange) return;

    const measure = () => {
      const prevMin = el.style.minHeight;
      el.style.minHeight = '0px';
      const contentHeight = el.scrollHeight;
      el.style.minHeight = prevMin;

      const percentUsed = Math.round((contentHeight / A4_HEIGHT_PX) * 100);
      onFitChange({
        fitsOnePage: contentHeight <= A4_HEIGHT_PX,
        percentUsed,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [cvData, compact, focusSection, onFitChange]);

  const visibleAboutMe = useMemo(
    () => (cvData.aboutMe ?? []).filter((item) => item.isVisible),
    [cvData.aboutMe],
  );

  const visibleExperience = useMemo(
    () => (cvData.workExperience ?? []).filter((item) => item.isVisible),
    [cvData.workExperience],
  );

  const boldSkillNameSet = useMemo(() => {
    return new Set(
      (cvData.skills ?? [])
        .filter((s) => s.isBold)
        .map((s) => s.name.toLowerCase()),
    );
  }, [cvData.skills]);

  const groupedSkills = useMemo(() => {
    const visible = (cvData.skills ?? []).filter((s) => s.isVisible);
    const seen = new Set<string>();
    const grouped = visible.reduce<Record<string, SkillEntry[]>>((acc, skill) => {
      const cat = skill.categoryId || 'Other';
      const label = (skill.displayName || skill.name).trim();
      const dedupeKey = `${cat.toLowerCase()}::${label.toLowerCase()}`;
      if (seen.has(dedupeKey)) return acc;
      seen.add(dedupeKey);

      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(skill);
      return acc;
    }, {});

    for (const cat of Object.keys(grouped)) {
      grouped[cat] = [...grouped[cat]].sort((a, b) => {
        const labelA = (a.displayName || a.name).toLowerCase();
        const labelB = (b.displayName || b.name).toLowerCase();
        return labelA.localeCompare(labelB);
      });
    }

    return grouped;
  }, [cvData.skills]);

  const visibleProjects = useMemo(
    () => (cvData.projects ?? []).filter((item) => item.isVisible),
    [cvData.projects],
  );

  const visibleEducation = useMemo(
    () => (cvData.education ?? []).filter((item) => item.isVisible),
    [cvData.education],
  );

  const visibleCertificates = useMemo(
    () => (cvData.certificates ?? []).filter((item) => item.isVisible),
    [cvData.certificates],
  );

  const visibleLanguages = useMemo(
    () => (cvData.languages ?? []).filter((item) => item.isVisible),
    [cvData.languages],
  );

  const contactItems: { label: string; href?: string }[] = [];
  if (personalInfo?.email) {
    contactItems.push({
      label: personalInfo.email,
      href: `mailto:${personalInfo.email}`,
    });
  }
  if (personalInfo?.tel) {
    contactItems.push({ label: personalInfo.tel });
  }
  if (personalInfo?.linkedIn) {
    contactItems.push({
      label: formatDisplayUrl(personalInfo.linkedIn),
      href: toSafeExternalHref(personalInfo.linkedIn),
    });
  }
  if (personalInfo?.gitHub) {
    contactItems.push({
      label: formatDisplayUrl(personalInfo.gitHub),
      href: toSafeExternalHref(personalInfo.gitHub),
    });
  }

  const gapSection = compact ? '8px' : '11px';
  const bodyFont = compact ? '0.74rem' : '0.785rem';
  const bodyLine = compact ? 1.32 : 1.4;

  const handleSectionClick = (tab: EditorTab) => {
    if (onSelectSection) onSelectSection(tab);
  };

  const renderDraggableWrapper = (
    key: string,
    tab: EditorTab,
    tooltip: string,
    content: React.ReactNode,
    extraClass?: string,
  ) => {
    const isDropTarget = dragOverKey === key && draggedKey !== key;
    return (
      <section
        key={key}
        draggable={canDragSections}
        onDragStart={(e) => {
          if (!canDragSections) return;
          setDraggedKey(key);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={(e) => {
          if (!canDragSections) return;
          e.preventDefault();
          if (dragOverKey !== key) setDragOverKey(key);
        }}
        onDragLeave={() => {
          if (dragOverKey === key) setDragOverKey(null);
        }}
        onDrop={(e) => {
          if (!canDragSections) return;
          e.preventDefault();
          handleSectionDrop(key);
        }}
        onDragEnd={() => {
          setDraggedKey(null);
          setDragOverKey(null);
        }}
        onClick={() => handleSectionClick(tab)}
        title={
          canDragSections
            ? `${tooltip} (Drag to reorder section)`
            : onSelectSection
              ? tooltip
              : undefined
        }
        className={`group relative ${extraClass ?? sectionClass(tab)}`}
        style={{
          marginBottom: gapSection,
          opacity: draggedKey === key ? 0.45 : 1,
          borderTop: isDropTarget ? '2.5px solid #4f46e5' : undefined,
          paddingTop: isDropTarget ? '4px' : undefined,
        }}
      >
        {canDragSections && (
          <span
            className="no-print absolute -left-5 top-0.5 hidden cursor-grab text-slate-400 group-hover:inline-flex"
            title="Drag section up or down"
          >
            <GripVertical size={14} />
          </span>
        )}
        {content}
      </section>
    );
  };

  const renderSectionByKey = (key: string) => {
    if (key === 'aboutMe') {
      if (!isSectionEnabled('aboutMe') || visibleAboutMe.length === 0) return null;
      return renderDraggableWrapper(
        key,
        'about',
        'Click to edit Profile / Summary',
        <>
          <h2 style={sectionHeadingStyle}>PROFILE</h2>
          {visibleAboutMe.map((about, i) => (
            <p
              key={about._id ?? i}
              style={{
                margin: '4px 0 0',
                fontSize: bodyFont,
                lineHeight: bodyLine,
                color: '#1e293b',
                whiteSpace: 'pre-line',
              }}
            >
              {about.description}
            </p>
          ))}
        </>,
      );
    }

    if (key === 'workExperience') {
      if (!isSectionEnabled('workExperience') || visibleExperience.length === 0) {
        return null;
      }
      return renderDraggableWrapper(
        key,
        'experience',
        'Click to edit Work Experience',
        <>
          <h2 style={sectionHeadingStyle}>EXPERIENCE</h2>
          <div style={{ display: 'grid', gap: compact ? '6px' : '8px' }}>
            {visibleExperience.map((exp, i) => (
              <div key={exp._id ?? i}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: compact ? '0.77rem' : '0.81rem', color: '#0f172a' }}>
                    <strong>{exp.position}</strong>
                    <span style={{ color: '#334155' }}>
                      {'  '}
                      {exp.companyName}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: compact ? '0.72rem' : '0.76rem',
                      color: '#475569',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {exp.startDate} – {exp.endDate || 'present'}
                  </span>
                </div>
                {exp.jobDescription.length > 0 && (
                  <ul
                    style={{
                      listStyleType: 'disc',
                      listStylePosition: 'outside',
                      margin: '3px 0 0 18px',
                      padding: 0,
                      fontSize: bodyFont,
                      lineHeight: bodyLine,
                      color: '#1e293b',
                    }}
                  >
                    {exp.jobDescription.map((bullet, bIdx) => (
                      <li key={bIdx} style={{ marginBottom: compact ? '1px' : '2px' }}>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </>,
      );
    }

    if (key === 'skills') {
      if (
        !isSectionEnabled('skills') ||
        (Object.keys(groupedSkills).length === 0 && visibleLanguages.length === 0)
      ) {
        return null;
      }
      const skillsExtraClass = `${
        focusSection === 'all' ||
        focusSection === 'skills' ||
        focusSection === 'education'
          ? ''
          : 'cv-section-screen-hidden'
      } ${onSelectSection ? 'cv-clickable-section' : ''}`.trim();

      return renderDraggableWrapper(
        key,
        'skills',
        'Click to edit Skills',
        <>
          <h2 style={sectionHeadingStyle}>SKILLS</h2>
          <div style={{ display: 'grid', gap: compact ? '2px' : '3px', fontSize: bodyFont }}>
            {Object.entries(groupedSkills).map(([category, skills]) => (
              <div key={category} style={{ lineHeight: 1.42 }}>
                <strong
                  style={{
                    color: '#0f172a',
                    fontWeight: 700,
                    fontSize: compact ? '0.69rem' : '0.73rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.025em',
                    marginRight: '6px',
                  }}
                >
                  {category}:
                </strong>
                <span style={{ color: '#1e293b' }}>
                  {skills.map((s, idx) => {
                    const label = s.displayName || s.name;
                    return (
                      <span key={s._id ?? label}>
                        {idx > 0 && (
                          <span style={{ color: '#94a3b8', margin: '0 4px' }}>·</span>
                        )}
                        {s.isBold ? (
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>
                            {label}
                          </span>
                        ) : (
                          <span>{label}</span>
                        )}
                      </span>
                    );
                  })}
                </span>
              </div>
            ))}
            {visibleLanguages.length > 0 && (
              <div style={{ lineHeight: 1.42 }}>
                <strong
                  style={{
                    color: '#0f172a',
                    fontWeight: 700,
                    fontSize: compact ? '0.69rem' : '0.73rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.025em',
                    marginRight: '6px',
                  }}
                >
                  Languages:
                </strong>
                <span style={{ color: '#1e293b' }}>
                  {visibleLanguages
                    .map((l) => `${l.language} (${l.proficiency.toLowerCase()})`)
                    .join(' · ')}
                </span>
              </div>
            )}
          </div>
        </>,
        skillsExtraClass,
      );
    }

    if (key === 'projects') {
      if (!isSectionEnabled('projects') || visibleProjects.length === 0) return null;
      return renderDraggableWrapper(
        key,
        'projects',
        'Click to edit Projects',
        <>
          <h2 style={sectionHeadingStyle}>PROJECTS</h2>
          <div style={{ display: 'grid', gap: compact ? '4px' : '6px' }}>
            {visibleProjects.map((project, i) => (
              <div key={project._id ?? i}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: compact ? '0.76rem' : '0.8rem', color: '#0f172a' }}>
                    <strong>{project.name}</strong>
                    {project.techStack.length > 0 && (
                      <span style={{ color: '#475569', fontSize: '0.74rem' }}>
                        {' · '}
                        {project.techStack.map((tech, tIdx) => (
                          <span key={tIdx}>
                            {tIdx > 0 && ' · '}
                            {boldSkillNameSet.has(tech.toLowerCase()) ? (
                              <strong style={{ color: '#0f172a' }}>{tech}</strong>
                            ) : (
                              tech
                            )}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  {project.url && toSafeExternalHref(project.url) && (
                    <a
                      href={toSafeExternalHref(project.url)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        fontSize: '0.73rem',
                        color: '#2563eb',
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatDisplayUrl(project.url)}
                    </a>
                  )}
                </div>
                <p
                  style={{
                    margin: '1.5px 0 0',
                    fontSize: bodyFont,
                    lineHeight: bodyLine,
                    color: '#1e293b',
                  }}
                >
                  {project.description}
                </p>
              </div>
            ))}
          </div>
        </>,
      );
    }

    if (key === 'education') {
      if (!isSectionEnabled('education') || visibleEducation.length === 0) return null;
      return renderDraggableWrapper(
        key,
        'education',
        'Click to edit Education',
        <>
          <h2 style={sectionHeadingStyle}>EDUCATION</h2>
          <div style={{ display: 'grid', gap: compact ? '4px' : '6px' }}>
            {visibleEducation.map((edu, i) => (
              <div key={edu._id ?? i}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    fontSize: compact ? '0.76rem' : '0.8rem',
                  }}
                >
                  <strong style={{ color: '#0f172a' }}>
                    {edu.degree}, {edu.fieldOfStudy}
                  </strong>
                  <span
                    style={{
                      fontSize: compact ? '0.72rem' : '0.76rem',
                      color: '#475569',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {edu.startYear} – {edu.endYear || 'present'}
                  </span>
                </div>
                <div style={{ fontSize: compact ? '0.73rem' : '0.77rem', color: '#334155' }}>
                  {edu.institution}
                  {edu.gpa ? ` · GPA: ${edu.gpa}` : ''}
                </div>
              </div>
            ))}
          </div>
        </>,
      );
    }

    if (key === 'certificates') {
      if (!isSectionEnabled('certificates') || visibleCertificates.length === 0) {
        return null;
      }
      return renderDraggableWrapper(
        key,
        'education',
        'Click to edit Certifications',
        <>
          <h2 style={sectionHeadingStyle}>CERTIFICATIONS</h2>
          <div
            style={{
              fontSize: bodyFont,
              color: '#1e293b',
              display: 'grid',
              gap: '2px',
            }}
          >
            {visibleCertificates.map((cert, i) => (
              <div key={cert._id ?? i}>
                <strong>{cert.name}</strong> ({cert.issueDate})
              </div>
            ))}
          </div>
        </>,
      );
    }

    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      const sec = (cvData.customSections ?? []).find((s) => s._id === id);
      if (!sec || !sec.isVisible) return null;
      return renderDraggableWrapper(
        key,
        'sections',
        `Click to edit ${sec.title}`,
        <>
          <h2 style={sectionHeadingStyle}>{sec.title}</h2>
          <div style={{ display: 'grid', gap: compact ? '4px' : '6px' }}>
            {(sec.items ?? []).map((item, iIdx) => (
              <div key={item._id ?? iIdx}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: compact ? '0.76rem' : '0.8rem', color: '#0f172a' }}>
                    <strong>{item.title}</strong>
                    {item.subtitle && (
                      <span style={{ color: '#334155' }}>
                        {'  '}
                        {item.subtitle}
                      </span>
                    )}
                  </div>
                  {item.dateRange && (
                    <span
                      style={{
                        fontSize: compact ? '0.72rem' : '0.76rem',
                        color: '#475569',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.dateRange}
                    </span>
                  )}
                </div>
                {item.description && (
                  <p
                    style={{
                      margin: '2px 0 0',
                      fontSize: bodyFont,
                      lineHeight: bodyLine,
                      color: '#1e293b',
                    }}
                  >
                    {item.description}
                  </p>
                )}
                {(item.bullets ?? []).length > 0 && (
                  <ul
                    style={{
                      listStyleType: 'disc',
                      listStylePosition: 'outside',
                      margin: '3px 0 0 18px',
                      padding: 0,
                      fontSize: bodyFont,
                      lineHeight: bodyLine,
                      color: '#1e293b',
                    }}
                  >
                    {(item.bullets ?? []).map((b, bIdx) => (
                      <li key={bIdx} style={{ marginBottom: '1.5px' }}>
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </>,
      );
    }

    return null;
  };

  return (
    <div
      id="cv-print-area"
      ref={paperRef}
      className="cv-paper cv-paper-sans"
      style={compact ? { padding: '10mm 13mm' } : undefined}
    >
      {/* Centered Header */}
      <header
        className={onSelectSection ? 'cv-clickable-section' : ''}
        onClick={() => handleSectionClick('personal')}
        title={onSelectSection ? 'Click to edit Personal Info' : undefined}
        style={{
          textAlign: 'center',
          marginBottom: compact ? '9px' : '12px',
          marginTop: 0,
          paddingTop: 0,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: compact ? '1.38rem' : '1.5rem',
            fontWeight: 700,
            letterSpacing: '0.03em',
            color: '#1e293b',
            textTransform: 'uppercase',
            lineHeight: 1.2,
          }}
        >
          {personalInfo?.name || 'Your Name'}
        </h1>

        {contactItems.length > 0 && (
          <div
            style={{
              marginTop: '3px',
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '4px 8px',
              fontSize: compact ? '0.73rem' : '0.76rem',
              color: '#334155',
            }}
          >
            {contactItems.map((item, idx) => (
              <span
                key={idx}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                {idx > 0 && <span style={{ color: '#94a3b8' }}>|</span>}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      color: '#334155',
                      textDecoration: 'underline',
                      textUnderlineOffset: '2px',
                    }}
                  >
                    {item.label}
                  </a>
                ) : (
                  <span>{item.label}</span>
                )}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Dynamically Ordered Sections */}
      {orderedSectionKeys.map((key) => renderSectionByKey(key))}
    </div>
  );
};

const sectionHeadingStyle: React.CSSProperties = {
  fontSize: '0.78rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: '#1d4ed8',
  borderBottom: '1px solid #cbd5e1',
  paddingBottom: '2px',
  margin: '0 0 5px 0',
};

export default CvPreview;
