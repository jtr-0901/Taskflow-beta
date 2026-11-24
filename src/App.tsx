import React, { useState } from 'react';
import { Toaster } from 'sonner';
import { AuthScreen } from './components/auth/AuthScreen';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { CalendarView } from './components/calendar/CalendarView';
import { DashboardView } from './components/dashboard/DashboardView';
import { AppShell } from './components/layout/AppShell';
import { SettingsView } from './components/settings/SettingsView';
import { CategoryManagerModal } from './components/tasks/CategoryManagerModal';
import { TaskDetailModal } from './components/tasks/TaskDetailModal';
import { TaskFormModal } from './components/tasks/TaskFormModal';
import { TasksView } from './components/tasks/TasksView';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './components/ui/alert-dialog';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TaskFlowProvider, useTaskFlow } from './contexts/TaskFlowContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import type { AppRoute, Task, TaskFilterType, TaskInput } from './types';

function TaskFlowWorkspace() {
  const { user, isLoading, isPasswordRecovery } = useAuth();
  const {
    categories,
    addTask,
    editTask,
    removeTask,
    cloneTask,
    toggleTaskComplete,
    addCategory,
    editCategory,
    removeCategory,
  } = useTaskFlow();

  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [taskFilter, setTaskFilter] = useState<TaskFilterType>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState<string | null>(null);

  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 mx-auto rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading TaskFlow workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user || isPasswordRecovery) {
    return <AuthScreen />;
  }

  const openCreateModal = (dueDate: string | null = null) => {
    setEditingTask(null);
    setDefaultDueDate(dueDate);
    setTaskModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setDefaultDueDate(null);
    setTaskModalOpen(true);
  };

  const handleTaskSubmit = async (input: TaskInput, existingId?: string) => {
    if (existingId) {
      await editTask(existingId, input);
    } else {
      await addTask(input);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    await removeTask(deletingTask.id);
    setDeletingTask(null);
  };

  return (
    <AppShell
      activeRoute={activeRoute}
      selectedCategoryId={selectedCategoryId}
      onNavigate={(route) => setActiveRoute(route)}
      onSelectCategory={(catId) => {
        setSelectedCategoryId(catId);
        if (catId) setTaskFilter('category');
      }}
      onOpenCreateTask={() => openCreateModal(null)}
      onOpenManageCategories={() => setCategoryManagerOpen(true)}
    >
      {activeRoute === 'dashboard' && (
        <DashboardView
          onOpenCreateTask={() => openCreateModal(null)}
          onViewTask={setViewingTask}
          onEditTask={openEditModal}
          onRequestDeleteTask={setDeletingTask}
          onNavigateTasksWithFilter={(filter) => {
            setSelectedCategoryId(null);
            setTaskFilter(filter);
            setActiveRoute('tasks');
          }}
        />
      )}

      {activeRoute === 'tasks' && (
        <TasksView
          activeFilter={taskFilter}
          selectedCategoryId={selectedCategoryId}
          onFilterChange={setTaskFilter}
          onCategoryChange={setSelectedCategoryId}
          onOpenCreateTask={() => openCreateModal(null)}
          onViewTask={setViewingTask}
          onEditTask={openEditModal}
          onRequestDeleteTask={setDeletingTask}
        />
      )}

      {activeRoute === 'calendar' && (
        <CalendarView
          onOpenCreateTaskForDate={(iso) => openCreateModal(iso)}
          onViewTask={setViewingTask}
          onEditTask={openEditModal}
          onRequestDeleteTask={setDeletingTask}
        />
      )}

      {activeRoute === 'analytics' && <AnalyticsView />}

      {activeRoute === 'settings' && <SettingsView />}

      {/* Modals */}
      <TaskFormModal
        open={taskModalOpen}
        onOpenChange={setTaskModalOpen}
        categories={categories}
        initialTask={editingTask}
        defaultDueDate={defaultDueDate}
        onSubmit={handleTaskSubmit}
      />

      <TaskDetailModal
        task={viewingTask}
        categories={categories}
        onClose={() => setViewingTask(null)}
        onEdit={openEditModal}
        onDuplicate={cloneTask}
        onToggleComplete={toggleTaskComplete}
        onRequestDelete={setDeletingTask}
      />

      <CategoryManagerModal
        open={categoryManagerOpen}
        onOpenChange={setCategoryManagerOpen}
        categories={categories}
        onAddCategory={addCategory}
        onEditCategory={editCategory}
        onDeleteCategory={removeCategory}
      />

      <AlertDialog
        open={Boolean(deletingTask)}
        onOpenChange={(open) => !open && setDeletingTask(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <strong className="text-slate-900 dark:text-white">
                {deletingTask?.title}
              </strong>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Delete Task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return <Toaster position="bottom-right" richColors theme={resolvedTheme} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TaskFlowProvider>
          <TaskFlowWorkspace />
          <ThemedToaster />
        </TaskFlowProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
