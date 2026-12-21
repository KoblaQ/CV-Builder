import {
  Copy,
  Download,
  Eye,
  FilePlus2,
  LogOut,
  Maximize2,
  Moon,
  Pencil,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import type { CvData, PublicUser } from '../../types';

interface NavbarProps {
  user: PublicUser;
  cvList: CvData[];
  activeCv: CvData | null;
  mobileView: 'editor' | 'preview';
  isDark: boolean;
  onToggleTheme: () => void;
  onToggleMobileView: (view: 'editor' | 'preview') => void;
  onSelectCv: (cvId: string) => void;
  onCreateCv: () => void;
  onDuplicateCv: () => void;
  onDeleteCv: () => void;
  onImportCv: () => void;
  onLoadSample: () => void;
  onOpenOnePage: () => void;
  onOpenAccount: () => void;
  onExportPdf: () => void;
  onLogout: () => void;
}

const Navbar = ({
  user,
  cvList,
  activeCv,
  mobileView,
  isDark,
  onToggleTheme,
  onToggleMobileView,
  onSelectCv,
  onCreateCv,
  onDuplicateCv,
  onDeleteCv,
  onImportCv,
  onLoadSample,
  onOpenOnePage,
  onOpenAccount,
  onExportPdf,
  onLogout,
}: NavbarProps) => {
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase();

  return (
    <header className="navbar no-print">
      <div className="navbar-inner !items-start sm:!items-center">
        {/* Left: Brand + CV Selector with actions directly beneath */}
        <div className="flex flex-wrap items-start gap-4 sm:items-center">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
              }}
            >
              <Sparkles size={18} />
            </div>
            <div>
              <span className="block text-base font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
                TailorCV
              </span>
              <span className="block text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                Smart Resume Studio
              </span>
            </div>
          </div>

          <div className="hidden h-10 w-px bg-slate-200 sm:block dark:bg-slate-700" />

          {/* CV Dropdown + New / Import / Duplicate / Delete directly beneath */}
          <div className="flex flex-col gap-1.5">
            <select
              className="select !py-1.5 !text-sm !border-indigo-200 !bg-indigo-50/40 font-medium text-slate-800 dark:!border-slate-600 dark:!bg-slate-800 dark:text-slate-100"
              style={{ minWidth: '240px' }}
              value={activeCv?.id ?? ''}
              onChange={(e) => onSelectCv(e.target.value)}
              aria-label="Select CV"
            >
              {cvList.map((cv) => (
                <option key={cv.id} value={cv.id}>
                  {cv.cvName}
                  {cv.targetJobTitle ? ` (${cv.targetJobTitle})` : ''}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className="btn btn-secondary btn-sm !px-2 !py-1 !text-xs"
                onClick={onCreateCv}
                title="Create blank CV"
              >
                <FilePlus2 size={12} className="text-indigo-600 dark:text-indigo-400" /> New
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm !px-2 !py-1 !text-xs"
                onClick={onImportCv}
                title="Import existing PDF, DOCX, or TXT resume"
              >
                <Upload size={12} className="text-emerald-600 dark:text-emerald-400" /> Import CV
              </button>

              {activeCv && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm !px-2 !py-1 !text-xs"
                  onClick={onDuplicateCv}
                  title="Duplicate current CV for a new job application"
                >
                  <Copy size={12} className="text-violet-600 dark:text-violet-400" /> Duplicate
                </button>
              )}

              {activeCv && cvList.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm !px-2 !py-1 !text-xs"
                  onClick={onDeleteCv}
                  title="Delete current CV"
                >
                  <Trash2 size={12} /> Delete
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Actions + Theme Toggle + Logged-in User Account + Sign Out */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="mobile-view-toggle gap-1">
            <button
              type="button"
              className={`btn btn-sm ${mobileView === 'editor' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onToggleMobileView('editor')}
            >
              <Pencil size={14} /> Edit
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mobileView === 'preview' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onToggleMobileView('preview')}
            >
              <Eye size={14} /> Preview
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
            onClick={onLoadSample}
            title="Load sample multi-role CV (Software Dev + Product Manager)"
          >
            <Wand2 size={14} /> Sample CV
          </button>

          {activeCv && (
            <button
              type="button"
              className="btn btn-accent-teal btn-sm"
              onClick={onOpenOnePage}
              title="View full 1-page CV without editing controls"
            >
              <Maximize2 size={14} /> 1-Page View
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onExportPdf}
          >
            <Download size={14} /> Export PDF
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm !px-2.5"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle color theme"
          >
            {isDark ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-indigo-600" />}
          </button>

          <div className="hidden h-6 w-px bg-slate-200 sm:block dark:bg-slate-700" />

          <button
            type="button"
            onClick={onOpenAccount}
            title="Account settings, password & profile"
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-500"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
              {initials || 'U'}
            </span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {user.firstName} {user.lastName}
            </span>
            <Settings size={12} className="text-slate-400" />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLogout}
            title="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
