import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Save, Trash2, User as UserIcon, X } from 'lucide-react';
import type { PublicUser } from '../../types';
import authService from '../../services/auth';
import { getErrorMessage } from '../../services/api';

interface AccountModalProps {
  open: boolean;
  user: PublicUser;
  onClose: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onAccountDeleted: () => void;
}

const AccountModal = ({
  open,
  user,
  onClose,
  onUserUpdated,
  onAccountDeleted,
}: AccountModalProps) => {
  const [tab, setTab] = useState<'profile' | 'password' | 'danger'>('profile');

  // Profile fields
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? '');

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Delete confirmation
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setEmail(user.email);
      setPhone(user.phone ?? '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setDeleteConfirmText('');
      setError(null);
      setSuccess(null);
    }
  }, [open, user]);

  if (!open) return null;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const updated = await authService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      onUserUpdated(updated);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    setSaving(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password changed successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to change password'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setError(null);
    setSaving(true);
    try {
      await authService.deleteAccount();
      onAccountDeleted();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete account'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Account Settings"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">
            Account Settings
          </h4>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 flex gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            className={`btn btn-sm flex-1 ${tab === 'profile' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              setTab('profile');
              setError(null);
              setSuccess(null);
            }}
          >
            <UserIcon size={13} /> Profile
          </button>
          <button
            type="button"
            className={`btn btn-sm flex-1 ${tab === 'password' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              setTab('password');
              setError(null);
              setSuccess(null);
            }}
          >
            <KeyRound size={13} /> Password
          </button>
          <button
            type="button"
            className={`btn btn-sm flex-1 ${
              tab === 'danger'
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'btn-danger-ghost'
            }`}
            onClick={() => {
              setTab('danger');
              setError(null);
              setSuccess(null);
            }}
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300">
            {success}
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">First Name</label>
                <input
                  className="input"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Last Name</label>
                <input
                  className="input"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="field-label">Email Address</label>
              <input
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Phone Number</label>
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+358 45 123 4567"
              />
            </div>

            <div className="mt-2 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Close
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}

        {tab === 'password' && (
          <form onSubmit={handleChangePassword} className="grid gap-3">
            <div>
              <label className="field-label">Current Password</label>
              <input
                type="password"
                className="input"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">New Password (min 8 characters)</label>
              <input
                type="password"
                className="input"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Confirm New Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <div className="mt-2 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Close
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                <KeyRound size={14} /> {saving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        {tab === 'danger' && (
          <div className="grid gap-3">
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
              <strong>Permanent Action:</strong> Deleting your account will permanently erase your profile and all saved CVs. This cannot be undone.
            </div>
            <div>
              <label className="field-label">
                Type <strong>DELETE</strong> to confirm
              </label>
              <input
                className="input"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
              />
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-sm bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                disabled={saving || deleteConfirmText !== 'DELETE'}
                onClick={handleDeleteAccount}
              >
                <Trash2 size={14} /> {saving ? 'Deleting...' : 'Delete My Account'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountModal;
