import React, { useState, useEffect, useMemo } from 'react';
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
  Info
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function SalesforceConnectModal({ isOpen, onClose, onSelectSchema }) {
  const {
    salesforceConnection,
    salesforceObjects,
    fetchSalesforceStatus,
    initiateSalesforceConnect,
    disconnectSalesforce,
    fetchSalesforceObjects,
    describeAndSyncSalesforceObject,
    syncSalesforceMetadata,
    simulateSalesforceDemoConnection,
    schemas,
    addToast,
  } = useApp();

  const [environment, setEnvironment] = useState('production');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedObject, setSelectedObject] = useState(null);
  const [objectFields, setObjectFields] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all', 'standard', 'custom'
  const [showConfigGuide, setShowConfigGuide] = useState(false);

  // Fetch status on modal open
  useEffect(() => {
    if (isOpen) {
      fetchSalesforceStatus();
    }
  }, [isOpen]);

  // When connection turns active, fetch objects if empty
  useEffect(() => {
    if (isOpen && salesforceConnection.connected && salesforceObjects.length === 0) {
      setIsLoading(true);
      fetchSalesforceObjects().finally(() => setIsLoading(false));
    }
  }, [isOpen, salesforceConnection.connected]);

  // Filter objects by search and standard/custom
  const filteredObjects = useMemo(() => {
    return salesforceObjects.filter(obj => {
      if (filterType === 'standard' && obj.isCustom) return false;
      if (filterType === 'custom' && !obj.isCustom) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return (
          obj.name.toLowerCase().includes(term) ||
          obj.label.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [salesforceObjects, filterType, searchTerm]);

  // Handle Initiating Real OAuth Connect
  const handleConnect = async () => {
    setIsLoading(true);
    setShowConfigGuide(false);
    const authData = await initiateSalesforceConnect(environment);
    setIsLoading(false);
    if (authData?.isSampleClientId) {
      setShowConfigGuide(true);
      return;
    }
    if (authData?.authUrl) {
      // In production/browser, redirect to Salesforce OAuth
      window.location.href = authData.authUrl;
    }
  };

  // Handle Demo Mode Simulation
  const handleSimulateDemo = async () => {
    setIsLoading(true);
    await simulateSalesforceDemoConnection();
    setIsLoading(false);
  };

  // Handle Object Selection & Describe
  const handleSelectObject = async (obj) => {
    setSelectedObject(obj);
    setIsLoading(true);

    // Check if schema already in schemas list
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

  // Handle Metadata Refresh for Selected Object
  const handleRefreshMetadata = async () => {
    if (!selectedObject) return;
    setIsLoading(true);
    const res = await syncSalesforceMetadata(selectedObject.name);
    if (res) {
      // Refresh fields view
      const updatedSchema = schemas.find(
        s => s.provider === 'salesforce' && s.objectApiName === selectedObject.name
      );
      if (updatedSchema?.fields) {
        setObjectFields(updatedSchema.fields);
      }
    }
    setIsLoading(false);
  };

  // Apply selected object schema directly into mapping engine
  const handleUseForMapping = () => {
    if (!selectedObject) return;
    const targetSchema = schemas.find(
      s => s.provider === 'salesforce' && s.objectApiName === selectedObject.name
    );
    if (targetSchema) {
      onSelectSchema?.(targetSchema.id);
      onClose();
      addToast(`Selected live Salesforce schema "${targetSchema.name}" for mapping`, 'success');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-subtle/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00A1E0]/10 text-[#00A1E0] flex items-center justify-center font-bold">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-content-primary">
                  Salesforce Dynamic Schema Discovery
                </h2>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#00A1E0]/10 text-[#00A1E0] border border-[#00A1E0]/20">
                  Live CRM Integration
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-0.5">
                Connect your Salesforce account to dynamically discover actual standard and custom objects & fields.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-content-muted hover:text-content-primary hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Connected App Setup Guide Notice */}
          {showConfigGuide && (
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-amber-900">
                      Real Salesforce OAuth Requires a Connected App Consumer Key
                    </h4>
                    <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                      Your <code className="font-mono bg-white/70 px-1 py-0.2 rounded">backend/.env</code> file has <code className="font-mono bg-white/70 px-1 py-0.2 rounded">SALESFORCE_CLIENT_ID</code> set to a placeholder key. Salesforce will return <code className="font-mono bg-white/70 px-1 py-0.2 rounded">invalid_client_id</code> until you enter a real Connected App Consumer Key.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowConfigGuide(false)}
                  className="p-1 text-amber-500 hover:text-amber-800 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setShowConfigGuide(false);
                    handleSimulateDemo();
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm cursor-pointer"
                >
                  Use High-Fidelity Demo Org Mode (1-Click)
                </button>
                <span className="text-[11px] text-amber-800">
                  Instantly discovers Contact, Lead, and Custom Objects without any setup.
                </span>
              </div>
            </div>
          )}
          
          {/* Connection Status Card */}
          <div className={`p-5 rounded-xl border transition-all ${
            salesforceConnection.connected
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-surface-subtle border-border'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  salesforceConnection.connected
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-500'
                }`}>
                  {salesforceConnection.connected ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-content-primary">
                      {salesforceConnection.connected
                        ? (salesforceConnection.organizationName || 'Salesforce Organization Connected')
                        : 'No Salesforce Account Connected'}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      salesforceConnection.connected
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}>
                      {salesforceConnection.status || 'DISCONNECTED'}
                    </span>
                  </div>

                  {salesforceConnection.connected ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 mt-2 text-xs text-content-secondary">
                      <div>
                        <span className="font-medium text-content-muted">Org ID:</span>{' '}
                        <code className="font-mono text-content-primary font-bold">{salesforceConnection.organizationId}</code>
                      </div>
                      <div>
                        <span className="font-medium text-content-muted">Identity:</span>{' '}
                        <span className="text-content-primary">{salesforceConnection.userName || salesforceConnection.userEmail || 'Admin'}</span>
                      </div>
                      <div>
                        <span className="font-medium text-content-muted">Instance URL:</span>{' '}
                        <span className="text-content-primary font-mono text-[11px] truncate">{salesforceConnection.instanceUrl || 'Production'}</span>
                      </div>
                      <div>
                        <span className="font-medium text-content-muted">Last Synced:</span>{' '}
                        <span className="text-content-primary">
                          {salesforceConnection.lastSyncedAt
                            ? new Date(salesforceConnection.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                            : 'Just now'}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-content-muted">Environment:</span>{' '}
                        <span className="capitalize text-content-primary">{salesforceConnection.environment || 'Production'}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-content-secondary mt-1">
                      Authorize ClientSync to securely read your organization's object metadata and custom fields via OAuth 2.0.
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {salesforceConnection.connected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsLoading(true);
                        fetchSalesforceObjects().finally(() => setIsLoading(false));
                      }}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-content-primary bg-white hover:bg-slate-50 border border-border rounded-lg transition-colors cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh Objects</span>
                    </button>

                    <button
                      type="button"
                      onClick={disconnectSalesforce}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <select
                      value={environment}
                      onChange={(e) => setEnvironment(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-content-primary font-medium focus:outline-none focus:border-[#00A1E0]"
                    >
                      <option value="production">Production (login.salesforce.com)</option>
                      <option value="sandbox">Sandbox (test.salesforce.com)</option>
                    </select>

                    <button
                      type="button"
                      onClick={handleConnect}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#00A1E0] hover:bg-[#008ac0] rounded-lg shadow-sm transition-all cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Connect Salesforce</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSimulateDemo}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal bg-teal/10 hover:bg-teal/20 border border-teal/20 rounded-lg transition-all cursor-pointer"
                      title="Simulate high-fidelity Salesforce org connection for instant review"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Demo Mode</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Connected View: Object & Field Explorer */}
          {salesforceConnection.connected ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Object Selector (4 Cols) */}
              <div className="md:col-span-5 border border-border rounded-xl bg-white flex flex-col h-[520px] overflow-hidden">
                <div className="p-3 border-b border-border bg-surface-subtle/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#00A1E0]" />
                      <span>Discovered Objects</span>
                      <span className="text-[11px] font-mono text-content-muted">({filteredObjects.length})</span>
                    </span>
                    
                    <div className="flex items-center gap-1">
                      {['all', 'standard', 'custom'].map(t => (
                        <button
                          key={t}
                          onClick={() => setFilterType(t)}
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize transition-colors ${
                            filterType === t
                              ? 'bg-[#00A1E0] text-white'
                              : 'text-content-muted hover:text-content-primary'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-content-muted" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search standard or custom objects..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-[#00A1E0]"
                    />
                  </div>
                </div>

                {/* Objects List */}
                <div className="flex-1 overflow-y-auto divide-y divide-border">
                  {filteredObjects.length === 0 ? (
                    <div className="p-8 text-center text-xs text-content-muted">
                      No matching objects found.
                    </div>
                  ) : (
                    filteredObjects.map((obj) => {
                      const isSelected = selectedObject?.name === obj.name;
                      return (
                        <div
                          key={obj.name}
                          onClick={() => handleSelectObject(obj)}
                          className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[#00A1E0]/10 border-l-4 border-l-[#00A1E0]'
                              : 'hover:bg-surface-subtle'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-bold truncate ${
                                isSelected ? 'text-[#00A1E0]' : 'text-content-primary'
                              }`}>
                                {obj.label}
                              </span>
                              {obj.isCustom && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                  Custom __c
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-content-muted block truncate mt-0.5">
                              {obj.name}
                            </span>
                          </div>

                          <ArrowRight className={`w-3.5 h-3.5 flex-shrink-0 ${
                            isSelected ? 'text-[#00A1E0]' : 'text-content-muted'
                          }`} />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Field Describe Inspector (7 Cols) */}
              <div className="md:col-span-7 border border-border rounded-xl bg-white flex flex-col h-[520px] overflow-hidden">
                {selectedObject ? (
                  <>
                    <div className="p-3.5 border-b border-border bg-surface-subtle/50 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-bold text-content-primary">
                            {selectedObject.label}
                          </h3>
                          <code className="text-[11px] font-mono text-teal bg-teal/10 px-1.5 py-0.5 rounded">
                            {selectedObject.name}
                          </code>
                          {selectedObject.isCustom && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                              Custom Object
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-content-secondary mt-0.5">
                          {objectFields?.length || 0} fields discovered • Display labels & API names preserved
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleRefreshMetadata}
                          disabled={isLoading}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg transition-colors cursor-pointer"
                          title="Refresh field describe from Salesforce"
                        >
                          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                          <span>Sync</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleUseForMapping}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Map This Object</span>
                        </button>
                      </div>
                    </div>

                    {/* Fields Table */}
                    <div className="flex-1 overflow-y-auto">
                      {isLoading ? (
                        <div className="p-12 text-center text-xs text-content-muted flex flex-col items-center gap-2">
                          <RefreshCw className="w-5 h-5 animate-spin text-[#00A1E0]" />
                          <span>Describing object metadata via Salesforce REST API...</span>
                        </div>
                      ) : !objectFields || objectFields.length === 0 ? (
                        <div className="p-12 text-center text-xs text-content-muted">
                          No fields available for this object.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-surface-subtle border-b border-border text-[10px] font-bold text-content-muted uppercase tracking-wider sticky top-0 z-10">
                            <tr>
                              <th className="py-2.5 px-3">Display Label</th>
                              <th className="py-2.5 px-3">API Name</th>
                              <th className="py-2.5 px-3">Type</th>
                              <th className="py-2.5 px-3">Constraints / Picklist</th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {objectFields.map((field) => (
                              <tr key={field.name} className="hover:bg-surface-subtle/50 transition-colors">
                                <td className="py-2.5 px-3 font-semibold text-content-primary">
                                  {field.label}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">
                                  {field.name}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-700">
                                    {field.dataType}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3">
                                  {field.picklistValues && field.picklistValues.length > 0 ? (
                                    <div className="flex items-center gap-1 flex-wrap max-w-[200px]">
                                      {field.picklistValues.slice(0, 3).map((pv, pIdx) => (
                                        <span
                                          key={pIdx}
                                          className="text-[9px] px-1 rounded bg-teal/10 text-teal border border-teal/20"
                                        >
                                          {pv.label || pv.value}
                                        </span>
                                      ))}
                                      {field.picklistValues.length > 3 && (
                                        <span className="text-[9px] text-content-muted">
                                          +{field.picklistValues.length - 3} more
                                        </span>
                                      )}
                                    </div>
                                  ) : field.length ? (
                                    <span className="text-[10px] text-content-muted">
                                      max {field.length} chars
                                    </span>
                                  ) : field.precision ? (
                                    <span className="text-[10px] text-content-muted">
                                      ({field.precision}, {field.scale || 0})
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-content-muted">—</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {field.isRequired && (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-100 text-rose-700">
                                        Required
                                      </span>
                                    )}
                                    {field.isCustom && (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                                        __c
                                      </span>
                                    )}
                                    {!field.isCreateable && (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-slate-100 text-slate-600">
                                        Read-only
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-content-muted space-y-3">
                    <Database className="w-10 h-10 text-slate-300" />
                    <div>
                      <p className="text-xs font-semibold text-content-primary">Select a Salesforce Object</p>
                      <p className="text-xs text-content-secondary mt-0.5 max-w-xs">
                        Click on any standard or custom object on the left to inspect its live field definitions, data types, constraints, and picklist values.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center border border-dashed border-border rounded-xl bg-surface-subtle/40 space-y-3">
              <Cloud className="w-12 h-12 text-[#00A1E0] mx-auto opacity-70" />
              <div className="max-w-md mx-auto">
                <h4 className="text-sm font-bold text-content-primary">Connect Your Salesforce Organization</h4>
                <p className="text-xs text-content-secondary mt-1">
                  Once connected, ClientSync will automatically query Salesforce REST metadata endpoints to discover your organization's real standard and custom objects.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleConnect}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#00A1E0] hover:bg-[#008ac0] rounded-lg shadow-sm transition-all cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Connect Live Salesforce</span>
                </button>
                <button
                  type="button"
                  onClick={handleSimulateDemo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal bg-teal/10 hover:bg-teal/20 border border-teal/20 rounded-lg transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Simulate Demo Connection</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-border bg-surface-subtle/50 flex items-center justify-between text-xs text-content-secondary">
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-teal" />
            <span>OAuth 2.0 with AES-256-GCM token encryption at rest. Tokens never exposed to client.</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-content-primary bg-white hover:bg-surface-subtle border border-border rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
