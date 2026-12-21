import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import type { CvData, UserInfoEntry } from '../../types';
import cvService from '../../services/cv';
import { getErrorMessage } from '../../services/api';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
}

const PersonalInfoEditor = ({ cvData, onCvUpdated }: Props) => {
  const [form, setForm] = useState<UserInfoEntry>(cvData.personalInfo);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(cvData.personalInfo);
  }, [cvData.id, cvData.personalInfo]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id) return;
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await cvService.updatePersonalInfo(cvData.id, form);
      onCvUpdated(updated);
      setSavedMsg('Personal info saved');
      setTimeout(() => setSavedMsg(null), 2500);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save personal info'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
      <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Personal Information</h3>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div>
          <label className="field-label">Full Name</label>
          <input
            className="input"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="field-label">Default Job Title</label>
          <input
            className="input"
            value={form.jobTitle}
            onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            placeholder="e.g. Software Developer"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div>
          <label className="field-label">Email</label>
          <input
            className="input"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label className="field-label">Phone</label>
          <input
            className="input"
            value={form.tel}
            onChange={(e) => setForm({ ...form, tel: e.target.value })}
            placeholder="+1 555 123 4567"
          />
        </div>
      </div>

      <div>
        <label className="field-label">Location</label>
        <input
          className="input"
          value={form.location ?? ''}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
          placeholder="City, Country"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div>
          <label className="field-label">LinkedIn URL</label>
          <input
            className="input"
            value={form.linkedIn}
            onChange={(e) => setForm({ ...form, linkedIn: e.target.value })}
            placeholder="https://linkedin.com/in/..."
          />
        </div>
        <div>
          <label className="field-label">GitHub URL</label>
          <input
            className="input"
            value={form.gitHub ?? ''}
            onChange={(e) => setForm({ ...form, gitHub: e.target.value })}
            placeholder="https://github.com/..."
          />
        </div>
      </div>

      {error && <div style={{ color: 'var(--danger)', fontSize: '0.82rem' }}>{error}</div>}
      {savedMsg && <div style={{ color: 'var(--success)', fontSize: '0.82rem' }}>{savedMsg}</div>}

      <button type="submit" className="btn btn-primary" disabled={saving}>
        <Save size={15} /> {saving ? 'Saving...' : 'Save Personal Info'}
      </button>
    </form>
  );
};

export default PersonalInfoEditor;
