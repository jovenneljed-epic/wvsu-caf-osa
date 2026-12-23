import React, { useState } from 'react';
import { useOsa } from '../context/OsaContext';

interface PasswordChangeModalProps {
  forced?: boolean;
  onClose?: () => void;
}

export function PasswordChangeModal({ forced = false, onClose }: PasswordChangeModalProps) {
  const { currentUser, settings, changeOwnPassword, logout } = useOsa();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!currentUser) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < settings.minPasswordLength) {
      setError(`New password must be at least ${settings.minPasswordLength} characters long.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Please choose a new password different from your temporary/current password.');
      return;
    }

    setSubmitting(true);
    try {
      await changeOwnPassword(currentPassword, newPassword);
      setSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (!forced && onClose) {
        setTimeout(onClose, 1200);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwd-modal-title"
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="inline-flex items-center gap-gutter-xs text-primary">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                lock_reset
              </span>
              <h2 id="pwd-modal-title" className="font-headline text-title-lg text-primary">
                {forced ? 'Password Update Required' : 'Change Account Password'}
              </h2>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              {forced
                ? 'Your administrator created or reset this account with a temporary password. Please set a personal password before continuing.'
                : `Update the password for ${currentUser.email}.`}
            </p>
          </div>
          {!forced && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close password modal"
              className="w-8 h-8 rounded inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md">close</span>
            </button>
          )}
        </div>

        {error && (
          <div className="bg-error-container text-on-error-container border border-error rounded-md p-gutter-sm font-body text-body-md">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-success-container text-on-success-container border border-success rounded-md p-gutter-sm font-body text-body-md">
            Password updated successfully.
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="pwd-current" className="font-body text-label-lg text-on-surface">
              Current / Temporary Password
            </label>
            <input
              id="pwd-current"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="pwd-new" className="font-body text-label-lg text-on-surface">
              New Password (min. {settings.minPasswordLength} characters)
            </label>
            <input
              id="pwd-new"
              type="password"
              required
              minLength={settings.minPasswordLength}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="pwd-confirm" className="font-body text-label-lg text-on-surface">
              Confirm New Password
            </label>
            <input
              id="pwd-confirm"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            {forced ? (
              <button
                type="button"
                onClick={() => void logout()}
                className="px-gutter-md py-gutter-sm rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low font-body text-label-lg cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-gutter-md py-gutter-sm rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low font-body text-label-lg cursor-pointer"
                >
                  Cancel
                </button>
              )
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 px-gutter-lg py-gutter-sm rounded font-body text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                check
              </span>
              <span>{submitting ? 'Updating...' : 'Save Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
