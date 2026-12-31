import { useEffect, useState } from 'react';
import type { MessagingRequest } from '../../components/common/MessagingPanel';
import { whatsappInboxService } from '../../services/whatsappService';

type Channel = 'whatsapp' | 'portal';
type Row = { channel: Channel; id: string; title: string; preview?: string; unread: number; updatedAt: string; state?: 'open' | 'resolved'; assignedTo?: string | null };

export default function CustomerQueue({ businessId, request, open, userId }: {
  businessId: string;
  request: MessagingRequest;
  open: (channel: Channel, id: string) => void;
  userId?: string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState('all');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      const [portal, whatsapp] = await Promise.allSettled([
        request<Omit<Row, 'channel'>[]>('/threads', { signal: controller.signal }),
        whatsappInboxService.getConversations(businessId),
      ]);
      if (controller.signal.aborted) return;
      setRows([
        ...(portal.status === 'fulfilled' ? portal.value.map((thread): Row => ({ ...thread, channel: 'portal' })) : []),
        ...(whatsapp.status === 'fulfilled' ? whatsapp.value.map((thread): Row => ({
          channel: 'whatsapp', id: thread.phone, title: thread.phone, preview: thread.lastMessage,
          unread: thread.unreadCount, updatedAt: thread.lastMessageTime, state: thread.state, assignedTo: thread.assignedTo,
        })) : []),
      ].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)));
      setError(portal.status === 'rejected' || whatsapp.status === 'rejected' ? 'Some conversations could not be loaded.' : '');
      setReady(true);
    }
    void refresh();
    const unsubscribe = request.onChange?.(() => void refresh());
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 7000);
    return () => { controller.abort(); unsubscribe?.(); window.clearInterval(timer); };
  }, [businessId, request]);

  const visible = rows.filter((row) => {
    if (filter === 'unread') return row.unread > 0;
    if (filter === 'mine') return row.assignedTo === userId;
    return filter === 'all' || filter === (row.state ?? 'open');
  });
  return <div className="overflow-hidden rounded-xl border border-border bg-card">
    <div className="border-b border-border p-3">
      <select aria-label="Filter customer conversations" value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded border border-border bg-background p-2 text-sm">
        <option value="all">All conversations</option><option value="unread">Unread</option>
        <option value="open">Open</option><option value="resolved">Resolved</option>{userId && <option value="mine">Assigned to me</option>}
      </select>
    </div>
    {error && <p role="alert" className="p-3 text-sm text-red-700">{error}</p>}
    {!visible.length && <p className="p-4 text-sm text-muted-foreground">{ready ? 'No conversations' : 'Loading conversations…'}</p>}
    {visible.map(({ channel, id, title, preview, unread, state }) => <button key={`${channel}:${id}`} type="button" onClick={() => open(channel, id)} className="flex w-full items-center gap-4 border-b border-border p-3 text-left last:border-0 hover:bg-muted">
      <span className="w-20 shrink-0 rounded bg-muted px-2 py-1 text-center text-xs">{channel === 'portal' ? 'Portal chat' : 'WhatsApp'}</span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-sm text-muted-foreground">{preview}</span></span>
      {state === 'resolved' && <span className="text-xs text-muted-foreground">Resolved</span>}
      {unread > 0 && <span className="rounded-full bg-blue-700 px-2 text-xs text-white">{unread}</span>}
    </button>)}
  </div>;
}
