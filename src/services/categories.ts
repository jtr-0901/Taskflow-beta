import type { Category } from '../types';
import { getDemoState } from './demoStore';
import { formatSupabaseError, isSupabaseConfigured, supabase } from './supabase';

export const DEFAULT_CATEGORY_DEFINITIONS = [
  { name: 'Personal', color: '#4F46E5' },
  { name: 'Work', color: '#0EA5E9' },
  { name: 'College', color: '#8B5CF6' },
  { name: 'Projects', color: '#10B981' },
  { name: 'Health', color: '#EF4444' },
  { name: 'Shopping', color: '#F59E0B' },
  { name: 'Other', color: '#64748B' },
] as const;

export async function fetchCategories(
  userId: string,
  isPreviewMode = false
): Promise<Category[]> {
  if (isPreviewMode) {
    return getDemoState().categories.map((c) => ({ ...c }));
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load categories.'));
  }

  const list = (data ?? []) as Category[];

  // Seed defaults if the user registered before schema triggers were added
  if (list.length === 0) {
    const seedRows = DEFAULT_CATEGORY_DEFINITIONS.map((c) => ({
      user_id: userId,
      name: c.name,
      color: c.color,
      is_default: true,
    }));
    const { data: inserted, error: seedError } = await supabase
      .from('categories')
      .insert(seedRows)
      .select('*');
    if (seedError) {
      throw new Error(formatSupabaseError(seedError, 'Failed to initialize default categories.'));
    }
    return (inserted ?? []) as Category[];
  }

  return list;
}

export async function createCategory(
  userId: string,
  name: string,
  color: string,
  isPreviewMode = false
): Promise<Category> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Category name is required.');
  }

  if (isPreviewMode) {
    const state = getDemoState();
    const exists = state.categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      throw new Error('A category with that name already exists.');
    }
    const created: Category = {
      id: `cat-${Date.now()}`,
      user_id: userId,
      name: trimmed,
      color,
      is_default: false,
      created_at: new Date().toISOString(),
    };
    state.categories = [...state.categories, created];
    return { ...created };
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name: trimmed,
      color,
      is_default: false,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to create category.'));
  }

  return data as Category;
}

export async function renameCategory(
  userId: string,
  categoryId: string,
  name: string,
  color?: string,
  isPreviewMode = false
): Promise<Category> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Category name cannot be empty.');
  }

  if (isPreviewMode) {
    const state = getDemoState();
    const idx = state.categories.findIndex((c) => c.id === categoryId && c.user_id === userId);
    if (idx === -1) throw new Error('Category not found.');
    const duplicate = state.categories.some(
      (c) => c.id !== categoryId && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) throw new Error('A category with that name already exists.');
    state.categories[idx] = {
      ...state.categories[idx],
      name: trimmed,
      color: color ?? state.categories[idx].color,
    };
    return { ...state.categories[idx] };
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const updates: { name: string; color?: string } = { name: trimmed };
  if (color) updates.color = color;

  const { data, error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', categoryId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update category.'));
  }

  return data as Category;
}

export async function deleteCategory(
  userId: string,
  categoryId: string,
  isPreviewMode = false
): Promise<void> {
  if (isPreviewMode) {
    const state = getDemoState();
    state.categories = state.categories.filter(
      (c) => !(c.id === categoryId && c.user_id === userId)
    );
    state.tasks = state.tasks.map((t) =>
      t.category_id === categoryId ? { ...t, category_id: null } : t
    );
    return;
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to delete category.'));
  }
}
