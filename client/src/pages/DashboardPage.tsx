import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Badge, Card, EmptyState, ErrorState, LoadingSpinner, PageHeader, Skeleton } from '@/components/ui/Primitives';
import { motion } from 'framer-motion';

type DashboardData = {
  greeting: string;
  streak: number;
  codingTimeMinutes: number;
  todayTasks: Array<{ _id: string; title: string; status: string }>;
  projects: Array<{ _id: string; name: string; progress: number; status: string }>;
  dsa: { total: number; byDifficulty: Record<string, number> };
  recentNotes: Array<{ _id: string; title: string }>;
  recentSnippets: Array<{ _id: string; title: string; language: string }>;
  bookmarks: Array<{ _id: string; title: string; url: string }>;
  revisions: Array<{ _id: string; title: string; nextReviewAt: string }>;
  upcoming: Array<{ _id: string; title: string; startAt: string }>;
  activities: Array<{ _id: string; title: string; createdAt: string; type: string }>;
  recommendations: string[];
};

export function DashboardPage() {
  const query = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => api<DashboardData>('/api/dashboard'),
  });

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <LoadingSpinner label="Loading dashboard" />
      </div>
    );
  }

  if (query.isError) {
    return <ErrorState description={(query.error as Error).message} onRetry={() => query.refetch()} />;
  }

  const data = query.data!.data;
  const hours = Math.floor(data.codingTimeMinutes / 60);
  const mins = data.codingTimeMinutes % 60;
  const dsaPct = Math.min(100, Math.round((data.dsa.total / 100) * 100));

  return (
    <div>
      <PageHeader title={data.greeting} description="Your developer workspace overview" />

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Coding streak', value: `${data.streak} day${data.streak === 1 ? '' : 's'}` },
          { label: 'Coding this week', value: `${hours}h ${mins}m` },
          { label: 'DSA solved', value: String(data.dsa.total) },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <p className="text-sm text-[var(--text-muted)]">{stat.label}</p>
              <p className="mt-2 font-display text-3xl">{stat.value}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl">Today’s goals</h2>
            <Link to="/app/tasks" className="text-sm text-[var(--accent)]">
              View tasks
            </Link>
          </div>
          {data.todayTasks.length === 0 ? (
            <EmptyState title="No tasks due today" description="Add a goal to stay focused." action={<Link to="/app/tasks?new=1" className="text-[var(--accent)]">Create task</Link>} />
          ) : (
            <ul className="space-y-2">
              {data.todayTasks.map((task) => (
                <li key={task._id} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                  <span className={task.status === 'done' ? 'line-through text-[var(--text-muted)]' : ''}>{task.title}</span>
                  <Badge tone={task.status === 'done' ? 'ok' : 'default'}>{task.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-xl">Quick stats</h2>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="DSA" value={`${dsaPct}%`} />
            <Stat label="Projects" value={String(data.projects.length)} />
            <Stat label="Easy/Med/Hard" value={`${data.dsa.byDifficulty.easy || 0}/${data.dsa.byDifficulty.medium || 0}/${data.dsa.byDifficulty.hard || 0}`} />
          </div>
          <div className="mt-5">
            <h3 className="text-sm font-medium">AI recommendations</h3>
            <ul className="mt-2 space-y-2 text-sm text-[var(--text-muted)]">
              {data.recommendations.map((r) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="font-display text-lg">Active projects</h2>
          <div className="mt-3 space-y-2">
            {data.projects.map((p) => (
              <Link key={p._id} to={`/app/projects/${p._id}`} className="block rounded-xl border border-[var(--border)] px-3 py-2 hover:bg-[var(--bg)]">
                <div className="flex items-center justify-between gap-2">
                  <span>{p.name}</span>
                  <span className="text-xs text-[var(--text-muted)]">{p.progress}%</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg">Recent notes</h2>
          <div className="mt-3 space-y-2">
            {data.recentNotes.map((n) => (
              <Link key={n._id} to={`/app/notes/${n._id}`} className="block rounded-xl border border-[var(--border)] px-3 py-2 hover:bg-[var(--bg)]">
                {n.title}
              </Link>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-lg">Activity</h2>
          <div className="mt-3 space-y-3">
            {data.activities.slice(0, 6).map((a) => (
              <div key={a._id}>
                <p className="text-sm">{a.title}</p>
                <p className="text-xs text-[var(--text-muted)]">{new Date(a.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
      <p className="text-xs text-[var(--text-muted)]">{label}</p>
      <p className="mt-1 font-display text-xl">{value}</p>
    </div>
  );
}
