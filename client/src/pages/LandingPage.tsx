import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Brain, ChartLine, Code2, FolderKanban, Github, Sparkles, BookMarked, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';

const features = [
  { icon: LayoutDashboard, title: 'Developer Dashboard', text: 'Streaks, goals, and progress in one glance.' },
  { icon: Sparkles, title: 'AI Assistant', text: 'Context-aware help for code, learning, and career.' },
  { icon: BookMarked, title: 'Knowledge Base', text: 'Markdown notes, versions, and a knowledge graph.' },
  { icon: Brain, title: 'DSA Tracker', text: 'Problems, topic mastery, and spaced repetition.' },
  { icon: FolderKanban, title: 'Project Management', text: 'Kanban, milestones, and project analytics.' },
  { icon: Github, title: 'GitHub Intelligence', text: 'Repos, languages, and contribution insights.' },
  { icon: ChartLine, title: 'Developer Analytics', text: 'Weekly reports grounded in your real activity.' },
  { icon: Code2, title: 'Code Snippets', text: 'Syntax-highlighted library with version history.' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--hero-glow)' }}>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1220] font-display text-lg font-bold text-[#5EEAD4]">D</div>
          <span className="font-display text-2xl font-800 tracking-tight">DevDesk</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login" className="focus-ring rounded-lg px-3 py-2 text-sm text-[var(--text-muted)]">
            Log in
          </Link>
          <Link to="/register">
            <Button>Get Started</Button>
          </Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_0.9fr] md:items-center md:pt-16">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-sm font-600 uppercase tracking-[0.2em] text-[var(--accent)]"
          >
            DevDesk
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-3 font-display text-4xl font-800 leading-[1.05] tracking-tight md:text-6xl"
          >
            Your entire developer life. One workspace.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-5 max-w-xl text-lg text-[var(--text-muted)]"
          >
            Learn, build, debug, track, and grow — all from one developer workspace.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link to="/register">
              <Button className="px-5 py-2.5">
                Get Started <ArrowRight size={16} />
              </Button>
            </Link>
            <a href="#preview">
              <Button variant="secondary" className="px-5 py-2.5">
                Explore DevDesk
              </Button>
            </a>
          </motion.div>
        </div>

        <motion.div
          id="preview"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="surface relative overflow-hidden rounded-3xl p-4 md:p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-[var(--text-muted)]">Good morning, Folks</p>
              <p className="font-display text-xl">18 day streak · 4h 32m coding</p>
            </div>
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-1 text-xs text-[var(--accent)]">Live preview</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['DSA', '72%'],
              ['Projects', '4'],
              ['GitHub', '124'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="text-xs text-[var(--text-muted)]">{label}</p>
                <p className="mt-2 font-display text-2xl">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="mb-2 text-sm font-medium">Today’s Goals</p>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li>✓ Complete React module</li>
              <li>□ Solve 3 DSA problems</li>
              <li>□ Finish backend API</li>
            </ul>
          </div>
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-700">Built for serious developer workflows</h2>
        <p className="mt-2 max-w-2xl text-[var(--text-muted)]">One modular workspace for learning, shipping, and reflecting.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 p-4"
            >
              <f.icon className="text-[var(--accent)]" size={20} />
              <h3 className="mt-3 font-medium">{f.title}</h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-700">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {[
            'Create your developer workspace',
            'Connect your tools',
            'Track your development journey',
            'Learn from your data',
            'Improve continuously',
          ].map((step, i) => (
            <li key={step} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <span className="font-mono text-sm text-[var(--accent)]">0{i + 1}</span>
              <p className="mt-2 text-sm">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Sample / demo statistics</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ['12k+', 'problems tracked in demos'],
              ['4.8h', 'avg weekly coding in sample cohort'],
              ['63%', 'roadmap completion in seed scenarios'],
            ].map(([stat, label]) => (
              <div key={label}>
                <p className="font-display text-4xl">{stat}</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h2 className="font-display text-4xl font-800 tracking-tight md:text-5xl">Build better. Learn faster. Ship more.</h2>
        <p className="mx-auto mt-4 max-w-xl text-[var(--text-muted)]">Start your DevDesk workspace in minutes.</p>
        <Link to="/register" className="mt-8 inline-block">
          <Button className="px-6 py-3">Get Started</Button>
        </Link>
      </section>
    </div>
  );
}
