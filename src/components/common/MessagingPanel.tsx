import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, MessageCircle, Plus, Send } from 'lucide-react';

export interface MessagingRequest {
  <T>(path: string, options?: RequestInit): Promise<T>;
  onChange?: (refresh: () => void) => () => void;
}

export function messagingRequest(base: string, token: () => string | null): MessagingRequest {
  const request: MessagingRequest = async (path, options) => {
    const accessToken = token();
    const response = await fetch(`${base}${path}`, {
      ...options,
      headers: {
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        ...(options?.body && { 'Content-Type': 'application/json' }),
      },
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || 'Messaging request failed');
    return payload.data;
  };
  request.onChange = (refresh) => {
    const controller = new AbortController();
    let reconnect: number | undefined;
    const connect = async () => {
      const accessToken = token();
      if (controller.signal.aborted || !accessToken) return;
      try {
        const response = await fetch(`${base}/events`, {
          headers: { Authorization: `Bearer ${accessToken}`, Accept: 'text/event-stream' }, signal: controller.signal,
        });
        if (!response.ok || !response.body || !response.headers.get('Content-Type')?.includes('text/event-stream')) return;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!controller.signal.aborted) {
          const chunk = await reader.read();
          if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';
          if (events.some((event) => event === 'data: changed')) refresh();
        }
      } catch {
        // History and unread polling cover temporary stream failures.
      }
      if (!controller.signal.aborted) reconnect = window.setTimeout(() => void connect(), 3000);
    };
    void connect();
    return () => { controller.abort(); window.clearTimeout(reconnect); };
  };
  return request;
}

interface Thread {
  id: string;
  title: string;
  organization?: string;
  preview?: string;
  unread: number;
  state: 'open' | 'resolved';
  assignedTo: string | null;
}

interface Person { id: string; name: string; organization: string }
interface Message { id: string; body: string; mine: boolean; createdAt: string }

interface Props {
  request: MessagingRequest;
  mode: 'staff' | 'platform' | 'recipient' | 'customer' | 'portal';
  canReply?: boolean;
  userId?: string;
  initialThread?: string;
}

const button = 'rounded-md border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50';
const field = 'min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm';

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Messaging request failed';
}

