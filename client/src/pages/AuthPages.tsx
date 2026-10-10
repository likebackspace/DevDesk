import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/stores/auth';
import { Button, Card, Input, Label } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/Toast';
import { ApiClientError, api } from '@/services/api';
import { useState } from 'react';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  name: z.string().min(2),
  username: z.string().min(3).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().email(),
  password: z
    .string()
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, 'Use upper, lower, number, and special char'),
});

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your developer workspace.">
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const user = await login(values.email, values.password);
            push({ title: 'Logged in', tone: 'success' });
            navigate(user.onboardingCompleted ? '/app' : '/onboarding');
          } catch (error) {
            push({
              title: 'Login failed',
              description: error instanceof ApiClientError ? error.message : 'Try again',
              tone: 'error',
            });
          }
        })}
      >
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...form.register('email')} />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" {...form.register('password')} />
        </div>
        <Button className="w-full" loading={form.formState.isSubmitting}>
          Log in
        </Button>
        <p className="text-center text-sm text-[var(--text-muted)]">
          <Link to="/forgot-password" className="underline">
            Forgot password?
          </Link>
        </p>
        <p className="text-center text-sm text-[var(--text-muted)]">
          New here? <Link to="/register" className="text-[var(--accent)]">Create an account</Link>
        </p>
        <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--text-muted)]">
          Demo: demo@devdesk.app / Demo@12345
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const form = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  return (
    <AuthShell title="Create your workspace" subtitle="Start building your developer operating system.">
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await register(values);
            push({ title: 'Account created', tone: 'success' });
            navigate('/onboarding');
          } catch (error) {
            push({
              title: 'Registration failed',
              description: error instanceof ApiClientError ? error.message : 'Try again',
              tone: 'error',
            });
          }
        })}
      >
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...form.register('name')} />
        </div>
        <div>
          <Label htmlFor="username">Username</Label>
          <Input id="username" {...form.register('username')} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...form.register('email')} />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" {...form.register('password')} />
          {form.formState.errors.password ? (
            <p className="mt-1 text-xs text-[var(--color-danger)]">{form.formState.errors.password.message}</p>
          ) : null}
        </div>
        <Button className="w-full" loading={form.formState.isSubmitting}>
          Get Started
        </Button>
        <p className="text-center text-sm text-[var(--text-muted)]">
          Already have an account? <Link to="/login" className="text-[var(--accent)]">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { push } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <AuthShell title="Reset password" subtitle="We’ll email a reset link if the account exists.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          try {
            await api('/api/auth/forgot-password', { method: 'POST', json: { email } });
            push({ title: 'Check your email', description: 'If that account exists, a reset link was sent.' });
          } catch (error) {
            push({ title: 'Request failed', description: error instanceof Error ? error.message : 'Try again', tone: 'error' });
          } finally {
            setLoading(false);
          }
        }}
      >
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <Button className="w-full" loading={loading}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { push } = useToast();
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <AuthShell title="Choose a new password" subtitle="Use a strong password with mixed characters.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          try {
            await api('/api/auth/reset-password', {
              method: 'POST',
              json: { token: params.get('token'), password },
            });
            push({ title: 'Password updated' });
            navigate('/login');
          } catch (error) {
            push({ title: 'Reset failed', description: error instanceof Error ? error.message : 'Try again', tone: 'error' });
          } finally {
            setLoading(false);
          }
        }}
      >
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button className="w-full" loading={loading}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10" style={{ background: 'var(--hero-glow)' }}>
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1220] font-display text-lg font-bold text-[#5EEAD4]">D</div>
          <span className="font-display text-2xl font-800">DevDesk</span>
        </Link>
        <Card>
          <h1 className="font-display text-2xl">{title}</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </Card>
      </div>
    </div>
  );
}
