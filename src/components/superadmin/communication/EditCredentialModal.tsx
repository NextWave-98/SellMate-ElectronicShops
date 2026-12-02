/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import useFetch from '../../../hooks/useFetch';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../ui/dialog';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select';
import { Alert, AlertDescription } from '../../ui/alert';
import { Info, Loader2 } from 'lucide-react';
import alert from '../../../utils/alert';

interface Credential {
  id: string;
  provider: string;
  channel: string;
  strategy: string;
  monthlyQuota: number | null;
  costPerUnit: number | null;
}

interface EditCredentialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  credential: Credential;
}

const EditCredentialModal: React.FC<EditCredentialModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  credential,
}) => {
  const [formData, setFormData] = useState({
    strategy: credential.strategy,
    monthlyQuota: credential.monthlyQuota?.toString() || '',
    costPerUnit: credential.costPerUnit?.toString() || '',
    username: '',
    apiKey: '',
    apiToken: '',
    senderID: '',
    apiUrl: '',
    accountSid: '',
    authToken: '',
    fromNumber: '',
    fromEmail: '',
    fromName: '',
    host: '',
    port: '',
    password: '',
    accessToken: '',
    phoneNumberId: '',
    businessAccountId: '',
    dialog360ApiKey: '',
    dialog360ClientId: '',
  });

  const { fetchData: updateCredential, loading } = useFetch();

  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      strategy: credential.strategy,
      monthlyQuota: credential.monthlyQuota?.toString() || '',
      costPerUnit: credential.costPerUnit?.toString() || '',
      username: '',
      apiKey: '',
      apiToken: '',
      senderID: '',
      apiUrl: '',
      accountSid: '',
      authToken: '',
      fromNumber: '',
      fromEmail: '',
      fromName: '',
      host: '',
      port: '',
      password: '',
      accessToken: '',
      phoneNumberId: '',
      businessAccountId: '',
      dialog360ApiKey: '',
      dialog360ClientId: '',
    });
  }, [isOpen, credential]);

  const updateField = (patch: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let credentials = null;
    if (formData.strategy === 'BUSINESS_MANAGED') {
      if (credential.channel === 'SMS') {
        if (credential.provider.includes('TWILIO')) {
          credentials = {
            accountSid: formData.accountSid || undefined,
            authToken: formData.authToken || undefined,
            fromNumber: formData.fromNumber || undefined,
          };
        } else if (credential.provider === 'SMS_SENDLK') {
          credentials = {
            apiToken: formData.apiToken || undefined,
            senderID: formData.senderID || undefined,
          };
        } else {
          credentials = {
            username: formData.username || undefined,
            apiKey: formData.apiKey || undefined,
            senderID: formData.senderID || undefined,
            apiUrl: formData.apiUrl || undefined,
          };
        }
      } else if (credential.channel === 'EMAIL') {
        if (credential.provider === 'EMAIL_SMTP') {
          credentials = {
            host: formData.host || undefined,
            port: formData.port ? parseInt(formData.port) : undefined,
            username: formData.username || undefined,
            password: formData.password || undefined,
            fromEmail: formData.fromEmail || undefined,
            fromName: formData.fromName || undefined,
          };
        } else {
          credentials = {
            apiKey: formData.apiKey || undefined,
            fromEmail: formData.fromEmail || undefined,
            fromName: formData.fromName || undefined,
          };
        }
      } else if (credential.channel === 'WHATSAPP') {
        if (credential.provider === 'WHATSAPP_META') {
          credentials = {
            accessToken: formData.accessToken || undefined,
            phoneNumberId: formData.phoneNumberId || undefined,
            businessAccountId: formData.businessAccountId || undefined,
          };
        } else if (credential.provider === 'WHATSAPP_TWILIO') {
          credentials = {
            accountSid: formData.accountSid || undefined,
            authToken: formData.authToken || undefined,
            fromNumber: formData.fromNumber || undefined,
          };
        } else if (credential.provider === 'WHATSAPP_360DIALOG') {
          credentials = {
            apiKey: formData.dialog360ApiKey || undefined,
            clientId: formData.dialog360ClientId || undefined,
          };
        }
      }
    }

    const payload: any = {
      strategy: formData.strategy,
      monthlyQuota: formData.monthlyQuota ? parseInt(formData.monthlyQuota) : null,
      costPerUnit: formData.costPerUnit ? parseFloat(formData.costPerUnit) : null,
    };

    if (credentials && Object.values(credentials).some((v) => v !== undefined)) {
      payload.credentials = credentials;
    }

    const response = await updateCredential({
      endpoint: `/communication-credentials/${credential.id}`,
      method: 'PUT',
      data: payload,
    });

    if (response?.success) {
      alert.success('Credential updated successfully');
      onSuccess();
    }
  };

  const renderCredentialInputs = () => {
    if (formData.strategy === 'PLATFORM_MANAGED') {
      return (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Platform-managed credentials use the system's default configuration.
            Switch to <strong>Business Managed (BYOC)</strong> to enter or update your own API credentials.
          </AlertDescription>
        </Alert>
      );
    }

    return (
      <>
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Leave credential fields empty to keep existing values. Only fill fields you want to update.
          </AlertDescription>
        </Alert>
        {renderProviderInputs()}
      </>
    );
  };

  const renderProviderInputs = () => {
    if (credential.channel === 'SMS') {
      if (credential.provider.includes('TWILIO')) {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="accountSid">Account SID (leave empty to keep current)</Label>
              <Input
                id="accountSid"
                value={formData.accountSid}
                onChange={(e) => updateField({ accountSid: e.target.value })}
                placeholder="AC..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="authToken">Auth Token (leave empty to keep current)</Label>
              <Input
                id="authToken"
                type="password"
                autoComplete="off"
                value={formData.authToken}
                onChange={(e) => updateField({ authToken: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromNumber">From Number (leave empty to keep current)</Label>
              <Input
                id="fromNumber"
                value={formData.fromNumber}
                onChange={(e) => updateField({ fromNumber: e.target.value })}
                placeholder="+94771234567"
              />
            </div>
          </>
        );
      }

      if (credential.provider === 'SMS_SENDLK') {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="apiToken">API Token (leave empty to keep current)</Label>
              <Input
                id="apiToken"
                type="password"
                autoComplete="off"
                value={formData.apiToken}
                onChange={(e) => updateField({ apiToken: e.target.value })}
                placeholder="Send.lk bearer token"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="senderID">Sender ID (leave empty to keep current)</Label>
              <Input
                id="senderID"
                value={formData.senderID}
                onChange={(e) => updateField({ senderID: e.target.value })}
                placeholder="YourBrand"
              />
            </div>
          </>
        );
      }

      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="username">Username/Email (leave empty to keep current)</Label>
            <Input
              id="username"
              value={formData.username}
              onChange={(e) => updateField({ username: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key (leave empty to keep current)</Label>
            <Input
              id="apiKey"
              type="password"
              autoComplete="off"
              value={formData.apiKey}
              onChange={(e) => updateField({ apiKey: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="senderID">Sender ID (leave empty to keep current)</Label>
            <Input
              id="senderID"
              value={formData.senderID}
              onChange={(e) => updateField({ senderID: e.target.value })}
              placeholder="YourBrand"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiUrl">API URL (leave empty to keep current)</Label>
            <Input
              id="apiUrl"
              value={formData.apiUrl}
              onChange={(e) => updateField({ apiUrl: e.target.value })}
              placeholder="https://api.provider.com"
            />
          </div>
        </>
      );
    }

    if (credential.channel === 'EMAIL') {
      if (credential.provider === 'EMAIL_SMTP') {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="host">SMTP Host (leave empty to keep current)</Label>
              <Input
                id="host"
                value={formData.host}
                onChange={(e) => updateField({ host: e.target.value })}
                placeholder="smtp.gmail.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="port">SMTP Port (leave empty to keep current)</Label>
              <Input
                id="port"
                type="number"
                value={formData.port}
                onChange={(e) => updateField({ port: e.target.value })}
                placeholder="587"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Username (leave empty to keep current)</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => updateField({ username: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password (leave empty to keep current)</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={(e) => updateField({ password: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromEmail">From Email (leave empty to keep current)</Label>
              <Input
                id="fromEmail"
                type="email"
                value={formData.fromEmail}
                onChange={(e) => updateField({ fromEmail: e.target.value })}
                placeholder="noreply@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromName">From Name (leave empty to keep current)</Label>
              <Input
                id="fromName"
                value={formData.fromName}
                onChange={(e) => updateField({ fromName: e.target.value })}
                placeholder="Your Company"
              />
            </div>
          </>
        );
      }

      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key (leave empty to keep current)</Label>
            <Input
              id="apiKey"
              type="password"
              autoComplete="off"
              value={formData.apiKey}
              onChange={(e) => updateField({ apiKey: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fromEmail">From Email (leave empty to keep current)</Label>
            <Input
              id="fromEmail"
              type="email"
              value={formData.fromEmail}
              onChange={(e) => updateField({ fromEmail: e.target.value })}
              placeholder="noreply@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fromName">From Name (leave empty to keep current)</Label>
            <Input
              id="fromName"
              value={formData.fromName}
              onChange={(e) => updateField({ fromName: e.target.value })}
              placeholder="Your Company"
            />
          </div>
        </>
      );
    }

    if (credential.channel === 'WHATSAPP') {
      if (credential.provider === 'WHATSAPP_META') {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="accessToken">Access Token (leave empty to keep current)</Label>
              <Input
                id="accessToken"
                type="password"
                autoComplete="off"
                value={formData.accessToken}
                onChange={(e) => updateField({ accessToken: e.target.value })}
                placeholder="EAAxxxxxxxxxxxxxxx..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phoneNumberId">Phone Number ID (leave empty to keep current)</Label>
              <Input
                id="phoneNumberId"
                value={formData.phoneNumberId}
                onChange={(e) => updateField({ phoneNumberId: e.target.value })}
                placeholder="1234567890123456"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="businessAccountId">Business Account ID (leave empty to keep current)</Label>
              <Input
                id="businessAccountId"
                value={formData.businessAccountId}
                onChange={(e) => updateField({ businessAccountId: e.target.value })}
              />
            </div>
          </>
        );
      }

      if (credential.provider === 'WHATSAPP_TWILIO') {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="accountSid">Account SID (leave empty to keep current)</Label>
              <Input
                id="accountSid"
                value={formData.accountSid}
                onChange={(e) => updateField({ accountSid: e.target.value })}
                placeholder="AC..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="authToken">Auth Token (leave empty to keep current)</Label>
              <Input
                id="authToken"
                type="password"
                autoComplete="off"
                value={formData.authToken}
                onChange={(e) => updateField({ authToken: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromNumber">WhatsApp From Number (leave empty to keep current)</Label>
              <Input
                id="fromNumber"
                value={formData.fromNumber}
                onChange={(e) => updateField({ fromNumber: e.target.value })}
                placeholder="whatsapp:+14155238886"
              />
            </div>
          </>
        );
      }

      if (credential.provider === 'WHATSAPP_360DIALOG') {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="dialog360ApiKey">360Dialog API Key (leave empty to keep current)</Label>
              <Input
                id="dialog360ApiKey"
                type="password"
                autoComplete="off"
                value={formData.dialog360ApiKey}
                onChange={(e) => updateField({ dialog360ApiKey: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dialog360ClientId">Client ID (leave empty to keep current)</Label>
              <Input
                id="dialog360ClientId"
                value={formData.dialog360ClientId}
                onChange={(e) => updateField({ dialog360ClientId: e.target.value })}
              />
            </div>
          </>
        );
      }
    }

    return null;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl sm:max-w-2xl md:min-w-0">
        <DialogHeader>
          <DialogTitle>Edit Communication Credential</DialogTitle>
          <DialogDescription>
            Update settings for {credential.channel} ({credential.provider.replace(/_/g, ' ')})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="strategy">Strategy</Label>
              <Select
                value={formData.strategy}
                onValueChange={(value) => updateField({ strategy: value })}
              >
                <SelectTrigger id="strategy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="BUSINESS_MANAGED">Business Managed (BYOC)</SelectItem>
                  <SelectItem value="PLATFORM_MANAGED">Platform Managed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {renderCredentialInputs()}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="monthlyQuota">Monthly Quota</Label>
                <Input
                  id="monthlyQuota"
                  type="number"
                  value={formData.monthlyQuota}
                  onChange={(e) => updateField({ monthlyQuota: e.target.value })}
                  placeholder="1000 (empty for unlimited)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="costPerUnit">Cost Per Unit ($)</Label>
                <Input
                  id="costPerUnit"
                  type="number"
                  step="0.01"
                  value={formData.costPerUnit}
                  onChange={(e) => updateField({ costPerUnit: e.target.value })}
                  placeholder="0.05"
                />
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Update Credential
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditCredentialModal;
