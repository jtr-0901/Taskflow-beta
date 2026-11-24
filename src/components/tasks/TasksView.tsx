import React, { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useTaskFlow } from '../../contexts/TaskFlowContext';
import { useDebounce } from '../../hooks/useDebounce';
import type { Task, TaskFilterType, TaskSortType } from '../../types';
import { filterAndSortTasks } from '../../utils/taskLogic';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Skeleton } from '../ui/skeleton';
import { TaskItemCard } from './TaskItemCard';

interface TasksViewProps {
  activeFilter: TaskFilterType;
  selectedCategoryId: string | null;
  onFilterChange: (filter: TaskFilterType) => void;
  onCategoryChange: (categoryId: string | null) => void;
  onOpenCreateTask: () => void;
  onViewTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onRequestDeleteTask: (task: Task) => void;
}

const FILTER_TABS: Array<{ value: TaskFilterType; label: string }> = [
  { value: 'all', label: 'All Tasks' },
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'high_priority', label: 'High Priority' },
];

const PAGE_SIZE = 20;

export function TasksView({
  activeFilter,
  selectedCategoryId,
  onFilterChange,
  onCategoryChange,
  onOpenCreateTask,
  onViewTask,
  onEditTask,
  onRequestDeleteTask,
}: TasksViewProps) {
  const {
    tasks,
    categories,
    isLoadingData,
    toggleTaskComplete,
    changeTaskPriority,
    changeTaskStatus,
    cloneTask,
  } = useTaskFlow();

  const [searchInput, setSearchInput] = useState('');
  const [sort, setSort] = useState<TaskSortType>('due_asc');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const debouncedSearch = useDebounce(searchInput, 180);

  const filteredTasks = useMemo(
    () =>
      filterAndSortTasks(tasks, categories, {
        filter: activeFilter,
        categoryId: selectedCategoryId,
        sort,
        search: debouncedSearch,
      }),
    [tasks, categories, activeFilter, selectedCategoryId, sort, debouncedSearch]
  );

  const visibleTasks = filteredTasks.slice(0, visibleCount);
  const hasMore = filteredTasks.length > visibleCount;

  const activeCategoryName = selectedCategoryId
    ? categories.find((c) => c.id === selectedCategoryId)?.name
    : null;

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Search, Category, Sort, Add CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search by title, description, category, or tag..."
            aria-label="Search tasks"
            className="pl-9 pr-8"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-44">
            <Select
              value={selectedCategoryId ?? 'all_categories'}
              onValueChange={(val) => {
                onCategoryChange(val === 'all_categories' ? null : val);
                if (val !== 'all_categories' && activeFilter === 'category') {
                  onFilterChange('category');
                }
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all_categories">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-56">
            <Select
              value={sort}
              onValueChange={(val) => setSort(val as TaskSortType)}
            >
              <SelectTrigger aria-label="Sort tasks">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400 mr-1 shrink-0" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="due_asc">Due date (Earliest)</SelectItem>
                <SelectItem value="due_desc">Due date (Latest)</SelectItem>
                <SelectItem value="priority">Priority (High to Low)</SelectItem>
                <SelectItem value="created_desc">Recently created</SelectItem>
                <SelectItem value="alpha">Alphabetical (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const isActive = activeFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                onFilterChange(tab.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Results Count Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono-nums">
          Showing {visibleTasks.length} of {filteredTasks.length}{' '}
          {filteredTasks.length === 1 ? 'task' : 'tasks'}
          {activeCategoryName ? ` in ${activeCategoryName}` : ''}
        </span>
        {(activeFilter !== 'all' || selectedCategoryId || searchInput) && (
          <button
            type="button"
            onClick={() => {
              onFilterChange('all');
              onCategoryChange(null);
              setSearchInput('');
            }}
            className="text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Task List */}
      {isLoadingData && tasks.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-medium text-slate-900 dark:text-white">
            No matching tasks found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {tasks.length === 0
              ? 'Get started by creating your first task with a deadline and category.'
              : 'Try adjusting your search query, category selection, or status filter.'}
          </p>
          <Button className="mt-5" onClick={onOpenCreateTask}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5" data-testid="tasks-list">
          {visibleTasks.map((task) => (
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
          ))}

          {hasMore && (
            <div className="pt-2 text-center">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Load more ({filteredTasks.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
