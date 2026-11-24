import type { NotificationItem } from '../types';
import { getDemoState } from './demoStore';
import { formatSupabaseError, isSupabaseConfigured, supabase } from './supabase';

export async function fetchNotifications(
  userId: string,
  isPreviewMode = false
): Promise<NotificationItem[]> {
  if (isPreviewMode) {
    return getDemoState().notifications.map((n) => ({ ...n }));
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load notifications.'));
  }

  return (data ?? []) as NotificationItem[];
}

export async function createNotification(
  userId: string,
  payload: {
    task_id?: string | null;
    title: string;
    message: string;
    type: NotificationItem['type'];
  },
  isPreviewMode = false
): Promise<NotificationItem> {
  if (isPreviewMode) {
    const item: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: userId,
      task_id: payload.task_id ?? null,
      title: payload.title,
      message: payload.message,
      type: payload.type,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    const state = getDemoState();
    state.notifications = [item, ...state.notifications].slice(0, 50);
    return { ...item };
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      task_id: payload.task_id ?? null,
      title: payload.title,
      message: payload.message,
      type: payload.type,
      is_read: false,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to save notification.'));
  }

  return data as NotificationItem;
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
  isPreviewMode = false
): Promise<void> {
  if (isPreviewMode) {
    const state = getDemoState();
    state.notifications = state.notifications.map((n) =>
      n.id === notificationId && n.user_id === userId ? { ...n, is_read: true } : n
    );
    return;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to mark notification read.'));
  }
}

export async function markAllNotificationsRead(
  userId: string,
  isPreviewMode = false
): Promise<void> {
  if (isPreviewMode) {
    const state = getDemoState();
    state.notifications = state.notifications.map((n) => ({ ...n, is_read: true }));
    return;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to mark notifications read.'));
  }
}

export async function deleteNotification(
  userId: string,
  notificationId: string,
  isPreviewMode = false
): Promise<void> {
  if (isPreviewMode) {
    const state = getDemoState();
    state.notifications = state.notifications.filter(
      (n) => !(n.id === notificationId && n.user_id === userId)
    );
    return;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to delete notification.'));
  }
}
