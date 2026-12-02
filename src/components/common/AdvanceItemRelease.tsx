import { getClientRegion } from '@/utils/regionalRuntime';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type useSales from '@/hooks/useSales';

interface AdvanceItemReleaseProps {
  sale: {
    id: string;
    saleNumber: string;
    status: string;
    advanceItemsReleasedAt?: string | null;
    customerPhone?: string;
    customer?: { phone?: string };
  };
  releaseItems: ReturnType<typeof useSales>['releaseAdvanceItems'];
  onReleased: (saleId: string, releasedAt: string) => void;
  disabled?: boolean;
}

export default function AdvanceItemRelease({ sale, releaseItems, onReleased, disabled }: AdvanceItemReleaseProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notifyCustomer, setNotifyCustomer] = useState(false);
  const phone = sale.customerPhone?.trim() || sale.customer?.phone?.trim();

  const confirmRelease = async () => {
    setSaving(true);
    try {
      const response = await releaseItems(sale.id, notifyCustomer);
      const result = response?.data as { releasedAt: string; smsStatus: 'sent' | 'failed' | 'not_requested' } | undefined;
      if (!response?.success || !result?.releasedAt) {
        toast.error(response?.message || 'Could not record item release');
        return;
      }

      onReleased(sale.id, result.releasedAt);
      setOpen(false);
      if (result.smsStatus === 'failed') {
        toast.error('Items marked as released. The customer SMS could not be sent.');
      } else {
        toast.success(result.smsStatus === 'sent' ? 'Items released and customer SMS sent' : 'Items marked as released');
      }
    } catch {
      toast.error('Could not record item release');
    } finally {
      setSaving(false);
    }
  };

  if (sale.advanceItemsReleasedAt) {
    return (
      <div className="whitespace-nowrap">
        <span className="font-medium text-green-700">Released</span>
        <p className="text-xs text-gray-500">
          {new Date(sale.advanceItemsReleasedAt).toLocaleString(getClientRegion().locale, {
            dateStyle: 'medium', timeStyle: 'short', timeZone: getClientRegion().timezone,
          })}
        </p>
      </div>
    );
  }

  if (sale.status !== 'COMPLETED') {
    return <span className="whitespace-nowrap text-gray-500">{sale.status === 'AWAITING_STOCK' ? 'Awaiting stock' : 'Release unavailable'}</span>;
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (saving) return;
      if (next) setNotifyCustomer(false);
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <button type="button" disabled={disabled} className="whitespace-nowrap rounded border border-orange-300 px-2 py-1 text-xs font-medium text-orange-700 hover:bg-orange-50 disabled:opacity-50">
          Mark as released
        </button>
      </DialogTrigger>
      <DialogContent className="md:min-w-0 sm:max-w-md gap-4" showCloseButton={false}>
        <DialogTitle>Release items to customer</DialogTitle>
        <DialogDescription>Confirm that the customer received the items for sale {sale.saleNumber}.</DialogDescription>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={notifyCustomer} onChange={e => setNotifyCustomer(e.target.checked)} disabled={!phone || saving} />
          {phone ? `Send a release confirmation SMS to ${phone}` : 'Customer phone is unavailable for SMS'}
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="button" disabled={saving} onClick={() => void confirmRelease()}>{saving ? 'Saving…' : 'Confirm release'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
