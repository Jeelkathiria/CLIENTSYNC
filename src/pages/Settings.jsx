import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Building2,
  User,
  Sliders,
  Bell,
  Plug,
  Key,
  Copy,
  Check,
  Save,
  Shield,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Cloud
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';
import SalesforceConnectModal from '../components/integrations/SalesforceConnectModal';

export default function Settings() {
  const {
    settings,
    updateSettings,
    integrations,
    toggleIntegration,
    salesforceConnection,
    addToast
  } = useApp();

  const [activeTab, setActiveTab] = useState('workspace');
  const [formData, setFormData] = useState({ ...settings });
  const [copiedKey, setCopiedKey] = useState(false);
  const [isSalesforceModalOpen, setIsSalesforceModalOpen] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = (e) => {
    e?.preventDefault();
    updateSettings(formData);
  };

  const handleCopyApiKey = () => {
    navigator.clipboard?.writeText(formData.apiKey);
    setCopiedKey(true);
    addToast('API key copied to clipboard', 'info');
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleRegenerateKey = () => {
    const newKey = `cs_live_${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;
    setFormData(prev => ({ ...prev, apiKey: newKey }));
    addToast('New API key generated. Make sure to save changes.', 'warning');
  };

  const tabs = [
    { id: 'workspace', label: 'Workspace Profile', icon: Building2 },
    { id: 'user', label: 'User Profile', icon: User },
    { id: 'preferences', label: 'Migration Rules', icon: Sliders },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'integrations', label: 'Integrations', icon: Plug },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Settings"
        subtitle="Manage your workspace parameters, automated ingestion rules, and team profile."
        actions={
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Changes</span>
          </button>
        }
      />

      {/* Main Container with Sidebar Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Navigation Tabs List */}
        <div className="bg-white rounded-card border border-border p-2 shadow-card space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all text-left ${
                  isActive
                    ? 'bg-navy-900 text-white font-semibold shadow-xs'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-subtle'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal' : 'text-content-muted'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panel */}
        <div className="md:col-span-3 bg-white rounded-card border border-border p-6 shadow-card">
          {/* TAB 1: WORKSPACE PROFILE */}
          {activeTab === 'workspace' && (
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">Workspace Profile</h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  General configuration for your organization's ClientSync instance.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-content-primary mb-1">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    value={formData.workspaceName}
                    onChange={(e) => handleInputChange('workspaceName', e.target.value)}
                    className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  />
                </div>

                <div>
                  <label className="block font-medium text-content-primary mb-1">
                    Workspace Slug
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => handleInputChange('slug', e.target.value)}
                    className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  />
                </div>

                <div>
                  <label className="block font-medium text-content-primary mb-1">
                    Custom Domain
                  </label>
                  <input
                    type="text"
                    value={formData.domain}
                    onChange={(e) => handleInputChange('domain', e.target.value)}
                    className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  />
                </div>

                <div>
                  <label className="block font-medium text-content-primary mb-1">
                    Primary Timezone
                  </label>
                  <select
                    value={formData.timezone}
                    onChange={(e) => handleInputChange('timezone', e.target.value)}
                    className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  >
                    <option value="UTC-05:00 (Eastern Time)">UTC-05:00 (Eastern Time)</option>
                    <option value="UTC-08:00 (Pacific Time)">UTC-08:00 (Pacific Time)</option>
                    <option value="UTC+00:00 (London, GMT)">UTC+00:00 (London, GMT)</option>
                    <option value="UTC+01:00 (Central European Time)">UTC+01:00 (Central European Time)</option>
                    <option value="UTC+05:30 (India Standard Time)">UTC+05:30 (India Standard Time)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-border">
                <label className="block font-medium text-content-primary text-xs mb-1">
                  Data Retention Window
                </label>
                <div className="flex items-center gap-3">
                  <select
                    value={formData.retentionDays}
                    onChange={(e) => handleInputChange('retentionDays', e.target.value)}
                    className="p-2 bg-white border border-border rounded-lg text-xs text-content-primary focus:outline-none focus:border-teal"
                  >
                    <option value="30">30 Days</option>
                    <option value="60">60 Days</option>
                    <option value="90">90 Days (Recommended)</option>
                    <option value="180">180 Days</option>
                    <option value="365">1 Year</option>
                  </select>
                  <span className="text-xs text-content-secondary">
                    Raw CSV files and quarantine staging records will be purged automatically.
                  </span>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: USER PROFILE */}
          {activeTab === 'user' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">User Profile</h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  Your personal identity and developer programmatic access keys.
                </p>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-subtle border border-border">
                <div className="w-14 h-14 rounded-full bg-navy-900 text-teal font-bold text-lg flex items-center justify-center shadow-sm">
                  {formData.userName.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-content-primary">{formData.userName}</h4>
                  <p className="text-xs text-content-secondary">{formData.userRole}</p>
                  <span className="inline-block mt-1 text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal border border-teal/20">
                    Administrator Seat
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-content-primary mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={formData.userName}
                    onChange={(e) => handleInputChange('userName', e.target.value)}
                    className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  />
                </div>

                <div>
                  <label className="block font-medium text-content-primary mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.userEmail}
                    onChange={(e) => handleInputChange('userEmail', e.target.value)}
                    className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  />
                </div>
              </div>

              {/* API Access Key Card */}
              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="text-xs font-semibold text-content-primary flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-teal" />
                      <span>Live Ingestion API Key</span>
                    </h4>
                    <p className="text-[11px] text-content-secondary">
                      Authenticate external migration scripts and SDK workers.
                    </p>
                  </div>
                  <button
                    onClick={handleRegenerateKey}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-content-secondary hover:text-teal transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Regenerate Key</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={formData.apiKey}
                    className="flex-1 p-2 bg-surface-subtle border border-border rounded-lg font-mono text-xs text-content-primary select-all"
                  />
                  <button
                    onClick={handleCopyApiKey}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
                  >
                    {copiedKey ? <Check className="w-3.5 h-3.5 text-brand-success" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MIGRATION RULES & PREFERENCES */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">Ingestion Rules</h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  Configure automated validation sanitization routines during CSV parsing.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                {/* Switch 1 */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/40">
                  <div className="max-w-md">
                    <p className="font-semibold text-content-primary">Strict RFC-5322 Email Validation</p>
                    <p className="text-[11px] text-content-secondary mt-0.5">
                      Quarantines rows with missing @ or invalid domain TLDs automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange('strictEmailValidation', !formData.strictEmailValidation)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                      formData.strictEmailValidation ? 'bg-teal' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        formData.strictEmailValidation ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Switch 2 */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/40">
                  <div className="max-w-md">
                    <p className="font-semibold text-content-primary">Auto-Trim Leading & Trailing Whitespace</p>
                    <p className="text-[11px] text-content-secondary mt-0.5">
                      Strips invisible tabs and whitespace from cell names and IDs before committing.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange('autoTrimWhitespace', !formData.autoTrimWhitespace)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                      formData.autoTrimWhitespace ? 'bg-teal' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        formData.autoTrimWhitespace ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Switch 3 */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/40">
                  <div className="max-w-md">
                    <p className="font-semibold text-content-primary">Automatic Deduplication on Email</p>
                    <p className="text-[11px] text-content-secondary mt-0.5">
                      When matching duplicate emails are detected, the newest record overwrites empty attributes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange('autoDeduplicate', !formData.autoDeduplicate)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                      formData.autoDeduplicate ? 'bg-teal' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        formData.autoDeduplicate ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Delimiter Selection */}
                <div className="pt-2">
                  <label className="block font-medium text-content-primary mb-1">
                    Delimiter Detection Strategy
                  </label>
                  <select
                    value={formData.delimiterDetection}
                    onChange={(e) => handleInputChange('delimiterDetection', e.target.value)}
                    className="p-2.5 bg-white border border-border rounded-lg text-content-primary text-xs focus:outline-none focus:border-teal"
                  >
                    <option value="auto">Auto-Detect Delimiter (Recommended)</option>
                    <option value="comma">Strict Comma (,)</option>
                    <option value="semicolon">Semicolon (;)</option>
                    <option value="tab">Tab (\t)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">Notification Preferences</h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  Control how alerts and batch summaries are routed to your team.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                {/* Email on success */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/40">
                  <div>
                    <p className="font-semibold text-content-primary">Email Digest on Successful Ingestion</p>
                    <p className="text-[11px] text-content-secondary mt-0.5">
                      Sends an audit summary with health statistics upon completion.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange('notifyEmailOnSuccess', !formData.notifyEmailOnSuccess)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                      formData.notifyEmailOnSuccess ? 'bg-teal' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        formData.notifyEmailOnSuccess ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Email on failure */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/40">
                  <div>
                    <p className="font-semibold text-content-primary">Urgent Alert on Quarantined Batches</p>
                    <p className="text-[11px] text-content-secondary mt-0.5">
                      Instantly alerts administrators when &gt; 5% of records fail validation constraints.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInputChange('notifyEmailOnFailure', !formData.notifyEmailOnFailure)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                      formData.notifyEmailOnFailure ? 'bg-teal' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        formData.notifyEmailOnFailure ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Slack webhook */}
                <div className="p-3.5 rounded-xl border border-border bg-surface-subtle/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-content-primary">Slack Webhook Alerts</p>
                      <p className="text-[11px] text-content-secondary mt-0.5">
                        Post real-time migration status updates to an internal channel.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInputChange('notifySlack', !formData.notifySlack)}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                        formData.notifySlack ? 'bg-teal' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                          formData.notifySlack ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {formData.notifySlack && (
                    <div>
                      <label className="block text-[11px] font-medium text-content-secondary mb-1">
                        Slack Incoming Webhook URL
                      </label>
                      <input
                        type="url"
                        value={formData.slackWebhookUrl}
                        onChange={(e) => handleInputChange('slackWebhookUrl', e.target.value)}
                        className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary font-mono text-[11px] focus:outline-none focus:border-teal"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: INTEGRATIONS */}
          {activeTab === 'integrations' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-content-primary">Connected SaaS Ecosystem</h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  Direct destination targets for customer data migration and bi-directional sync.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {integrations.map((item) => {
                  const isSalesforce = item.id === 'salesforce';
                  const isConnected = isSalesforce ? salesforceConnection.connected : item.connected;

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        isSalesforce && isConnected
                          ? 'border-blue-200 bg-blue-50/20 hover:border-blue-300'
                          : 'border-border bg-white hover:border-teal/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] uppercase font-semibold text-content-muted tracking-wider flex items-center gap-1.5">
                            {isSalesforce && <Cloud className="w-3.5 h-3.5 text-blue-600" />}
                            <span>{item.category}</span>
                          </span>
                          <StatusBadge
                            status={isConnected ? 'Connected' : 'Disconnected'}
                            size="xs"
                          />
                        </div>
                        <h4 className="text-sm font-semibold text-content-primary mb-1 flex items-center gap-1.5">
                          <span>{item.name}</span>
                          {isSalesforce && isConnected && (
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 font-normal">
                              OAuth 2.0
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-content-secondary leading-relaxed">
                          {isSalesforce && isConnected
                            ? `Connected to ${salesforceConnection.organizationName || 'Salesforce Org'} (Org ID: ${salesforceConnection.organizationId || 'Live'}). Metadata discovery active.`
                            : item.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between">
                        <div className="text-[11px] text-content-muted font-mono">
                          {isSalesforce && isConnected
                            ? `${salesforceConnection.environment?.toUpperCase() || 'PROD'} ENVIRONMENT`
                            : item.connected ? item.recordsCount : 'Ready to configure'}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (isSalesforce) {
                              setIsSalesforceModalOpen(true);
                            } else {
                              toggleIntegration(item.id);
                            }
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                            isSalesforce
                              ? isConnected
                                ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                              : item.connected
                              ? 'bg-surface-subtle text-content-secondary hover:text-rose-600 hover:bg-rose-50 border border-border'
                              : 'bg-teal text-white hover:bg-teal-hover shadow-teal-sm'
                          }`}
                        >
                          {isSalesforce
                            ? isConnected
                              ? 'Manage / Discover'
                              : 'Connect Salesforce'
                            : item.connected
                            ? 'Disconnect'
                            : 'Connect'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Salesforce Connection & Discovery Modal */}
      <SalesforceConnectModal
        isOpen={isSalesforceModalOpen}
        onClose={() => setIsSalesforceModalOpen(false)}
      />
    </div>
  );
}
