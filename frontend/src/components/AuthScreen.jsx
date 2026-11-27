import { ArrowRight, LoaderCircle, Mic } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthScreen() {
  const { authError, login, signup, refreshSession } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    shopName: '',
    phone: '',
    email: '',
    password: '',
  });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const isSignup = mode === 'signup';

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login({ email: form.email, password: form.password });
      }
    } catch (error) {
      setFormError(error.message || 'Please try again');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F7F2] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl min-h-[620px] bg-white border border-[#E6E4DC] rounded-3xl shadow-xl overflow-hidden grid lg:grid-cols-[1fr_0.9fr]">
        <section className="hidden lg:flex flex-col justify-between bg-[#172B4D] text-white p-12">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
              <img
                src="/assets/vanikhata-logo_6d23ae24.svg"
                alt=""
                className="w-9 h-9 object-contain"
              />
            </span>
            <span className="text-2xl font-extrabold tracking-tight">VaniKhata</span>
          </div>
          <div>
            <div className="w-16 h-16 rounded-2xl bg-[#16A34A] flex items-center justify-center mb-7">
              <Mic size={30} />
            </div>
            <h1 className="text-4xl font-extrabold leading-tight">
              Your shop.
              <br />
              Your voice.
              <br />
              Your hisaab.
            </h1>
            <p className="text-white/70 mt-5 max-w-sm leading-relaxed">
              Keep udhaar, customers, and stock moving while you serve the next
              customer.
            </p>
          </div>
          <p className="text-xs text-white/50">
            A simpler way to manage your daily shop ledger.
          </p>
        </section>

        <section className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <span className="w-9 h-9 rounded-xl bg-[#172B4D] text-white flex items-center justify-center">
              <img
                src="/assets/vanikhata-logo_6d23ae24.svg"
                alt=""
                className="w-7 h-7 object-contain"
              />
            </span>
            <span className="font-extrabold text-lg text-[#172B4D]">VaniKhata</span>
          </div>

          <div className="mb-7">
            <p className="text-xs uppercase tracking-[0.16em] font-bold text-[#16A34A]">
              {isSignup ? 'Get started' : 'Welcome back'}
            </p>
            <h2 className="text-3xl font-extrabold text-[#172B4D] mt-2">
              {isSignup ? 'Create your shop account' : 'Sign in to your shop'}
            </h2>
            <p className="text-sm text-[#64748B] mt-2">
              {isSignup
                ? 'Set up your owner account and shop profile.'
                : 'Use your owner email and password to continue.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <Field
                  label="Your name"
                  autoComplete="name"
                  value={form.name}
                  onChange={updateField('name')}
                  required
                />
                <Field
                  label="Shop name"
                  autoComplete="organization"
                  value={form.shopName}
                  onChange={updateField('shopName')}
                  required
                />
                <Field
                  label="Mobile number"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={updateField('phone')}
                  required
                />
              </>
            )}

            <Field
              label="Email address"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={updateField('email')}
              required
            />
            <Field
              label="Password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={updateField('password')}
              minLength={8}
              maxLength={72}
              required
            />
            {isSignup && (
              <p className="text-[11px] text-[#64748B] -mt-2">
                Use at least 8 characters. Passwords are securely hashed.
              </p>
            )}

            {(formError || authError) && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              >
                {formError || authError}
                {(authError.toLowerCase().includes('connect') ||
                  authError.toLowerCase().includes('network') ||
                  authError.toLowerCase().includes('fetch')) && (
                  <button
                    type="button"
                    onClick={refreshSession}
                    className="ml-2 font-semibold underline"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-12 rounded-xl bg-[#172B4D] text-white text-sm font-bold hover:bg-[#1E3A66] disabled:opacity-60 flex items-center justify-center gap-2 transition-colors"
            >
              {busy ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <>
                  {isSignup ? 'Create account' : 'Sign in'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="text-sm text-center text-[#64748B] mt-6">
            {isSignup ? 'Already have an account?' : 'New to VaniKhata?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(isSignup ? 'login' : 'signup');
                setFormError('');
              }}
              className="font-bold text-[#16A34A] hover:underline"
            >
              {isSignup ? 'Sign in' : 'Create a shop account'}
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}

function Field({ label, type = 'text', ...props }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-[#475569] mb-1.5">
        {label}
      </span>
      <input
        type={type}
        className="w-full rounded-xl border border-[#DFDDD4] px-3.5 py-3 text-sm text-[#172B4D] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20 focus:border-[#172B4D]"
        {...props}
      />
    </label>
  );
}
