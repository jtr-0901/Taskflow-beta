import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import type {
  Category,
  NotificationItem,
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
} from '../types';
import {
  createCategory as createCategorySvc,
  deleteCategory as deleteCategorySvc,
  fetchCategories,
  renameCategory as renameCategorySvc,
} from '../services/categories';
import {
  createNotification,
  deleteNotification as deleteNotificationSvc,
  fetchNotifications,
  markAllNotificationsRead as markAllNotificationsReadSvc,
  markNotificationRead as markNotificationReadSvc,
} from '../services/notifications';
import {
  createTask as createTaskSvc,
  deleteTask as deleteTaskSvc,
  duplicateTask as duplicateTaskSvc,
  fetchTasks,
  updateTask as updateTaskSvc,
} from '../services/tasks';
import { isTaskDueToday, isTaskOverdue } from '../utils/taskLogic';
import { useAuth } from './AuthContext';

interface TaskFlowContextValue {
  tasks: Task[];
  categories: Category[];
  notifications: NotificationItem[];
  isLoadingData: boolean;
  dataError: string | null;
  reloadAll: () => Promise<void>;
  addTask: (input: TaskInput) => Promise<Task>;
  editTask: (taskId: string, updates: Partial<TaskInput>) => Promise<Task>;
  removeTask: (taskId: string) => Promise<void>;
  cloneTask: (task: Task) => Promise<Task>;
  toggleTaskComplete: (task: Task) => Promise<void>;
  changeTaskPriority: (taskId: string, priority: TaskPriority) => Promise<void>;
  changeTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  addCategory: (name: string, color: string) => Promise<Category>;
  editCategory: (categoryId: string, name: string, color?: string) => Promise<Category>;
  removeCategory: (categoryId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
}

const TaskFlowContext = createContext<TaskFlowContextValue | undefined>(undefined);

export function TaskFlowProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, isPreviewMode } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const reminderToastShownRef = useRef<string | null>(null);

  const reloadAll = useCallback(async () => {
    if (!user) {
      setTasks([]);
      setCategories([]);
      setNotifications([]);
      setDataError(null);
      return;
    }

    setIsLoadingData(true);
    setDataError(null);

    try {
      const [loadedCategories, loadedTasks, loadedNotifications] = await Promise.all([
        fetchCategories(user.id, isPreviewMode),
        fetchTasks(user.id, { isPreviewMode }),
        fetchNotifications(user.id, isPreviewMode),
      ]);

      setCategories(loadedCategories);
      setTasks(loadedTasks);
      setNotifications(loadedNotifications);

      // Surface deadline toast reminder once per user session if enabled in preferences
      if (reminderToastShownRef.current !== user.id) {
        reminderToastShownRef.current = user.id;
        const now = new Date();
        const overdueCount = loadedTasks.filter((t) => isTaskOverdue(t, now)).length;
        const dueTodayCount = loadedTasks.filter(
          (t) => t.status !== 'completed' && isTaskDueToday(t, now)
        ).length;

        if ((profile?.notify_overdue ?? true) && overdueCount > 0) {
          toast.warning(
            `You have ${overdueCount} overdue ${overdueCount === 1 ? 'task' : 'tasks'} requiring attention.`
          );
        } else if ((profile?.notify_upcoming ?? true) && dueTodayCount > 0) {
          toast.info(
            `You have ${dueTodayCount} ${dueTodayCount === 1 ? 'task' : 'tasks'} scheduled for today.`
          );
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load workspace data.';
      setDataError(message);
      toast.error(message);
    } finally {
      setIsLoadingData(false);
    }
  }, [user, isPreviewMode, profile?.notify_overdue, profile?.notify_upcoming]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  const recordNotification = useCallback(
    async (payload: {
      task_id?: string | null;
      title: string;
      message: string;
      type: NotificationItem['type'];
    }) => {
      if (!user) return;
      try {
        const created = await createNotification(user.id, payload, isPreviewMode);
        setNotifications((prev) => [created, ...prev].slice(0, 50));
      } catch {
        // Non-blocking audit notification
      }
    },
    [user, isPreviewMode]
  );

  const addTask = useCallback(
    async (input: TaskInput) => {
      if (!user) throw new Error('You must be signed in to create tasks.');
      const created = await createTaskSvc(user.id, input, isPreviewMode);
      setTasks((prev) => [created, ...prev]);
      toast.success(`Created "${created.title}"`);
      void recordNotification({
        task_id: created.id,
        title: 'Task Created',
        message: `"${created.title}" was added to your list.`,
        type: 'success',
      });
      return created;
    },
    [user, isPreviewMode, recordNotification]
  );

  const editTask = useCallback(
    async (taskId: string, updates: Partial<TaskInput>) => {
      if (!user) throw new Error('You must be signed in to update tasks.');
      const updated = await updateTaskSvc(user.id, taskId, updates, isPreviewMode);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      toast.success(`Updated "${updated.title}"`);
      return updated;
    },
    [user, isPreviewMode]
  );

  const removeTask = useCallback(
    async (taskId: string) => {
      if (!user) throw new Error('You must be signed in to delete tasks.');
      const existing = tasks.find((t) => t.id === taskId);
      await deleteTaskSvc(user.id, taskId, isPreviewMode);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setNotifications((prev) => prev.filter((n) => n.task_id !== taskId));
      toast.success(existing ? `Deleted "${existing.title}"` : 'Task deleted');
      if (existing) {
        void recordNotification({
          task_id: null,
          title: 'Task Deleted',
          message: `"${existing.title}" was permanently removed.`,
          type: 'info',
        });
      }
    },
    [user, isPreviewMode, tasks, recordNotification]
  );

  const cloneTask = useCallback(
    async (task: Task) => {
      if (!user) throw new Error('You must be signed in to duplicate tasks.');
      const cloned = await duplicateTaskSvc(user.id, task, isPreviewMode);
      setTasks((prev) => [cloned, ...prev]);
      toast.success(`Duplicated "${task.title}"`);
      return cloned;
    },
    [user, isPreviewMode]
  );

  const toggleTaskComplete = useCallback(
    async (task: Task) => {
      if (!user) throw new Error('You must be signed in.');
      const nextStatus: TaskStatus =
        task.status === 'completed' ? 'pending' : 'completed';
      const updated = await updateTaskSvc(
        user.id,
        task.id,
        { status: nextStatus },
        isPreviewMode
      );
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      if (nextStatus === 'completed') {
        toast.success(`Completed "${updated.title}"`);
        void recordNotification({
          task_id: updated.id,
          title: 'Task Completed',
          message: `You completed "${updated.title}".`,
          type: 'success',
        });
      } else {
        toast.info(`Reopened "${updated.title}"`);
      }
    },
    [user, isPreviewMode, recordNotification]
  );

  const changeTaskPriority = useCallback(
    async (taskId: string, priority: TaskPriority) => {
      await editTask(taskId, { priority });
    },
    [editTask]
  );

  const changeTaskStatus = useCallback(
    async (taskId: string, status: TaskStatus) => {
      await editTask(taskId, { status });
    },
    [editTask]
  );

  const addCategory = useCallback(
    async (name: string, color: string) => {
      if (!user) throw new Error('You must be signed in.');
      const created = await createCategorySvc(user.id, name, color, isPreviewMode);
      setCategories((prev) => [...prev, created]);
      toast.success(`Added category "${created.name}"`);
      return created;
    },
    [user, isPreviewMode]
  );

  const editCategory = useCallback(
    async (categoryId: string, name: string, color?: string) => {
      if (!user) throw new Error('You must be signed in.');
      const updated = await renameCategorySvc(
        user.id,
        categoryId,
        name,
        color,
        isPreviewMode
      );
      setCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? updated : c))
      );
      toast.success(`Updated category "${updated.name}"`);
      return updated;
    },
    [user, isPreviewMode]
  );

  const removeCategory = useCallback(
    async (categoryId: string) => {
      if (!user) throw new Error('You must be signed in.');
      await deleteCategorySvc(user.id, categoryId, isPreviewMode);
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      setTasks((prev) =>
        prev.map((t) =>
          t.category_id === categoryId ? { ...t, category_id: null } : t
        )
      );
      toast.success('Category deleted');
    },
    [user, isPreviewMode]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!user) return;
      await markNotificationReadSvc(user.id, id, isPreviewMode);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    },
    [user, isPreviewMode]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    await markAllNotificationsReadSvc(user.id, isPreviewMode);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, [user, isPreviewMode]);

  const removeNotification = useCallback(
    async (id: string) => {
      if (!user) return;
      await deleteNotificationSvc(user.id, id, isPreviewMode);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    },
    [user, isPreviewMode]
  );

  const value = useMemo<TaskFlowContextValue>(
    () => ({
      tasks,
      categories,
      notifications,
      isLoadingData,
      dataError,
      reloadAll,
      addTask,
      editTask,
      removeTask,
      cloneTask,
      toggleTaskComplete,
      changeTaskPriority,
      changeTaskStatus,
      addCategory,
      editCategory,
      removeCategory,
      markNotificationRead,
      markAllNotificationsRead,
      removeNotification,
    }),
    [
      tasks,
      categories,
      notifications,
      isLoadingData,
      dataError,
      reloadAll,
      addTask,
      editTask,
      removeTask,
      cloneTask,
      toggleTaskComplete,
      changeTaskPriority,
      changeTaskStatus,
      addCategory,
      editCategory,
      removeCategory,
      markNotificationRead,
      markAllNotificationsRead,
      removeNotification,
    ]
  );

  return (
    <TaskFlowContext.Provider value={value}>{children}</TaskFlowContext.Provider>
  );
}

export function useTaskFlow() {
  const ctx = useContext(TaskFlowContext);
  if (!ctx) throw new Error('useTaskFlow must be used within TaskFlowProvider');
  return ctx;
}
