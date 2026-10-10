import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/stores/auth';
import { api } from '@/services/api';
import { Button, Card, Input, Label, Select } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/Toast';

const goals = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'AI/ML Engineer',
  'DevOps Engineer',
  'Competitive Programmer',
  'Open Source Developer',
];

const languageOptions = ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go', 'Rust'];
const techOptions = ['React', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'Docker', 'AWS'];

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    avatarUrl: '',
    college: '',
    degree: '',
    branch: '',
    semester: '',
    languages: [] as string[],
    skillLevel: 'intermediate',
    interests: [] as string[],
    careerGoal: 'Full Stack Developer',
    preferredTechnologies: [] as string[],
  });

  const toggle = (key: 'languages' | 'interests' | 'preferredTechnologies', value: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value],
    }));
  };

  const submit = async () => {
    setLoading(true);
    try {
      await api('/api/auth/onboarding', { method: 'POST', json: form });
      await refreshUser();
      push({ title: 'Workspace personalized' });
      navigate('/app');
    } catch (error) {
      push({ title: 'Onboarding failed', description: error instanceof Error ? error.message : 'Try again', tone: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10" style={{ background: 'var(--hero-glow)' }}>
      <Card className="w-full max-w-2xl">
        <p className="text-sm text-[var(--accent)]">Step {step + 1} of 3</p>
        <h1 className="mt-2 font-display text-3xl">Set up your developer profile</h1>
        <p className="mt-1 text-[var(--text-muted)]">We’ll use this to personalize your dashboard and roadmap.</p>

        <div className="mt-8 space-y-4">
          {step === 0 ? (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Name</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <Label>Username</Label>
                  <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Profile picture URL</Label>
                <Input value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} placeholder="https://..." />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>College</Label>
                  <Input value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} />
                </div>
                <div>
                  <Label>Degree</Label>
                  <Input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
                </div>
                <div>
                  <Label>Branch</Label>
                  <Input value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} />
                </div>
                <div>
                  <Label>Semester / year</Label>
                  <Input value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} />
                </div>
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <div>
                <Label>Skill level</Label>
                <Select value={form.skillLevel} onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </Select>
              </div>
              <div>
                <Label>Primary languages</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {languageOptions.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggle('languages', lang)}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${form.languages.includes(lang) ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Preferred technologies</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {techOptions.map((tech) => (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => toggle('preferredTechnologies', tech)}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${form.preferredTechnologies.includes(tech) ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}
                    >
                      {tech}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div>
                <Label>Career goal</Label>
                <Select value={form.careerGoal} onChange={(e) => setForm({ ...form, careerGoal: e.target.value })}>
                  {goals.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Interests</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Web Development', 'DSA', 'System Design', 'Open Source', 'AI', 'DevOps'].map((interest) => (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggle('interests', interest)}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${form.interests.includes(interest) ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>

        <div className="mt-8 flex justify-between">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep((s) => s + 1)}>Continue</Button>
          ) : (
            <Button loading={loading} onClick={submit}>
              Finish setup
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
