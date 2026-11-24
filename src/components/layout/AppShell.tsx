import React, { useState } from 'react';
import { format } from 'date-fns';
import {
  BarChart3,
  Bell,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  FolderCog,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTaskFlow } from '../../contexts/TaskFlowContext';
import type { AppRoute } from '../../types';
import { getGreetingForHour } from '../../utils/taskLogic';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

interface AppShellProps {
  activeRoute: AppRoute;
  selectedCategoryId: string | null;
  onNavigate: (route: AppRoute) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onOpenCreateTask: () => void;
  onOpenManageCategories: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: ListTodo },
  { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeRoute,
  selectedCategoryId,
  onNavigate,
  onSelectCategory,
  onOpenCreateTask,
  onOpenManageCategories,
  children,
}: AppShellProps) {
  const { user, profile, isPreviewMode, logout } = useAuth();
  const {
    categories,
    notifications,
    dataError,
    reloadAll,
    markNotificationRead,
    markAllNotificationsRead,
    removeNotification,
  } = useTaskFlow();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const now = new Date();
  const greeting = getGreetingForHour(now.getHours());
  const displayName = profile?.full_name || user?.fullName || 'User';
  const firstName = displayName.split(' ')[0];
  const formattedDate = format(now, 'EEEE, MMMM d, yyyy');
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900">
      <div className="space-y-6 p-4">
        {/* Brand Wordmark */}
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shrink-0">
              <CheckSquare className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight font-display text-slate-900 dark:text-white whitespace-nowrap">
              TaskFlow
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              activeRoute === item.id &&
              !(item.id === 'tasks' && selectedCategoryId !== null);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'tasks') onSelectCategory(null);
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Categories Shortcut List */}
        <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center justify-between px-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Categories
            </span>
            <button
              type="button"
              onClick={() => {
                onOpenManageCategories();
                setMobileMenuOpen(false);
              }}
              aria-label="Manage categories"
              title="Manage categories"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <FolderCog className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-0.5 max-h-56 overflow-y-auto">
            {categories.map((cat) => {
              const active =
                activeRoute === 'tasks' && selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onNavigate('tasks');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Profile & Logout */}
      <div className="border-t border-slate-100 p-4 space-y-3 dark:border-slate-800">
        {isPreviewMode && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-[11px] text-indigo-900 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-200">
            Preview Sandbox active. Add Supabase keys in <code className="font-mono-nums">.env</code> for cloud sync.
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              setMobileMenuOpen(false);
            }}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0 dark:border-slate-700 dark:bg-slate-800 flex items-center justify-center">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserIcon className="h-4 w-4 text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {user?.email}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={logout}
            aria-label="Log out"
            title="Log out"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[80vw] h-full border-r border-slate-200 dark:border-slate-800">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-8 py-2.5 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white truncate">
                  {greeting}, {firstName}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {formattedDate}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={onOpenCreateTask}
                className="hidden sm:inline-flex"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
              <button
                type="button"
                onClick={onOpenCreateTask}
                aria-label="Add Task"
                className="sm:hidden flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>

              {/* Notifications Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Notifications (${unreadCount} unread)`}
                    className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold font-mono-nums text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        You are all caught up.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`flex items-start justify-between gap-2 px-4 py-3 text-xs ${
                            n.is_read
                              ? 'opacity-70'
                              : 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {n.title}
                            </p>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                              {n.message}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!n.is_read && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(n.id)}
                                aria-label="Mark notification read"
                                className="rounded p-1 text-indigo-600 hover:bg-indigo-100 dark:text-indigo-400 dark:hover:bg-indigo-900/40 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeNotification(n.id)}
                              aria-label="Remove notification"
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>

              {/* Settings Shortcut Icon */}
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open settings"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Settings className="h-4 w-4" />
              </button>

              {/* Profile Avatar */}
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open profile settings"
                className="h-9 w-9 rounded-full overflow-hidden border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-4 w-4 text-slate-400" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {dataError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              <span>{dataError}</span>
              <Button size="sm" variant="outline" onClick={() => reloadAll()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (compact <= 15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur-sm h-14 px-2 lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[11px] font-medium cursor-pointer ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