export default function MessagingPanel({ request, mode, canReply = true, userId, initialThread }: Props) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [olderThreads, setOlderThreads] = useState<Thread[]>([]);
  const [selected, setSelected] = useState(initialThread);
  const [freshMessages, setFreshMessages] = useState<Message[]>([]);
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [picker, setPicker] = useState<'recipient' | 'assignee'>();
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [filter, setFilter] = useState('all');
  const [threadPageDone, setThreadPageDone] = useState(false);
  const [messagePageDone, setMessagePageDone] = useState(false);
  const refreshHistory = useRef<() => void>(() => {});
  const retry = useRef<{ id: string; thread: string; body: string } | null>(null);
  const lastRead = useRef('');
  const bottom = useRef<HTMLDivElement>(null);
  const current = useRef(initialThread);
  const active = threads.find(({ id }) => id === selected) ?? olderThreads.find(({ id }) => id === selected);
  const messages = [...new Map([...olderMessages, ...freshMessages].map((message) => [message.id, message])).values()]
    .sort((a, b) => a.id.length - b.id.length || a.id.localeCompare(b.id));
  const lastId = messages[messages.length - 1]?.id;

  const refreshThreads = useCallback(async (signal?: AbortSignal) => {
    const data = await request<Thread[]>('/threads', { signal });
    if (!signal?.aborted) {
      setThreads(data);
      setReady(true);
    }
  }, [request]);

  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => void refreshThreads(controller.signal).catch((failure) => {
      if (!controller.signal.aborted) {
        setThreads([]);
        setOlderThreads([]);
        setError(errorText(failure));
      }
    });
    refresh();
    const unsubscribe = request.onChange?.(() => { refresh(); refreshHistory.current(); });
    const timer = window.setInterval(() => { if (!document.hidden) refresh(); }, 7000);
    return () => { controller.abort(); unsubscribe?.(); window.clearInterval(timer); };
  }, [refreshThreads, request]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const data = await request<Message[]>(`/threads/${selected}/messages`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setFreshMessages(data);
        const latest = data[data.length - 1];
        if (!latest || lastRead.current === latest.id || document.hidden) return;
        await request(`/threads/${selected}/read`, {
          method: 'PATCH', body: JSON.stringify({ messageId: latest.id }), signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          lastRead.current = latest.id;
          setThreads((previous) => previous.map((thread) => thread.id === selected ? { ...thread, unread: 0 } : thread));
        }
      } catch (failure) {
        if (!controller.signal.aborted) {
          setFreshMessages([]);
          setOlderMessages([]);
          setError(errorText(failure));
        }
      }
    };
    refreshHistory.current = () => void refresh();
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 5000);
    return () => { controller.abort(); refreshHistory.current = () => {}; window.clearInterval(timer); };
  }, [request, selected]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [lastId]);

  useEffect(() => {
    if (!picker) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const endpoint = picker === 'recipient' ? 'recipients' : 'assignees';
        const data = await request<Person[]>(`/${endpoint}?search=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!controller.signal.aborted) setPeople(data);
      } catch (failure) {
        if (!controller.signal.aborted) setError(errorText(failure));
      }
    }, 200);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [picker, query, request]);

  function selectThread(id?: string) {
    if (current.current === id) return;
    current.current = id;
    setSelected(id);
    setFreshMessages([]);
    setOlderMessages([]);
    setMessagePageDone(false);
    setDraft('');
    setError('');
    setPicker(undefined);
    lastRead.current = '';
  }

  useEffect(() => {
    if (mode === 'portal' && threads.length && !current.current) selectThread(threads[0].id);
  }, [mode, threads]);

  async function run(action: () => Promise<void>) {
    setError('');
    setBusy(true);
    try { await action(); }
    catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }

  function start(recipientId?: string) {
    void run(async () => {
      const thread = await request<{ id: string }>('/threads', { method: 'POST', body: JSON.stringify({ recipientId }) });
      selectThread(thread.id);
      await refreshThreads();
    });
  }

  function updateQueue(change: { state: string } | { assignedTo: string | null }) {
    if (!selected) return;
    void run(async () => {
      await request(`/threads/${selected}/queue`, { method: 'PATCH', body: JSON.stringify(change) });
      setPicker(undefined);
      await refreshThreads();
    });
  }

  function send(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!selected || !body || busy) return;
    const pending = retry.current?.body === body && retry.current.thread === selected
      ? retry.current : { id: crypto.randomUUID(), thread: selected, body };
    retry.current = pending;
    void run(async () => {
      const message = await request<Message>(`/threads/${selected}/messages`, {
        method: 'POST', body: JSON.stringify({ body, clientId: pending.id }),
      });
      retry.current = null;
      if (current.current === selected) {
        setDraft('');
        setFreshMessages((previous) => [...previous, message]);
      }
      await refreshThreads();
    });
  }

  function showPicker(kind: 'recipient' | 'assignee') {
    setQuery('');
    setPeople([]);
    setPicker(kind);
  }

  const allThreads = [...new Map([...olderThreads, ...threads].map((thread) => [thread.id, thread])).values()]
    .sort((a, b) => {
      const firstPageOrder = threads.findIndex(({ id }) => id === a.id);
      const secondPageOrder = threads.findIndex(({ id }) => id === b.id);
      return (firstPageOrder < 0 ? threads.length : firstPageOrder) - (secondPageOrder < 0 ? threads.length : secondPageOrder);
    });
  const filtered = allThreads.filter((thread) => filter === 'all' || (filter === 'unread' ? thread.unread > 0 : thread.state === filter));

  return <div className="flex flex-col gap-3 text-foreground">
    {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {picker && <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center gap-2">
        <input aria-label="Find a recipient" autoFocus value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} placeholder={mode === 'platform' ? 'Search by name or organization' : 'Search by name'} className={`${field} flex-1`} />
        <button type="button" className={button} onClick={() => setPicker(undefined)}>Cancel</button>
      </div>
      <div className="mt-2 max-h-48 overflow-auto">
        {people.length === 0 && <p className="p-2 text-sm text-muted-foreground">No matching recipients.</p>}
        {people.map((person) => <button key={person.id} type="button" disabled={busy} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted" onClick={() => picker === 'recipient' ? start(person.id) : updateQueue({ assignedTo: person.id })}>
          {person.name}{mode === 'platform' && <span className="ml-2 text-muted-foreground">{person.organization}</span>}
        </button>)}
      </div>
    </div>}
    <div className="grid min-h-[25rem] overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[minmax(13rem,17rem)_1fr]" style={mode === 'portal' ? { gridTemplateColumns: '1fr' } : undefined}>
      {mode !== 'portal' && <aside className={`${selected ? 'hidden md:block' : ''} border-border md:border-r`}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          {(mode === 'staff' || mode === 'platform') && <button type="button" className={`${button} inline-flex items-center gap-1.5`} onClick={() => showPicker('recipient')}><Plus size={16} /> New conversation</button>}
          <select aria-label="Filter conversations" value={filter} onChange={(event) => setFilter(event.target.value)} className={field}>
            <option value="all">All conversations</option><option value="unread">Unread</option>
            {mode === 'customer' && <><option value="open">Open</option><option value="resolved">Resolved</option></>}
          </select>
        </div>
        <div className="max-h-[32rem] overflow-y-auto">
          {filtered.map((thread) => <button key={thread.id} type="button" aria-pressed={selected === thread.id} onClick={() => selectThread(thread.id)} className={`block w-full border-b border-border px-3 py-3 text-left hover:bg-muted ${selected === thread.id ? 'bg-muted' : ''}`}>
            <span className="flex items-center justify-between gap-2 text-sm font-semibold">{thread.title}{thread.unread > 0 && <span className="rounded-full bg-blue-700 px-2 text-xs text-white">{thread.unread}</span>}</span>
            {thread.organization && <span className="block text-xs text-muted-foreground">{thread.organization}</span>}
            {thread.preview && <span className="block truncate text-sm text-muted-foreground">{thread.preview}</span>}
          </button>)}
          {filtered.length === 0 && <p className="p-3 text-sm text-muted-foreground">{ready ? 'No conversations' : 'Loading conversations…'}</p>}
          {!threadPageDone && (threads.length >= 50 || olderThreads.length > 0) && <button type="button" disabled={busy} className="m-2 text-sm underline" onClick={() => void run(async () => {
            const last = allThreads[allThreads.length - 1];
            if (!last) return;
            const next = await request<Thread[]>(`/threads?before=${last.id}`);
            setOlderThreads((previous) => [...previous, ...next]);
            setThreadPageDone(next.length < 50);
          })}>Load more conversations</button>}
        </div>
      </aside>}
      {selected ? <section className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          {mode !== 'portal' && <button type="button" aria-label="Back to conversations" className="md:hidden" onClick={() => selectThread()}><ArrowLeft size={18} /></button>}
          <h2 className="mr-auto font-semibold">{active?.title ?? 'Conversation'}</h2>
          {mode === 'customer' && canReply && active && <>
            {userId && active.assignedTo !== userId && <button type="button" className={button} disabled={busy} onClick={() => updateQueue({ assignedTo: userId })}>Claim</button>}
            <button type="button" className={button} disabled={busy} onClick={() => showPicker('assignee')}>Assign</button>
            {active.assignedTo && <button type="button" className={button} disabled={busy} onClick={() => updateQueue({ assignedTo: null })}>Unassign</button>}
            <button type="button" className={button} disabled={busy} onClick={() => updateQueue({ state: active.state === 'open' ? 'resolved' : 'open' })}>{active.state === 'open' ? 'Resolve' : 'Reopen'}</button>
          </>}
        </div>
        <div aria-label="Messages" className="flex h-[29rem] flex-col gap-3 overflow-y-auto p-4">
          {!messagePageDone && (freshMessages.length === 50 || olderMessages.length > 0) && <button type="button" disabled={busy} className="self-center text-sm underline" onClick={() => void run(async () => {
            const next = await request<Message[]>(`/threads/${selected}/messages?before=${messages[0].id}`);
            if (current.current !== selected) return;
            setOlderMessages((previous) => [...next, ...previous]);
            setMessagePageDone(next.length < 50);
          })}>Load earlier messages</button>}
          {messages.map((message) => <div key={message.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${message.mine ? 'self-end bg-blue-700 text-white' : 'self-start bg-muted'}`}>
            <p className="whitespace-pre-wrap wrap-anywhere break-words">{message.body}</p>
            <time className="mt-1 block text-right text-xs opacity-75" dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
          </div>)}
          <div ref={bottom} />
        </div>
        {canReply && <form onSubmit={send} className="flex items-end gap-2 border-t border-border p-3">
          <textarea aria-label="Message" rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message" className={`${field} flex-1 resize-y`} />
          <button type="submit" disabled={busy || !draft.trim()} className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><Send size={16} /> Send</button>
        </form>}
      </section> : <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
        <MessageCircle size={28} aria-hidden="true" />
        {mode === 'portal' ? <button type="button" disabled={!ready || busy} className={button} onClick={() => start()}>Start a conversation</button> : <p>Select a conversation</p>}
      </div>}
    </div>
  </div>;
}
