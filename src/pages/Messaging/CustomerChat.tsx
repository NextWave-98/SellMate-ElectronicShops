import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import MessagingPanel, { messagingRequest } from '../../components/common/MessagingPanel';

const base = `${import.meta.env.VITE_BASE_URL || 'http://localhost:3000/api'}/customer-portal`;
const loginRequest = messagingRequest(base, () => null);

export default function CustomerChat() {
  const { businessId } = useParams();
  return <Portal key={businessId} businessId={businessId ?? ''} />;
}

function Portal({ businessId }: { businessId: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useMemo(() => messagingRequest(`${base}/messaging`, () => token), [token]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const contact = identifier.trim();
    try {
      const data = await loginRequest<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ businessId, password, ...(contact.includes('@') ? { email: contact } : { phone: contact }) }),
      });
      setToken(data.token);
      setPassword('');
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not sign in'); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto min-h-dvh max-w-3xl space-y-5 bg-background p-5 text-foreground sm:p-8">
    <header className="flex items-center justify-between gap-4">
      <h1 className="text-2xl font-semibold">Customer support</h1>
      {token && <button type="button" className="text-sm underline" onClick={() => setToken(null)}>Sign out</button>}
    </header>
    {token ? <MessagingPanel request={request} mode="portal" /> : <form onSubmit={submit} className="max-w-sm space-y-4 rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg font-medium">Sign in</h2>
      <label className="block text-sm">Email or phone<input required autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2" /></label>
      <label className="block text-sm">Password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2" /></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Sign in</button>
    </form>}
  </main>;
}
