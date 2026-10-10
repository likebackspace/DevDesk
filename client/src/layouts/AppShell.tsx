import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  Brain,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Code2,
  FolderKanban,
  Github,
  LayoutDashboard,
  Menu,
  MessageSquareCode,
  Bell,
  Search,
  Settings,
  Sparkles,
  SquareCheckBig,
  ChartLine,
  UserRound,
  Shield,
  X,
  Command,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useAuth } from '@/stores/auth';
import { useTheme } from '@/stores/theme';
import { Button, Input } from '@/components/ui/Primitives';
import { CommandPalette } from '@/components/CommandPalette';
import { api } from '@/services/api';
import { useQuery } from '@tanstack/react-query';

const nav = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/learning', label: 'My Learning', icon: BookOpen },
  { to: '/app/dsa', label: 'DSA Tracker', icon: Brain },
  { to: '/app/notes', label: 'Knowledge Base', icon: BookMarked },
  { to: '/app/snippets', label: 'Snippets', icon: Code2 },
  { to: '/app/projects', label: 'Projects', icon: FolderKanban },
  { to: '/app/tasks', label: 'Tasks', icon: SquareCheckBig },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/app/bookmarks', label: 'Bookmarks', icon: BookMarked },
  { to: '/app/github', label: 'GitHub', icon: Github },
  { to: '/app/ai', label: 'AI Assistant', icon: Sparkles },
  { to: '/app/analytics', label: 'Analytics', icon: ChartLine },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const { toggle } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [q, setQ] = useState('');

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => api<unknown[]>('/api/notifications?limit=1'),
    refetchInterval: 30000,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
      }
      if (meta && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        navigate('/app/notes?new=1');
      }
      if (meta && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const unread = unreadQuery.data?.meta?.unread || 0;

  const sidebar = useMemo(
    () => (
      <aside
        className={clsx(
          'surface flex h-full flex-col border-r border-[var(--border)] transition-all',
          collapsed ? 'w-[76px]' : 'w-[260px]',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-4">
          <NavLink to="/app" className="flex items-center gap-2 overflow-hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1220] text-[#5EEAD4] font-display font-bold">
              D
            </div>
            {!collapsed ? <span className="font-display text-lg font-700 tracking-tight">DevDesk</span> : null}
          </NavLink>
          <button className="focus-ring hidden rounded-lg p-1.5 md:inline-flex" onClick={() => setCollapsed((v) => !v)} aria-label="Toggle sidebar">
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-2" aria-label="Main">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition',
                  isActive ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg)]',
                )
              }
            >
              <item.icon size={18} />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
              {!collapsed && item.to === '/app/notifications' && unread > 0 ? (
                <span className="ml-auto rounded-md bg-[var(--accent)] px-1.5 text-[10px] font-semibold text-[#042f2e]">{unread}</span>
              ) : null}
            </NavLink>
          ))}
          {user?.role === 'admin' ? (
            <NavLink
              to="/app/admin"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition',
                  isActive ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg)]',
                )
              }
            >
              <Shield size={18} />
              {!collapsed ? <span>Admin</span> : null}
            </NavLink>
          ) : null}
        </nav>
        <div className="border-t border-[var(--border)] p-3">
          {!collapsed ? (
            <div className="mb-3">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="truncate text-xs text-[var(--text-muted)]">@{user?.username}</p>
            </div>
          ) : null}
          <div className={clsx('flex gap-2', collapsed && 'flex-col')}>
            <Button variant="secondary" className="flex-1" onClick={toggle} aria-label="Toggle theme">
              Theme
            </Button>
            <Button variant="ghost" className="flex-1" onClick={() => logout().then(() => navigate('/login'))}>
              Logout
            </Button>
          </div>
        </div>
      </aside>
    ),
    [collapsed, logout, navigate, toggle, unread, user],
  );

  return (
    <div className="app-shell flex min-h-screen">
      <div className="hidden md:block">{sidebar}</div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="h-full w-[280px]">{sidebar}</div>
          <button className="flex-1 bg-black/50" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--bg)]/85 px-4 py-3 backdrop-blur">
          <button className="focus-ring rounded-lg p-2 md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={18} />
          </button>
          <div className="relative hidden max-w-xl flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
            <Input
              className="pl-9"
              placeholder="Search notes, snippets, projects… (Ctrl/Cmd+K)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setPaletteOpen(true)}
              aria-label="Global search"
            />
          </div>
          <Button variant="secondary" className="md:hidden" onClick={() => setPaletteOpen(true)} aria-label="Open command palette">
            <Command size={16} />
          </Button>
          <Button variant="ghost" onClick={() => navigate('/app/ai')}>
            <MessageSquareCode size={16} />
            <span className="hidden sm:inline">Ask AI</span>
          </Button>
          <button className="focus-ring relative rounded-lg p-2" onClick={() => navigate('/app/notifications')} aria-label="Notifications">
            <Bell size={18} />
            {unread > 0 ? <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[var(--accent)]" /> : null}
          </button>
          {mobileOpen ? (
            <button className="focus-ring rounded-lg p-2 md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close">
              <X size={18} />
            </button>
          ) : null}
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>

        <nav className="surface sticky bottom-0 z-20 grid grid-cols-5 border-t border-[var(--border)] md:hidden" aria-label="Mobile">
          {[nav[0], nav[2], nav[4], nav[5], nav[10]].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx('flex flex-col items-center gap-1 py-2 text-[10px]', isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]')
              }
            >
              <item.icon size={18} />
              {item.label.split(' ')[0]}
            </NavLink>
          ))}
        </nav>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} initialQuery={q} />
    </div>
  );
}
