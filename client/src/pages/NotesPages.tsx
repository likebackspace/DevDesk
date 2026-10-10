import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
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

type Note = {
  _id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  favorite: boolean;
  visibility: string;
  relatedNoteIds?: string[];
  updatedAt: string;
};

export function NotesPage() {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [q, setQ] = useState('');
  const qc = useQueryClient();
  const { push } = useToast();
  const [form, setForm] = useState({ title: '', content: '', category: 'Personal', tags: '' });

  const query = useQuery({
    queryKey: ['notes', q],
    queryFn: async () => api<Note[]>(`/api/notes?q=${encodeURIComponent(q)}`),
  });

  const graphQuery = useQuery({
    queryKey: ['notes-graph'],
    queryFn: async () => api<{ nodes: Array<{ id: string; label: string; category: string }>; edges: Array<{ source: string; target: string }> }>('/api/notes/graph'),
  });

  const create = useMutation({
    mutationFn: async () =>
      api('/api/notes', {
        method: 'POST',
        json: {
          ...form,
          tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notes'] });
      qc.invalidateQueries({ queryKey: ['notes-graph'] });
      setOpen(false);
      setForm({ title: '', content: '', category: 'Personal', tags: '' });
      push({ title: 'Note created' });
    },
  });

  useEffect(() => {
    if (params.get('new') === '1') setOpen(true);
  }, [params]);

  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} description={(query.error as Error).message} />;

  const notes = query.data!.data;

  return (
    <div>
      <PageHeader
        title="Knowledge Base"
        description="Notes, docs, tutorials, and study material"
        actions={
          <div className="flex gap-2">
            <Input placeholder="Search notes" value={q} onChange={(e) => setQ(e.target.value)} className="w-48" />
            <Button onClick={() => setOpen(true)}>New note</Button>
          </div>
        }
      />

      {notes.length === 0 ? (
        <EmptyState title="No notes yet" description="Capture concepts, cheatsheets, and tutorials." action={<Button onClick={() => setOpen(true)}>Create note</Button>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {notes.map((note) => (
            <Link key={note._id} to={`/app/notes/${note._id}`} className="surface block rounded-2xl p-4 hover:border-[var(--accent)]">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{note.title}</h3>
                <Badge>{note.category}</Badge>
              </div>
              <p className="mt-2 line-clamp-3 text-sm text-[var(--text-muted)]">{note.content.slice(0, 140)}</p>
            </Link>
          ))}
        </div>
      )}

      <Card className="mt-6">
        <h2 className="font-display text-xl">Knowledge graph</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Click a node to open the related note.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {(graphQuery.data?.data.nodes || []).map((node) => (
            <Link
              key={node.id}
              to={`/app/notes/${node.id}`}
              className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm hover:border-[var(--accent)]"
            >
              {node.label}
            </Link>
          ))}
        </div>
        {(graphQuery.data?.data.edges || []).length > 0 ? (
          <ul className="mt-4 space-y-1 text-sm text-[var(--text-muted)]">
            {graphQuery.data!.data.edges.map((e) => {
              const source = graphQuery.data!.data.nodes.find((n) => n.id === e.source)?.label;
              const target = graphQuery.data!.data.nodes.find((n) => n.id === e.target)?.label;
              return (
                <li key={`${e.source}-${e.target}`}>
                  {source} → {target}
                </li>
              );
            })}
          </ul>
        ) : null}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Create note">
        <div className="space-y-3">
          <div>
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['React', 'JavaScript', 'Node.js', 'Databases', 'DevOps', 'DSA', 'AI', 'System Design', 'College Subjects', 'Personal', 'Other'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Tags (comma separated)</Label>
            <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <div>
            <Label>Markdown content</Label>
            <Textarea rows={8} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
          <Button loading={create.isPending} onClick={() => create.mutate()} disabled={!form.title.trim()}>
            Save note
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function NoteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { push } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'Personal', tags: '' });

  const query = useQuery({
    queryKey: ['note', id],
    queryFn: async () => api<{ note: Note }>(`/api/notes/${id}`),
  });

  useEffect(() => {
    if (query.data?.data.note) {
      const n = query.data.data.note;
      setForm({ title: n.title, content: n.content, category: n.category, tags: n.tags.join(', ') });
    }
  }, [query.data]);

  const save = useMutation({
    mutationFn: async () =>
      api(`/api/notes/${id}`, {
        method: 'PATCH',
        json: { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['note', id] });
      setEditing(false);
      push({ title: 'Note updated' });
    },
  });

  const remove = useMutation({
    mutationFn: async () => api(`/api/notes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      navigate('/app/notes');
      push({ title: 'Note deleted' });
    },
  });

  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;

  const note = query.data!.data.note;

  return (
    <div>
      <PageHeader
        title={note.title}
        description={`${note.category} · updated ${new Date(note.updatedAt).toLocaleString()}`}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing((v) => !v)}>
              {editing ? 'Preview' : 'Edit'}
            </Button>
            <Button variant="danger" onClick={() => remove.mutate()}>
              Delete
            </Button>
          </div>
        }
      />
      <Card>
        {editing ? (
          <div className="space-y-3">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Textarea rows={16} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            <Button loading={save.isPending} onClick={() => save.mutate()}>
              Save version
            </Button>
          </div>
        ) : (
          <div className="prose-devdesk max-w-none space-y-3 text-[var(--text)]">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{note.content || '_Empty note_'}</ReactMarkdown>
          </div>
        )}
      </Card>
    </div>
  );
}
