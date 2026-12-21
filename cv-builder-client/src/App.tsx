import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Code2,
  Download,
  FileSpreadsheet,
  FileText,
  FolderGit2,
  GraduationCap,
  Layers,
  LayoutList,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { CvData, EditorTab, PreviewMode, PublicUser } from './types';
import authService from './services/auth';
import cvService from './services/cv';
import { getErrorMessage, getStoredToken } from './services/api';
import { buildSampleCvPayload } from './data/sampleCv';

import AuthPage from './components/Auth/AuthPage';
import Navbar from './components/Layout/Navbar';
import CvModal, { type ModalState } from './components/Layout/CvModal';
import ImportCvModal from './components/Layout/ImportCvModal';
import AccountModal from './components/Layout/AccountModal';
import CvPreview, { type PageFitInfo } from './components/Preview/CvPreview';
import JobTailorPanel from './components/Tailor/JobTailorPanel';
import PersonalInfoEditor from './components/Editor/PersonalInfoEditor';
import AboutMeEditor from './components/Editor/AboutMeEditor';
import ExperienceEditor from './components/Editor/ExperienceEditor';
import SkillsEditor from './components/Editor/SkillsEditor';
import ProjectsEditor from './components/Editor/ProjectsEditor';
import EducationMoreEditor from './components/Editor/EducationMoreEditor';
import SectionsManager from './components/Editor/SectionsManager';

const SECTION_LABELS: Record<EditorTab, string> = {
  tailor: 'Full CV Preview',
  personal: 'Personal Info',
  about: 'Summary',
  experience: 'Work Experience',
  skills: 'Skills',
  projects: 'Projects',
  education: 'Education, Certs & Languages',
  sections: 'Sections & Custom',
};

