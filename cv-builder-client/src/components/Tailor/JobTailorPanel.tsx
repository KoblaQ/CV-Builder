import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  FolderGit2,
  Layers,
  Plus,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import type { CvData, TailorReport } from '../../types';
import cvService from '../../services/cv';
import { getErrorMessage } from '../../services/api';

interface JobTailorPanelProps {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
  tailorBoldSkillIds: string[];
  jobAdBoldEnabled: boolean;
  onToggleJobAdBold: (nextEnabled: boolean) => void;
  onTailorMatchedSkillIds: (skillIds: string[]) => void;
}

const SAMPLE_PYTHON_AD = `We are looking for a Python Backend Engineer to build scalable APIs and data pipelines.
Requirements:
- Strong experience with Python, FastAPI or Django, and PostgreSQL
- Experience building REST APIs, Docker containers, and CI/CD pipelines
- Familiarity with TypeScript, Git, and automated testing`;

const SAMPLE_PM_AD = `We are hiring a Technical Product Manager to own our core SaaS platform roadmap.
Responsibilities:
- Define product strategy, roadmap, and OKRs in collaboration with engineering and design
- Lead Agile / Scrum ceremonies, backlog prioritization in Jira, and stakeholder management
- Conduct user research, A/B testing, and track product KPIs`;

