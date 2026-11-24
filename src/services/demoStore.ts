import { addDays, format, subDays } from 'date-fns';
import type { Category, NotificationItem, Profile, Task } from '../types';

export const DEMO_USER_ID = 'preview-user-0001';
export const DEMO_AVATAR_URL = '/src/assets/images/avatar_default_user_1795507093027.jpg';

const now = new Date();
const isoDate = (offsetDays: number) => format(addDays(now, offsetDays), 'yyyy-MM-dd');
const isoTimestamp = (offsetDays: number, hour = 10) => {
  const d = offsetDays >= 0 ? addDays(now, offsetDays) : subDays(now, Math.abs(offsetDays));
  d.setHours(hour, 30, 0, 0);
  return d.toISOString();
};

export interface InMemoryDemoState {
  profile: Profile;
  categories: Category[];
  tasks: Task[];
  notifications: NotificationItem[];
}

export function createInitialDemoState(name = 'Elena Vance'): InMemoryDemoState {
  const categories: Category[] = [
    { id: 'cat-personal', user_id: DEMO_USER_ID, name: 'Personal', color: '#4F46E5', is_default: true, created_at: isoTimestamp(-14) },
    { id: 'cat-work', user_id: DEMO_USER_ID, name: 'Work', color: '#0EA5E9', is_default: true, created_at: isoTimestamp(-14) },
    { id: 'cat-college', user_id: DEMO_USER_ID, name: 'College', color: '#8B5CF6', is_default: true, created_at: isoTimestamp(-14) },
    { id: 'cat-projects', user_id: DEMO_USER_ID, name: 'Projects', color: '#10B981', is_default: true, created_at: isoTimestamp(-14) },
    { id: 'cat-health', user_id: DEMO_USER_ID, name: 'Health', color: '#EF4444', is_default: true, created_at: isoTimestamp(-14) },
    { id: 'cat-shopping', user_id: DEMO_USER_ID, name: 'Shopping', color: '#F59E0B', is_default: true, created_at: isoTimestamp(-14) },
    { id: 'cat-other', user_id: DEMO_USER_ID, name: 'Other', color: '#64748B', is_default: true, created_at: isoTimestamp(-14) },
  ];

  const tasks: Task[] = [
    {
      id: 'task-1',
      user_id: DEMO_USER_ID,
      title: 'Finalize Q4 product roadmap presentation',
      description: 'Review milestone timelines with engineering leads and attach updated KPI projections.',
      category_id: 'cat-work',
      priority: 'high',
      status: 'in_progress',
      tags: ['roadmap', 'leadership'],
      due_date: isoDate(0),
      due_time: '15:00',
      reminder_at: null,
      completed_at: null,
      created_at: isoTimestamp(-3, 9),
      updated_at: isoTimestamp(0, 8),
    },
    {
      id: 'task-2',
      user_id: DEMO_USER_ID,
      title: 'Submit database systems lab report',
      description: 'Export query execution benchmarks and upload PDF before midnight.',
      category_id: 'cat-college',
      priority: 'high',
      status: 'pending',
      tags: ['database', 'lab'],
      due_date: isoDate(-1),
      due_time: '23:59',
      reminder_at: null,
      completed_at: null,
      created_at: isoTimestamp(-5, 11),
      updated_at: isoTimestamp(-1, 14),
    },
    {
      id: 'task-3',
      user_id: DEMO_USER_ID,
      title: 'Evening 5km tempo run',
      description: 'Track heart rate zones and stretch calves afterward.',
      category_id: 'cat-health',
      priority: 'medium',
      status: 'pending',
      tags: ['fitness'],
      due_date: isoDate(0),
      due_time: '18:30',
      reminder_at: null,
      completed_at: null,
      created_at: isoTimestamp(-2, 7),
      updated_at: isoTimestamp(-2, 7),
    },
    {
      id: 'task-4',
      user_id: DEMO_USER_ID,
      title: 'Refactor authentication token refresh flow',
      description: 'Add integration coverage for expired refresh tokens and clean error banners.',
      category_id: 'cat-projects',
      priority: 'high',
      status: 'completed',
      tags: ['typescript', 'auth'],
      due_date: isoDate(-1),
      due_time: '17:00',
      reminder_at: null,
      completed_at: isoTimestamp(-1, 16),
      created_at: isoTimestamp(-4, 10),
      updated_at: isoTimestamp(-1, 16),
    },
    {
      id: 'task-5',
      user_id: DEMO_USER_ID,
      title: 'Order standing desk cable tray and USB-C hub',
      description: 'Check dual-4K 60Hz compatibility before checkout.',
      category_id: 'cat-shopping',
      priority: 'low',
      status: 'pending',
      tags: ['workspace'],
      due_date: isoDate(2),
      due_time: null,
      reminder_at: null,
      completed_at: null,
      created_at: isoTimestamp(-1, 12),
      updated_at: isoTimestamp(-1, 12),
    },
    {
      id: 'task-6',
      user_id: DEMO_USER_ID,
      title: 'Weekly grocery restock',
      description: 'Oats, spinach, espresso beans, olive oil, and berries.',
      category_id: 'cat-personal',
      priority: 'medium',
      status: 'completed',
      tags: ['errands'],
      due_date: isoDate(0),
      due_time: '11:00',
      reminder_at: null,
      completed_at: isoTimestamp(0, 10),
      created_at: isoTimestamp(-2, 18),
      updated_at: isoTimestamp(0, 10),
    },
    {
      id: 'task-7',
      user_id: DEMO_USER_ID,
      title: 'Prepare design critique notes for Calendar UI',
      description: 'Verify WCAG contrast ratios in dark mode and mobile spacing.',
      category_id: 'cat-work',
      priority: 'medium',
      status: 'completed',
      tags: ['design'],
      due_date: isoDate(-2),
      due_time: '14:00',
      reminder_at: null,
      completed_at: isoTimestamp(-2, 13),
      created_at: isoTimestamp(-6, 9),
      updated_at: isoTimestamp(-2, 13),
    },
    {
      id: 'task-8',
      user_id: DEMO_USER_ID,
      title: 'Schedule annual dental checkup',
      description: 'Request morning slot next Tuesday.',
      category_id: 'cat-health',
      priority: 'low',
      status: 'pending',
      tags: ['appointment'],
      due_date: isoDate(4),
      due_time: '10:00',
      reminder_at: null,
      completed_at: null,
      created_at: isoTimestamp(-1, 15),
      updated_at: isoTimestamp(-1, 15),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      user_id: DEMO_USER_ID,
      task_id: 'task-2',
      title: 'Overdue Task',
      message: '"Submit database systems lab report" passed its deadline yesterday.',
      type: 'warning',
      is_read: false,
      created_at: isoTimestamp(0, 8),
    },
    {
      id: 'notif-2',
      user_id: DEMO_USER_ID,
      task_id: 'task-1',
      title: 'Due Today',
      message: '"Finalize Q4 product roadmap presentation" is scheduled for 15:00 today.',
      type: 'reminder',
      is_read: false,
      created_at: isoTimestamp(0, 9),
    },
  ];

  const profile: Profile = {
    id: DEMO_USER_ID,
    full_name: name,
    avatar_url: DEMO_AVATAR_URL,
    theme: 'system',
    notify_upcoming: true,
    notify_overdue: true,
    notify_email_reminders: false,
    created_at: isoTimestamp(-14),
    updated_at: isoTimestamp(0),
  };

  return { profile, categories, tasks, notifications };
}

let activeDemoState: InMemoryDemoState = createInitialDemoState();

export function getDemoState(): InMemoryDemoState {
  return activeDemoState;
}

export function resetDemoState(name = 'Elena Vance'): InMemoryDemoState {
  activeDemoState = createInitialDemoState(name);
  return activeDemoState;
}
