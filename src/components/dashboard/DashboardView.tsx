import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ListTodo,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTaskFlow } from '../../contexts/TaskFlowContext';
import type { Task, TaskFilterType } from '../../types';
import {
  computeAnalyticsData,
  isTaskDueToday,
  isTaskOverdue,
} from '../../utils/taskLogic';
import { TaskItemCard } from '../tasks/TaskItemCard';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';

interface DashboardViewProps {
  onOpenCreateTask: () => void;
  onViewTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onRequestDeleteTask: (task: Task) => void;
  onNavigateTasksWithFilter: (filter: TaskFilterType) => void;
}

export function DashboardView({
  onOpenCreateTask,
  onViewTask,
  onEditTask,
  onRequestDeleteTask,
  onNavigateTasksWithFilter,
}: DashboardViewProps) {
  const {
    tasks,
    categories,
    isLoadingData,
    toggleTaskComplete,
    changeTaskPriority,
    changeTaskStatus,
    cloneTask,
  } = useTaskFlow();

  const analytics = useMemo(
    () => computeAnalyticsData(tasks, categories),
    [tasks, categories]
  );

  const focusTasks = useMemo(() => {
    const now = new Date();
    const urgent = tasks.filter(
      (t) =>
        t.status !== 'completed' &&
        (isTaskOverdue(t, now) || isTaskDueToday(t, now) || t.priority === 'high')
    );
    return urgent.slice(0, 6);
  }, [tasks]);

  const { stats, weeklySeries } = analytics;

  const statCards: Array<{
    id: string;
    label: string;
    value: number;
    subtext: string;
    filter: TaskFilterType;
    icon: React.ReactNode;
    accentClass: string;
  }> = [
    {
      id: 'stat-total',
      label: 'Total Tasks',
      value: stats.total,
      subtext: `${stats.inProgress} in progress`,
      filter: 'all',
      icon: <ListTodo className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />,
      accentClass: 'text-slate-900 dark:text-white',
    },
    {
      id: 'stat-completed',
      label: 'Completed',
      value: stats.completed,
      subtext: `${stats.completedToday} done today`,
      filter: 'completed',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
      accentClass: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      id: 'stat-pending',
      label: 'Pending',
      value: stats.pending,
      subtext: 'Active & open',
      filter: 'pending',
      icon: <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
      accentClass: 'text-slate-900 dark:text-white',
    },
    {
      id: 'stat-overdue',
      label: 'Overdue',
      value: stats.overdue,
      subtext: stats.overdue > 0 ? 'Needs attention' : 'All on track',
      filter: 'overdue',
      icon: <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />,
      accentClass:
        stats.overdue > 0
          ? 'text-red-600 dark:text-red-400'
          : 'text-slate-900 dark:text-white',
    },
  ];

  if (isLoadingData && tasks.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4 Interactive KPI Stat Cards */}
      <section aria-label="Task summary metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigateTasksWithFilter(card.filter)}
              className="text-left rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                {card.icon}
              </div>
              <p
                className={`mt-2 text-3xl font-semibold tracking-tight font-mono-nums ${card.accentClass}`}
              >
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {card.subtext}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Main Split: Focus Task List + Productivity Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Today & Priority Focus Tasks */}
        <section className="xl:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Today &amp; Priority Focus
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tasks due today, overdue items, and high-priority deliverables.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTasksWithFilter('all')}
            >
              View all tasks
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="space-y-2.5">
            {focusTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 px-6 text-center dark:border-slate-700 dark:bg-slate-900">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {tasks.length === 0
                    ? 'Your workspace is clear'
                    : 'No urgent or overdue tasks right now'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {tasks.length === 0
                    ? 'Create your first task to start tracking deadlines and productivity.'
                    : 'Enjoy the momentum or plan ahead for upcoming milestones.'}
                </p>
                <Button className="mt-4" size="sm" onClick={onOpenCreateTask}>
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              </div>
            ) : (
              focusTasks.map((task) => (
                <TaskItemCard
                  key={task.id}
                  task={task}
                  categories={categories}
                  onToggleComplete={toggleTaskComplete}
                  onChangePriority={changeTaskPriority}
                  onChangeStatus={changeTaskStatus}
                  onView={onViewTask}
                  onEdit={onEditTask}
                  onDuplicate={cloneTask}
                  onRequestDelete={onRequestDeleteTask}
                />
              ))
            )}
          </div>
        </section>

        {/* Productivity Overview Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Productivity Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              7-day completion trend and monthly progress.
            </p>
          </div>

          {/* Completion Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                Overall completion
              </span>
              <span className="font-semibold font-mono-nums text-slate-900 dark:text-white">
                {stats.completionRate}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>

          {/* Key Productivity Counters */}
          <div className="grid grid-cols-2 divide-x divide-slate-100 border-y border-slate-100 py-3 dark:divide-slate-800 dark:border-slate-800">
            <div className="pr-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed today
              </p>
              <p className="mt-1 text-xl font-semibold font-mono-nums text-slate-900 dark:text-white">
                {stats.completedToday}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed this month
              </p>
              <p className="mt-1 text-xl font-semibold font-mono-nums text-slate-900 dark:text-white">
                {stats.completedThisMonth}
              </p>
            </div>
          </div>

          {/* Weekly Completion Chart */}
          <div className="pt-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
              Weekly Task Completion
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklySeries}
                  margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                    className="dark:opacity-20"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="#4F46E5"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