const JobTailorPanel = ({
  cvData,
  onCvUpdated,
  tailorBoldSkillIds,
  jobAdBoldEnabled,
  onToggleJobAdBold,
  onTailorMatchedSkillIds,
}: JobTailorPanelProps) => {
  const [jobTitle, setJobTitle] = useState(cvData.targetJobTitle ?? '');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<TailorReport | null>(null);

  const handleTailor = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id) return;
    setError(null);
    setLoading(true);

    try {
      const res = await cvService.tailorCV(cvData.id, {
        jobTitle: jobTitle.trim() || undefined,
        jobDescription,
        applyChanges: true,
      });
      onCvUpdated(res.cv);
      setReport(res.report);
      onTailorMatchedSkillIds(res.report.matchedSkills.map((s) => s.skillId));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to tailor CV'));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAddSkill = async (keyword: string) => {
    if (!cvData.id) return;
    try {
      const existing = (cvData.skills ?? []).find(
        (s) =>
          s.name.toLowerCase() === keyword.toLowerCase() ||
          (s.displayName &&
            s.displayName.toLowerCase() === keyword.toLowerCase()),
      );

      const updated = existing?._id
        ? await cvService.updateSectionItem(cvData.id, 'skills', existing._id, {
            displayName: keyword,
            isVisible: true,
            isBold: true,
          })
        : await cvService.addSectionItem(cvData.id, 'skills', {
            name: keyword,
            displayName: keyword,
            categoryId: 'Additional Skills',
            keywords: [keyword.toLowerCase()],
            isVisible: true,
            isBold: true,
          });
      onCvUpdated(updated);
      if (report) {
        setReport({
          ...report,
          missingKeywords: report.missingKeywords.filter((k) => k !== keyword),
          matchedSkills: [
            ...report.matchedSkills,
            {
              skillId: keyword,
              name: keyword,
              categoryId: 'Additional Skills',
              matchedTerms: [keyword],
              selected: true,
            },
          ],
        });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to add skill'));
    }
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div className="rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-violet-50 to-sky-50 p-4 dark:border-slate-700 dark:from-slate-800 dark:via-slate-800 dark:to-slate-800">
        <div className="flex items-center gap-2 text-indigo-700 dark:text-slate-200">
          <Sparkles size={17} />
          <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">
            Tailor CV to a Job Ad
          </h3>
        </div>
        <p className="mb-0 mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Paste a job description below. TailorCV will bold matching skills, switch work experience to the best-fitting variant, and prioritize your most relevant projects.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Quick test:</span>
        <button
          type="button"
          className="btn btn-sm border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
          onClick={() => {
            setJobTitle('Python Backend Engineer');
            setJobDescription(SAMPLE_PYTHON_AD);
          }}
        >
          Python Engineer Ad
        </button>
        <button
          type="button"
          className="btn btn-sm border border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300"
          onClick={() => {
            setJobTitle('Technical Product Manager');
            setJobDescription(SAMPLE_PM_AD);
          }}
        >
          Product Manager Ad
        </button>
      </div>

      <form onSubmit={handleTailor} style={{ display: 'grid', gap: '12px' }}>
        <div>
          <label className="field-label" htmlFor="targetJobTitle">
            Target Job Title (optional — updates CV header)
          </label>
          <input
            id="targetJobTitle"
            className="input"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Senior Python Engineer or Product Manager"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="jobDescription">
            Paste Job Advertisement
          </label>
          <textarea
            id="jobDescription"
            className="textarea"
            rows={10}
            required
            minLength={20}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job requirements, responsibilities, and tech stack here..."
          />
        </div>

        {error && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              fontSize: '0.83rem',
            }}
          >
            {error}
          </div>
        )}

        {tailorBoldSkillIds.length > 0 && (
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={jobAdBoldEnabled}
                onChange={(e) => onToggleJobAdBold(e.target.checked)}
              />
              Bold the {tailorBoldSkillIds.length} skill{tailorBoldSkillIds.length === 1 ? '' : 's'} matched from this job ad
            </span>
            <span className="chip">{jobAdBoldEnabled ? 'ON' : 'OFF'}</span>
          </label>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || jobDescription.trim().length < 20}
        >
          <Sparkles size={16} />
          {loading ? 'Scanning & Tailoring...' : 'Scan & Tailor CV'}
        </button>
      </form>

      {report && (
        <div
          className="card"
          style={{
            background: 'var(--bg-subtle)',
            display: 'grid',
            gap: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <strong style={{ fontSize: '0.95rem' }}>Tailoring Results</strong>
            <span
              className={`chip ${
                report.matchScore >= 60
                  ? 'chip-success'
                  : report.matchScore >= 30
                    ? 'chip-warning'
                    : ''
              }`}
              style={{ fontWeight: 700 }}
            >
              {report.matchScore}% Keyword Match
            </span>
          </div>

          {/* Matched Skills */}
          <div>
            <div className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={14} color="#059669" />
              Selected Skills ({report.matchedSkills.length})
            </div>
            {report.matchedSkills.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {report.matchedSkills.map((s) => (
                  <span key={s.skillId} className="chip chip-success">
                    {s.name}
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                No CV skills matched this ad yet. Add skills or load sample data to test.
              </p>
            )}
          </div>

          {/* Missing Keywords */}
          {report.missingKeywords.length > 0 && (
            <div>
              <div className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <AlertCircle size={14} color="#d97706" />
                Keywords in Job Ad Not on CV ({report.missingKeywords.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {report.missingKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    className="chip chip-warning"
                    onClick={() => handleQuickAddSkill(kw)}
                    title={`Click to add "${kw}" to your CV skills`}
                    style={{ cursor: 'pointer' }}
                  >
                    <Plus size={12} /> {kw}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Experience Version Selections */}
          {report.experienceSelections.length > 0 && (
            <div>
              <div className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Layers size={14} color="#4f46e5" />
                Experience Versions Selected
              </div>
              <div style={{ display: 'grid', gap: '6px' }}>
                {report.experienceSelections.map((exp) => (
                  <div
                    key={exp.experienceId}
                    style={{
                      padding: '8px 10px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.81rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <strong>{exp.companyName}</strong>
                      {exp.selectedVersionName && (
                        <span className="chip chip-accent" style={{ marginLeft: 8 }}>
                          {exp.selectedVersionName}
                        </span>
                      )}
                    </div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                      Score: {exp.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Project Prioritization */}
          {report.projectRankings.length > 0 && (
            <div>
              <div className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <FolderGit2 size={14} color="#4f46e5" />
                Projects Prioritized ({report.projectRankings.filter((p) => p.selected).length} selected)
              </div>
              <div style={{ display: 'grid', gap: '6px' }}>
                {report.projectRankings.map((proj, idx) => (
                  <div
                    key={proj.projectId}
                    style={{
                      padding: '8px 10px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.81rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      opacity: proj.selected ? 1 : 0.55,
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>
                        #{idx + 1}
                      </span>
                      <strong>{proj.name}</strong>
                      {proj.matchedTerms.length > 0 && (
                        <span style={{ color: 'var(--success)', marginLeft: 8, fontSize: '0.75rem' }}>
                          ({proj.matchedTerms.join(', ')})
                        </span>
                      )}
                    </div>
                    <span className={`chip ${proj.selected ? 'chip-success' : ''}`}>
                      {proj.selected ? 'Included' : 'Hidden'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default JobTailorPanel;
