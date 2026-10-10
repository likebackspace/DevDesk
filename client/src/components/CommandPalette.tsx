import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Input } from '@/components/ui/Primitives';
import { useTheme } from '@/stores/theme';

type Result = { type: string; id: string; title: string; meta?: string };

const commands = [
  { id: 'new-note', label: 'Create note', run: (nav: (p: string) => void) => nav('/app/notes?new=1') },
  { id: 'new-task', label: 'Create task', run: (nav: (p: string) => void) => nav('/app/tasks?new=1') },
  { id: 'new-project', label: 'Create project', run: (nav: (p: string) => void) => nav('/app/projects?new=1') },
  { id: 'dsa', label: 'Open DSA tracker', run: (nav: (p: string) => void) => nav('/app/dsa') },
  { id: 'ai', label: 'Ask AI', run: (nav: (p: string) => void) => nav('/app/ai') },
  { id: 'github', label: 'Open GitHub', run: (nav: (p: string) => void) => nav('/app/github') },
  { id: 'settings', label: 'Open settings', run: (nav: (p: string) => void) => nav('/app/settings') },
  { id: 'session', label: 'Start coding session', run: (nav: (p: string) => void) => nav('/app/analytics?session=1') },
];

export function CommandPalette({
  open,
  onClose,
  initialQuery = '',
}: {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const navigate = useNavigate();
  const { toggle } = useTheme();

  useEffect(() => {
    if (open) setQ(initialQuery);
  }, [open, initialQuery]);

  const searchQuery = useQuery({
    queryKey: ['search', q],
    enabled: open && q.trim().length > 1,
    queryFn: async () => api<{ results: Result[] }>(`/api/search?q=${encodeURIComponent(q)}`),
  });

  const filteredCommands = useMemo(() => {
    const all = [
      ...commands,
      { id: 'theme', label: 'Toggle theme', run: () => toggle() },
    ];
    if (!q.trim()) return all;
    return all.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));
  }, [q, toggle]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 p-4 pt-[12vh]" role="dialog" aria-modal="true">
      <button className="absolute inset-0" aria-label="Close command palette" onClick={onClose} />
      <div className="surface relative z-10 w-full max-w-xl overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border)] p-3">
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Type a command or search…"
            aria-label="Command palette"
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          <p className="px-2 py-1 text-xs uppercase tracking-wide text-[var(--text-muted)]">Commands</p>
          {filteredCommands.map((cmd) => (
            <button
              key={cmd.id}
              className="focus-ring flex w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[var(--bg)]"
              onClick={() => {
                cmd.run(navigate);
                onClose();
              }}
            >
              {cmd.label}
            </button>
          ))}
          {searchQuery.data?.data.results?.length ? (
            <>
              <p className="mt-3 px-2 py-1 text-xs uppercase tracking-wide text-[var(--text-muted)]">Results</p>
              {searchQuery.data.data.results.map((r) => (
                <button
                  key={`${r.type}-${r.id}`}
                  className="focus-ring flex w-full flex-col rounded-xl px-3 py-2 text-left hover:bg-[var(--bg)]"
                  onClick={() => {
                    const map: Record<string, string> = {
                      note: `/app/notes/${r.id}`,
                      snippet: `/app/snippets/${r.id}`,
                      project: `/app/projects/${r.id}`,
                      task: `/app/tasks`,
                      bookmark: `/app/bookmarks`,
                      dsa: `/app/dsa`,
                    };
                    navigate(map[r.type] || '/app');
                    onClose();
                  }}
                >
                  <span className="text-sm">{r.title}</span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {r.type}
                    {r.meta ? ` · ${r.meta}` : ''}
                  </span>
                </button>
              ))}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
