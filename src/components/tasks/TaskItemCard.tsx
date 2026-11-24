import React from 'react';
import { format, parseISO } from 'date-fns';
import {
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  Trash2,
} from 'lucide-react';
import type { Category, Task, TaskPriority, TaskStatus } from '../../types';
import { isTaskOverdue } from '../../utils/taskLogic';

interface TaskItemCardProps {
  task: Task;
  categories: Category[];
  onToggleComplete: (task: Task) => void;
  onChangePriority?: (taskId: string, priority: TaskPriority) => void;
  onChangeStatus?: (taskId: string, status: TaskStatus) => void;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onRequestDelete: (task: Task) => void;
}

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; dotClass: string; textClass: string }
> = {
  high: {
    label: 'High',
    dotClass: 'bg-red-600',
    textClass: 'text-red-700 dark:text-red-400',
  },
  medium: {
    label: 'Medium',
    dotClass: 'bg-amber-600',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  low: {
    label: 'Low',
    dotClass: 'bg-emerald-600',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function TaskItemCard({
  task,
  categories,
  onToggleComplete,
  onChangePriority,
  onChangeStatus,
  onView,
  onEdit,
  onDuplicate,
  onRequestDelete,
}: TaskItemCardProps) {
  const isCompleted = task.status === 'completed';
  const overdue = isTaskOverdue(task);
  const category = categories.find((c) => c.id === task.category_id);
  const pMeta = PRIORITY_META[task.priority];

  return (
    <div className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <button
        type="button"
        onClick={() => onToggleComplete(task)}
        aria-label={
          isCompleted
            ? `Reopen '${task.title}'`
            : `Mark '${task.title}' as completed`
        }
        aria-pressed={isCompleted}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
          isCompleted
            ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
            : 'border-slate-300 bg-white hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-950'
        }`}
      >
        {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
      </button>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onView(task)}
            className="text-left focus-visible:outline-none focus-visible:underline cursor-pointer min-w-0"
          >
            <h3
              className={`text-sm font-semibold leading-snug break-words ${
                isCompleted
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {task.title}
            </h3>
          </button>

          {/* Quick Actions */}
          <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => onView(task)}
              aria-label={`View details for '${task.title}'`}
              title="View details"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit '${task.title}'`}
              title="Edit task"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(task)}
              aria-label={`Duplicate '${task.title}'`}
              title="Duplicate task"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(task)}
              aria-label={`Delete '${task.title}'`}
              title="Delete task"
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {task.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        )}

        {/* Unboxed inline metadata separated by typographic separators */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
          {onChangePriority ? (
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <span className={`h-2 w-2 rounded-full ${pMeta.dotClass}`} />
              <select
                aria-label={`Change priority for '${task.title}'`}
                value={task.priority}
                onChange={(e) =>
                  onChangePriority(task.id, e.target.value as TaskPriority)
                }
                className={`bg-transparent font-medium focus:outline-none cursor-pointer ${pMeta.textClass}`}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
          ) : (
            <span className={`inline-flex items-center gap-1.5 font-medium ${pMeta.textClass}`}>
              <span className={`h-2 w-2 rounded-full ${pMeta.dotClass}`} />
              {pMeta.label}
            </span>
          )}

          <span aria-hidden="true">·</span>

          {category ? (
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              {category.name}
            </span>
          ) : (
            <span>Uncategorized</span>
          )}

          <span aria-hidden="true">·</span>

          {onChangeStatus ? (
            <select
              aria-label={`Change status for '${task.title}'`}
              value={task.status}
              onChange={(e) => onChangeStatus(task.id, e.target.value as TaskStatus)}
              className="bg-transparent text-slate-600 dark:text-slate-300 font-medium focus:outline-none cursor-pointer"
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          ) : (
            <span>{STATUS_LABEL[task.status]}</span>
          )}

          {task.due_date && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-mono-nums ${
                  overdue
                    ? 'font-medium text-red-600 dark:text-red-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Clock className="h-3 w-3" />
                {format(parseISO(task.due_date), 'MMM d')}
                {task.due_time ? ` ${task.due_time.slice(0, 5)}` : ''}
                {overdue ? ' (Overdue)' : ''}
              </span>
            </>
          )}

          {task.tags && task.tags.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400 dark:text-slate-500">
                {task.tags.map((t) => `#${t}`).join(' ')}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
