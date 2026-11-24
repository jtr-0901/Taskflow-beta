import React from 'react';
import { format, parseISO } from 'date-fns';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Folder,
  Tag,
  Trash2,
} from 'lucide-react';
import type { Category, Task } from '../../types';
import { isTaskOverdue } from '../../utils/taskLogic';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

interface TaskDetailModalProps {
  task: Task | null;
  categories: Category[];
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  onRequestDelete: (task: Task) => void;
}

const PRIORITY_STYLES = {
  high: { label: 'High Priority', dot: 'bg-red-600', text: 'text-red-700 dark:text-red-400' },
  medium: {
    label: 'Medium Priority',
    dot: 'bg-amber-600',
    text: 'text-amber-700 dark:text-amber-400',
  },
  low: {
    label: 'Low Priority',
    dot: 'bg-emerald-600',
    text: 'text-emerald-700 dark:text-emerald-400',
  },
};

const STATUS_LABELS = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function TaskDetailModal({
  task,
  categories,
  onClose,
  onEdit,
  onDuplicate,
  onToggleComplete,
  onRequestDelete,
}: TaskDetailModalProps) {
  if (!task) return null;

  const category = categories.find((c) => c.id === task.category_id);
  const overdue = isTaskOverdue(task);
  const pStyle = PRIORITY_STYLES[task.priority];

  return (
    <Dialog open={Boolean(task)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className={`inline-flex items-center gap-1.5 font-medium ${pStyle.text}`}>
              <span className={`h-2 w-2 rounded-full ${pStyle.dot}`} />
              {pStyle.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{STATUS_LABELS[task.status]}</span>
            {overdue && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-red-600 dark:text-red-400">
                  Overdue
                </span>
              </>
            )}
          </div>
          <DialogTitle
            className={
              task.status === 'completed'
                ? 'line-through text-slate-500 dark:text-slate-400'
                : ''
            }
          >
            {task.title}
          </DialogTitle>
          <DialogDescription>
            Created {format(parseISO(task.created_at), 'MMM d, yyyy · h:mm a')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
            {task.description ? (
              task.description
            ) : (
              <span className="italic text-slate-400">No description provided.</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <Folder className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-500 dark:text-slate-400">Category:</span>
              {category ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  {category.name}
                </span>
              ) : (
                <span className="text-slate-400">Uncategorized</span>
              )}
            </div>

            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-500 dark:text-slate-400">Deadline:</span>
              <span className="font-mono-nums text-slate-900 dark:text-slate-100">
                {task.due_date
                  ? format(parseISO(task.due_date), 'MMM d, yyyy')
                  : 'No due date'}
                {task.due_time ? ` · ${task.due_time.slice(0, 5)}` : ''}
              </span>
            </div>

            {task.reminder_at && (
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 sm:col-span-2">
                <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="text-slate-500 dark:text-slate-400">Reminder:</span>
                <span className="font-mono-nums text-slate-900 dark:text-slate-100">
                  {format(parseISO(task.reminder_at), 'MMM d, yyyy · h:mm a')}
                </span>
              </div>
            )}

            {task.tags && task.tags.length > 0 && (
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 sm:col-span-2">
                <Tag className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="text-slate-500 dark:text-slate-400">Tags:</span>
                <span className="text-slate-800 dark:text-slate-200">
                  {task.tags.map((t) => `#${t}`).join('  ')}
                </span>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2 sm:justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onToggleComplete(task);
                onClose();
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              {task.status === 'completed' ? 'Reopen Task' : 'Mark Completed'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onDuplicate(task);
                onClose();
              }}
            >
              <Copy className="h-4 w-4" />
              Duplicate
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              onClick={() => {
                onClose();
                onRequestDelete(task);
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(task);
              }}
            >
              <Edit3 className="h-4 w-4" />
              Edit Task
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
