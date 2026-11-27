import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Cloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Layers,
  Search,
  Sliders,
  X,
  Database,
  Building2,
  Lock,
  ArrowRight,
  Sparkles,
  Tag,
  KeyRound,
  Trash2,
  Info,
  Check,
  ChevronRight
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import MigrationStepIndicator from '../components/common/MigrationStepIndicator';
import { useApp } from '../context/AppContext';
import { STARTER_TEMPLATES } from '../data/starterTemplates';
import { PIPELINE_STAGES, STAGE_STATUS } from '../utils/pipelineLifecycle';

export default function DestinationSelection() {
  const navigate = useNavigate();
  const {
    activeImport,
    schemas,
    salesforceConnection,
    salesforceObjects,
    fetchSalesforceStatus,
    initiateSalesforceConnect,
    disconnectSalesforce,
    fetchSalesforceObjects,
    describeAndSyncSalesforceObject,
    syncSalesforceMetadata,
    simulateSalesforceDemoConnection,
    setSelectedDestinationSchema,
    invalidateDownstream,
    addToast
  } = useApp();

  const [selectedProvider, setSelectedProvider] = useState('salesforce'); // 'salesforce', 'hubspot', 'zoho', 'dynamics', 'custom'
  const [selectedSfObject, setSelectedSfObject] = useState(null);
  const [objectFields, setObjectFields] = useState(null);
  const [sfEnvironment, setSfEnvironment] = useState('production');
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [objectFilter, setObjectFilter] = useState('all'); // 'all', 'standard', 'custom'

  // URL query parameter error handling (e.g. from Salesforce OAuth redirect)
  const [searchParams, setSearchParams] = useSearchParams();
  const sfErrorParam = searchParams.get('sf_error') || searchParams.get('error_description') || searchParams.get('error');
  const [oauthError, setOauthError] = useState(sfErrorParam || null);
  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);

  // Sync error if searchParams changes
  useEffect(() => {
    if (sfErrorParam) {
      setOauthError(sfErrorParam);
    }
  }, [sfErrorParam]);

  // Fetch status on load
  useEffect(() => {
    fetchSalesforceStatus();
  }, []);

  // When Salesforce is connected, auto-fetch objects if empty
  useEffect(() => {
    if (salesforceConnection.connected && salesforceObjects.length === 0) {
      setIsLoading(true);
      fetchSalesforceObjects().finally(() => setIsLoading(false));
    }
  }, [salesforceConnection.connected]);

  // When Salesforce is connected, auto-select first object (e.g. Contact or Account) if none selected
  useEffect(() => {
    if (salesforceObjects.length > 0 && !selectedSfObject) {
      const defaultObj = salesforceObjects.find(o => o.name === 'Contact') || salesforceObjects[0];
      handleSelectSfObject(defaultObj);
    }
  }, [salesforceObjects]);

  // Filter Salesforce objects
  const filteredSfObjects = useMemo(() => {
    return salesforceObjects.filter(obj => {
      if (objectFilter === 'standard' && obj.isCustom) return false;
      if (objectFilter === 'custom' && !obj.isCustom) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return (
          obj.name.toLowerCase().includes(term) ||
          obj.label.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [salesforceObjects, objectFilter, searchTerm]);

  // Connect Salesforce OAuth
  const handleConnectSalesforce = async () => {
    setIsLoading(true);
    setOauthError(null);
    const authData = await initiateSalesforceConnect(sfEnvironment);
    setIsLoading(false);
    if (authData?.isSampleClientId) {
      setIsSampleModalOpen(true);
      return;
    }
    if (authData?.authUrl) {
      window.location.href = authData.authUrl;
    }
  };

  // Demo mode simulation for testing
  const handleDemoConnect = async () => {
    setIsLoading(true);
    await simulateSalesforceDemoConnection();
    setIsLoading(false);
    addToast('Connected to Salesforce Demo Org', 'success');
  };

  // Select Salesforce Object and fetch Describe metadata
  const handleSelectSfObject = async (obj) => {
    setSelectedSfObject(obj);
    setIsLoading(true);

    const existingSchema = schemas.find(
      s => s.provider === 'salesforce' && s.objectApiName === obj.name
    );

    if (existingSchema?.fields?.length > 0) {
      setObjectFields(existingSchema.fields);
      setIsLoading(false);
    } else {
      const res = await describeAndSyncSalesforceObject(obj.name);
      if (res?.fields) {
        setObjectFields(res.fields);
      }
      setIsLoading(false);
    }
  };

  // Confirm selection and proceed to Step 4: Mapping
  const handleProceedToMapping = (chosenSchema) => {
    if (!chosenSchema) return;

    const previousSchemaId = activeImport?.destinationSchemaId;
    const isChanged = previousSchemaId && previousSchemaId !== chosenSchema.id;

    setSelectedDestinationSchema(chosenSchema);

    if (isChanged) {
      invalidateDownstream(PIPELINE_STAGES.DESTINATION, `Destination changed to ${chosenSchema.name}`);
      addToast(`Switched destination to ${chosenSchema.name}. Downstream mappings and transformations invalidated.`, 'info');
    } else {
      addToast(`Selected destination ${chosenSchema.name}`, 'success');
    }

    navigate('/app/mapping');
  };

  // Providers list
  const providers = [
    {
      id: 'salesforce',
      name: 'Salesforce CRM',
      badge: 'Live Connector',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      description: 'Live metadata discovery for standard and custom objects with full field describe.',
      icon: Cloud,
      isLive: true,
    },
    {
      id: 'hubspot',
      name: 'HubSpot CRM',
      badge: 'Starter Template',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      description: 'Generic CRM schema for HubSpot contacts, companies, and deals.',
      icon: Database,
      isLive: false,
    },
    {
      id: 'zoho',
      name: 'Zoho CRM',
      badge: 'Starter Template',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      description: 'Preconfigured standard schema for Zoho CRM leads and contacts.',
      icon: Database,
      isLive: false,
    },
    {
      id: 'dynamics',
      name: 'Microsoft Dynamics 365',
      badge: 'Starter Template',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      description: 'Starter template modeling Dynamics 365 Dataverse entities.',
      icon: Database,
      isLive: false,
    },
    {
      id: 'custom',
      name: 'Custom Destination Schema',
      badge: 'Workspace Builder',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
      description: 'Design custom target tables and field definitions tailored to internal databases.',
      icon: Sliders,
      isLive: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Persistent Step Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.DESTINATION} />

      {/* Page Header */}
      <PageHeader
        title="Destination CRM & Schema Selection"
        subtitle="Connect your target CRM or select a starter schema to prepare migration-compatible exports."
      />

      {/* Step 3 Provider Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {providers.map((p) => {
          const Icon = p.icon;
          const isSelected = selectedProvider === p.id;

          return (
            <div
              key={p.id}
              onClick={() => setSelectedProvider(p.id)}
              className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-teal bg-teal/5 ring-1 ring-teal shadow-xs'
                  : 'border-border bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected ? 'bg-teal text-white' : 'bg-surface-subtle text-content-secondary'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded border ${p.badgeClass}`}>
                    {p.badge}
                  </span>
                </div>
                <h4 className="font-semibold text-content-primary text-xs mb-1">{p.name}</h4>
                <p className="text-[11px] text-content-secondary leading-relaxed line-clamp-2">
                  {p.description}
                </p>
              </div>

              {isSelected && (
                <div className="mt-3 pt-2 border-t border-teal/20 flex items-center gap-1 text-[11px] font-semibold text-teal">
                  <Check className="w-3.5 h-3.5" />
                  <span>Selected</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* PROVIDER DETAILS WORKSPACE */}
      {selectedProvider === 'salesforce' ? (
        <div className="space-y-4">
          {/* Salesforce OAuth Error Alert Banner */}
          {oauthError && (
            <div className="p-4 bg-rose-50 border border-rose-300 rounded-xl flex items-start justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-rose-900">
                    Salesforce OAuth Authorization Error: {oauthError}
                  </h4>
                  <p className="text-xs text-rose-800 mt-0.5">
                    Salesforce rejected the connection because <code className="font-mono bg-white/80 px-1 py-0.2 rounded text-rose-900">SALESFORCE_CLIENT_ID</code> in <code className="font-mono bg-white/80 px-1 py-0.2 rounded text-rose-900">backend/.env</code> is set to a placeholder Consumer Key.
                  </p>
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setOauthError(null);
                        handleDemoConnect();
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm cursor-pointer"
                    >
                      Connect Demo Org (Simulation Mode)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSampleModalOpen(true)}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-800 hover:text-rose-950 bg-white border border-rose-300 rounded-lg hover:bg-rose-100/60 transition-colors"
                    >
                      View Connected App Setup Guide
                    </button>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOauthError(null);
                  searchParams.delete('sf_error');
                  setSearchParams(searchParams);
                }}
                className="p-1 text-rose-400 hover:text-rose-700 rounded transition-colors"
                title="Dismiss alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Connection Status Card */}
          <div className="bg-white rounded-card border border-border p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${salesforceConnection.connected ? 'bg-blue-600 text-white shadow-blue-sm' : 'bg-slate-100 text-slate-500'}`}>
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-content-primary text-sm">
                      {salesforceConnection.connected ? (salesforceConnection.organizationName || 'Connected Salesforce Org') : 'Salesforce Integration'}
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${salesforceConnection.connected ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                      {salesforceConnection.connected ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary mt-0.5">
                    {salesforceConnection.connected
                      ? `Org ID: ${salesforceConnection.organizationId || 'Live'} • User: ${salesforceConnection.userName || salesforceConnection.userEmail || 'OAuth Session'} • Environment: ${salesforceConnection.environment?.toUpperCase() || 'PRODUCTION'}`
                      : 'Connect your Salesforce organization via OAuth 2.0 to discover standard and custom objects.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {salesforceConnection.connected ? (
                  <>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setIsLoading(true);
                        fetchSalesforceObjects().finally(() => setIsLoading(false));
                        addToast('Refreshing Salesforce object metadata...', 'info');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-content-secondary hover:text-content-primary bg-surface-subtle hover:bg-slate-200/60 rounded-lg border border-border transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh Objects</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        disconnectSalesforce();
                        setSelectedSfObject(null);
                        setObjectFields(null);
                        addToast('Salesforce disconnected', 'info');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors"
                    >
                      Disconnect
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <select
                      value={sfEnvironment}
                      onChange={(e) => setSfEnvironment(e.target.value)}
                      className="px-2.5 py-1.5 bg-surface-subtle border border-border rounded-lg text-xs font-medium text-content-primary focus:outline-none focus:border-teal"
                    >
                      <option value="production">Production / Developer</option>
                      <option value="sandbox">Sandbox Org</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleConnectSalesforce}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                      <Cloud className="w-3.5 h-3.5" />
                      <span>Connect Salesforce</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDemoConnect}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-content-secondary bg-surface-subtle hover:bg-slate-200/60 rounded-lg border border-border transition-colors"
                      title="Simulate connection using realistic Salesforce mock data without external login"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-teal" />
                      <span>Demo Mode</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Connected Salesforce Object Explorer & Describe Panel */}
          {salesforceConnection.connected && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Left Column: Discovered Objects List */}
              <div className="bg-white rounded-card border border-border shadow-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase text-content-muted tracking-wider">
                    Discovered Objects ({filteredSfObjects.length})
                  </h4>
                  <div className="flex items-center gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setObjectFilter('all')}
                      className={`px-2 py-0.5 rounded font-medium ${objectFilter === 'all' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'}`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setObjectFilter('standard')}
                      className={`px-2 py-0.5 rounded font-medium ${objectFilter === 'standard' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'}`}
                    >
                      Standard
                    </button>
                    <button
                      type="button"
                      onClick={() => setObjectFilter('custom')}
                      className={`px-2 py-0.5 rounded font-medium ${objectFilter === 'custom' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'}`}
                    >
                      Custom (__c)
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-content-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search objects..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-subtle border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
                  />
                </div>

                <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                  {filteredSfObjects.map((obj) => {
                    const isSelected = selectedSfObject?.name === obj.name;
                    return (
                      <div
                        key={obj.name}
                        onClick={() => handleSelectSfObject(obj)}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50/50 shadow-xs'
                            : 'border-border bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-content-primary truncate">{obj.label}</span>
                            {obj.isCustom && (
                              <span className="text-[9px] px-1 py-0.2 rounded font-mono bg-purple-50 text-purple-700 border border-purple-200">
                                __c
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-content-muted font-mono truncate block">
                            {obj.name}
                          </span>
                        </div>
                        <ChevronRight className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-600' : 'text-content-muted'}`} />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 2 Columns: Selected Object Describe Field Inspector */}
              <div className="lg:col-span-2 bg-white rounded-card border border-border shadow-card p-5 space-y-4">
                {selectedSfObject ? (
                  <>
                    <div className="flex items-center justify-between pb-3 border-b border-border">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-sm text-content-primary">{selectedSfObject.label}</h3>
                          <span className="font-mono text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {selectedSfObject.name}
                          </span>
                          {selectedSfObject.isCustom && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                              Custom Object (__c)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-content-secondary mt-1">
                          {objectFields ? `${objectFields.length} fields retrieved directly from Salesforce Describe API.` : 'Fetching field describe metadata...'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const matchingSchema = schemas.find(
                            s => s.provider === 'salesforce' && s.objectApiName === selectedSfObject.name
                          );
                          if (matchingSchema) {
                            handleProceedToMapping(matchingSchema);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
                      >
                        <span>Select & Map This Object</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Field Describe Table */}
                    <div className="max-h-[460px] overflow-y-auto border border-border rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-surface-subtle text-[11px] font-semibold text-content-secondary uppercase border-b border-border">
                            <th className="py-2.5 px-3">Display Label</th>
                            <th className="py-2.5 px-3">Salesforce API Name</th>
                            <th className="py-2.5 px-3">Unified Type</th>
                            <th className="py-2.5 px-3 text-center">Required</th>
                            <th className="py-2.5 px-3">Constraints & Picklists</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {objectFields?.map((f) => (
                            <tr key={f.name} className="hover:bg-surface-subtle/40">
                              <td className="py-2.5 px-3 font-medium text-content-primary">
                                {f.label || f.name}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-content-secondary">
                                {f.apiName || f.name}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                                  {f.dataType}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {f.isRequired ? (
                                  <span className="px-1.5 py-0.5 rounded font-semibold text-[9px] bg-rose-50 text-rose-700 border border-rose-200">
                                    Required
                                  </span>
                                ) : (
                                  <span className="text-content-muted text-[10px]">Optional</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-[11px] text-content-secondary">
                                {f.picklistValues?.length > 0 ? (
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <span className="font-semibold text-[10px] text-slate-600">Picklist:</span>
                                    {f.picklistValues.slice(0, 3).map((pv, i) => (
                                      <span key={i} className="px-1 py-0.2 rounded bg-slate-100 text-[10px]">
                                        {typeof pv === 'string' ? pv : pv.label}
                                      </span>
                                    ))}
                                    {f.picklistValues.length > 3 && (
                                      <span className="text-[9px] text-content-muted">+{f.picklistValues.length - 3} more</span>
                                    )}
                                  </div>
                                ) : f.length ? (
                                  <span>Max length: {f.length}</span>
                                ) : f.precision ? (
                                  <span>Precision: {f.precision}, Scale: {f.scale || 0}</span>
                                ) : (
                                  <span className="text-content-muted">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="p-8 text-center text-content-muted">
                    <Database className="w-8 h-8 mx-auto text-content-muted mb-2 opacity-50" />
                    <p className="text-xs font-medium">Select a Salesforce object on the left to inspect its real metadata.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* STARTER TEMPLATE / CUSTOM SCHEMA VIEW */
        <div className="bg-white rounded-card border border-border p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-content-primary">
                  {providers.find(p => p.id === selectedProvider)?.name}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Starter Template (Generic Offline)
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1">
                This schema uses our built-in starter template. When an official connector for this CRM is launched, dynamic metadata discovery will be enabled.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {STARTER_TEMPLATES.filter(t => {
              if (selectedProvider === 'hubspot') return t.id.includes('hubspot');
              if (selectedProvider === 'zoho') return t.id.includes('zoho');
              if (selectedProvider === 'dynamics') return t.id.includes('dynamics');
              return true;
            }).map((template) => (
              <div
                key={template.id}
                className="p-4 rounded-xl border border-border bg-white hover:border-teal/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <h4 className="font-semibold text-content-primary text-xs mb-1">{template.name}</h4>
                  <p className="text-[11px] text-content-secondary leading-relaxed mb-3">
                    {template.description || `${template.fields.length} preconfigured standard CRM fields.`}
                  </p>
                  <span className="text-[10px] font-mono text-content-muted">
                    {template.fields.length} standard fields ({template.fields.filter(f => f.isRequired).length} required)
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-border flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleProceedToMapping(template)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
                  >
                    <span>Use This Schema</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Connected App Setup & Demo Mode Helper Modal */}
      <Modal
        isOpen={isSampleModalOpen}
        onClose={() => setIsSampleModalOpen(false)}
        title="Salesforce Connected App Configuration"
        size="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-bold text-amber-900">Connected App Credentials Required</h4>
              <p className="text-amber-800 mt-0.5 leading-relaxed">
                Salesforce OAuth rejects requests with <code className="font-mono bg-white/70 px-1 py-0.2 rounded">invalid_client_id</code> because <code className="font-mono bg-white/70 px-1 py-0.2 rounded">SALESFORCE_CLIENT_ID</code> in <code className="font-mono bg-white/70 px-1 py-0.2 rounded">backend/.env</code> contains default placeholder credentials.
              </p>
            </div>
          </div>

          <div className="p-4 bg-teal/5 border border-teal/20 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-teal font-bold">
              <Sparkles className="w-4 h-4" />
              <span>Recommended for Testing: Use Demo Org Mode (1 Click)</span>
            </div>
            <p className="text-content-secondary leading-relaxed">
              You can instantly test the full end-to-end pipeline with standard objects (<strong>Contact, Lead, Account, Opportunity</strong>) and custom objects (<strong>Customer_Project__c, Subscription__c</strong>) without needing a live Salesforce developer account:
            </p>
            <button
              type="button"
              onClick={() => {
                setIsSampleModalOpen(false);
                handleDemoConnect();
              }}
              className="w-full py-2.5 px-4 bg-teal hover:bg-teal-hover text-white font-semibold rounded-lg shadow-teal-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Cloud className="w-4 h-4" />
              <span>Connect High-Fidelity Salesforce Demo Org</span>
            </button>
          </div>

          <div className="border-t border-border pt-4 space-y-2.5">
            <h4 className="font-bold text-content-primary">To Connect Your Real Salesforce Org:</h4>
            <ol className="list-decimal list-inside space-y-1.5 text-content-secondary leading-relaxed">
              <li>Log in to your Salesforce Org and navigate to <strong>Setup → App Manager → New Connected App</strong>.</li>
              <li>Check <strong>Enable OAuth Settings</strong>.</li>
              <li>Set Callback URL to: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-content-primary">http://localhost:5000/api/integrations/salesforce/callback</code></li>
              <li>Add OAuth Scopes: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-content-primary">api</code>, <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-content-primary">refresh_token</code>, <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-content-primary">id</code>.</li>
              <li>Save and copy your <strong>Consumer Key</strong> and <strong>Consumer Secret</strong>.</li>
              <li>Update your <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-content-primary">backend/.env</code> file:
                <pre className="mt-1 p-2 bg-navy-950 text-slate-200 rounded font-mono text-[11px] overflow-x-auto">
SALESFORCE_CLIENT_ID="your_real_consumer_key"&#10;SALESFORCE_CLIENT_SECRET="your_real_consumer_secret"
                </pre>
              </li>
            </ol>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setIsSampleModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-content-secondary hover:text-content-primary bg-surface-subtle hover:bg-slate-200 rounded-lg border border-border transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
