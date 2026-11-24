import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { AuthUser, Profile } from '../types';
import {
  deleteUserAccount,
  fetchUserProfile,
  getCurrentSession,
  loginUser,
  logoutUser,
  registerUser,
  sendPasswordResetEmail,
  updateUserPassword,
  updateUserProfile,
  uploadProfileAvatar,
} from '../services/auth';
import { DEMO_USER_ID, resetDemoState } from '../services/demoStore';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  isLoading: boolean;
  isPreviewMode: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  enterPreviewMode: (name?: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ needsEmailVerification: boolean }>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        Profile,
        | 'full_name'
        | 'avatar_url'
        | 'theme'
        | 'notify_upcoming'
        | 'notify_overdue'
        | 'notify_email_reminders'
      >
    >
  ) => Promise<Profile>;
  uploadAvatar: (file: File) => Promise<string>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const { setTheme } = useTheme();

  const loadProfileForUser = useCallback(
    async (nextUser: AuthUser, preview: boolean) => {
      try {
        const prof = await fetchUserProfile(nextUser.id, preview);
        setProfile(prof);
        if (prof.theme) {
          setTheme(prof.theme);
        }
      } catch (err) {
        console.error('Profile load error:', err);
      }
    },
    [setTheme]
  );

  const enterPreviewMode = useCallback(
    (name = 'Elena Vance') => {
      const state = resetDemoState(name);
      const previewUser: AuthUser = {
        id: DEMO_USER_ID,
        email: 'elena.vance@taskflow.app',
        fullName: state.profile.full_name,
      };
      setIsPreviewMode(true);
      setUser(previewUser);
      setProfile({ ...state.profile });
      setIsLoading(false);
    },
    []
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      // Allow ?autostart=1 or ?demo=1 when Supabase env vars are not configured
      const params = new URLSearchParams(window.location.search);
      const autostart =
        params.get('autostart') === '1' || params.get('demo') === '1';

      if (!isSupabaseConfigured) {
        if (autostart && mounted) {
          enterPreviewMode();
        } else if (mounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const { user: currentUser } = await getCurrentSession();
        if (!mounted) return;
        if (currentUser) {
          setUser(currentUser);
          await loadProfileForUser(currentUser, false);
        }
      } catch (err) {
        console.error('Session check failed:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    init();

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        mounted = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
        }

        if (session?.user) {
          const authUser: AuthUser = {
            id: session.user.id,
            email: session.user.email ?? '',
            fullName:
              (session.user.user_metadata?.full_name as string | undefined) ||
              session.user.email?.split('@')[0] ||
              'User',
          };
          setIsPreviewMode(false);
          setUser(authUser);
          await loadProfileForUser(authUser, false);
        } else if (!isPreviewMode) {
          setUser(null);
          setProfile(null);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [enterPreviewMode, loadProfileForUser, isPreviewMode]);

  const login = useCallback(
    async (email: string, password: string) => {
      const loggedIn = await loginUser({ email, password });
      setIsPreviewMode(false);
      setUser(loggedIn);
      await loadProfileForUser(loggedIn, false);
    },
    [loadProfileForUser]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await registerUser({ name, email, password });
      if (result.user) {
        setIsPreviewMode(false);
        setUser(result.user);
        await loadProfileForUser(result.user, false);
      }
      return { needsEmailVerification: result.needsEmailVerification };
    },
    [loadProfileForUser]
  );

  const logout = useCallback(async () => {
    await logoutUser(isPreviewMode);
    setUser(null);
    setProfile(null);
    setIsPreviewMode(false);
    setIsPasswordRecovery(false);
  }, [isPreviewMode]);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(email);
  }, []);

  const changePassword = useCallback(
    async (newPassword: string) => {
      await updateUserPassword(newPassword, isPreviewMode);
      setIsPasswordRecovery(false);
    },
    [isPreviewMode]
  );

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          Profile,
          | 'full_name'
          | 'avatar_url'
          | 'theme'
          | 'notify_upcoming'
          | 'notify_overdue'
          | 'notify_email_reminders'
        >
      >
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const updated = await updateUserProfile(user.id, updates, isPreviewMode);
      setProfile(updated);
      if (updates.full_name !== undefined) {
        setUser((prev) =>
          prev ? { ...prev, fullName: updates.full_name ?? prev.fullName } : prev
        );
      }
      if (updates.theme) {
        setTheme(updates.theme);
      }
      return updated;
    },
    [user, isPreviewMode, setTheme]
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!user) throw new Error('Not authenticated.');
      const url = await uploadProfileAvatar(user.id, file, isPreviewMode);
      setProfile((prev) => (prev ? { ...prev, avatar_url: url } : prev));
      return url;
    },
    [user, isPreviewMode]
  );

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('Not authenticated.');
    await deleteUserAccount(user.id, isPreviewMode);
    setUser(null);
    setProfile(null);
    setIsPreviewMode(false);
  }, [user, isPreviewMode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isLoading,
      isPreviewMode,
      isPasswordRecovery,
      clearPasswordRecovery: () => setIsPasswordRecovery(false),
      enterPreviewMode,
      login,
      register,
      logout,
      sendPasswordReset,
      changePassword,
      updateProfile,
      uploadAvatar,
      deleteAccount,
    }),
    [
      user,
      profile,
      isLoading,
      isPreviewMode,
      isPasswordRecovery,
      enterPreviewMode,
      login,
      register,
      logout,
      sendPasswordReset,
      changePassword,
      updateProfile,
      uploadAvatar,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
