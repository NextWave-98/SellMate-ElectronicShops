import React, { useEffect, useState } from 'react';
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
import { Info, Loader2, CheckCircle, XCircle, Wifi } from 'lucide-react';
import alert from '../../../utils/alert';

interface CreateCredentialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessId: string;
}

const emptyForm = {
  provider: '',
  channel: '',
  strategy: 'BUSINESS_MANAGED',
  monthlyQuota: '',
  costPerUnit: '',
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
};

const CreateCredentialModal: React.FC<CreateCredentialModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  businessId,
}) => {
  const [formData, setFormData] = useState(emptyForm);
  const [testResult, setTestResult] = useState<{ isValid: boolean; message: string } | null>(null);

  const { fetchData: createCredential, loading } = useFetch();
  const { fetchData: testConnection, loading: testing } = useFetch();

  const providers = {
    SMS: ['SMS_QUICKSEND', 'SMS_SENDLK', 'SMS_TWILIO', 'SMS_NEXMO'],
    EMAIL: ['EMAIL_SENDGRID', 'EMAIL_MAILGUN', 'EMAIL_SMTP'],
    WHATSAPP: ['WHATSAPP_TWILIO', 'WHATSAPP_META', 'WHATSAPP_360DIALOG'],
    PUSH: [],
  };

  useEffect(() => {
    if (isOpen) {
      setFormData(emptyForm);
      setTestResult(null);
    }
  }, [isOpen]);

  const updateField = (patch: Partial<typeof emptyForm>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  };

  const validateBusinessCredentials = (): string | null => {
    if (formData.strategy !== 'BUSINESS_MANAGED') return null;
    if (!formData.channel || !formData.provider) {
      return 'Please select a channel and provider';
    }

    if (formData.channel === 'SMS') {
      if (formData.provider === 'SMS_SENDLK') {
        if (!formData.apiToken || !formData.senderID) return 'API Token and Sender ID are required';
      } else if (formData.provider.includes('TWILIO')) {
        if (!formData.accountSid || !formData.authToken || !formData.fromNumber) {
          return 'Account SID, Auth Token, and From Number are required';
        }
      } else if (!formData.username || !formData.apiKey || !formData.senderID) {
        return 'Username, API Key, and Sender ID are required';
      }
    } else if (formData.channel === 'EMAIL') {
      if (formData.provider === 'EMAIL_SMTP') {
        if (!formData.host || !formData.port || !formData.username || !formData.password || !formData.fromEmail) {
          return 'SMTP host, port, username, password, and from email are required';
        }
      } else if (!formData.apiKey || !formData.fromEmail) {
        return 'API Key and From Email are required';
      }
    } else if (formData.channel === 'WHATSAPP') {
      if (formData.provider === 'WHATSAPP_META') {
        if (!formData.accessToken || !formData.phoneNumberId) {
          return 'Access Token and Phone Number ID are required';
        }
      } else if (formData.provider === 'WHATSAPP_TWILIO') {
        if (!formData.accountSid || !formData.authToken || !formData.fromNumber) {
          return 'Account SID, Auth Token, and From Number are required';
        }
      } else if (formData.provider === 'WHATSAPP_360DIALOG') {
        if (!formData.dialog360ApiKey) return '360Dialog API Key is required';
      }
    } else if (formData.channel === 'PUSH') {
      return 'Push notification providers are not available yet';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.provider || !formData.channel || !formData.strategy) {
      alert.error('Please fill in all required fields');
      return;
    }

    const credentialError = validateBusinessCredentials();
    if (credentialError) {
      alert.error(credentialError);
      return;
    }

    let credentials = null;
    if (formData.strategy === 'BUSINESS_MANAGED') {
      if (formData.channel === 'SMS') {
        if (formData.provider === 'SMS_SENDLK') {
          credentials = {
            apiToken: formData.apiToken,
            senderID: formData.senderID,
          };
        } else if (formData.provider.includes('TWILIO')) {
          credentials = {
            accountSid: formData.accountSid,
            authToken: formData.authToken,
            fromNumber: formData.fromNumber,
          };
        } else {
          credentials = {
            username: formData.username,
            apiKey: formData.apiKey,
            senderID: formData.senderID,
            apiUrl: formData.apiUrl || undefined,
          };
        }
      } else if (formData.channel === 'EMAIL') {
        if (formData.provider === 'EMAIL_SMTP') {
          credentials = {
            host: formData.host,
            port: formData.port ? parseInt(formData.port) : undefined,
            username: formData.username,
            password: formData.password,
            fromEmail: formData.fromEmail,
            fromName: formData.fromName,
          };
        } else {
          credentials = {
            apiKey: formData.apiKey,
            fromEmail: formData.fromEmail,
            fromName: formData.fromName,
          };
        }
      } else if (formData.channel === 'WHATSAPP') {
        if (formData.provider === 'WHATSAPP_META') {
          credentials = {
            accessToken: formData.accessToken,
            phoneNumberId: formData.phoneNumberId,
            businessAccountId: formData.businessAccountId || undefined,
          };
        } else if (formData.provider === 'WHATSAPP_TWILIO') {
          credentials = {
            accountSid: formData.accountSid,
            authToken: formData.authToken,
            fromNumber: formData.fromNumber,
          };
        } else if (formData.provider === 'WHATSAPP_360DIALOG') {
          credentials = {
            apiKey: formData.dialog360ApiKey,
            clientId: formData.dialog360ClientId || undefined,
          };
        }
      }
    }

    const payload = {
      provider: formData.provider,
      channel: formData.channel,
      strategy: formData.strategy,
      monthlyQuota: formData.monthlyQuota ? parseInt(formData.monthlyQuota) : undefined,
      costPerUnit: formData.costPerUnit ? parseFloat(formData.costPerUnit) : undefined,
      credentials,
    };

    const response = await createCredential({
      endpoint: `/communication-credentials/businesses/${businessId}`,
      method: 'POST',
      data: payload,
    });

    if (response?.success) {
      alert.success(response.message || 'Credential saved successfully');
      onSuccess();
    }
  };

  const handleTestConnection = async () => {
    if (!formData.provider) {
      alert.error('Please select a provider first');
      return;
    }

    let credentials: Record<string, string> = {};
    if (formData.provider === 'SMS_SENDLK') {
      if (!formData.apiToken) {
        alert.error('API Token is required to test the connection');
        return;
      }
      credentials = { apiToken: formData.apiToken, senderID: formData.senderID };
    } else if (formData.provider === 'SMS_QUICKSEND') {
      if (!formData.username || !formData.apiKey || !formData.senderID) {
        alert.error('QuickSend email, API key, and Sender ID are required to test');
        return;
      }
      credentials = {
        username: formData.username,
        apiKey: formData.apiKey,
        senderID: formData.senderID,
        ...(formData.apiUrl ? { apiUrl: formData.apiUrl } : {}),
      };
    } else if (formData.provider.includes('TWILIO')) {
      credentials = { accountSid: formData.accountSid, authToken: formData.authToken };
    } else if (formData.provider === 'WHATSAPP_META') {
      if (!formData.accessToken || !formData.phoneNumberId) {
        alert.error('Access Token and Phone Number ID are required to test the connection');
        return;
      }
      credentials = { accessToken: formData.accessToken, phoneNumberId: formData.phoneNumberId };
    } else if (formData.provider === 'WHATSAPP_360DIALOG') {
      credentials = { apiKey: formData.dialog360ApiKey, clientId: formData.dialog360ClientId };
    } else {
      credentials = { username: formData.username, apiKey: formData.apiKey };
    }

    setTestResult(null);
    const response = await testConnection({
      endpoint: `/communication-credentials/test`,
      method: 'POST',
      data: { provider: formData.provider, credentials },
    });

    if (response?.data) {
      setTestResult(response.data as { isValid: boolean; message: string });
    }
  };

  const renderCredentialFields = () => {
    if (formData.strategy === 'PLATFORM_MANAGED') {
      return (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Platform-managed credentials will use the system's default configuration.
            You only need to set quota and cost limits.
          </AlertDescription>
        </Alert>
      );
    }

    if (!formData.channel || !formData.provider) {
      return (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Select a channel and provider to enter your API credentials.
          </AlertDescription>
        </Alert>
      );
    }

    if (formData.channel === 'SMS') {
      if (formData.provider === 'SMS_SENDLK') {
        return (
          <>
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Enter your <strong>Send.lk</strong> API token and Sender ID. You can find these in your{' '}
                <a href="https://sms.send.lk" target="_blank" rel="noopener noreferrer" className="underline">
                  Send.lk dashboard
                </a>
                .
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="apiToken">API Token *</Label>
              <Input
                id="apiToken"
                type="password"
                autoComplete="off"
                value={formData.apiToken}
                onChange={(e) => {
                  updateField({ apiToken: e.target.value });
                  setTestResult(null);
                }}
                placeholder="Your Send.lk Bearer token"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="senderID">Sender ID *</Label>
              <Input
                id="senderID"
                value={formData.senderID}
                onChange={(e) => {
                  updateField({ senderID: e.target.value });
                  setTestResult(null);
                }}
                placeholder="YourBrand"
                required
              />
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={testing || !formData.apiToken}
                className="w-full"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Wifi className="w-4 h-4 mr-2" />
                )}
                Test Send.lk Connection
              </Button>
              {testResult && (
                <Alert variant={testResult.isValid ? 'default' : 'destructive'}>
                  {testResult.isValid ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}
            </div>
          </>
        );
      }

      if (formData.provider.includes('TWILIO')) {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="accountSid">Account SID *</Label>
              <Input
                id="accountSid"
                value={formData.accountSid}
                onChange={(e) => updateField({ accountSid: e.target.value })}
                placeholder="AC..."
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="authToken">Auth Token *</Label>
              <Input
                id="authToken"
                type="password"
                autoComplete="off"
                value={formData.authToken}
                onChange={(e) => updateField({ authToken: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromNumber">From Number *</Label>
              <Input
                id="fromNumber"
                value={formData.fromNumber}
                onChange={(e) => updateField({ fromNumber: e.target.value })}
                placeholder="+94771234567"
                required
              />
            </div>
          </>
        );
      }

      const isQuickSend = formData.provider === 'SMS_QUICKSEND';
      return (
        <>
          {isQuickSend && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Enter your <strong>QuickSend.lk</strong> login email, API key, and approved Sender ID from{' '}
                <a href="https://quicksend.lk/Client/login.php" target="_blank" rel="noopener noreferrer" className="underline">
                  the QuickSend client portal
                </a>
                . Saving again updates the existing credential for this organization.
              </AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="username">{isQuickSend ? 'QuickSend Email *' : 'Username/Email *'}</Label>
            <Input
              id="username"
              value={formData.username}
              onChange={(e) => {
                updateField({ username: e.target.value });
                setTestResult(null);
              }}
              placeholder={isQuickSend ? 'you@business.com' : undefined}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key *</Label>
            <Input
              id="apiKey"
              type="password"
              autoComplete="off"
              value={formData.apiKey}
              onChange={(e) => {
                updateField({ apiKey: e.target.value });
                setTestResult(null);
              }}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="senderID">Sender ID *</Label>
            <Input
              id="senderID"
              value={formData.senderID}
              onChange={(e) => {
                updateField({ senderID: e.target.value });
                setTestResult(null);
              }}
              placeholder="YourBrand"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiUrl">API URL (Optional)</Label>
            <Input
              id="apiUrl"
              value={formData.apiUrl}
              onChange={(e) => {
                updateField({ apiUrl: e.target.value });
                setTestResult(null);
              }}
              placeholder={isQuickSend ? 'https://quicksend.lk/Client/api.php' : 'https://api.provider.com'}
            />
          </div>
          {isQuickSend && (
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={testing || !formData.username || !formData.apiKey || !formData.senderID}
                className="w-full"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Wifi className="w-4 h-4 mr-2" />
                )}
                Test QuickSend Connection
              </Button>
              {testResult && (
                <Alert variant={testResult.isValid ? 'default' : 'destructive'}>
                  {testResult.isValid ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </>
      );
    }

    if (formData.channel === 'EMAIL') {
      if (formData.provider === 'EMAIL_SMTP') {
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="host">SMTP Host *</Label>
              <Input
                id="host"
                value={formData.host}
                onChange={(e) => updateField({ host: e.target.value })}
                placeholder="smtp.gmail.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="port">SMTP Port *</Label>
              <Input
                id="port"
                type="number"
                value={formData.port}
                onChange={(e) => updateField({ port: e.target.value })}
                placeholder="587"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">Username *</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => updateField({ username: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={(e) => updateField({ password: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromEmail">From Email *</Label>
              <Input
                id="fromEmail"
                type="email"
                value={formData.fromEmail}
                onChange={(e) => updateField({ fromEmail: e.target.value })}
                placeholder="noreply@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromName">From Name</Label>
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
            <Label htmlFor="apiKey">API Key *</Label>
            <Input
              id="apiKey"
              type="password"
              autoComplete="off"
              value={formData.apiKey}
              onChange={(e) => updateField({ apiKey: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fromEmail">From Email *</Label>
            <Input
              id="fromEmail"
              type="email"
              value={formData.fromEmail}
              onChange={(e) => updateField({ fromEmail: e.target.value })}
              placeholder="noreply@example.com"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fromName">From Name</Label>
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

    if (formData.channel === 'WHATSAPP') {
      return renderWhatsAppCredentialFields();
    }

    return null;
  };

  const renderWhatsAppCredentialFields = () => {
    if (formData.provider === 'WHATSAPP_META') {
      return (
        <>
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Enter your <strong>Meta (Facebook) WhatsApp Business API</strong> Permanent Access Token and Phone Number ID.
              Find these in your{' '}
              <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer" className="underline">
                Meta Developer Dashboard
              </a>{' '}
              under WhatsApp &rarr; API Setup.
            </AlertDescription>
          </Alert>
          <div className="space-y-2">
            <Label htmlFor="accessToken">Permanent Access Token *</Label>
            <Input
              id="accessToken"
              type="password"
              autoComplete="off"
              value={formData.accessToken}
              onChange={(e) => {
                updateField({ accessToken: e.target.value });
                setTestResult(null);
              }}
              placeholder="EAAxxxxxxxxxxxxxxx..."
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phoneNumberId">Phone Number ID *</Label>
            <Input
              id="phoneNumberId"
              value={formData.phoneNumberId}
              onChange={(e) => {
                updateField({ phoneNumberId: e.target.value });
                setTestResult(null);
              }}
              placeholder="1234567890123456"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="businessAccountId">WhatsApp Business Account ID (Optional)</Label>
            <Input
              id="businessAccountId"
              value={formData.businessAccountId}
              onChange={(e) => updateField({ businessAccountId: e.target.value })}
              placeholder="9876543210987654"
            />
          </div>
          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleTestConnection}
              disabled={testing || !formData.accessToken || !formData.phoneNumberId}
              className="w-full"
            >
              {testing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Wifi className="w-4 h-4 mr-2" />
              )}
              Test Meta WhatsApp Connection
            </Button>
            {testResult && (
              <Alert variant={testResult.isValid ? 'default' : 'destructive'}>
                {testResult.isValid ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                <AlertDescription>{testResult.message}</AlertDescription>
              </Alert>
            )}
          </div>
        </>
      );
    }

    if (formData.provider === 'WHATSAPP_TWILIO') {
      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="accountSid">Account SID *</Label>
            <Input
              id="accountSid"
              value={formData.accountSid}
              onChange={(e) => updateField({ accountSid: e.target.value })}
              placeholder="AC..."
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="authToken">Auth Token *</Label>
            <Input
              id="authToken"
              type="password"
              autoComplete="off"
              value={formData.authToken}
              onChange={(e) => updateField({ authToken: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fromNumber">WhatsApp From Number *</Label>
            <Input
              id="fromNumber"
              value={formData.fromNumber}
              onChange={(e) => updateField({ fromNumber: e.target.value })}
              placeholder="whatsapp:+14155238886"
              required
            />
          </div>
        </>
      );
    }

    if (formData.provider === 'WHATSAPP_360DIALOG') {
      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="dialog360ApiKey">360Dialog API Key *</Label>
            <Input
              id="dialog360ApiKey"
              type="password"
              autoComplete="off"
              value={formData.dialog360ApiKey}
              onChange={(e) => updateField({ dialog360ApiKey: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dialog360ClientId">Client ID (Optional)</Label>
            <Input
              id="dialog360ClientId"
              value={formData.dialog360ClientId}
              onChange={(e) => updateField({ dialog360ClientId: e.target.value })}
            />
          </div>
        </>
      );
    }

    return null;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl sm:max-w-2xl md:min-w-0">
        <DialogHeader>
          <DialogTitle>Add Communication Credential</DialogTitle>
          <DialogDescription>
            Configure a new communication channel for your organization
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="channel">Channel *</Label>
              <Select
                value={formData.channel || undefined}
                onValueChange={(value) => {
                  updateField({ channel: value, provider: '' });
                  setTestResult(null);
                }}
              >
                <SelectTrigger id="channel">
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="SMS">SMS</SelectItem>
                  <SelectItem value="EMAIL">Email</SelectItem>
                  <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  <SelectItem value="PUSH">Push Notifications</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.channel && (
              <div className="space-y-2">
                <Label htmlFor="provider">Provider *</Label>
                <Select
                  value={formData.provider || undefined}
                  onValueChange={(value) => {
                    updateField({ provider: value });
                    setTestResult(null);
                  }}
                >
                  <SelectTrigger id="provider">
                    <SelectValue placeholder="Select provider" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {providers[formData.channel as keyof typeof providers]?.map((provider) => (
                      <SelectItem key={provider} value={provider}>
                        {provider.replace(/_/g, ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="strategy">Strategy *</Label>
              <Select
                value={formData.strategy}
                onValueChange={(value) => updateField({ strategy: value })}
              >
                <SelectTrigger id="strategy">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="BUSINESS_MANAGED">
                    Business Managed (BYOC - Bring Your Own Credentials)
                  </SelectItem>
                  <SelectItem value="PLATFORM_MANAGED">Platform Managed (Simple)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {renderCredentialFields()}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="monthlyQuota">Monthly Quota</Label>
                <Input
                  id="monthlyQuota"
                  type="number"
                  value={formData.monthlyQuota}
                  onChange={(e) => updateField({ monthlyQuota: e.target.value })}
                  placeholder="1000 (leave empty for unlimited)"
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
              Create Credential
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateCredentialModal;
