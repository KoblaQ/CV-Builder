import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import type {
  CertificateEntry,
  CvData,
  EducationEntry,
  LanguageEntry,
} from '../../types';
import cvService from '../../services/cv';

interface Props {
  cvData: CvData;
  onCvUpdated: (updated: CvData) => void;
}

const EducationMoreEditor = ({ cvData, onCvUpdated }: Props) => {
  // Education add state
  const [degree, setDegree] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [institution, setInstitution] = useState('');
  const [startYear, setStartYear] = useState('2021');
  const [endYear, setEndYear] = useState('2025');
  const [gpa, setGpa] = useState('');

  // Education edit modal state
  const [editingEdu, setEditingEdu] = useState<EducationEntry | null>(null);
  const [editDegree, setEditDegree] = useState('');
  const [editField, setEditField] = useState('');
  const [editInstitution, setEditInstitution] = useState('');
  const [editStartYear, setEditStartYear] = useState('');
  const [editEndYear, setEditEndYear] = useState('');
  const [editGpa, setEditGpa] = useState('');

  // Language state
  const [language, setLanguage] = useState('');
  const [proficiency, setProficiency] = useState('Fluent');

  // Certificate state
  const [certName, setCertName] = useState('');
  const [issueDate, setIssueDate] = useState('');

  const openEditEdu = (edu: EducationEntry) => {
    setEditingEdu(edu);
    setEditDegree(edu.degree);
    setEditField(edu.fieldOfStudy);
    setEditInstitution(edu.institution);
    setEditStartYear(String(edu.startYear));
    setEditEndYear(edu.endYear ? String(edu.endYear) : '');
    setEditGpa(edu.gpa ?? '');
  };

  const handleSaveEdu = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !editingEdu?._id) return;
    const updated = await cvService.updateSectionItem(
      cvData.id,
      'education',
      editingEdu._id,
      {
        degree: editDegree.trim(),
        fieldOfStudy: editField.trim() || 'General',
        institution: editInstitution.trim(),
        startYear: Number(editStartYear) || editingEdu.startYear,
        endYear: editEndYear ? Number(editEndYear) : undefined,
        gpa: editGpa.trim() || undefined,
      },
    );
    onCvUpdated(updated);
    setEditingEdu(null);
  };

  const handleAddEdu = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !degree.trim() || !institution.trim()) return;
    const updated = await cvService.addSectionItem<EducationEntry>(
      cvData.id,
      'education',
      {
        degree: degree.trim(),
        fieldOfStudy: fieldOfStudy.trim() || 'General',
        institution: institution.trim(),
        startYear: Number(startYear) || 2020,
        endYear: endYear ? Number(endYear) : undefined,
        gpa: gpa.trim() || undefined,
        isVisible: true,
      },
    );
    onCvUpdated(updated);
    setDegree('');
    setFieldOfStudy('');
    setInstitution('');
    setGpa('');
  };

  const handleAddLang = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !language.trim()) return;
    const updated = await cvService.addSectionItem<LanguageEntry>(
      cvData.id,
      'languages',
      {
        language: language.trim(),
        proficiency: proficiency.trim(),
        isVisible: true,
      },
    );
    onCvUpdated(updated);
    setLanguage('');
  };

  const handleAddCert = async (e: FormEvent) => {
    e.preventDefault();
    if (!cvData.id || !certName.trim()) return;
    const updated = await cvService.addSectionItem<Omit<CertificateEntry, '_id'>>(
      cvData.id,
      'certificates',
      {
        name: certName.trim(),
        issueDate: issueDate.trim() || '2025',
        isVisible: true,
      },
    );
    onCvUpdated(updated);
    setCertName('');
    setIssueDate('');
  };

  const toggleItem = async (
    section: 'education' | 'languages' | 'certificates',
    id: string | undefined,
    isVisible: boolean,
  ) => {
    if (!cvData.id || !id) return;
    const updated = await cvService.updateSectionItem(cvData.id, section, id, {
      isVisible: !isVisible,
    });
    onCvUpdated(updated);
  };

  const deleteItem = async (
    section: 'education' | 'languages' | 'certificates',
    id: string | undefined,
  ) => {
    if (!cvData.id || !id) return;
    const updated = await cvService.deleteSectionItem(cvData.id, section, id);
    onCvUpdated(updated);
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      {/* Education */}
      <section style={{ display: 'grid', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
          Education
        </h3>
        {(cvData.education ?? []).map((edu) => (
          <div
            key={edu._id}
            className="card"
            style={{
              padding: '10px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              opacity: edu.isVisible ? 1 : 0.6,
            }}
          >
            <div style={{ fontSize: '0.84rem' }}>
              <strong>{edu.degree}</strong>, {edu.fieldOfStudy}
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                {edu.institution} ({edu.startYear}–{edu.endYear || 'present'})
              </div>
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openEditEdu(edu)}
                title="Edit education"
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => toggleItem('education', edu._id, edu.isVisible)}
              >
                {edu.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => deleteItem('education', edu._id)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}

        <form onSubmit={handleAddEdu} className="card" style={{ display: 'grid', gap: '8px', background: 'var(--bg-subtle)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <input className="input" required value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="Degree (e.g. B.Sc.)" />
            <input className="input" required value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} placeholder="Field of Study" />
          </div>
          <input className="input" required value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="University / Institution" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <input className="input" type="number" value={startYear} onChange={(e) => setStartYear(e.target.value)} placeholder="Start Year" />
            <input className="input" type="number" value={endYear} onChange={(e) => setEndYear(e.target.value)} placeholder="End Year" />
            <input className="input" value={gpa} onChange={(e) => setGpa(e.target.value)} placeholder="GPA (optional)" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} /> Add Education
          </button>
        </form>
      </section>

      {/* Certificates */}
      <section style={{ display: 'grid', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
          Certifications
        </h3>
        {(cvData.certificates ?? []).map((cert) => (
          <div
            key={cert._id}
            className="card"
            style={{
              padding: '8px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              opacity: cert.isVisible ? 1 : 0.6,
            }}
          >
            <div style={{ fontSize: '0.84rem' }}>
              <strong>{cert.name}</strong> ({cert.issueDate})
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => toggleItem('certificates', cert._id, cert.isVisible)}
              >
                {cert.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => deleteItem('certificates', cert._id)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
        <form onSubmit={handleAddCert} style={{ display: 'flex', gap: '8px' }}>
          <input className="input" required value={certName} onChange={(e) => setCertName(e.target.value)} placeholder="Certificate Name" />
          <input className="input" style={{ maxWidth: 110 }} value={issueDate} onChange={(e) => setIssueDate(e.target.value)} placeholder="Year" />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} /> Add
          </button>
        </form>
      </section>

      {/* Languages */}
      <section style={{ display: 'grid', gap: '10px' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
          Languages
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(cvData.languages ?? []).map((lang) => (
            <div key={lang._id} className="chip" style={{ padding: '4px 10px' }}>
              <span>
                {lang.language} ({lang.proficiency})
              </span>
              <button
                type="button"
                style={{ border: 'none', background: 'none', padding: 0, color: 'var(--danger)', display: 'inline-flex' }}
                onClick={() => deleteItem('languages', lang._id)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddLang} style={{ display: 'flex', gap: '8px' }}>
          <input className="input" required value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Language (e.g. English)" />
          <input className="input" required value={proficiency} onChange={(e) => setProficiency(e.target.value)} placeholder="Proficiency (e.g. Native)" />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} /> Add
          </button>
        </form>
      </section>

      {/* Edit Education Modal */}
      {editingEdu && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Education"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="m-0 text-base font-bold text-slate-900">
                Edit Education
              </h4>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingEdu(null)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdu} className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label">Degree</label>
                  <input className="input" required value={editDegree} onChange={(e) => setEditDegree(e.target.value)} />
                </div>
                <div>
                  <label className="field-label">Field of Study</label>
                  <input className="input" required value={editField} onChange={(e) => setEditField(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="field-label">Institution</label>
                <input className="input" required value={editInstitution} onChange={(e) => setEditInstitution(e.target.value)} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="field-label">Start Year</label>
                  <input className="input" type="number" value={editStartYear} onChange={(e) => setEditStartYear(e.target.value)} />
                </div>
                <div>
                  <label className="field-label">End Year</label>
                  <input className="input" type="number" value={editEndYear} onChange={(e) => setEditEndYear(e.target.value)} />
                </div>
                <div>
                  <label className="field-label">GPA</label>
                  <input className="input" value={editGpa} onChange={(e) => setEditGpa(e.target.value)} />
                </div>
              </div>
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingEdu(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Save size={14} /> Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EducationMoreEditor;
