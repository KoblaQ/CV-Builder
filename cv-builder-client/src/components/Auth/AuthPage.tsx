import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Sparkles, Layers, Target, FileCheck2 } from 'lucide-react';
import authService from '../../services/auth';
import { getErrorMessage } from '../../services/api';
import type { PublicUser } from '../../types';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>,
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

interface AuthPageProps {
  onAuthenticated: (user: PublicUser) => void;
}

const AuthPage = ({ onAuthenticated }: AuthPageProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response.credential) return;
          setError(null);
          setLoading(true);
          try {
            const res = await authService.loginWithGoogle(response.credential);
            onAuthenticated(res.user);
          } catch (err) {
            setError(getErrorMessage(err, 'Google Sign-In failed'));
          } finally {
            setLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 356,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
  }, [onAuthenticated]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await authService.register({
          firstName,
          lastName,
          email,
          password,
        });
        onAuthenticated(res.user);
      } else {
        const res = await authService.login({ email, password });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Authentication failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        background: 'linear-gradient(135deg, #eef2ff 0%, #f8fafc 50%, #ecfdf5 100%)',
      }}
    >
      {/* Left Hero Panel */}
      <div
        style={{
          padding: '48px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          maxWidth: '620px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 12px',
            borderRadius: '999px',
            background: '#ffffff',
            border: '1px solid var(--border)',
            width: 'fit-content',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: 'var(--accent)',
            marginBottom: '20px',
          }}
        >
          <Sparkles size={14} /> Smart Job-Tailored CV Builder
        </div>

        <h1
          style={{
            fontSize: '2.3rem',
            lineHeight: 1.15,
            margin: '0 0 16px 0',
            color: 'var(--text-primary)',
          }}
        >
          Tailor your CV to every job ad in seconds.
        </h1>

        <p
          style={{
            fontSize: '1rem',
            color: 'var(--text-secondary)',
            margin: '0 0 28px 0',
          }}
        >
          Paste any job description and let TailorCV automatically highlight matching skills, switch work experience versions, and prioritize your most relevant projects.
        </p>

        <div style={{ display: 'grid', gap: '14px' }}>
          <div className="card" style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <Target size={20} color="#4f46e5" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ fontSize: '0.9rem' }}>Job Ad Skill Scanner</strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Extracts required skills and selects only what matches the role, plus highlights skill gaps.
              </p>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <Layers size={20} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ fontSize: '0.9rem' }}>Multi-Version Work Experience</strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Keep Software Engineering and Product Management versions of the same job and switch automatically.
              </p>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <FileCheck2 size={20} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ fontSize: '0.9rem' }}>Project Prioritization & PDF Export</strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Ranks and filters projects by required tech stack (e.g. Python projects first) and exports a crisp A4 PDF.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 24px',
        }}
      >
        <div
          className="card"
          style={{
            width: '100%',
            maxWidth: '420px',
            padding: '32px',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
            <button
              type="button"
              className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
            >
              Create Account
            </button>
          </div>

          <h2 style={{ margin: '0 0 6px 0', fontSize: '1.35rem' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ margin: '0 0 20px 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {mode === 'login'
              ? 'Sign in to access your saved CVs and job tailor workspace.'
              : 'Get started with your own Master CV and unlimited tailored versions.'}
          </p>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontSize: '0.84rem',
                marginBottom: '16px',
                border: '1px solid #fecaca',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
            {mode === 'register' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="field-label" htmlFor="firstName">
                    First Name
                  </label>
                  <input
                    id="firstName"
                    className="input"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Alex"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="lastName">
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    className="input"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Rivera"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="field-label" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="password">
                Password {mode === 'register' && '(min 8 characters)'}
              </label>
              <input
                id="password"
                type="password"
                className="input"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ marginTop: '6px', padding: '10px 16px' }}
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            <span className="text-xs font-medium text-slate-400">or</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          {GOOGLE_CLIENT_ID ? (
            <div ref={googleBtnRef} className="flex justify-center" />
          ) : (
            <button
              type="button"
              className="btn btn-secondary w-full !py-2.5"
              onClick={() =>
                setError(
                  'To enable Gmail / Google Sign-In, add VITE_GOOGLE_CLIENT_ID (client .env) and GOOGLE_CLIENT_ID (server .env) from Google Cloud Console.',
                )
              }
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google (Gmail)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
