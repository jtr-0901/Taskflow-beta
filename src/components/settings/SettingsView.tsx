import React, { useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Loader2,
  Monitor,
  Moon,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import type { ThemePreference } from '../../types';
import { validatePassword } from '../../utils/taskLogic';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';

export function SettingsView() {
  const {
    user,
    profile,
    isPreviewMode,
    updateProfile,
    uploadAvatar,
    changePassword,
    deleteAccount,
  } = useAuth();
  const { theme, setTheme } = useTheme();

  const [fullName, setFullName] = useState(
    profile?.full_name ?? user?.fullName ?? ''
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed) {
      toast.error('Display name cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({ full_name: trimmed });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      toast.success('Profile picture updated.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to upload profile image.'
      );
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleThemeSelect = async (nextTheme: ThemePreference) => {
    setTheme(nextTheme);
    try {
      await updateProfile({ theme: nextTheme });
      toast.success(`Theme set to ${nextTheme}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save theme preference.'
      );
    }
  };

  const handleNotificationToggle = async (
    key: 'notify_upcoming' | 'notify_overdue' | 'notify_email_reminders',
    checked: boolean
  ) => {
    try {
      await updateProfile({ [key]: checked });
      toast.success('Notification preference saved.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update preference.'
      );
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errMsg = validatePassword(newPassword);
    if (errMsg) {
      toast.error(errMsg);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setDeletingAccount(true);
    try {
      await deleteAccount();
      toast.success('Your account and associated data have been removed.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to delete account.'
      );
    } finally {
      setDeletingAccount(false);
      setDeleteDialogOpen(false);
    }
  };

  const avatarUrl = profile?.avatar_url;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Profile Details & Avatar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Profile Information
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Update your display name and profile avatar stored in Supabase Storage.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 flex items-center justify-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profile?.full_name || 'User avatar'}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserIcon className="h-8 w-8 text-slate-400" />
            )}
          </div>

          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarSelected}
              className="hidden"
              id="avatar-file-input"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                Upload Avatar
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => updateProfile({ avatar_url: null })}
                >
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              JPG, PNG, or WebP up to 2 MB.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="settings-name">Display name</Label>
            <Input
              id="settings-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-email">Email address</Label>
            <Input
              id="settings-email"
              value={user?.email ?? ''}
              disabled
              className="opacity-75"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={savingProfile}>
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile
            </Button>
          </div>
        </form>
      </section>

      {/* Appearance & Theme */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Theme Preference
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose Light, Dark, or follow your operating system preference.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(
            [
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
              { value: 'system', label: 'System', icon: Monitor },
            ] as const
          ).map(({ value, label, icon: Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => handleThemeSelect(value)}
                aria-pressed={active}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Notifications &amp; Reminders
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure in-app deadline alerts and server-scheduled email reminders.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <Label htmlFor="pref-upcoming" className="text-sm font-medium">
                Upcoming deadline notifications
              </Label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Notify inside the app when tasks are due today.
              </p>
            </div>
            <Switch
              id="pref-upcoming"
              checked={profile?.notify_upcoming ?? true}
              onCheckedChange={(checked) =>
                handleNotificationToggle('notify_upcoming', checked)
              }
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <Label htmlFor="pref-overdue" className="text-sm font-medium">
                Overdue task alerts
              </Label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highlight overdue tasks when you open your workspace.
              </p>
            </div>
            <Switch
              id="pref-overdue"
              checked={profile?.notify_overdue ?? true}
              onCheckedChange={(checked) =>
                handleNotificationToggle('notify_overdue', checked)
              }
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <Label htmlFor="pref-email" className="text-sm font-medium">
                Background email reminders
              </Label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Delivered by the scheduled Supabase Edge Function even when the browser is closed.
              </p>
            </div>
            <Switch
              id="pref-email"
              checked={profile?.notify_email_reminders ?? false}
              onCheckedChange={(checked) =>
                handleNotificationToggle('notify_email_reminders', checked)
              }
            />
          </div>
        </div>
      </section>

      {/* Security / Change Password */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Change Password
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isPreviewMode
              ? 'Password updates take effect when connected to a Supabase project.'
              : 'Update your Supabase Auth account password.'}
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="settings-new-pw">New password</Label>
            <div className="relative">
              <Input
                id="settings-new-pw"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 chars, letter + number"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-confirm-pw">Confirm new password</Label>
            <Input
              id="settings-confirm-pw"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" variant="outline" disabled={savingPassword}>
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </div>
        </form>
      </section>

      {/* Danger Zone: Account Deletion */}
      <section className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900/50 dark:bg-slate-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-red-700 dark:text-red-400">
              Delete Account
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Permanently remove your profile, tasks, categories, notifications, and stored avatar files.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setDeleteConfirmText('');
              setDeleteDialogOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </section>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All tasks, categories, notifications, and profile images will be permanently erased. Type <strong className="text-slate-900 dark:text-white">DELETE</strong> below to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            aria-label="Type DELETE to confirm account deletion"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDeleteAccount();
              }}
            >
              {deletingAccount ? 'Deleting...' : 'Delete Permanently'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
