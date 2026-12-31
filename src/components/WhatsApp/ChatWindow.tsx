import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, isSameDay } from 'date-fns';
import { Send, User, Bot, ChevronDown, ArrowLeft } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import type { WhatsAppInboxMessage, WhatsAppOrgMode, ReplyTemplate } from '../../types/whatsapp-inbox';
import { whatsappInboxService } from '../../services/whatsappService';
import type { ApprovedWhatsAppTemplate, WhatsAppChannelState, WhatsAppReply } from '../../services/whatsappService';

interface Props {
  phone: string;
  businessId: string;
  userId?: string;
  canManage: boolean;
  messages: WhatsAppInboxMessage[];
  orgMode: WhatsAppOrgMode;
  onSendReply: (reply: WhatsAppReply, requestId: string) => Promise<boolean>;
  sending: boolean;
  replyTemplates?: ReplyTemplate[];
  loading?: boolean;
  onBack?: () => void;
}

const ChatWindow: React.FC<Props> = ({
  phone,
  businessId,
  userId,
  canManage,
  messages,
  orgMode,
  onSendReply,
  sending,
  replyTemplates = [],
  loading = false,
  onBack,
}) => {
  const [draft, setDraft] = useState('');
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const retry = useRef<{ body: string; id: string } | undefined>(undefined);
  const [channel, setChannel] = useState<WhatsAppChannelState>();
  const [templates, setTemplates] = useState<ApprovedWhatsAppTemplate[]>([]);
  const [templateIndex, setTemplateIndex] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assigneeQuery, setAssigneeQuery] = useState('');
  const [assignees, setAssignees] = useState<{ id: string; name: string }[]>([]);
  const canReply = canManage && (orgMode === 'MANUAL' || Boolean(channel?.assignedTo));
  const channelLoaded = Boolean(channel);
  const windowOpen = !!channel?.windowEndsAt && Date.parse(channel.windowEndsAt) > Date.now();
  const latestInbound = [...messages].reverse().find(({ direction }) => direction === 'incoming')?.id;

  useEffect(() => {
    let cancelled = false;
    const refresh = () => void whatsappInboxService.getState(businessId, phone).then((value) => {
      if (!cancelled) setChannel(value);
    }).catch((failure: Error) => {
      if (!cancelled) { setChannel(undefined); setError(failure.message); }
    });
    refresh();
    const timer = window.setInterval(refresh, 20_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [businessId, phone, latestInbound]);

  useEffect(() => {
    if (!channelLoaded || !canReply || windowOpen) return;
    let cancelled = false;
    void whatsappInboxService.getApprovedTemplates(businessId).then((value) => {
      if (!cancelled) setTemplates(value);
    }).catch((failure: Error) => { if (!cancelled) setError(failure.message); });
    return () => { cancelled = true; };
  }, [businessId, canReply, windowOpen, channelLoaded]);

  useEffect(() => {
    if (!assigning) return;
    let cancelled = false;
    const timer = window.setTimeout(() => void whatsappInboxService.getAssignees(businessId, assigneeQuery).then((value) => {
      if (!cancelled) setAssignees(value);
    }).catch((failure: Error) => { if (!cancelled) setError(failure.message); }), 200);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [assigning, assigneeQuery, businessId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (reply: WhatsAppReply) => {
    const body = JSON.stringify(reply);
    const pending = retry.current?.body === body ? retry.current : { body, id: crypto.randomUUID() };
    retry.current = pending;
    if (await onSendReply(reply, pending.id)) {
      retry.current = undefined;
      setDraft('');
      setTemplateIndex('');
      setConsent(false);
    }
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!text || sending || !windowOpen) return;
    void send({ message: text });
  };

  async function updateQueue(change: { assignedTo: string | null } | { resolved: boolean }) {
    try {
      setError('');
      setChannel(await whatsappInboxService.updateState(businessId, phone, change));
      setAssigning(false);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not update conversation'); }
  }

  const selectedTemplate = templateIndex === '' ? undefined : templates[Number(templateIndex)];

  const modeBadge =
    orgMode === 'AI' ? (
      <span className="text-xs bg-green-100 text-green-800 rounded-full px-2 py-0.5 flex items-center gap-1">
        <Bot className="h-3 w-3" /> AI Mode
      </span>
    ) : orgMode === 'AUTO' ? (
      <span className="text-xs bg-blue-100 text-blue-800 rounded-full px-2 py-0.5">⚡ Auto Mode</span>
    ) : (
      <span className="text-xs bg-orange-100 text-orange-800 rounded-full px-2 py-0.5">👤 Manual</span>
    );

  let lastDate: Date | null = null;

  return (
    <div className="flex flex-col h-full min-w-0 bg-background">
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b shrink-0 safe-top">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="sm:hidden shrink-0 h-9 w-9"
              onClick={onBack}
              aria-label="Back to conversations"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="font-medium truncate text-sm sm:text-base">
              +{phone.replace(/^\+/, '')}
            </p>
            <div className="flex items-center gap-2">{modeBadge}</div>
          </div>
        </div>
      </div>

      {error && <p role="alert" className="border-b px-3 py-2 text-sm text-red-700">{error}</p>}
      {canManage && channel && <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        {userId && channel.assignedTo !== userId && <Button variant="outline" size="sm" onClick={() => void updateQueue({ assignedTo: userId })}>Claim</Button>}
        <Button variant="outline" size="sm" onClick={() => setAssigning(!assigning)}>{assigning ? 'Cancel assignment' : 'Assign'}</Button>
        {channel.assignedTo && <Button variant="outline" size="sm" onClick={() => void updateQueue({ assignedTo: null })}>Unassign</Button>}
        <Button variant="outline" size="sm" onClick={() => void updateQueue({ resolved: !channel.resolvedAt })}>{channel.resolvedAt ? 'Reopen' : 'Resolve'}</Button>
        {assigning && <div className="w-full space-y-2">
          <input aria-label="Find staff member" placeholder="Search staff" className="rounded border bg-background p-2 text-sm" value={assigneeQuery} onChange={(event) => setAssigneeQuery(event.target.value)} />
          <div className="flex max-h-32 flex-wrap gap-2 overflow-auto">
            {assignees.map((person) => <Button key={person.id} variant="outline" size="sm" onClick={() => void updateQueue({ assignedTo: person.id })}>{person.name}</Button>)}
          </div>
        </div>}
      </div>}

      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 bg-[#e5ddd5]/30 overscroll-contain">
        {loading ? (
          <p className="text-center text-sm text-muted-foreground py-8">Loading messages…</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">No messages in this conversation</p>
        ) : (
          messages.map((msg) => {
            const msgDate = new Date(msg.createdAt);
            const showDateDivider = !lastDate || !isSameDay(lastDate, msgDate);
            if (showDateDivider) lastDate = msgDate;

            return (
              <React.Fragment key={msg.id}>
                {showDateDivider && (
                  <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 border-t border-gray-300" />
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(msgDate, 'EEE, MMM d')}
                    </span>
                    <div className="flex-1 border-t border-gray-300" />
                  </div>
                )}
                <MessageBubble message={msg} />
              </React.Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {canReply && channel && windowOpen ? (
        <div className="border-t p-3 bg-background shrink-0 space-y-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {replyTemplates.length > 0 && (
            <div className="relative">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowQuickReplies((v) => !v)}
              >
                Quick Replies <ChevronDown className="h-3 w-3 ml-1" />
              </Button>
              {showQuickReplies && (
                <div className="absolute bottom-full left-0 mb-1 w-72 max-h-40 overflow-y-auto rounded-md border bg-popover shadow-md z-10">
                  {replyTemplates.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-muted border-b last:border-0"
                      onClick={() => {
                        setDraft(t.reply);
                        setShowQuickReplies(false);
                      }}
                    >
                      <span className="font-medium">{t.keyword}</span>
                      <p className="text-xs text-muted-foreground truncate">{t.reply}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="flex gap-2 items-end">
            <Textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a reply..."
              className="resize-none min-h-[44px] text-base sm:text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button
              type="button"
              onClick={handleSend}
              disabled={sending || !draft.trim()}
              className="shrink-0 h-11 w-11"
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : canReply && channel ? (
        <div className="space-y-2 border-t p-3 text-sm">
          <p>The 24-hour reply window is closed. Choose an approved template.</p>
          <select aria-label="Approved WhatsApp template" value={templateIndex} onChange={(event) => setTemplateIndex(event.target.value)} className="max-w-full rounded border bg-background p-2">
            <option value="">{templates.length ? 'Select a template' : 'No supported approved templates'}</option>
            {templates.map((template, index) => <option key={`${template.name}:${template.language}`} value={index}>{template.name} · {template.language}</option>)}
          </select>
          {selectedTemplate && <>
            <p className="whitespace-pre-wrap rounded bg-muted p-2">{selectedTemplate.body}</p>
            <label className="flex items-center gap-2"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /> Customer consent confirmed</label>
            <Button disabled={sending || !consent} onClick={() => void send({ template: { name: selectedTemplate.name, language: selectedTemplate.language }, consentConfirmed: true })}>Send template</Button>
          </>}
        </div>
      ) : canManage && orgMode !== 'MANUAL' ? (
        <div className="border-t p-4 bg-muted/30 shrink-0">
          <div className="rounded-lg border bg-background p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
            <p className="text-muted-foreground">
              {orgMode === 'AI' ? '🤖' : '⚡'}{' '}
              {orgMode === 'AI' ? 'AI Mode active' : 'Auto reply active'}   replies are automatic.
              Claim the conversation to reply as an agent.
            </p>
            <Button variant="link" size="sm" className="shrink-0 p-0 h-auto" asChild>
              <Link to="/superadmin/communication/whatsapp">Go to Settings →</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ChatWindow;
