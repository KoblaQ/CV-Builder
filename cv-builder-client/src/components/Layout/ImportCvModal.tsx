import { useState, type ChangeEvent, type FormEvent } from 'react';
import { FileUp, Upload, X } from 'lucide-react';
import type { CvData } from '../../types';
import cvService from '../../services/cv';
import { getErrorMessage } from '../../services/api';

interface ImportCvModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (cv: CvData) => void;
}

const ImportCvModal = ({ open, onClose, onImported }: ImportCvModalProps) => {
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState('');
  const [cvName, setCvName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    setError(null);
    if (selected && !cvName) {
      setCvName(selected.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await cvService.importCV(
        mode === 'file'
          ? { file: file ?? undefined, cvName: cvName.trim() || undefined }
          : { rawText, cvName: cvName.trim() || 'Imported CV' },
      );
      onImported(res.cv);
      setFile(null);
      setRawText('');
      setCvName('');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to import CV'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Import Existing CV"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <FileUp size={18} />
            </div>
            <div>
              <h4 className="m-0 text-base font-bold text-slate-900">
                Import Existing CV
              </h4>
              <p className="m-0 text-xs text-slate-500">
                Upload PDF, DOCX, or TXT to auto-populate a new editable CV
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 flex gap-2">
          <button
            type="button"
            className={`btn btn-sm flex-1 ${mode === 'file' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('file')}
          >
            <Upload size={14} /> Upload File (PDF / DOCX)
          </button>
          <button
            type="button"
            className={`btn btn-sm flex-1 ${mode === 'text' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('text')}
          >
            Paste Resume Text
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-3">
          <div>
            <label className="field-label">CV Name (optional)</label>
            <input
              className="input"
              value={cvName}
              onChange={(e) => setCvName(e.target.value)}
              placeholder="e.g. Imported Master CV"
            />
          </div>

          {mode === 'file' ? (
            <div>
              <label className="field-label">Select CV File (.pdf, .docx, .txt)</label>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50">
                <Upload size={22} className="text-indigo-500" />
                <span className="text-sm font-medium text-slate-700">
                  {file ? file.name : 'Click to choose a PDF, DOCX, or TXT file'}
                </span>
                <span className="text-xs text-slate-500">Max size 5 MB</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>
          ) : (
            <div>
              <label className="field-label">Paste Your Existing CV Text</label>
              <textarea
                className="textarea leading-relaxed"
                rows={8}
                required
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste the full text of your resume here..."
              />
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={
                loading ||
                (mode === 'file' ? !file : rawText.trim().length < 20)
              }
            >
              <FileUp size={14} />
              {loading ? 'Importing...' : 'Import & Parse CV'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ImportCvModal;
