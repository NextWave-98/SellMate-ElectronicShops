import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MessagingPanel, { messagingRequest } from '../../components/common/MessagingPanel';
import { useAuthRedux } from '../../hooks/useAuthRedux';
import { getAccessToken } from '../../utils/tokenStorage';
import WhatsAppInbox from '../WhatsApp/WhatsAppInbox';
import CustomerQueue from './CustomerQueue';

export const messagingBase = import.meta.env.VITE_BASE_URL || 'http://localhost:3000/api';

export default function OrganizationInbox({ kind }: { kind: 'staff' | 'customer' }) {
  const { user } = useAuthRedux();
  if (!user?.businessId) return <p className="p-6">Organization access required.</p>;
  return <Inbox key={`${kind}:${user.businessId}:${user.id}`} kind={kind} businessId={user.businessId} />;
}

function Inbox({ kind, businessId }: { kind: 'staff' | 'customer'; businessId: string }) {
  const { user, hasPermission } = useAuthRedux();
  const [params, setParams] = useSearchParams();
  const canConfigurePortal = user?.role?.name === 'ADMIN';
  const canManage = canConfigurePortal || hasPermission('communication.manage');
  const canViewPortal = canManage || hasPermission('communication.view');
  const canViewWhatsApp = canViewPortal || hasPermission('whatsapp.view') || hasPermission('whatsapp.manage');
  const portalTab = canViewPortal && (params.get('channel') === 'portal' || !canViewWhatsApp);
  const allTab = kind === 'customer' && canViewPortal && canViewWhatsApp && !['whatsapp', 'portal'].includes(params.get('channel') ?? '');
  const platformTab = params.get('channel') === 'platform';
  const channel = kind === 'staff' ? (platformTab ? 'platform' : 'staff') : 'customer';
  const request = useMemo(() => messagingRequest(`${messagingBase}/organizations/${businessId}/messaging/${channel}`, getAccessToken), [businessId, channel]);
  const [enabled, setEnabled] = useState<boolean>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (kind !== 'customer' || !portalTab) return;
    const controller = new AbortController();
    void request<{ enabled: boolean }>('/portal-settings', { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setEnabled(data.enabled); })
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [kind, portalTab, request]);

  async function togglePortal() {
    setSaving(true);
    setError('');
    try {
      const data = await request<{ enabled: boolean }>('/portal-settings', { method: 'PUT', body: JSON.stringify({ enabled: !enabled }) });
      setEnabled(data.enabled);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not save portal settings'); }
    finally { setSaving(false); }
  }

  const tab = (label: string, value: string, selected: boolean) => <button type="button" aria-pressed={selected}
    className={`rounded-md border px-3 py-2 text-sm ${selected ? 'border-blue-700 bg-blue-700 text-white' : 'border-border hover:bg-muted'}`}
    onClick={() => setParams({ channel: value })}>{label}</button>;

  return <div className="space-y-4 p-3 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold">{kind === 'staff' ? 'Staff Inbox' : 'Customer Inbox'}</h1>
      <nav aria-label="Inbox channels" className="flex gap-2">
        {kind === 'staff' ? <>{tab('Staff chat', 'staff', !platformTab)}{tab('Platform messages', 'platform', platformTab)}</> : <>
          {canViewPortal && canViewWhatsApp && tab('All channels', 'all', allTab)}
          {canViewWhatsApp && tab('WhatsApp', 'whatsapp', !portalTab && !allTab)}
          {canViewPortal && tab('Portal chat', 'portal', portalTab)}
        </>}
      </nav>
    </div>
    {kind === 'staff' && <MessagingPanel key={channel} request={request} mode={platformTab ? 'recipient' : 'staff'} />}
    {allTab && <CustomerQueue businessId={businessId} userId={user?.id} request={request} open={(target, id) => setParams({ channel: target, thread: id })} />}
    {kind === 'customer' && !portalTab && !allTab && canViewWhatsApp && <WhatsAppInbox initialPhone={params.get('thread') ?? undefined} />}
    {kind === 'customer' && !canViewWhatsApp && !canViewPortal && <p>Customer Inbox access required.</p>}
    {kind === 'customer' && portalTab && <>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {canConfigurePortal && <button type="button" disabled={enabled === undefined || saving} className="rounded-md border border-border px-3 py-2 disabled:opacity-50" onClick={() => void togglePortal()}>{enabled ? 'Disable portal chat' : 'Enable portal chat'}</button>}
        {enabled && <a className="underline" href={`/customer-chat/${businessId}`} target="_blank" rel="noreferrer">Open customer sign-in</a>}
        {error && <p role="alert">{error}</p>}
      </div>
      <MessagingPanel key={params.get('thread') ?? 'portal'} request={request} mode="customer" canReply={canManage} userId={user?.id} initialThread={params.get('thread') ?? undefined} />
    </>}
  </div>;
}
