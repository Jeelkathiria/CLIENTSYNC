import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  Layers,
  Settings2,
  Plus,
  RefreshCw,
  Bookmark,
  ChevronDown,
  Info,
  Check,
  X,
  FileSpreadsheet,
  Download,
  Database,
  ExternalLink,
  ShieldCheck,
  Eye,
  Cloud
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import MigrationStepIndicator from '../components/common/MigrationStepIndicator';
import { useApp } from '../context/AppContext';
import { DATA_TYPES } from '../utils/schemaDetection';
import {
  CONFIDENCE_LEVELS,
  generateMappingSuggestions,
  validateMappingConfiguration,
  checkTypeCompatibility,
} from '../utils/mappingEngine';
import { PIPELINE_STAGES } from '../utils/pipelineLifecycle';
import { STARTER_TEMPLATES } from '../data/starterTemplates';
import SchemaBuilderModal from '../components/mapping/SchemaBuilderModal';
import SaveTemplateModal from '../components/mapping/SaveTemplateModal';
import SalesforceConnectModal from '../components/integrations/SalesforceConnectModal';

export default function SchemaMapping() {
  const navigate = useNavigate();
  const {
    activeImport,
    schemas = [],
    setSchemas,
    mappingTemplates = [],
    saveTemplate,
    deleteTemplate,
    activeMappingConfig,
    saveMappingConfig,
    salesforceConnection,
    syncSalesforceMetadata,
    addToast,
  } = useApp();

  // Selected Destination Schema
  const [selectedSchemaId, setSelectedSchemaId] = useState(() => {
    return schemas[0]?.id || STARTER_TEMPLATES[0].id;
  });

  // Current Working Mappings: array of mapping objects
  const [mappings, setMappings] = useState([]);
  const [isBuilderModalOpen, setIsBuilderModalOpen] = useState(false);
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
  const [isSalesforceModalOpen, setIsSalesforceModalOpen] = useState(false);
  const [isRefreshingMetadata, setIsRefreshingMetadata] = useState(false);
  const [editingSchema, setEditingSchema] = useState(null);
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'unmapped', 'conflicts', 'high_confidence'

  // Retrieve current active destination schema object
  const activeSchema = useMemo(() => {
    const found = schemas.find(s => s.id === selectedSchemaId);
    if (found) return found;
    return STARTER_TEMPLATES.find(t => t.id === selectedSchemaId) || STARTER_TEMPLATES[0];
  }, [schemas, selectedSchemaId]);

  // Source columns extracted from activeImport
  const sourceColumns = useMemo(() => {
    if (!activeImport || !activeImport.sourceSchema) return [];
    return activeImport.sourceSchema.columns || [];
  }, [activeImport]);

  // Source signature for template matching
  const sourceSignature = activeImport?.sourceSchema?.schemaSignature || '';

  // Check if any saved template matches current CSV source signature
  const matchingTemplate = useMemo(() => {
    if (!sourceSignature || !mappingTemplates.length) return null;
    return mappingTemplates.find(t => t.sourceSignature === sourceSignature) || null;
  }, [sourceSignature, mappingTemplates]);

  // Initialize or re-generate mapping suggestions when schema or activeImport changes
  useEffect(() => {
    if (sourceColumns.length > 0 && activeSchema?.fields) {
      // If we already have saved active mapping for this import & schema, restore it
      if (activeMappingConfig && activeMappingConfig.destinationSchemaId === activeSchema.id && activeMappingConfig.fieldMappings?.length > 0) {
        setMappings(activeMappingConfig.fieldMappings);
      } else {
        const auto = generateMappingSuggestions(sourceColumns, activeSchema.fields);
        setMappings(auto);
      }
    } else {
      setMappings([]);
    }
  }, [sourceColumns, activeSchema, activeMappingConfig]);

  // Run Real-time Validation Engine on Current Mappings
  const validationReport = useMemo(() => {
    if (!activeSchema?.fields) return { isValid: false, errors: [], warnings: [], stats: {} };
    return validateMappingConfiguration(mappings, activeSchema.fields, sourceColumns);
  }, [mappings, activeSchema, sourceColumns]);

  // High confidence suggestions count that are not yet confirmed
  const unconfirmedHighCount = useMemo(() => {
    return mappings.filter(m => m.confidence === CONFIDENCE_LEVELS.HIGH && !m.isConfirmed).length;
  }, [mappings]);

  // Handle Changing Destination Field for a Source Column
  const handleDestinationChange = (sourceColumnName, newDestName) => {
    setMappings(prev =>
      prev.map(m => {
        if (m.sourceColumn !== sourceColumnName) return m;

        if (!newDestName) {
          // Unmapped
          return {
            ...m,
            destinationField: null,
            destinationFieldLabel: null,
            destinationType: null,
            isRequired: false,
            confidence: CONFIDENCE_LEVELS.UNMAPPED,
            score: 0,
            matchReason: 'User unmapped',
            status: 'unmapped',
            isConfirmed: true,
            isAmbiguous: false,
            defaultValue: '',
          };
        }

        const destField = activeSchema.fields.find(f => f.name === newDestName);
        if (!destField) return m;

        const comp = checkTypeCompatibility(m.sourceType, destField.dataType);

        return {
          ...m,
          destinationField: destField.name,
          destinationFieldLabel: destField.label || destField.name,
          destinationType: destField.dataType,
          isRequired: !!destField.isRequired,
          isCompatible: comp.isCompatible,
          compatibilityNote: comp.reason,
          confidence: comp.isCompatible ? CONFIDENCE_LEVELS.HIGH : CONFIDENCE_LEVELS.MEDIUM,
          matchReason: 'Manually assigned',
          status: 'confirmed',
          isConfirmed: true,
          isAmbiguous: false,
          defaultValue: destField.defaultValue || '',
        };
      })
    );
  };

  // 1-Click Accept All High Confidence Suggestions
  const handleAcceptHighConfidence = () => {
    setMappings(prev =>
      prev.map(m => {
        if (m.confidence === CONFIDENCE_LEVELS.HIGH && m.destinationField) {
          return { ...m, isConfirmed: true, status: 'confirmed' };
        }
        return m;
      })
    );
    addToast(`Accepted all high-confidence field matches`, 'success');
  };

  // Reset to freshly generated automatic suggestions
  const handleResetAutoSuggestions = () => {
    if (sourceColumns.length > 0 && activeSchema?.fields) {
      const fresh = generateMappingSuggestions(sourceColumns, activeSchema.fields);
      setMappings(fresh);
      addToast('Reset to automatic mapping suggestions', 'info');
    }
  };

  // Apply a Saved Template
  const handleApplyTemplate = (template) => {
    if (!template || !template.mappingsJson) return;

    // Switch to template's destination schema if different
    if (template.destinationSchemaId && template.destinationSchemaId !== selectedSchemaId) {
      setSelectedSchemaId(template.destinationSchemaId);
    }

    const templateMap = new Map();
    template.mappingsJson.forEach(item => {
      templateMap.set(item.sourceColumn, item.destinationField);
    });

    setMappings(prev =>
      prev.map(m => {
        const targetDest = templateMap.get(m.sourceColumn);
        if (targetDest) {
          const destField = activeSchema?.fields?.find(f => f.name === targetDest);
          return {
            ...m,
            destinationField: targetDest,
            destinationFieldLabel: destField ? (destField.label || destField.name) : targetDest,
            destinationType: destField ? destField.dataType : 'String',
            isRequired: !!destField?.isRequired,
            confidence: CONFIDENCE_LEVELS.HIGH,
            status: 'confirmed',
            isConfirmed: true,
            matchReason: `Applied from template "${template.name}"`,
          };
        }
        return m;
      })
    );

    addToast(`Applied saved template "${template.name}"`, 'success');
  };

  // Save Confirmed Mapping Configuration
  const handleConfirmAndSave = () => {
    if (!validationReport.isValid) {
      addToast('Please resolve blocking mapping errors before confirming', 'error');
      return;
    }

    saveMappingConfig({
      importId: activeImport?.id,
      destinationSchemaId: activeSchema.id,
      destinationSchemaName: activeSchema.name,
      fieldMappings: mappings,
      stats: validationReport.stats,
    });

    addToast(`Mapping confirmed for ${activeSchema.name} (${validationReport.stats.mappedColumnsCount} fields mapped)`, 'success');
    navigate('/app/transformations');
  };

  // Filter mappings according to user selection
  const filteredMappings = useMemo(() => {
    if (filterMode === 'unmapped') {
      return mappings.filter(m => !m.destinationField);
    }
    if (filterMode === 'conflicts') {
      const collidedDests = new Set(validationReport.duplicateCollisions.map(c => c.destinationField));
      return mappings.filter(m => collidedDests.has(m.destinationField));
    }
    if (filterMode === 'high_confidence') {
      return mappings.filter(m => m.confidence === CONFIDENCE_LEVELS.HIGH);
    }
    return mappings;
  }, [mappings, filterMode, validationReport]);

  // If no CSV file is loaded, render clear Empty State
  if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="CRM Schema Mapping Engine"
          subtitle="Map CSV columns to destination CRM objects with multi-signal alias detection."
        />
        <div className="bg-white rounded-card border border-border p-8 shadow-card">
          <EmptyState
            icon={Layers}
            title="No Active CSV Dataset Found"
            description="Upload a CSV file exported from your CRM to detect source columns, inspect data types, and map fields."
            actionText="Upload CRM CSV"
            onAction={() => navigate('/app/import')}
          />
        </div>
      </div>
    );
  }

  // Type Badges Color Styling
  const getTypeBadgeClass = (type) => {
    switch (type) {
      case DATA_TYPES.EMAIL:
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case DATA_TYPES.PHONE:
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case DATA_TYPES.DATE:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case DATA_TYPES.BOOLEAN:
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case DATA_TYPES.INTEGER:
      case DATA_TYPES.DECIMAL:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // Confidence Pill Styling
  const getConfidenceBadge = (confidence, isAmbiguous) => {
    if (isAmbiguous) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertCircle className="w-3 h-3" />
          <span>Ambiguous</span>
        </span>
      );
    }
    switch (confidence) {
      case CONFIDENCE_LEVELS.HIGH:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal/10 text-teal border border-teal/20">
            <Check className="w-3 h-3" />
            <span>High confidence</span>
          </span>
        );
      case CONFIDENCE_LEVELS.MEDIUM:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3 h-3" />
            <span>Medium confidence</span>
          </span>
        );
      case CONFIDENCE_LEVELS.LOW:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <span>Low confidence</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-dashed border-slate-300">
            <span>Unmapped</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 7-Step Migration Indicator */}
      <MigrationStepIndicator currentStage={PIPELINE_STAGES.MAPPING} />

      {/* Page Header with Primary Actions */}
      <PageHeader
        title="CRM Schema Mapping Engine"
        subtitle="Automatic alias matching and manual mapping workspace for CRM migrations."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => navigate('/app/destination')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <span>← Destination CRM</span>
            </button>

            <button
              onClick={() => setIsSalesforceModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors shadow-xs"
              title="Connect Salesforce org or discover live standard & custom objects"
            >
              <Cloud className="w-3.5 h-3.5 text-blue-600" />
              <span>{salesforceConnection?.connected ? 'Salesforce Objects' : 'Connect Salesforce'}</span>
              {salesforceConnection?.connected && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>

            <button
              onClick={() => {
                setEditingSchema(null);
                setIsBuilderModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-teal" />
              <span>New Destination Schema</span>
            </button>

            <button
              onClick={() => setIsSaveTemplateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
              title="Save confirmed mappings as a reusable template"
            >
              <Bookmark className="w-3.5 h-3.5 text-content-secondary" />
              <span>Save as Template</span>
            </button>

            <button
              onClick={handleConfirmAndSave}
              disabled={!validationReport.isValid}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm & Configure Transformations</span>
            </button>
          </div>
        }
      />

      {/* Matching Template Auto-Discovery Banner */}
      {matchingTemplate && (
        <div className="p-4 bg-teal/10 border border-teal/30 rounded-card flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-teal text-white flex items-center justify-center flex-shrink-0">
              <Bookmark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-content-primary text-xs flex items-center gap-2">
                <span>Saved Mapping Template Detected:</span>
                <span className="text-teal font-mono">{matchingTemplate.name}</span>
              </p>
              <p className="text-[11px] text-content-secondary truncate">
                This template matches the column signature of "{activeImport.fileName}". Apply previously confirmed mappings with 1 click.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleApplyTemplate(matchingTemplate)}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm flex-shrink-0 transition-colors"
          >
            Apply Template
          </button>
        </div>
      )}

      {/* Destination Schema Selector Bar */}
      <div className="bg-white rounded-card border border-border p-4 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap min-w-0">
          <div>
            <span className="text-[10px] font-semibold uppercase text-content-muted">Source CSV File</span>
            <p className="text-xs font-semibold text-content-primary flex items-center gap-1.5 truncate">
              <FileSpreadsheet className="w-3.5 h-3.5 text-teal flex-shrink-0" />
              <span className="font-mono text-teal truncate">{activeImport.fileName}</span>
              <span className="text-content-muted font-normal">({activeImport.sourceSchema?.totalRecords || activeImport.rows.length} rows)</span>
            </p>
          </div>

          <div className="h-7 w-px bg-border hidden sm:block" />

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase text-content-muted">Destination Schema:</span>
            <select
              value={selectedSchemaId}
              onChange={(e) => setSelectedSchemaId(e.target.value)}
              className="px-3 py-1.5 bg-surface-subtle border border-border rounded-lg text-xs font-semibold text-content-primary focus:outline-none focus:border-teal cursor-pointer"
            >
              {schemas.filter(s => s.provider === 'salesforce').length > 0 && (
                <optgroup label="Live Discovered Salesforce Objects">
                  {schemas.filter(s => s.provider === 'salesforce').map(s => (
                    <option key={s.id} value={s.id}>
                      ☁️ {s.name} ({s.fields?.length || 0} fields){s.isCustomObject ? ' [Custom __c]' : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Built-in Starter Templates (Generic Offline)">
                {STARTER_TEMPLATES.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.fields.length} fields)</option>
                ))}
              </optgroup>
              {schemas.filter(s => !s.isTemplate && s.provider !== 'salesforce').length > 0 && (
                <optgroup label="Custom Workspace Schemas">
                  {schemas.filter(s => !s.isTemplate && s.provider !== 'salesforce').map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.fields.length} fields)</option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {activeSchema?.provider === 'salesforce' && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                <Cloud className="w-3 h-3 text-blue-600" />
                <span>Live Salesforce</span>
                {activeSchema.salesforceOrgId && (
                  <span className="font-mono text-[9px] opacity-80 font-normal">({activeSchema.salesforceOrgId})</span>
                )}
              </span>

              {activeSchema.isCustomObject && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono font-medium bg-purple-50 text-purple-700 border border-purple-200">
                  Custom Object (__c)
                </span>
              )}

              <button
                type="button"
                disabled={isRefreshingMetadata}
                onClick={async () => {
                  if (activeSchema.objectApiName) {
                    setIsRefreshingMetadata(true);
                    addToast(`Refreshing metadata for ${activeSchema.objectApiName}...`, 'info');
                    try {
                      await syncSalesforceMetadata(activeSchema.objectApiName);
                      addToast(`Synced latest metadata for ${activeSchema.name}`, 'success');
                    } catch (err) {
                      addToast(err.message || 'Failed to sync metadata', 'error');
                    } finally {
                      setIsRefreshingMetadata(false);
                    }
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded transition-colors"
                title="Refresh latest fields & picklists directly from Salesforce"
              >
                <RefreshCw className={`w-3 h-3 text-blue-600 ${isRefreshingMetadata ? 'animate-spin' : ''}`} />
                <span>Refresh Metadata</span>
              </button>
            </div>
          )}

          {activeSchema?.isTemplate && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-teal/10 text-teal border border-teal/20">
              <Sparkles className="w-3 h-3" />
              <span>Starter Template (Customizable)</span>
            </span>
          )}
        </div>

        {/* Quick Suggestion Actions */}
        <div className="flex items-center gap-2">
          {unconfirmedHighCount > 0 && (
            <button
              onClick={handleAcceptHighConfidence}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal bg-teal/10 hover:bg-teal/20 rounded-lg transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Accept High Confidence ({unconfirmedHighCount})</span>
            </button>
          )}

          <button
            onClick={handleResetAutoSuggestions}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-content-secondary hover:text-content-primary border border-border rounded-lg bg-white hover:bg-surface-subtle transition-colors"
            title="Re-run suggestion engine"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-suggest</span>
          </button>
        </div>
      </div>

      {/* Validation Issue Alerts Banner */}
      {(!validationReport.isValid || validationReport.warnings.length > 0) && (
        <div className="space-y-2">
          {validationReport.errors.map((err, i) => (
            <div key={`err-${i}`} className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <div className="font-medium flex-1">{err}</div>
            </div>
          ))}

          {validationReport.warnings.map((warn, i) => (
            <div key={`warn-${i}`} className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <div className="font-medium flex-1">{warn}</div>
            </div>
          ))}
        </div>
      )}

      {/* Main Mapping Workspace: Left Source & Center Mapping Table + Right Destination Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* LEFT 3 COLUMNS: Interactive Mapping Workspace */}
        <div className="lg:col-span-3 space-y-4">
          {/* Table Header Filter Tabs */}
          <div className="flex items-center justify-between border-b border-border pb-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-content-primary">Mapping Filter:</span>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                  filterMode === 'all' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'
                }`}
              >
                All Source Columns ({mappings.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('unmapped')}
                className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                  filterMode === 'unmapped' ? 'bg-navy-900 text-white' : 'text-content-secondary hover:bg-surface-subtle'
                }`}
              >
                Unmapped ({validationReport.stats.unmappedColumnsCount || 0})
              </button>
              {validationReport.duplicateCollisions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFilterMode('conflicts')}
                  className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                    filterMode === 'conflicts' ? 'bg-rose-600 text-white' : 'text-rose-600 bg-rose-50'
                  }`}
                >
                  Collisions ({validationReport.duplicateCollisions.length})
                </button>
              )}
            </div>

            <div className="text-[11px] text-content-muted">
              {validationReport.stats.mappedColumnsCount} of {mappings.length} columns mapped
            </div>
          </div>

          {/* Mapping Table */}
          <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-subtle text-[11px] font-semibold text-content-secondary uppercase border-b border-border">
                  <th className="py-3 px-4">Source CSV Column</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Sample Values</th>
                  <th className="py-3 px-2 text-center w-8"></th>
                  <th className="py-3 px-4">Destination CRM Field</th>
                  <th className="py-3 px-3">Confidence</th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMappings.map((m) => {
                  const isCollision = validationReport.duplicateCollisions.some(
                    c => c.destinationField === m.destinationField
                  );

                  return (
                    <tr
                      key={m.sourceColumn}
                      className={`hover:bg-surface-subtle/40 transition-colors ${
                        isCollision ? 'bg-rose-50/40' : ''
                      }`}
                    >
                      {/* Source Column Name */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-content-primary font-mono text-xs flex items-center gap-1.5">
                          <span>{m.sourceColumn}</span>
                          {activeImport?.sourceSchema?.duplicateColumns?.some(d => d.name === m.sourceColumn) && (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-amber-100 text-amber-800 font-sans" title="Duplicate header name in CSV">
                              Duplicate
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Detected Data Type */}
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${getTypeBadgeClass(m.sourceType)}`}>
                          {m.sourceType || 'String'}
                        </span>
                      </td>

                      {/* Sample Value Preview */}
                      <td className="py-3 px-3">
                        <span
                          className="text-content-secondary text-[11px] truncate max-w-[140px] block font-mono"
                          title={m.sampleDisplay}
                        >
                          {m.sampleDisplay || '—'}
                        </span>
                      </td>

                      {/* Arrow Connector */}
                      <td className="py-3 px-2 text-center text-content-muted">
                        <ArrowRight className="w-3.5 h-3.5 inline text-teal" />
                      </td>

                      {/* Destination Field Picker */}
                      <td className="py-3 px-4">
                        <select
                          value={m.destinationField || ''}
                          onChange={(e) => handleDestinationChange(m.sourceColumn, e.target.value)}
                          className={`w-full p-2 bg-white border rounded-lg text-xs font-medium focus:outline-none transition-colors ${
                            isCollision
                              ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:border-rose-500'
                              : m.destinationField
                              ? 'border-border text-content-primary focus:border-teal'
                              : 'border-dashed border-border-strong text-content-muted focus:border-teal'
                          }`}
                        >
                          <option value="">[ Leave Unmapped ]</option>
                          {activeSchema.fields.map((f) => {
                            const isCustom = f.isCustom || (f.apiName || f.name).endsWith('__c');
                            const apiName = f.apiName || f.name;
                            const label = f.label || f.name;
                            return (
                              <option key={f.name} value={f.name}>
                                {label} {apiName !== label ? `(${apiName})` : ''} {isCustom ? '[__c]' : ''} {f.isRequired ? '*(Required)' : ''} ({f.dataType})
                              </option>
                            );
                          })}
                        </select>

                        {m.destinationField && (
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {(() => {
                              const destField = activeSchema.fields.find(f => f.name === m.destinationField);
                              const isCustom = destField?.isCustom || (destField?.apiName || m.destinationField).endsWith('__c');
                              const apiName = destField?.apiName || m.destinationField;
                              return (
                                <>
                                  {apiName && apiName !== destField?.label && (
                                    <span className="text-[10px] font-mono text-content-muted">
                                      API: {apiName}
                                    </span>
                                  )}
                                  {isCustom && (
                                    <span className="text-[9px] px-1 py-0.2 rounded font-mono bg-purple-50 text-purple-700 border border-purple-200">
                                      Custom __c
                                    </span>
                                  )}
                                  {destField?.picklistValues?.length > 0 && (
                                    <span className="text-[9px] px-1 py-0.2 rounded bg-slate-100 text-slate-600 font-sans" title={destField.picklistValues.slice(0, 5).join(', ')}>
                                      Picklist ({destField.picklistValues.length})
                                    </span>
                                  )}
                                </>
                              );
                            })()}
                            {m.matchReason && (
                              <span className="text-[10px] text-content-muted truncate">
                                • {m.matchReason}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Confidence Pill */}
                      <td className="py-3 px-3">
                        {getConfidenceBadge(m.confidence, m.isAmbiguous)}
                      </td>

                      {/* Action & Status */}
                      <td className="py-3 px-3 text-center">
                        {m.destinationField ? (
                          <div className="flex items-center justify-center gap-1">
                            <span className="inline-flex items-center text-[11px] font-semibold text-teal" title="Field is mapped">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDestinationChange(m.sourceColumn, '')}
                              className="p-1 rounded text-content-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Clear mapping"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-content-muted text-[11px]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT 1 COLUMN: Destination Schema Inspector Pane */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-card border border-border p-4 shadow-card space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase font-semibold text-content-muted">
                  {activeSchema.provider === 'salesforce' ? 'Live Salesforce Object' : 'Target Entity'}
                </span>
                <span className="text-[10px] font-semibold text-teal font-mono">
                  {validationReport.stats.mappedColumnsCount} / {activeSchema.fields.length} Mapped
                </span>
              </div>
              <h3 className="font-bold text-content-primary text-sm flex items-center gap-1.5">
                {activeSchema.provider === 'salesforce' && <Cloud className="w-4 h-4 text-blue-600" />}
                <span>{activeSchema.name}</span>
              </h3>
              {activeSchema.objectApiName && (
                <p className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded mt-1 inline-block border border-blue-200">
                  API: {activeSchema.objectApiName}
                </p>
              )}
              {activeSchema.lastSyncedAt && (
                <p className="text-[10px] text-content-muted mt-1">
                  Synced: {new Date(activeSchema.lastSyncedAt).toLocaleTimeString()}
                </p>
              )}
              <p className="text-[11px] text-content-secondary mt-1 leading-relaxed">
                {activeSchema.description || 'Target CRM schema field definitions.'}
              </p>
            </div>

            <div className="h-px bg-border" />

            {/* Field Status Checklist */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-semibold text-content-muted block">
                Destination Requirements
              </span>
              <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
                {activeSchema.fields.map((f) => {
                  const mappedSource = mappings.find(m => m.destinationField === f.name);
                  const isMapped = !!mappedSource;
                  const isMissingRequired = f.isRequired && !isMapped && !f.defaultValue;
                  const isCustomField = f.isCustom || (f.apiName || f.name).endsWith('__c');

                  return (
                    <div
                      key={f.name}
                      className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-all ${
                        isMissingRequired
                          ? 'border-rose-300 bg-rose-50/60'
                          : isMapped
                          ? 'border-border bg-surface-subtle/50'
                          : 'border-border-subtle bg-white text-content-muted'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-content-primary truncate">{f.label || f.name}</span>
                          {isCustomField && (
                            <span className="text-[9px] px-1 py-0.2 rounded font-mono bg-purple-50 text-purple-700">
                              __c
                            </span>
                          )}
                          {f.isRequired && (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-rose-100 text-rose-700 font-semibold">
                              Req
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-content-muted font-mono truncate">
                          {isMapped ? `← ${mappedSource.sourceColumn}` : f.defaultValue ? `Default: "${f.defaultValue}"` : 'Not mapped'}
                        </p>
                      </div>

                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono border ${getTypeBadgeClass(f.dataType)} flex-shrink-0`}>
                        {f.dataType}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setEditingSchema(activeSchema);
                  setIsBuilderModalOpen(true);
                }}
                className="w-full py-1.5 px-3 text-xs font-medium text-content-secondary hover:text-content-primary bg-surface-subtle hover:bg-slate-200/60 rounded-lg border border-border text-center transition-colors"
              >
                Customize Schema Fields
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Destination Schema Builder Modal */}
      <SchemaBuilderModal
        isOpen={isBuilderModalOpen}
        onClose={() => setIsBuilderModalOpen(false)}
        initialSchema={editingSchema}
        onSave={(newSchema) => {
          if (editingSchema) {
            setSchemas(prev => prev.map(s => s.id === newSchema.id ? newSchema : s));
            addToast(`Updated schema "${newSchema.name}"`, 'success');
          } else {
            const created = {
              ...newSchema,
              id: `schema-${Date.now()}`,
              isTemplate: false,
            };
            setSchemas(prev => [created, ...prev]);
            setSelectedSchemaId(created.id);
            addToast(`Created custom schema "${created.name}"`, 'success');
          }
        }}
      />

      {/* Save Template Modal */}
      <SaveTemplateModal
        isOpen={isSaveTemplateModalOpen}
        onClose={() => setIsSaveTemplateModalOpen(false)}
        sourceSignature={sourceSignature}
        destinationSchemaName={activeSchema.name}
        mappedFieldsCount={validationReport.stats.mappedColumnsCount || 0}
        onSave={({ name, description }) => {
          saveTemplate({
            name,
            description,
            sourceSignature,
            destinationSchemaId: activeSchema.id,
            mappings: mappings.filter(m => m.destinationField).map(m => ({
              sourceColumn: m.sourceColumn,
              destinationField: m.destinationField,
            })),
          });
          addToast(`Mapping template "${name}" saved`, 'success');
        }}
      />

      {/* Salesforce OAuth & Live Schema Discovery Modal */}
      <SalesforceConnectModal
        isOpen={isSalesforceModalOpen}
        onClose={() => setIsSalesforceModalOpen(false)}
        onSelectSchema={(schemaId) => {
          setSelectedSchemaId(schemaId);
          setIsSalesforceModalOpen(false);
        }}
      />
    </div>
  );
}