function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [cvList, setCvList] = useState<CvData[]>([]);
  const [activeCvId, setActiveCvId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('tailor');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('section');
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [onePageOpen, setOnePageOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = localStorage.getItem('cv_builder_theme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [compactLayout, setCompactLayout] = useState(false);
  const [pageFit, setPageFit] = useState<PageFitInfo>({
    fitsOnePage: true,
    percentUsed: 0,
  });
  const [tailorBoldSkillIds, setTailorBoldSkillIds] = useState<string[]>([]);
  const [jobAdBoldEnabled, setJobAdBoldEnabled] = useState(true);
  const [loadingCvs, setLoadingCvs] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Apply dark mode class & follow OS preference when no manual override is stored
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('cv_builder_theme')) {
        setIsDark(e.matches);
      }
    };
    mq.addEventListener('change', handleSystemChange);
    return () => mq.removeEventListener('change', handleSystemChange);
  }, []);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('cv_builder_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  // Restore session on mount & listen for expired tokens
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setErrorMessage('Your session expired. Please sign in again.');
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);

    const restoreSession = async () => {
      const token = getStoredToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const currentUser = await authService.me();
        setUser(currentUser);
      } catch {
        authService.logout();
      } finally {
        setAuthChecking(false);
      }
    };
    void restoreSession();

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  // Load user's CVs once authenticated
  useEffect(() => {
    if (!user) {
      setCvList([]);
      setActiveCvId(null);
      return;
    }

    const fetchCvs = async () => {
      setLoadingCvs(true);
      try {
        const cvs = await cvService.getAll();
        setCvList(cvs);
        if (cvs.length > 0 && cvs[0].id) {
          setActiveCvId(cvs[0].id);
        }
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Failed to load your CVs'));
      } finally {
        setLoadingCvs(false);
      }
    };
    void fetchCvs();
  }, [user]);

  const activeCv = cvList.find((c) => c.id === activeCvId) ?? cvList[0] ?? null;

  const handleCvUpdated = (updated: CvData) => {
    setCvList((prev) =>
      prev.map((cv) => (cv.id === updated.id ? updated : cv)),
    );
  };

  const handleConfirmModalName = async (name: string) => {
    if (!user || !modal) return;
    setModalSubmitting(true);
    setErrorMessage(null);
    try {
      if (modal.type === 'create') {
        const created = await cvService.createCV({
          cvName: name,
          personalInfo: {
            name: `${user.firstName} ${user.lastName}`,
            jobTitle: '',
            location: '',
            tel: '',
            email: user.email,
            linkedIn: '',
            gitHub: '',
          },
          aboutMe: [],
          workExperience: [],
          education: [],
          skills: [],
          projects: [],
          languages: [],
          certificates: [],
        });
        setCvList((prev) => [created, ...prev]);
        if (created.id) setActiveCvId(created.id);
      } else if (modal.type === 'duplicate' && activeCv?.id) {
        const cloned = await cvService.duplicateCV(activeCv.id, name);
        setCvList((prev) => [cloned, ...prev]);
        if (cloned.id) setActiveCvId(cloned.id);
      }
      setModal(null);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to save CV'));
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeCv?.id || cvList.length <= 1) return;
    setModalSubmitting(true);
    setErrorMessage(null);
    try {
      await cvService.deleteCV(activeCv.id);
      const remaining = cvList.filter((c) => c.id !== activeCv.id);
      setCvList(remaining);
      setActiveCvId(remaining[0]?.id ?? null);
      setModal(null);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to delete CV'));
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleLoadSample = async () => {
    if (!user) return;
    setErrorMessage(null);
    try {
      const sample = await cvService.createCV(buildSampleCvPayload(user));
      setCvList((prev) => [sample, ...prev]);
      if (sample.id) setActiveCvId(sample.id);
      setActiveTab('tailor');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load sample CV'));
    }
  };

  const handleToggleJobAdBold = async (nextEnabled: boolean) => {
    if (!activeCv?.id || tailorBoldSkillIds.length === 0) return;
    setJobAdBoldEnabled(nextEnabled);
    try {
      const updated = await cvService.setSkillsBoldBatch(
        activeCv.id,
        tailorBoldSkillIds,
        nextEnabled,
      );
      handleCvUpdated(updated);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to toggle bold skills'));
    }
  };

  const handleReorderSections = async (newOrder: string[]) => {
    if (!activeCv?.id) return;
    // Optimistic update so drag-and-drop feels instantaneous
    handleCvUpdated({ ...activeCv, sectionOrder: newOrder });
    try {
      const updated = await cvService.updateMeta(activeCv.id, {
        sectionOrder: newOrder,
      });
      handleCvUpdated(updated);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to save section order'));
    }
  };

  const handleExportPdf = () => {
    const prevTitle = document.title;
    const cleanName = activeCv?.personalInfo?.name || activeCv?.cvName || 'CV';
    document.title = cleanName;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
  };

  if (authChecking) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-100 text-sm font-medium text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        Loading TailorCV...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={setUser} />;
  }

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'tailor', label: 'Job Tailor', icon: <Sparkles size={14} /> },
    { id: 'personal', label: 'Personal', icon: <User size={14} /> },
    { id: 'about', label: 'Summary', icon: <FileText size={14} /> },
    { id: 'experience', label: 'Experience', icon: <Briefcase size={14} /> },
    { id: 'skills', label: 'Skills', icon: <Code2 size={14} /> },
    { id: 'projects', label: 'Projects', icon: <FolderGit2 size={14} /> },
    { id: 'education', label: 'Education+', icon: <GraduationCap size={14} /> },
    { id: 'sections', label: 'Sections', icon: <LayoutList size={14} /> },
  ];

  const isSectionToggleable = activeTab !== 'tailor';
  const effectiveFocusSection: EditorTab | 'all' =
    previewMode === 'section' && isSectionToggleable ? activeTab : 'all';

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 dark:bg-slate-950">
      <Navbar
        user={user}
        cvList={cvList}
        activeCv={activeCv}
        mobileView={mobileView}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onToggleMobileView={setMobileView}
        onSelectCv={(id) => setActiveCvId(id)}
        onCreateCv={() => setModal({ type: 'create' })}
        onDuplicateCv={() =>
          activeCv &&
          setModal({
            type: 'duplicate',
            defaultName: `${activeCv.cvName} - Job Copy`,
          })
        }
        onDeleteCv={() =>
          activeCv && setModal({ type: 'delete', cvName: activeCv.cvName })
        }
        onImportCv={() => setImportModalOpen(true)}
        onLoadSample={handleLoadSample}
        onOpenOnePage={() => setOnePageOpen(true)}
        onOpenAccount={() => setAccountModalOpen(true)}
        onExportPdf={handleExportPdf}
        onLogout={handleLogout}
      />

      {errorMessage && (
        <div className="no-print mx-auto mt-3 flex w-full max-w-[1600px] items-center justify-between gap-3 px-5">
          <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="rounded p-1 hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {loadingCvs && !activeCv ? (
        <div className="p-10 text-center text-sm text-slate-500">
          Loading your CVs...
        </div>
      ) : activeCv ? (
        <main
          className={`mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-start gap-7 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(480px,620px)_1fr] lg:px-10 print:block print:p-0 ${
            onePageOpen ? 'no-print' : ''
          }`}
        >
          {/* Left Side: Editor Options */}
          <section
            className={`no-print flex max-h-[calc(100vh-116px)] flex-col overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-md shadow-indigo-950/5 max-lg:max-h-none dark:border-slate-700 dark:bg-slate-900 ${
              mobileView === 'preview' ? 'hide-on-mobile' : ''
            }`}
          >
            <nav
              className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-indigo-100 bg-gradient-to-r from-indigo-50/70 via-slate-50 to-violet-50/70 px-3.5 py-3 dark:border-slate-700 dark:from-slate-800 dark:via-slate-800 dark:to-slate-800"
              aria-label="CV Sections"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 font-semibold text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {activeTab === 'tailor' && (
                <JobTailorPanel
                  cvData={activeCv}
                  onCvUpdated={handleCvUpdated}
                  tailorBoldSkillIds={tailorBoldSkillIds}
                  jobAdBoldEnabled={jobAdBoldEnabled}
                  onToggleJobAdBold={handleToggleJobAdBold}
                  onTailorMatchedSkillIds={(ids) => {
                    setTailorBoldSkillIds(ids);
                    setJobAdBoldEnabled(true);
                  }}
                />
              )}
              {activeTab === 'personal' && (
                <PersonalInfoEditor cvData={activeCv} onCvUpdated={handleCvUpdated} />
              )}
              {activeTab === 'about' && (
                <AboutMeEditor cvData={activeCv} onCvUpdated={handleCvUpdated} />
              )}
              {activeTab === 'experience' && (
                <ExperienceEditor cvData={activeCv} onCvUpdated={handleCvUpdated} />
              )}
              {activeTab === 'skills' && (
                <SkillsEditor
                  cvData={activeCv}
                  onCvUpdated={handleCvUpdated}
                  tailorBoldSkillIds={tailorBoldSkillIds}
                  jobAdBoldEnabled={jobAdBoldEnabled}
                  onToggleJobAdBold={handleToggleJobAdBold}
                />
              )}
              {activeTab === 'projects' && (
                <ProjectsEditor cvData={activeCv} onCvUpdated={handleCvUpdated} />
              )}
              {activeTab === 'education' && (
                <EducationMoreEditor cvData={activeCv} onCvUpdated={handleCvUpdated} />
              )}
              {activeTab === 'sections' && (
                <SectionsManager cvData={activeCv} onCvUpdated={handleCvUpdated} />
              )}
            </div>
          </section>

          {/* Right Side: Live CV Preview (Section View or General CV) */}
          <section
            className={`preview-panel flex flex-col items-center lg:sticky lg:top-16 print:static print:top-0 print:block ${
              mobileView === 'editor' ? 'hide-on-mobile' : ''
            }`}
          >
            {/* Top-Right Preview Header, Fit Indicator & Toggle */}
            <div className="no-print mb-3 flex w-full max-w-[210mm] flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-indigo-500" />
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  {effectiveFocusSection === 'all'
                    ? 'General CV Preview (Drag sections to reorder)'
                    : `Section: ${SECTION_LABELS[effectiveFocusSection]}`}
                </span>
                {effectiveFocusSection === 'all' && pageFit.percentUsed > 0 && (
                  <span
                    className={`chip ${
                      pageFit.fitsOnePage ? 'chip-success' : 'chip-warning'
                    }`}
                    title="Estimated fit against a single A4 page"
                  >
                    {pageFit.fitsOnePage
                      ? `Fits 1 Page (${pageFit.percentUsed}%)`
                      : `Spills to Page 2 (${pageFit.percentUsed}%)`}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompactLayout((prev) => !prev)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    compactLayout
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-slate-800 dark:text-slate-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                  title="Toggle tighter spacing to help fit everything on 1 page"
                >
                  {compactLayout ? 'Spacing: Compact' : 'Spacing: Normal'}
                </button>

                <div
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
                  role="group"
                  aria-label="Preview mode toggle"
                >
                  <button
                    type="button"
                    disabled={!isSectionToggleable}
                    onClick={() => setPreviewMode('section')}
                    title={
                      isSectionToggleable
                        ? 'Show only the section you are editing'
                        : 'Select a specific section tab to use Section View'
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      effectiveFocusSection !== 'all'
                        ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <Layers size={13} />
                    Section
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('general')}
                    title="Show the complete General CV"
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      effectiveFocusSection === 'all'
                        ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <FileSpreadsheet size={13} />
                    General CV
                  </button>
                </div>
              </div>
            </div>

            <CvPreview
              cvData={activeCv}
              focusSection={effectiveFocusSection}
              compact={compactLayout}
              onSelectSection={(tab) => {
                setActiveTab(tab);
                setMobileView('editor');
              }}
              onReorderSections={handleReorderSections}
              onFitChange={setPageFit}
            />
          </section>
        </main>
      ) : (
        <div className="p-12 text-center">
          <p className="mb-4 text-sm text-slate-600">
            You don&apos;t have any CVs yet.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModal({ type: 'create' })}
          >
            Create Your First CV
          </button>
        </div>
      )}

      <CvModal
        modal={modal}
        submitting={modalSubmitting}
        onClose={() => setModal(null)}
        onConfirmName={handleConfirmModalName}
        onConfirmDelete={handleConfirmDelete}
      />

      <ImportCvModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImported={(imported) => {
          setCvList((prev) => [imported, ...prev]);
          if (imported.id) setActiveCvId(imported.id);
          setPreviewMode('general');
          setActiveTab('personal');
        }}
      />

      <AccountModal
        open={accountModalOpen}
        user={user}
        onClose={() => setAccountModalOpen(false)}
        onUserUpdated={setUser}
        onAccountDeleted={() => {
          setUser(null);
          setCvList([]);
          setActiveCvId(null);
        }}
      />

      {onePageOpen && activeCv && (
        <div
          className="one-page-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="One-page CV preview"
        >
          <div className="one-page-toolbar no-print">
            <div className="flex items-center gap-2">
              <strong style={{ fontSize: '0.92rem' }}>
                1-Page CV Preview — {activeCv.cvName}
              </strong>
              {pageFit.percentUsed > 0 && (
                <span
                  className={`chip ${
                    pageFit.fitsOnePage ? 'chip-success' : 'chip-warning'
                  }`}
                >
                  {pageFit.fitsOnePage
                    ? `Fits 1 Page (${pageFit.percentUsed}%)`
                    : `Spills to Page 2 (${pageFit.percentUsed}%)`}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCompactLayout((prev) => !prev)}
              >
                {compactLayout ? 'Spacing: Compact' : 'Spacing: Normal'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleExportPdf}
              >
                <Download size={14} /> Export PDF
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setOnePageOpen(false)}
              >
                <X size={14} /> Close
              </button>
            </div>
          </div>
          <CvPreview
            cvData={activeCv}
            focusSection="all"
            compact={compactLayout}
            onFitChange={setPageFit}
          />
        </div>
      )}
    </div>
  );
}

export default App;
