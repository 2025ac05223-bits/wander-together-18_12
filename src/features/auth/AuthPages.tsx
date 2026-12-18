import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Field, Input } from '@/components/ui';
import { Logo } from '@/components/AppLayout';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { loginSchema, signupSchema, type LoginInput, type SignupInput } from '@/lib/schemas';
import type { AuthResponse } from '@/types';

const DEMO_ACCOUNTS = [
  { email: 'priya@example.com', label: 'Priya – group organiser' },
  { email: 'arjun@example.com', label: 'Arjun – solo explorer' },
  { email: 'sara@example.com', label: 'Sara – memory keeper' },
  { email: 'guest@example.com', label: 'Guest – brand-new traveller' },
];

function useAfterAuth() {
  const setSession = useAuth((s) => s.setSession);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  return (res: AuthResponse) => {
    setSession(res.token, res.user);
    navigate(from, { replace: true });
  };
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-8">
      <div className="mb-6 flex justify-center">
        <Logo />
      </div>
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </Card>
    </div>
  );
}

export function LoginPage() {
  const onSuccess = useAfterAuth();
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  const login = useMutation({ mutationFn: (body: LoginInput) => api<AuthResponse>('/auth/login', { method: 'POST', body }), onSuccess });
  const { errors } = form.formState;

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          New here?{' '}
          <Link to="/signup" className="font-medium text-ocean-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-4" noValidate onSubmit={form.handleSubmit((v) => login.mutate(v))}>
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
        </Field>
        <Field id="password" label="Password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register('password')} />
        </Field>
        {login.isError && (
          <p role="alert" className="text-sm text-red-600">
            {errorMessage(login.error)}
          </p>
        )}
        <Button type="submit" className="w-full" loading={login.isPending}>
          Log in
        </Button>
      </form>

      <div className="mt-6 rounded-xl bg-raised p-4">
        <p className="text-sm font-medium">Try a demo account</p>
        <p className="mb-3 text-xs text-muted">Password for all demo accounts: <code>password</code></p>
        <div className="flex flex-col gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <Button
              key={a.email}
              variant="secondary"
              size="sm"
              disabled={login.isPending}
              onClick={() => login.mutate({ email: a.email, password: 'password' })}
            >
              {a.label}
            </Button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}

export function SignupPage() {
  const onSuccess = useAfterAuth();
  const form = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { displayName: '', username: '', email: '', password: '' },
  });
  const signup = useMutation({ mutationFn: (body: SignupInput) => api<AuthResponse>('/auth/signup', { method: 'POST', body }), onSuccess });
  const { errors } = form.formState;

  return (
    <AuthShell
      title="Join Wander Together"
      subtitle={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ocean-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form className="space-y-4" noValidate onSubmit={form.handleSubmit((v) => signup.mutate(v))}>
        <Field id="displayName" label="Your name" error={errors.displayName?.message}>
          <Input id="displayName" autoComplete="name" aria-invalid={!!errors.displayName} {...form.register('displayName')} />
        </Field>
        <Field id="username" label="Username" error={errors.username?.message} hint="Used for your public profile URL">
          <Input id="username" autoComplete="username" aria-invalid={!!errors.username} {...form.register('username')} />
        </Field>
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
        </Field>
        <Field id="password" label="Password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register('password')} />
        </Field>
        {signup.isError && (
          <p role="alert" className="text-sm text-red-600">
            {errorMessage(signup.error)}
          </p>
        )}
        <Button type="submit" className="w-full" loading={signup.isPending}>
          Create account
        </Button>
        <p className="text-xs text-muted">You must be 18 or older to use Wander Together.</p>
      </form>
    </AuthShell>
  );
}
