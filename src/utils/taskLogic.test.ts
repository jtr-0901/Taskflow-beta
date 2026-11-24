import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalyticsData,
  computeDashboardStats,
  filterAndSortTasks,
  getGreetingForHour,
  isTaskDueToday,
  isTaskOverdue,
  isTaskUpcoming,
  validateEmail,
  validatePassword,
  validateTaskTitle,
} from './taskLogic';
import type { Category, Task } from '../types';

const NOW = new Date('2026-11-23T14:00:00');

const CATEGORIES: Category[] = [
  {
    id: 'cat-work',
    user_id: 'u1',
    name: 'Work',
    color: '#0EA5E9',
    is_default: true,
    created_at: '2026-11-01T09:00:00Z',
  },
  {
    id: 'cat-personal',
    user_id: 'u1',
    name: 'Personal',
    color: '#4F46E5',
    is_default: true,
    created_at: '2026-11-01T09:00:00Z',
  },
];

const TASKS: Task[] = [
  {
    id: 't1',
    user_id: 'u1',
    title: 'Submit Q4 budget',
    description: 'Finalize finance numbers',
    category_id: 'cat-work',
    priority: 'high',
    status: 'pending',
    tags: ['finance'],
    due_date: '2026-11-22', // yesterday -> overdue
    due_time: null,
    reminder_at: null,
    completed_at: null,
    created_at: '2026-11-20T10:00:00Z',
    updated_at: '2026-11-20T10:00:00Z',
  },
  {
    id: 't2',
    user_id: 'u1',
    title: 'Team standup',
    description: 'Weekly engineering sync',
    category_id: 'cat-work',
    priority: 'medium',
    status: 'in_progress',
    tags: ['sync'],
    due_date: '2026-11-23', // today
    due_time: '16:00',
    reminder_at: null,
    completed_at: null,
    created_at: '2026-11-21T10:00:00Z',
    updated_at: '2026-11-21T10:00:00Z',
  },
  {
    id: 't3',
    user_id: 'u1',
    title: 'Buy groceries',
    description: 'Vegetables and coffee',
    category_id: 'cat-personal',
    priority: 'low',
    status: 'completed',
    tags: ['errands'],
    due_date: '2026-11-23',
    due_time: null,
    reminder_at: null,
    completed_at: '2026-11-23T11:30:00',
    created_at: '2026-11-19T10:00:00Z',
    updated_at: '2026-11-23T11:30:00Z',
  },
  {
    id: 't4',
    user_id: 'u1',
    title: 'Dentist appointment',
    description: 'Annual checkup',
    category_id: 'cat-personal',
    priority: 'high',
    status: 'pending',
    tags: ['health'],
    due_date: '2026-11-26', // upcoming
    due_time: '09:30',
    reminder_at: null,
    completed_at: null,
    created_at: '2026-11-22T08:00:00Z',
    updated_at: '2026-11-22T08:00:00Z',
  },
];

test('greeting responds accurately to time of day', () => {
  assert.equal(getGreetingForHour(8), 'Good morning');
  assert.equal(getGreetingForHour(13), 'Good afternoon');
  assert.equal(getGreetingForHour(20), 'Good evening');
});

test('overdue, due today, and upcoming checks match reference date', () => {
  assert.equal(isTaskOverdue(TASKS[0], NOW), true);
  assert.equal(isTaskOverdue(TASKS[1], NOW), false);
  assert.equal(isTaskOverdue(TASKS[2], NOW), false);

  assert.equal(isTaskDueToday(TASKS[1], NOW), true);
  assert.equal(isTaskDueToday(TASKS[3], NOW), false);

  assert.equal(isTaskUpcoming(TASKS[1], NOW), true); // today 16:00 > 14:00
  assert.equal(isTaskUpcoming(TASKS[3], NOW), true);
  assert.equal(isTaskUpcoming(TASKS[0], NOW), false);
});

test('dashboard stats compute totals, pending, completed, and overdue accurately', () => {
  const stats = computeDashboardStats(TASKS, NOW);
  assert.equal(stats.total, 4);
  assert.equal(stats.completed, 1);
  assert.equal(stats.pending, 3);
  assert.equal(stats.inProgress, 1);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.completionRate, 25);
  assert.equal(stats.completedThisMonth, 1);
  assert.equal(stats.completedToday, 1);
});

test('filtering and sorting handle priority, category, search, and due date', () => {
  const overdue = filterAndSortTasks(
    TASKS,
    CATEGORIES,
    { filter: 'overdue', categoryId: null, sort: 'due_asc', search: '' },
    NOW
  );
  assert.deepEqual(
    overdue.map((t) => t.id),
    ['t1']
  );

  const searchByCategory = filterAndSortTasks(
    TASKS,
    CATEGORIES,
    { filter: 'all', categoryId: null, sort: 'alpha', search: 'personal' },
    NOW
  );
  assert.deepEqual(
    searchByCategory.map((t) => t.id),
    ['t3', 't4']
  );

  const highPriority = filterAndSortTasks(
    TASKS,
    CATEGORIES,
    { filter: 'high_priority', categoryId: null, sort: 'due_asc', search: '' },
    NOW
  );
  assert.deepEqual(
    highPriority.map((t) => t.id),
    ['t1', 't4']
  );
});

test('analytics summary aggregates distributions and most productive day', () => {
  const analytics = computeAnalyticsData(TASKS, CATEGORIES, NOW);
  assert.equal(analytics.weeklySeries.length, 7);
  assert.equal(analytics.dailySeries.length, 14);
  assert.equal(analytics.monthlySeries.length, 6);
  assert.equal(analytics.categoryDistribution.length, 2);
  assert.equal(analytics.priorityDistribution[0].count, 2); // High
  assert.equal(analytics.mostProductiveDay?.label, 'Monday');
  assert.equal(analytics.mostProductiveDay?.count, 1);
});

test('form validation rejects empty or malformed inputs', () => {
  assert.notEqual(validateEmail(''), null);
  assert.notEqual(validateEmail('not-an-email'), null);
  assert.equal(validateEmail('alex@taskflow.app'), null);

  assert.notEqual(validatePassword('short'), null);
  assert.notEqual(validatePassword('onlyletters'), null);
  assert.equal(validatePassword('SecurePass1'), null);

  assert.notEqual(validateTaskTitle('   '), null);
  assert.equal(validateTaskTitle('Ship release'), null);
});
