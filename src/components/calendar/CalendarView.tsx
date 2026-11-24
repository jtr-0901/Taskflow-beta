import React, { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTaskFlow } from '../../contexts/TaskFlowContext';
import type { Task, TaskPriority } from '../../types';
import { TaskItemCard } from '../tasks/TaskItemCard';
import { Button } from '../ui/button';

interface CalendarViewProps {
  onOpenCreateTaskForDate: (isoDate: string) => void;
  onViewTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onRequestDeleteTask: (task: Task) => void;
}

type CalendarMode = 'month' | 'week' | 'day';

const PRIORITY_PILL_COLOR: Record<TaskPriority, string> = {
  high: 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300',
  medium:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-300',
  low: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300',
};

const PRIORITY_DOT_COLOR: Record<TaskPriority, string> = {
  high: 'bg-red-600',
  medium: 'bg-amber-600',
  low: 'bg-emerald-600',
};

export function CalendarView({
  onOpenCreateTaskForDate,
  onViewTask,
  onEditTask,
  onRequestDeleteTask,
}: CalendarViewProps) {
  const { tasks, categories, toggleTaskComplete, cloneTask } = useTaskFlow();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.due_date) continue;
      const existing = map.get(task.due_date) ?? [];
      existing.push(task);
      map.set(task.due_date, existing);
    }
    return map;
  }, [tasks]);

  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(cursorDate);
    const monthEnd = endOfMonth(cursorDate);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    const days: Date[] = [];
    let day = gridStart;
    while (day <= gridEnd) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [cursorDate]);

  const handleNavigate = (dir: -1 | 1) => {
    if (mode === 'month') {
      setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    } else if (mode === 'week') {
      setCursorDate((d) => (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1)));
    } else {
      const next = dir === 1 ? addDays(cursorDate, 1) : subDays(cursorDate, 1);
      setCursorDate(next);
      setSelectedDate(next);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDate(now);
  };

  const selectedIso = format(selectedDate, 'yyyy-MM-dd');
  const selectedDayTasks = tasksByDate.get(selectedIso) ?? [];

  const headerTitle =
    mode === 'month'
      ? format(cursorDate, 'MMMM yyyy')
      : mode === 'week'
        ? `${format(weekDays[0], 'MMM d')} – ${format(weekDays[6], 'MMM d, yyyy')}`
        : format(selectedDate, 'EEEE, MMMM d, yyyy');

  return (
    <div className="space-y-6">
      {/* Calendar Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              aria-label="Previous period"
              className="p-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer rounded-l-lg"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 border-x border-slate-200 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              aria-label="Next period"
              className="p-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer rounded-r-lg"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {headerTitle}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['month', 'week', 'day'] as CalendarMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Calendar + Day Detail Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          {mode === 'month' && (
            <>
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div
                    key={d}
                    className="py-2.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
                {monthDays.map((day) => {
                  const iso = format(day, 'yyyy-MM-dd');
                  const dayTasks = tasksByDate.get(iso) ?? [];
                  const inMonth = isSameMonth(day, cursorDate);
                  const isSelected = isSameDay(day, selectedDate);
                  const isToday = isSameDay(day, new Date());

                  return (
                    <div
                      key={iso}
                      className={`min-h-[100px] sm:min-h-[116px] p-1.5 sm:p-2 transition-colors ${
                        inMonth
                          ? 'bg-white dark:bg-slate-900'
                          : 'bg-slate-50/60 text-slate-400 dark:bg-slate-950/50 dark:text-slate-600'
                      } ${
                        isSelected
                          ? 'ring-2 ring-inset ring-indigo-600 dark:ring-indigo-400'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDate(day)}
                        aria-label={`Select ${format(day, 'MMMM d, yyyy')} (${dayTasks.length} tasks)`}
                        className="flex w-full items-center justify-between mb-1.5 cursor-pointer"
                      >
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-mono-nums font-medium ${
                            isToday
                              ? 'bg-indigo-600 text-white'
                              : isSelected
                                ? 'text-indigo-600 font-semibold dark:text-indigo-400'
                                : ''
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="text-[11px] font-mono-nums text-slate-400">
                            {dayTasks.length}
                          </span>
                        )}
                      </button>

                      <div className="space-y-1">
                        {dayTasks.slice(0, 3).map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => onEditTask(task)}
                            className={`flex w-full items-center gap-1.5 rounded border px-1.5 py-0.5 text-left text-[11px] truncate cursor-pointer ${
                              PRIORITY_PILL_COLOR[task.priority]
                            } ${task.status === 'completed' ? 'opacity-55 line-through' : ''}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                PRIORITY_DOT_COLOR[task.priority]
                              }`}
                            />
                            <span className="truncate">{task.title}</span>
                          </button>
                        ))}
                        {dayTasks.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setSelectedDate(day)}
                            className="w-full text-left px-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 cursor-pointer"
                          >
                            +{dayTasks.length - 3} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {mode === 'week' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {weekDays.map((day) => {
                const iso = format(day, 'yyyy-MM-dd');
                const dayTasks = tasksByDate.get(iso) ?? [];
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());

                return (
                  <div
                    key={iso}
                    className={`flex flex-col sm:flex-row sm:items-start gap-3 p-4 ${
                      isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDate(day)}
                      className="w-36 shrink-0 text-left cursor-pointer"
                    >
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {format(day, 'EEEE')}
                      </p>
                      <p
                        className={`text-sm font-semibold mt-0.5 ${
                          isToday
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {format(day, 'MMM d, yyyy')}
                      </p>
                    </button>

                    <div className="flex-1 space-y-1.5">
                      {dayTasks.length === 0 ? (
                        <p className="text-xs text-slate-400 py-1">No tasks scheduled</p>
                      ) : (
                        dayTasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => onEditTask(task)}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs cursor-pointer ${
                              PRIORITY_PILL_COLOR[task.priority]
                            }`}
                          >
                            <span
                              className={`font-medium truncate ${
                                task.status === 'completed' ? 'line-through opacity-60' : ''
                              }`}
                            >
                              {task.title}
                            </span>
                            {task.due_time && (
                              <span className="font-mono-nums shrink-0 opacity-80">
                                {task.due_time.slice(0, 5)}
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'day' && (
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Daily Agenda · {format(selectedDate, 'MMMM d, yyyy')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedDayTasks.length}{' '}
                    {selectedDayTasks.length === 1 ? 'task' : 'tasks'} scheduled
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onOpenCreateTaskForDate(selectedIso)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Schedule Task
                </Button>
              </div>

              {selectedDayTasks.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No tasks due on this date.
                </p>
              ) : (
                selectedDayTasks.map((task) => (
                  <TaskItemCard
                    key={task.id}
                    task={task}
                    categories={categories}
                    onToggleComplete={toggleTaskComplete}
                    onView={onViewTask}
                    onEdit={onEditTask}
                    onDuplicate={cloneTask}
                    onRequestDelete={onRequestDeleteTask}
                  />
                ))
              )}
            </div>
          )}
        </div>

        {/* Selected Date Inspector Panel */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Selected Date
              </p>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {format(selectedDate, 'EEEE, MMM d')}
              </h3>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenCreateTaskForDate(selectedIso)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>

          {selectedDayTasks.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No tasks scheduled
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Select another date or schedule a task for {format(selectedDate, 'MMM d')}.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDayTasks.map((task) => (
                <TaskItemCard
                  key={task.id}
                  task={task}
                  categories={categories}
                  onToggleComplete={toggleTaskComplete}
                  onView={onViewTask}
                  onEdit={onEditTask}
                  onDuplicate={cloneTask}
                  onRequestDelete={onRequestDeleteTask}
                />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
