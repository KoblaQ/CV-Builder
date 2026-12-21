import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';

interface BulletListEditorProps {
  bullets: string[];
  onChange: (next: string[]) => void;
  label?: string;
  placeholder?: string;
}

const AutoGrowTextarea = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="input !min-h-[38px] resize-none overflow-hidden !py-1.5 text-sm leading-relaxed"
    />
  );
};

const BulletListEditor = ({
  bullets,
  onChange,
  label = 'Tasks & Achievements',
  placeholder = 'Add a new task or measurable achievement...',
}: BulletListEditorProps) => {
  const [newTask, setNewTask] = useState('');

  const updateBullet = (index: number, value: string) => {
    const next = [...bullets];
    next[index] = value;
    onChange(next);
  };

  const deleteBullet = (index: number) => {
    onChange(bullets.filter((_, i) => i !== index));
  };

  const moveBullet = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= bullets.length) return;
    const next = [...bullets];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const handleAddTask = () => {
    const trimmed = newTask.trim();
    if (!trimmed) return;
    onChange([...bullets, trimmed]);
    setNewTask('');
  };

  return (
    <div className="grid gap-2">
      <label className="field-label !mb-0">{label}</label>

      {bullets.length > 0 ? (
        <ul className="m-0 grid list-none gap-2 p-0">
          {bullets.map((bullet, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-700 dark:bg-slate-800/80"
            >
              <span
                className="mt-2 inline-block h-2 w-2 shrink-0 rounded-full bg-indigo-500"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <AutoGrowTextarea
                  value={bullet}
                  onChange={(val) => updateBullet(idx, val)}
                />
              </div>
              <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !px-1.5"
                  disabled={idx === 0}
                  onClick={() => moveBullet(idx, -1)}
                  title="Move up"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !px-1.5"
                  disabled={idx === bullets.length - 1}
                  onClick={() => moveBullet(idx, 1)}
                  title="Move down"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm !px-1.5"
                  onClick={() => deleteBullet(idx)}
                  title="Delete task"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
          No tasks added yet. Add your first bullet point below.
        </p>
      )}

      {/* Add new task row */}
      <div className="flex items-start gap-2 pt-1">
        <div className="min-w-0 flex-1">
          <AutoGrowTextarea
            value={newTask}
            onChange={setNewTask}
            placeholder={placeholder}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm shrink-0 !py-2"
          onClick={handleAddTask}
          disabled={!newTask.trim()}
        >
          <Plus size={14} /> Add Task
        </button>
      </div>
    </div>
  );
};

export default BulletListEditor;
