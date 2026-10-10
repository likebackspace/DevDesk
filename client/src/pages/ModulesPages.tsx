import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/services/api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Label,
  LoadingSpinner,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/Toast';
import { useTheme } from '@/stores/theme';
import { useAuth } from '@/stores/auth';

export function SnippetsPage() {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [q, setQ] = useState('');
  const qc = useQueryClient();
  const { push } = useToast();
  const { resolved } = useTheme();
  const [form, setForm] = useState({
    title: '',
    description: '',
    language: 'typescript',
    code: '// your snippet\n',
    tags: '',
    visibility: 'private',
  });

  const query = useQuery({
    queryKey: ['snippets', q],
    queryFn: async () => api<Array<{ _id: string; title: string; language: string; description: string }>>(`/api/snippets?q=${encodeURIComponent(q)}`),
  });

  const create = useMutation({
    mutationFn: async () =>
      api('/api/snippets', {
        method: 'POST',
        json: { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['snippets'] });
      setOpen(false);
      push({ title: 'Snippet saved' });
    },
  });

  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;

  return (
    <div>
      <PageHeader
        title="Code Snippets"
        description="Reusable code with syntax highlighting and version history"
        actions={
          <div className="flex gap-2">
            <Input className="w-48" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
            <Button onClick={() => setOpen(true)}>New snippet</Button>
          </div>
        }
      />
      {query.data!.data.length === 0 ? (
        <EmptyState title="No snippets" action={<Button onClick={() => setOpen(true)}>Add snippet</Button>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {query.data!.data.map((s) => (
            <Link key={s._id} to={`/app/snippets/${s._id}`} className="surface rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{s.title}</h3>
                <Badge>{s.language}</Badge>
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{s.description || 'No description'}</p>
            </Link>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New snippet">
        <div className="space-y-3">
          <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
            {['javascript', 'typescript', 'python', 'java', 'cpp', 'sql', 'bash', 'json', 'html', 'css'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </Select>
          <div className="overflow-hidden rounded-xl border border-[var(--border)]">
            <Editor height="220px" theme={resolved === 'dark' ? 'vs-dark' : 'light'} language={form.language === 'cpp' ? 'cpp' : form.language} value={form.code} onChange={(v) => setForm({ ...form, code: v || '' })} />
          </div>
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.title || !form.code}>
            Save
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function SnippetDetailPage() {
  const { id } = useParams();
  const { resolved } = useTheme();
  const { push } = useToast();
  const query = useQuery({
    queryKey: ['snippet', id],
    queryFn: async () => api<{ snippet: { title: string; language: string; code: string; description: string } }>(`/api/snippets/${id}`),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const s = query.data!.data.snippet;
  return (
    <div>
      <PageHeader
        title={s.title}
        description={s.description}
        actions={
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(s.code);
              push({ title: 'Copied to clipboard' });
            }}
          >
            Copy
          </Button>
        }
      />
      <Card className="overflow-hidden p-0">
        <Editor height="420px" theme={resolved === 'dark' ? 'vs-dark' : 'light'} language={s.language === 'cpp' ? 'cpp' : s.language} value={s.code} options={{ readOnly: true, minimap: { enabled: false } }} />
      </Card>
    </div>
  );
}

export function ProjectsPage() {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [form, setForm] = useState({ name: '', description: '', techStack: '', status: 'idea' });
  const qc = useQueryClient();
  const { push } = useToast();
  const query = useQuery({
    queryKey: ['projects'],
    queryFn: async () => api<Array<{ _id: string; name: string; description: string; status: string; progress: number; techStack: string[] }>>('/api/projects'),
  });
  const create = useMutation({
    mutationFn: async () =>
      api('/api/projects', {
        method: 'POST',
        json: { ...form, techStack: form.techStack.split(',').map((t) => t.trim()).filter(Boolean) },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      setOpen(false);
      push({ title: 'Project created' });
    },
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <div>
      <PageHeader title="Projects" description="Workspaces for building and shipping" actions={<Button onClick={() => setOpen(true)}>New project</Button>} />
      {query.data!.data.length === 0 ? (
        <EmptyState title="No projects" action={<Button onClick={() => setOpen(true)}>Create project</Button>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {query.data!.data.map((p) => (
            <Link key={p._id} to={`/app/projects/${p._id}`} className="surface rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{p.name}</h3>
                <Badge>{p.status}</Badge>
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{p.description || 'No description'}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--bg)]">
                <div className="h-full bg-[var(--accent)]" style={{ width: `${p.progress}%` }} />
              </div>
            </Link>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New project">
        <div className="space-y-3">
          <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Input placeholder="Tech stack (comma separated)" value={form.techStack} onChange={(e) => setForm({ ...form, techStack: e.target.value })} />
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.name}>
            Create
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ['project', id],
    queryFn: async () =>
      api<{
        project: { name: string; description: string; status: string; progress: number; techStack: string[] };
        milestones: Array<{ _id: string; title: string; completed: boolean }>;
        tasks: Array<{ _id: string; title: string; status: string; priority: string }>;
        comments: Array<{ _id: string; body: string; createdAt: string }>;
      }>(`/api/projects/${id}`),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const { project, milestones, tasks, comments } = query.data!.data;
  const columns = ['todo', 'in_progress', 'review', 'done'] as const;
  return (
    <div>
      <PageHeader title={project.name} description={project.description} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge>{project.status}</Badge>
        {project.techStack.map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
      <Card className="mb-4">
        <h2 className="font-display text-lg">Kanban</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          {columns.map((col) => (
            <div key={col} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="mb-2 text-xs uppercase tracking-wide text-[var(--text-muted)]">{col}</p>
              <div className="space-y-2">
                {tasks.filter((t) => t.status === col).map((t) => (
                  <div key={t._id} className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-2 text-sm">
                    {t.title}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg">Milestones</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {milestones.map((m) => (
              <li key={m._id} className="flex justify-between">
                <span>{m.title}</span>
                <Badge tone={m.completed ? 'ok' : 'default'}>{m.completed ? 'done' : 'open'}</Badge>
              </li>
            ))}
            {milestones.length === 0 ? <li className="text-[var(--text-muted)]">No milestones yet</li> : null}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-lg">Comments</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {comments.map((c) => (
              <li key={c._id}>
                <p>{c.body}</p>
                <p className="text-xs text-[var(--text-muted)]">{new Date(c.createdAt).toLocaleString()}</p>
              </li>
            ))}
            {comments.length === 0 ? <li className="text-[var(--text-muted)]">No comments yet</li> : null}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function TasksPage() {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', status: 'todo' });
  const qc = useQueryClient();
  const { push } = useToast();
  const query = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => api<Array<{ _id: string; title: string; status: string; priority: string; dueDate?: string }>>('/api/tasks?limit=100'),
  });
  const create = useMutation({
    mutationFn: async () => api('/api/tasks', { method: 'POST', json: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      setOpen(false);
      push({ title: 'Task created' });
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => api(`/api/tasks/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const tasks = query.data!.data;
  return (
    <div>
      <PageHeader
        title="Tasks"
        description="List and kanban views with priorities"
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setView(view === 'list' ? 'kanban' : 'list')}>
              {view === 'list' ? 'Kanban' : 'List'}
            </Button>
            <Button onClick={() => setOpen(true)}>New task</Button>
          </div>
        }
      />
      {tasks.length === 0 ? (
        <EmptyState title="No tasks" action={<Button onClick={() => setOpen(true)}>Add task</Button>} />
      ) : view === 'list' ? (
        <div className="space-y-2">
          {tasks.map((t) => (
            <Card key={t._id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{t.title}</p>
                <p className="text-xs text-[var(--text-muted)]">{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No due date'}</p>
              </div>
              <div className="flex gap-2">
                <Badge tone={t.priority === 'critical' || t.priority === 'high' ? 'danger' : 'default'}>{t.priority}</Badge>
                <Select value={t.status} onChange={(e) => update.mutate({ id: t._id, status: e.target.value })}>
                  {['todo', 'in_progress', 'review', 'done', 'cancelled'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-4">
          {['todo', 'in_progress', 'review', 'done'].map((col) => (
            <div key={col} className="rounded-2xl border border-[var(--border)] p-3">
              <p className="mb-2 text-xs uppercase text-[var(--text-muted)]">{col}</p>
              <div className="space-y-2">
                {tasks.filter((t) => t.status === col).map((t) => (
                  <div key={t._id} className="surface rounded-xl p-3 text-sm">
                    {t.title}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New task">
        <div className="space-y-3">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" />
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" />
          <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {['low', 'medium', 'high', 'critical'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.title}>
            Create
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function DsaPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    difficulty: 'easy',
    topic: 'Arrays',
    platform: 'leetcode',
    notes: '',
    status: 'solved',
  });
  const qc = useQueryClient();
  const { push } = useToast();
  const query = useQuery({
    queryKey: ['dsa'],
    queryFn: async () => api<Array<{ _id: string; title: string; difficulty: string; topic: string; status: string }>>('/api/dsa?limit=100'),
  });
  const stats = useQuery({
    queryKey: ['dsa-stats'],
    queryFn: async () =>
      api<{
        totalSolved: number;
        byDifficulty: Record<string, number>;
        byTopic: Record<string, number>;
        weekly: number;
        monthly: number;
        streak: number;
      }>('/api/dsa/stats'),
  });
  const revisions = useQuery({
    queryKey: ['dsa-revisions'],
    queryFn: async () => api<{ revisions: Array<{ _id: string; title: string; nextReviewAt: string }> }>('/api/dsa/revisions/today'),
  });
  const create = useMutation({
    mutationFn: async () => api('/api/dsa', { method: 'POST', json: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dsa'] });
      qc.invalidateQueries({ queryKey: ['dsa-stats'] });
      qc.invalidateQueries({ queryKey: ['dsa-revisions'] });
      setOpen(false);
      push({ title: 'Problem logged' });
    },
  });
  const rate = useMutation({
    mutationFn: async ({ id, rating }: { id: string; rating: string }) =>
      api(`/api/dsa/revisions/${id}/rate`, { method: 'POST', json: { rating } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dsa-revisions'] });
      push({ title: 'Revision scheduled' });
    },
  });

  const chartData = useMemo(
    () =>
      Object.entries(stats.data?.data.byTopic || {}).map(([topic, count]) => ({ topic, count })),
    [stats.data],
  );
  const difficultyData = useMemo(
    () =>
      Object.entries(stats.data?.data.byDifficulty || {}).map(([name, value]) => ({ name, value })),
    [stats.data],
  );

  if (query.isLoading || stats.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;

  return (
    <div>
      <PageHeader title="DSA Tracker" description="Problems, mastery, and spaced repetition" actions={<Button onClick={() => setOpen(true)}>Log problem</Button>} />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Total solved', stats.data?.data.totalSolved || 0],
          ['Weekly', stats.data?.data.weekly || 0],
          ['Monthly', stats.data?.data.monthly || 0],
          ['Streak', stats.data?.data.streak || 0],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <p className="text-sm text-[var(--text-muted)]">{label}</p>
            <p className="mt-2 font-display text-3xl">{value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg">Topic mastery</h2>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="topic" hide />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#5eead4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg">Difficulty split</h2>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={difficultyData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {difficultyData.map((entry) => (
                    <Cell key={entry.name} fill={entry.name === 'easy' ? '#34d399' : entry.name === 'medium' ? '#fbbf24' : '#f87171'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="font-display text-lg">Today’s revision</h2>
        <div className="mt-3 space-y-2">
          {(revisions.data?.data.revisions || []).map((r) => (
            <div key={r._id} className="flex flex-col gap-2 rounded-xl border border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{r.title}</p>
                <p className="text-xs text-[var(--text-muted)]">Due {new Date(r.nextReviewAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['easy', 'good', 'difficult', 'need_revision'].map((rating) => (
                  <Button key={rating} variant="secondary" onClick={() => rate.mutate({ id: r._id, rating })}>
                    {rating.replace('_', ' ')}
                  </Button>
                ))}
              </div>
            </div>
          ))}
          {(revisions.data?.data.revisions || []).length === 0 ? <p className="text-sm text-[var(--text-muted)]">No revisions due right now.</p> : null}
        </div>
      </Card>

      <div className="mt-4 space-y-2">
        {query.data!.data.map((p) => (
          <Card key={p._id} className="flex items-center justify-between gap-3">
            <div>
              <p className="font-medium">{p.title}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {p.topic} · {p.difficulty}
              </p>
            </div>
            <Badge tone={p.difficulty === 'hard' ? 'danger' : p.difficulty === 'medium' ? 'warn' : 'ok'}>{p.status}</Badge>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Log DSA problem">
        <div className="space-y-3">
          <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
            {['easy', 'medium', 'hard'].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
          <Select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
            {['Arrays', 'Strings', 'Linked Lists', 'Stack', 'Queue', 'Trees', 'Graphs', 'Recursion', 'Backtracking', 'Dynamic Programming', 'Greedy', 'Binary Search', 'Sliding Window', 'Two Pointer', 'Hashing', 'Heaps', 'Tries'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
          <Textarea placeholder="Notes / approach" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.title}>
            Save
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function BookmarksPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ url: '', title: '', folder: 'Inbox', tags: '' });
  const qc = useQueryClient();
  const { push } = useToast();
  const query = useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => api<Array<{ _id: string; title: string; url: string; type: string; folder: string }>>('/api/bookmarks'),
  });
  const create = useMutation({
    mutationFn: async () =>
      api('/api/bookmarks', {
        method: 'POST',
        json: { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookmarks'] });
      setOpen(false);
      push({ title: 'Bookmark saved' });
    },
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <div>
      <PageHeader title="Bookmarks" description="Repos, docs, videos, and tools" actions={<Button onClick={() => setOpen(true)}>Add bookmark</Button>} />
      {query.data!.data.length === 0 ? (
        <EmptyState title="No bookmarks" action={<Button onClick={() => setOpen(true)}>Save a link</Button>} />
      ) : (
        <div className="space-y-2">
          {query.data!.data.map((b) => (
            <a key={b._id} href={b.url} target="_blank" rel="noreferrer" className="surface flex items-center justify-between rounded-2xl p-4">
              <div>
                <p className="font-medium">{b.title}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {b.folder} · {b.type}
                </p>
              </div>
              <Badge>{b.type}</Badge>
            </a>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add bookmark">
        <div className="space-y-3">
          <Input placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <Input placeholder="Title (optional)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Input placeholder="Folder" value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} />
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.url}>
            Save
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function CalendarPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'personal', startAt: '', description: '' });
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['calendar'],
    queryFn: async () => api<{ events: Array<{ _id: string; title: string; type: string; startAt: string }> }>('/api/calendar'),
  });
  const create = useMutation({
    mutationFn: async () => api('/api/calendar', { method: 'POST', json: { ...form, startAt: new Date(form.startAt).toISOString() } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['calendar'] });
      setOpen(false);
    },
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <div>
      <PageHeader title="Calendar" description="Assignments, exams, contests, and deadlines" actions={<Button onClick={() => setOpen(true)}>Add event</Button>} />
      <div className="space-y-2">
        {query.data!.data.events.map((e) => (
          <Card key={e._id} className="flex items-center justify-between">
            <div>
              <p className="font-medium">{e.title}</p>
              <p className="text-xs text-[var(--text-muted)]">{new Date(e.startAt).toLocaleString()}</p>
            </div>
            <Badge>{e.type}</Badge>
          </Card>
        ))}
        {query.data!.data.events.length === 0 ? <EmptyState title="No events" action={<Button onClick={() => setOpen(true)}>Create event</Button>} /> : null}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New event">
        <div className="space-y-3">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" />
          <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {['assignment', 'exam', 'project_deadline', 'task', 'dsa_revision', 'contest', 'hackathon', 'personal'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
          <Input type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} />
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.title || !form.startAt}>
            Save
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function GithubPage() {
  const { push } = useToast();
  const status = useQuery({
    queryKey: ['github-status'],
    queryFn: async () => api<{ connected: boolean; usingMock: boolean; account: { username: string; avatarUrl: string } | null }>('/api/github/status'),
  });
  const analytics = useQuery({
    queryKey: ['github-analytics'],
    enabled: Boolean(status.data?.data.connected),
    queryFn: async () =>
      api<{
        repositories: Array<{ _id: string; name: string; language: string; stars: number; url: string }>;
        languages: Record<string, number>;
        totalStars: number;
        demoNotice?: string;
        account: { username: string; followers: number; following: number; publicRepos: number };
      }>('/api/github/analytics'),
  });

  const connect = async () => {
    const res = await api<{ url: string; usingMock: boolean; message: string }>('/api/github/connect');
    push({ title: res.data.usingMock ? 'Using mock GitHub provider' : 'Redirecting to GitHub', description: res.data.message });
    window.location.href = res.data.url;
  };

  if (status.isLoading) return <LoadingSpinner />;
  if (status.isError) return <ErrorState onRetry={() => status.refetch()} />;

  return (
    <div>
      <PageHeader
        title="GitHub Analytics"
        description="Tokens stay on the server. Mock provider is used when OAuth is not configured."
        actions={
          status.data!.data.connected ? (
            <Button
              variant="secondary"
              onClick={async () => {
                await api('/api/github/disconnect', { method: 'DELETE' });
                status.refetch();
              }}
            >
              Disconnect
            </Button>
          ) : (
            <Button onClick={connect}>Connect GitHub</Button>
          )
        }
      />
      {!status.data!.data.connected ? (
        <EmptyState title="GitHub not connected" description={status.data!.data.usingMock ? 'OAuth credentials missing — connect via mock provider for development.' : 'Connect your GitHub account.'} action={<Button onClick={connect}>Connect</Button>} />
      ) : analytics.isLoading ? (
        <LoadingSpinner />
      ) : (
        <>
          {analytics.data?.data.demoNotice ? (
            <Card className="mb-4 border-[var(--color-warn)]/40">
              <p className="text-sm text-[var(--color-warn)]">{analytics.data.data.demoNotice}</p>
            </Card>
          ) : null}
          <div className="grid gap-4 md:grid-cols-4">
            {[
              ['Repos', analytics.data?.data.account.publicRepos],
              ['Stars', analytics.data?.data.totalStars],
              ['Followers', analytics.data?.data.account.followers],
              ['Following', analytics.data?.data.account.following],
            ].map(([label, value]) => (
              <Card key={label as string}>
                <p className="text-sm text-[var(--text-muted)]">{label}</p>
                <p className="mt-2 font-display text-3xl">{value}</p>
              </Card>
            ))}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(analytics.data?.data.repositories || []).map((r) => (
              <a key={r._id} href={r.url} target="_blank" rel="noreferrer" className="surface rounded-2xl p-4">
                <div className="flex justify-between gap-2">
                  <h3 className="font-medium">{r.name}</h3>
                  <Badge>{r.language || 'n/a'}</Badge>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">{r.stars} stars</p>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function AiPage() {
  const [content, setContent] = useState('');
  const [mode, setMode] = useState('general');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const qc = useQueryClient();
  const status = useQuery({
    queryKey: ['ai-status'],
    queryFn: async () => api<{ provider: string; usingMock: boolean; message: string }>('/api/ai/status'),
  });
  const conversation = useQuery({
    queryKey: ['ai-conversation', conversationId],
    enabled: Boolean(conversationId),
    queryFn: async () =>
      api<{ messages: Array<{ _id: string; role: string; content: string; isAiGenerated?: boolean }> }>(`/api/ai/conversations/${conversationId}`),
  });

  const ensureConversation = async () => {
    if (conversationId) return conversationId;
    const res = await api<{ conversation: { _id: string } }>('/api/ai/conversations', {
      method: 'POST',
      json: { title: 'DevDesk chat', contextEnabled: true },
    });
    setConversationId(res.data.conversation._id);
    return res.data.conversation._id;
  };

  const send = useMutation({
    mutationFn: async () => {
      const id = await ensureConversation();
      return api(`/api/ai/conversations/${id}/messages`, { method: 'POST', json: { content, mode } });
    },
    onSuccess: () => {
      setContent('');
      qc.invalidateQueries({ queryKey: ['ai-conversation', conversationId] });
    },
  });

  return (
    <div>
      <PageHeader title="AI Assistant" description="AI-generated answers are clearly labeled. Uncertainty is acknowledged." />
      {status.data?.data.usingMock ? (
        <Card className="mb-4">
          <p className="text-sm text-[var(--text-muted)]">{status.data.data.message}</p>
        </Card>
      ) : null}
      <Card className="mb-4 flex flex-wrap gap-2">
        {['general', 'explain', 'debug', 'optimize', 'tests', 'docs', 'quiz', 'roadmap', 'career', 'productivity'].map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-lg border px-3 py-1.5 text-sm ${mode === m ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}>
            {m}
          </button>
        ))}
      </Card>
      <Card className="mb-4 max-h-[50vh] space-y-4 overflow-y-auto">
        {(conversation.data?.data.messages || []).map((m) => (
          <div key={m._id} className={`rounded-xl p-3 ${m.role === 'assistant' ? 'bg-[var(--bg)]' : 'border border-[var(--border)]'}`}>
            <p className="mb-1 text-xs uppercase tracking-wide text-[var(--text-muted)]">
              {m.role}
              {m.isAiGenerated ? ' · AI-generated' : ''}
            </p>
            <pre className="whitespace-pre-wrap font-sans text-sm">{m.content}</pre>
          </div>
        ))}
        {(conversation.data?.data.messages || []).length === 0 ? <p className="text-sm text-[var(--text-muted)]">Ask about code, learning, career, or productivity.</p> : null}
      </Card>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Textarea className="min-h-[80px]" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Ask DevDesk AI…" />
        <Button loading={send.isPending} onClick={() => send.mutate()} disabled={!content.trim()}>
          Send
        </Button>
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  const [params] = useSearchParams();
  const [sessionOpen, setSessionOpen] = useState(params.get('session') === '1');
  const [minutes, setMinutes] = useState(60);
  const [language, setLanguage] = useState('TypeScript');
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['analytics'],
    queryFn: async () =>
      api<{
        weeklyReport: {
          summary: string[];
          codingTime: string;
          problemsSolved: number;
          dataSource: string;
        };
        languageSessions: Record<string, number>;
      }>('/api/analytics/overview'),
  });
  const createSession = useMutation({
    mutationFn: async () =>
      api('/api/analytics/sessions', {
        method: 'POST',
        json: {
          startedAt: new Date(Date.now() - minutes * 60000),
          endedAt: new Date(),
          durationMinutes: minutes,
          language,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['analytics'] });
      setSessionOpen(false);
    },
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const report = query.data!.data.weeklyReport;
  return (
    <div>
      <PageHeader title="Developer Analytics" description="Weekly developer report from your real activity" actions={<Button onClick={() => setSessionOpen(true)}>Log coding session</Button>} />
      <Card className="mb-4">
        <p className="text-xs uppercase tracking-wide text-[var(--text-muted)]">Data source</p>
        <p className="mt-1 text-sm">{report.dataSource}</p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Weekly Developer Report</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {report.summary.map((line) => (
              <li key={line}>• {line}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Language time</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {Object.entries(query.data!.data.languageSessions).map(([lang, mins]) => (
              <li key={lang} className="flex justify-between">
                <span>{lang}</span>
                <span>{mins}m</span>
              </li>
            ))}
            {Object.keys(query.data!.data.languageSessions).length === 0 ? <li className="text-[var(--text-muted)]">No sessions logged yet.</li> : null}
          </ul>
        </Card>
      </div>
      <Modal open={sessionOpen} onClose={() => setSessionOpen(false)} title="Log coding session">
        <div className="space-y-3">
          <Label>Duration (minutes)</Label>
          <Input type="number" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
          <Label>Language</Label>
          <Input value={language} onChange={(e) => setLanguage(e.target.value)} />
          <Button loading={createSession.isPending} onClick={() => createSession.mutate()}>
            Save session
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function LearningPage() {
  const query = useQuery({
    queryKey: ['roadmaps'],
    queryFn: async () =>
      api<{
        roadmaps: Array<{
          _id: string;
          title: string;
          description: string;
          items: Array<{ _id: string; topic: string; description: string; completed: boolean }>;
        }>;
      }>('/api/roadmaps'),
  });
  const qc = useQueryClient();
  const { user } = useAuth();
  const generate = useMutation({
    mutationFn: async () => api('/api/roadmaps/generate', { method: 'POST', json: { careerGoal: user?.careerGoal || 'Full Stack Developer' } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roadmaps'] }),
  });
  const toggle = useMutation({
    mutationFn: async ({ roadmapId, itemId, completed }: { roadmapId: string; itemId: string; completed: boolean }) =>
      api(`/api/roadmaps/${roadmapId}/items/${itemId}`, { method: 'PATCH', json: { completed } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roadmaps'] }),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const roadmap = query.data!.data.roadmaps[0];
  return (
    <div>
      <PageHeader title="My Learning" description="Personalized roadmap based on your goals" actions={<Button onClick={() => generate.mutate()} loading={generate.isPending}>Regenerate roadmap</Button>} />
      {!roadmap ? (
        <EmptyState title="No roadmap yet" action={<Button onClick={() => generate.mutate()}>Generate roadmap</Button>} />
      ) : (
        <Card>
          <h2 className="font-display text-2xl">{roadmap.title}</h2>
          <p className="mt-1 text-[var(--text-muted)]">{roadmap.description}</p>
          <ol className="mt-6 space-y-3">
            {roadmap.items.map((item, idx) => (
              <li key={item._id} className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={item.completed}
                  onChange={(e) => toggle.mutate({ roadmapId: roadmap._id, itemId: item._id, completed: e.target.checked })}
                  aria-label={`Mark ${item.topic} complete`}
                />
                <div>
                  <p className="font-medium">
                    {idx + 1}. {item.topic}
                  </p>
                  <p className="text-sm text-[var(--text-muted)]">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => api<Array<{ _id: string; title: string; body: string; read: boolean; createdAt: string; type: string }>>('/api/notifications'),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <div>
      <PageHeader
        title="Notifications"
        actions={
          <Button
            variant="secondary"
            onClick={async () => {
              await api('/api/notifications/read-all', { method: 'POST' });
              qc.invalidateQueries({ queryKey: ['notifications'] });
              qc.invalidateQueries({ queryKey: ['notifications-unread'] });
            }}
          >
            Mark all read
          </Button>
        }
      />
      <div className="space-y-2">
        {query.data!.data.map((n) => (
          <Card key={n._id} className={n.read ? 'opacity-70' : ''}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium">{n.title}</h3>
              <Badge>{n.type}</Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--text-muted)]">{n.body}</p>
          </Card>
        ))}
        {query.data!.data.length === 0 ? <EmptyState title="No notifications" /> : null}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [bio, setBio] = useState(user?.bio || '');
  const achievements = useQuery({
    queryKey: ['achievements'],
    queryFn: async () => api<{ achievements: Array<{ title: string; description: string; unlocked: boolean; xp: number }> }>('/api/achievements'),
  });
  const activity = useQuery({
    queryKey: ['activity'],
    queryFn: async () => api<{ activities: Array<{ _id: string; title: string; createdAt: string; type: string }> }>('/api/activity'),
  });

  return (
    <div>
      <PageHeader title="Developer Profile" description={`Public profile at /u/${user?.username}`} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card>
          <h2 className="font-display text-xl">{user?.name}</h2>
          <p className="text-sm text-[var(--text-muted)]">@{user?.username}</p>
          <p className="mt-3 text-sm">
            Level {user?.level} · {user?.xp} XP · {user?.codingStreak} day streak
          </p>
          <Label>Bio</Label>
          <Textarea className="mt-2" value={bio} onChange={(e) => setBio(e.target.value)} />
          <Button
            className="mt-3"
            onClick={async () => {
              await api('/api/profile/me', { method: 'PATCH', json: { bio } });
              await refreshUser();
            }}
          >
            Save profile
          </Button>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Achievements</h2>
          <div className="mt-3 space-y-2">
            {(achievements.data?.data.achievements || []).map((a) => (
              <div key={a.title} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-[var(--text-muted)]">{a.description}</p>
                </div>
                <Badge tone={a.unlocked ? 'ok' : 'default'}>{a.unlocked ? `+${a.xp} XP` : 'Locked'}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="font-display text-xl">Activity timeline</h2>
        <div className="mt-4 space-y-3">
          {(activity.data?.data.activities || []).map((a) => (
            <div key={a._id} className="border-l-2 border-[var(--accent)] pl-3">
              <p className="text-sm">{a.title}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {a.type} · {new Date(a.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  return (
    <div>
      <PageHeader title="Settings" description="Theme, notifications, and privacy controls" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg">Theme</h2>
          <Select className="mt-3" value={theme} onChange={(e) => setTheme(e.target.value as 'system' | 'light' | 'dark')}>
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        </Card>
        <Card>
          <h2 className="font-display text-lg">Account</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{user?.email}</p>
          <p className="text-sm text-[var(--text-muted)]">Role: {user?.role}</p>
          <Button
            className="mt-4"
            variant="secondary"
            onClick={async () => {
              await api('/api/profile/me', {
                method: 'PATCH',
                json: { theme },
              });
              await refreshUser();
            }}
          >
            Save preferences
          </Button>
        </Card>
      </div>
    </div>
  );
}

export function AdminPage() {
  const query = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => api<{ users: number; notes: number; projects: number; problems: number; database: string; version: string }>('/api/admin/overview'),
  });
  const users = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => api<Array<{ _id: string; name: string; email: string; username: string; suspended: boolean }>>('/api/admin/users'),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState description="Admin access required" onRetry={() => query.refetch()} />;
  const data = query.data!.data;
  return (
    <div>
      <PageHeader title="Admin Panel" description="Platform health and user management" />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Users', data.users],
          ['Notes', data.notes],
          ['Projects', data.projects],
          ['DSA logs', data.problems],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <p className="text-sm text-[var(--text-muted)]">{label}</p>
            <p className="mt-2 font-display text-3xl">{value}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-4">
        <p className="text-sm text-[var(--text-muted)]">
          Database {data.database} · API v{data.version}
        </p>
        <div className="mt-4 space-y-2">
          {(users.data?.data || []).map((u) => (
            <div key={u._id} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-sm">
              <div>
                <p className="font-medium">{u.name}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {u.email} · @{u.username}
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={async () => {
                  await api(`/api/admin/users/${u._id}/suspend`, {
                    method: 'POST',
                    json: { suspended: !u.suspended, reason: 'Admin action' },
                  });
                  users.refetch();
                }}
              >
                {u.suspended ? 'Unsuspend' : 'Suspend'}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function PublicProfilePage() {
  const { username } = useParams();
  const query = useQuery({
    queryKey: ['public-profile', username],
    queryFn: async () =>
      api<{
        profile: { name: string; username: string; bio: string; level: number; skills: string[] };
        projects: Array<{ name: string; description: string }>;
        snippets: Array<{ title: string; language: string }>;
      }>(`/api/profile/u/${username}`),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const { profile, projects, snippets } = query.data!.data;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Card>
        <h1 className="font-display text-3xl">{profile.name}</h1>
        <p className="text-[var(--text-muted)]">@{profile.username} · Level {profile.level}</p>
        <p className="mt-4">{profile.bio || 'No bio yet.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {profile.skills.map((s) => (
            <Badge key={s}>{s}</Badge>
          ))}
        </div>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Projects</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {projects.map((p) => (
              <li key={p.name}>
                <p className="font-medium">{p.name}</p>
                <p className="text-[var(--text-muted)]">{p.description}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Featured snippets</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {snippets.map((s) => (
              <li key={s.title} className="flex justify-between">
                <span>{s.title}</span>
                <Badge>{s.language}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
