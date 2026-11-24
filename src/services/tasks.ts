import type { Task, TaskInput } from '../types';
import { getDemoState } from './demoStore';
import { formatSupabaseError, isSupabaseConfigured, supabase } from './supabase';

export async function fetchTasks(
  userId: string,
  options: { limit?: number; offset?: number; isPreviewMode?: boolean } = {}
): Promise<Task[]> {
  const { limit = 500, offset = 0, isPreviewMode = false } = options;

  if (isPreviewMode) {
    return getDemoState().tasks.map((t) => ({ ...t, tags: [...(t.tags || [])] }));
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load tasks from Supabase.'));
  }

  return (data ?? []) as Task[];
}

export async function createTask(
  userId: string,
  input: TaskInput,
  isPreviewMode = false
): Promise<Task> {
  const nowIso = new Date().toISOString();
  const payload = {
    user_id: userId,
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    category_id: input.category_id || null,
    priority: input.priority,
    status: input.status,
    tags: input.tags ?? [],
    due_date: input.due_date || null,
    due_time: input.due_time || null,
    reminder_at: input.reminder_at || null,
    completed_at: input.status === 'completed' ? nowIso : null,
  };

  if (isPreviewMode) {
    const newTask: Task = {
      ...payload,
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reminder_sent: false,
      created_at: nowIso,
      updated_at: nowIso,
    };
    const state = getDemoState();
    state.tasks = [newTask, ...state.tasks];
    return { ...newTask };
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to create task.'));
  }

  return data as Task;
}

export async function updateTask(
  userId: string,
  taskId: string,
  updates: Partial<TaskInput>,
  isPreviewMode = false
): Promise<Task> {
  const nowIso = new Date().toISOString();
  const normalizedUpdates: Record<string, unknown> = { ...updates };

  if (typeof updates.title === 'string') {
    normalizedUpdates.title = updates.title.trim();
  }
  if (typeof updates.description === 'string') {
    normalizedUpdates.description = updates.description.trim();
  }
  if (updates.status !== undefined) {
    normalizedUpdates.completed_at = updates.status === 'completed' ? nowIso : null;
  }
  if (updates.reminder_at !== undefined) {
    normalizedUpdates.reminder_sent = false;
  }

  if (isPreviewMode) {
    const state = getDemoState();
    const index = state.tasks.findIndex((t) => t.id === taskId && t.user_id === userId);
    if (index === -1) {
      throw new Error('Task not found.');
    }
    const updated: Task = {
      ...state.tasks[index],
      ...normalizedUpdates,
      updated_at: nowIso,
    } as Task;
    state.tasks[index] = updated;
    return { ...updated };
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(normalizedUpdates)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update task.'));
  }

  return data as Task;
}

export async function deleteTask(
  userId: string,
  taskId: string,
  isPreviewMode = false
): Promise<void> {
  if (isPreviewMode) {
    const state = getDemoState();
    state.tasks = state.tasks.filter((t) => !(t.id === taskId && t.user_id === userId));
    return;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to delete task.'));
  }
}

export async function duplicateTask(
  userId: string,
  task: Task,
  isPreviewMode = false
): Promise<Task> {
  return createTask(
    userId,
    {
      title: `${task.title} (Copy)`,
      description: task.description,
      category_id: task.category_id,
      priority: task.priority,
      status: 'pending',
      tags: [...(task.tags || [])],
      due_date: task.due_date,
      due_time: task.due_time,
      reminder_at: null,
    },
    isPreviewMode
  );
}
