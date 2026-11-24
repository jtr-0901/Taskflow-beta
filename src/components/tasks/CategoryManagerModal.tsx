import React, { useState } from 'react';
import { Check, Edit2, Loader2, Plus, Trash2, X } from 'lucide-react';
import type { Category } from '../../types';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';

interface CategoryManagerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  onAddCategory: (name: string, color: string) => Promise<Category>;
  onEditCategory: (id: string, name: string, color?: string) => Promise<Category>;
  onDeleteCategory: (id: string) => Promise<void>;
}

const COLOR_SWATCHES = [
  '#4F46E5',
  '#0EA5E9',
  '#8B5CF6',
  '#10B981',
  '#EF4444',
  '#F59E0B',
  '#EC4899',
  '#64748B',
];

export function CategoryManagerModal({
  open,
  onOpenChange,
  categories,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLOR_SWATCHES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingColor, setEditingColor] = useState(COLOR_SWATCHES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || busy) return;
    setError(null);
    setBusy(true);
    try {
      await onAddCategory(newName.trim(), newColor);
      setNewName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRename = async (categoryId: string) => {
    if (!editingName.trim() || busy) return;
    setError(null);
    setBusy(true);
    try {
      await onEditCategory(categoryId, editingName.trim(), editingColor);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rename category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (categoryId: string) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await onDeleteCategory(categoryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Categories</DialogTitle>
          <DialogDescription>
            Create custom categories, rename existing ones, or remove custom groups.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New category name..."
              aria-label="New category name"
              maxLength={50}
            />
            <Button type="submit" disabled={busy || !newName.trim()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Color:</span>
            <div className="flex items-center gap-1.5">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setNewColor(swatch)}
                  aria-label={`Select color ${swatch}`}
                  className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                    newColor === swatch
                      ? 'ring-2 ring-offset-2 ring-indigo-600 scale-110 dark:ring-offset-slate-900'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
          {categories.map((cat) => {
            const isEditingRow = editingId === cat.id;
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                {isEditingRow ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="h-8 text-sm"
                      aria-label={`Rename ${cat.name}`}
                      maxLength={50}
                    />
                    <input
                      type="color"
                      value={editingColor}
                      onChange={(e) => setEditingColor(e.target.value)}
                      aria-label="Category color"
                      className="h-8 w-8 rounded border border-slate-200 bg-transparent p-0.5 cursor-pointer dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveRename(cat.id)}
                      aria-label="Save category name"
                      className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {cat.name}
                      </span>
                      {cat.is_default && (
                        <span className="text-xs text-slate-400">Default</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditingName(cat.name);
                          setEditingColor(cat.color);
                        }}
                        aria-label={`Rename category ${cat.name}`}
                        className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {!cat.is_default && (
                        <button
                          type="button"
                          onClick={() => handleDelete(cat.id)}
                          aria-label={`Delete category ${cat.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
