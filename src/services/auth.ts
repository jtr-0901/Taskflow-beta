import type { AuthUser, Profile } from '../types';
import { getDemoState, resetDemoState } from './demoStore';
import { formatSupabaseError, isSupabaseConfigured, supabase } from './supabase';

export interface AuthSessionResult {
  user: AuthUser | null;
  isPreviewMode: boolean;
}

export async function getCurrentSession(): Promise<AuthSessionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { user: null, isPreviewMode: false };
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to verify authentication session.'));
  }

  const supaUser = data.session?.user;
  if (!supaUser) {
    return { user: null, isPreviewMode: false };
  }

  return {
    user: {
      id: supaUser.id,
      email: supaUser.email ?? '',
      fullName:
        (supaUser.user_metadata?.full_name as string | undefined) ||
        supaUser.email?.split('@')[0] ||
        'User',
    },
    isPreviewMode: false,
  };
}

export async function registerUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser | null; needsEmailVerification: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env or use Interactive Preview.'
    );
  }

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.name.trim(),
      },
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Unable to create account.'));
  }

  if (!data.user) {
    throw new Error('Registration did not return a user record.');
  }

  const needsEmailVerification = !data.session;
  return {
    user: data.session
      ? {
          id: data.user.id,
          email: data.user.email ?? params.email.trim(),
          fullName: params.name.trim(),
        }
      : null,
    needsEmailVerification,
  };
}

export async function loginUser(params: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env or use Interactive Preview.'
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to sign in.'));
  }

  if (!data.user) {
    throw new Error('Authentication failed. Please try again.');
  }

  return {
    id: data.user.id,
    email: data.user.email ?? params.email.trim(),
    fullName:
      (data.user.user_metadata?.full_name as string | undefined) ||
      data.user.email?.split('@')[0] ||
      'User',
  };
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Password reset email requires a connected Supabase project.'
    );
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/?reset=1`,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to send password reset email.'));
  }
}

export async function updateUserPassword(newPassword: string, isPreviewMode = false): Promise<void> {
  if (isPreviewMode) {
    return;
  }
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update password.'));
  }
}

export async function logoutUser(isPreviewMode = false): Promise<void> {
  if (isPreviewMode) {
    resetDemoState();
    return;
  }
  if (!isSupabaseConfigured || !supabase) return;

  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to sign out cleanly.'));
  }
}

export async function fetchUserProfile(userId: string, isPreviewMode = false): Promise<Profile> {
  if (isPreviewMode) {
    return { ...getDemoState().profile };
  }
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    // If profile wasn't auto-created yet, insert default profile row for current user
    if (error.code === 'PGRST116') {
      const { data: userData } = await supabase.auth.getUser();
      const fallbackName =
        (userData.user?.user_metadata?.full_name as string | undefined) ||
        userData.user?.email?.split('@')[0] ||
        'User';
      const { data: inserted, error: insertError } = await supabase
        .from('profiles')
        .insert({ id: userId, full_name: fallbackName })
        .select('*')
        .single();
      if (insertError) {
        throw new Error(formatSupabaseError(insertError, 'Failed to initialize profile.'));
      }
      return inserted as Profile;
    }
    throw new Error(formatSupabaseError(error, 'Failed to load user profile.'));
  }

  return data as Profile;
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<
    Pick<
      Profile,
      'full_name' | 'avatar_url' | 'theme' | 'notify_upcoming' | 'notify_overdue' | 'notify_email_reminders'
    >
  >,
  isPreviewMode = false
): Promise<Profile> {
  if (isPreviewMode) {
    const state = getDemoState();
    state.profile = {
      ...state.profile,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    return { ...state.profile };
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to save profile changes.'));
  }

  if (updates.full_name !== undefined) {
    await supabase.auth.updateUser({
      data: { full_name: updates.full_name },
    });
  }

  return data as Profile;
}

export async function uploadProfileAvatar(
  userId: string,
  file: File,
  isPreviewMode = false
): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Avatar image must be 2 MB or smaller.');
  }

  if (isPreviewMode) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.readAsDataURL(file);
    });
    const state = getDemoState();
    state.profile.avatar_url = dataUrl;
    return dataUrl;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(formatSupabaseError(uploadError, 'Failed to upload avatar image.'));
  }

  const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const publicUrl = urlData.publicUrl;

  await updateUserProfile(userId, { avatar_url: publicUrl }, false);
  return publicUrl;
}

export async function deleteUserAccount(userId: string, isPreviewMode = false): Promise<void> {
  if (isPreviewMode) {
    resetDemoState();
    return;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  // Clean up user avatar objects in storage if any exist
  const { data: files } = await supabase.storage.from('avatars').list(userId);
  if (files && files.length > 0) {
    const paths = files.map((f) => `${userId}/${f.name}`);
    await supabase.storage.from('avatars').remove(paths);
  }

  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    throw new Error(
      formatSupabaseError(
        error,
        'Account deletion failed. Ensure delete_my_account() from supabase/schema.sql is installed.'
      )
    );
  }

  await supabase.auth.signOut();
}
