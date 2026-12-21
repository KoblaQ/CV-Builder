import { useState } from 'react';
import { X } from 'lucide-react';

export type ModalState =
  | { type: 'create' }
  | { type: 'duplicate'; defaultName: string }
  | { type: 'delete'; cvName: string }
  | null;

interface CvModalProps {
  modal: ModalState;
  submitting: boolean;
  onClose: () => void;
  onConfirmName: (name: string) => void;
  onConfirmDelete: () => void;
}

const CvModal = (props: CvModalProps) => {
  if (!props.modal) return null;
  const key =
    props.modal.type === 'duplicate'
      ? `duplicate:${props.modal.defaultName}`
      : props.modal.type;
  return <CvModalContent key={key} {...props} modal={props.modal} />;
};

const CvModalContent = ({
  modal,
  submitting,
  onClose,
  onConfirmName,
  onConfirmDelete,
}: Omit<CvModalProps, 'modal'> & { modal: NonNullable<ModalState> }) => {
  const [name, setName] = useState(
    modal.type === 'create'
      ? 'Tailored CV'
      : modal.type === 'duplicate'
        ? modal.defaultName
        : '',
  );

  const isDelete = modal.type === 'delete';
  const title =
    modal.type === 'create'
      ? 'Create New CV'
      : modal.type === 'duplicate'
        ? 'Duplicate CV'
        : 'Delete CV';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDelete) {
      onConfirmDelete();
      return;
    }
    if (!name.trim()) return;
    onConfirmName(name.trim());
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="cv-modal-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isDelete ? (
            <p className="text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">&ldquo;{modal.cvName}&rdquo;</span>?
              This action cannot be undone.
            </p>
          ) : (
            <div>
              <label htmlFor="cv-modal-input" className="field-label">
                CV Name
              </label>
              <input
                id="cv-modal-input"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Backend Engineer - Acme Corp"
                autoFocus
                required
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (!isDelete && !name.trim())}
              className={`btn btn-sm ${
                isDelete
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'btn-primary'
              }`}
            >
              {submitting
                ? 'Working...'
                : isDelete
                  ? 'Delete'
                  : modal.type === 'create'
                    ? 'Create CV'
                    : 'Duplicate CV'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CvModal;
