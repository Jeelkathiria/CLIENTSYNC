import React, { createContext, useContext, useState, useEffect } from 'react';
import { WORKSPACES, INTEGRATIONS } from '../data/mockData';
import { parseCSV } from '../utils/csvParser';
import { validateRow, validateDataset, parseAndValidateDate } from '../utils/validationRules';
import { detectSourceSchema } from '../utils/schemaDetection';
import { STARTER_TEMPLATES } from '../data/starterTemplates';
import { applyTransformations, detectPassedDateFormat, harmonizeDateValue } from '../utils/transformationEngine';
import { validateTransformedRecords, VALIDATION_STATUS } from '../utils/destinationValidation';
import { generateMigrationCSV, generateValidationReportCSV, EXPORT_OPTIONS } from '../utils/exportEngine';
import {
  PIPELINE_STAGES,
  STAGE_STATUS,
  PIPELINE_STATE,
  createInitialVersions,
  createInitialStageStatuses,
  invalidateDownstream as pipelineInvalidateDownstream,
  isExportAuthorized,
} from '../utils/pipelineLifecycle';

const AppContext = createContext(null);

const STORAGE_KEYS = {
  ACTIVE_IMPORT: 'clientsync_active_import',
  IMPORT_HISTORY: 'clientsync_import_history',
  CUSTOMERS: 'clientsync_customers',
  SETTINGS: 'clientsync_settings',
  SCHEMAS: 'clientsync_schemas',
  MAPPING_TEMPLATES: 'clientsync_mapping_templates',
  ACTIVE_MAPPING: 'clientsync_active_mapping',
  TRANSFORMATION_RULES: 'clientsync_transformation_rules',
  VALIDATION_RESULT: 'clientsync_validation_result',
  SALESFORCE_CONNECTION: 'clientsync_salesforce_connection',
  SALESFORCE_OBJECTS: 'clientsync_salesforce_objects',
};

export function AppProvider({ children }) {
  // Workspaces (clean tenant state)
  const [workspaces, setWorkspaces] = useState(WORKSPACES);
  const [activeWorkspace, setActiveWorkspace] = useState(WORKSPACES[0]);

  // Notifications
  const [notifications, setNotifications] = useState([]);

  // Toasts
  const [toasts, setToasts] = useState([]);

  // Active CSV / Import State - initialized from localStorage if available
  const [activeImport, setActiveImport] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_IMPORT);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Import History - initialized from localStorage if available
  const [importHistory, setImportHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.IMPORT_HISTORY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Customers Directory - initialized from localStorage if available
  const [customers, setCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isCustomerDrawerOpen, setIsCustomerDrawerOpen] = useState(false);

  // Selected Import for Details Drawer
  const [selectedImport, setSelectedImport] = useState(null);
  const [isImportDrawerOpen, setIsImportDrawerOpen] = useState(false);

  // CRM Destination Schemas (Starter Templates + Custom Schemas)
  const [schemas, setSchemas] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SCHEMAS);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure built-in starter templates are always available
        const customOnly = parsed.filter(s => !s.isTemplate);
        return [...STARTER_TEMPLATES, ...customOnly];
      }
      return STARTER_TEMPLATES;
    } catch (e) {
      return STARTER_TEMPLATES;
    }
  });

  // Reusable Mapping Templates
  const [mappingTemplates, setMappingTemplates] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MAPPING_TEMPLATES);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Active Mapping Configuration for current activeImport
  const [activeMappingConfig, setActiveMappingConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_MAPPING);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Field-level Transformation Rules
  const [transformationRules, setTransformationRules] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSFORMATION_RULES);
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Phase 3C: Destination Schema Validation Result
  const [activeValidationResult, setActiveValidationResult] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VALIDATION_RESULT);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Integrations list
  const [integrations, setIntegrations] = useState(INTEGRATIONS);

  // Phase 3D: Salesforce Live Connection & Discovered Objects
  const [salesforceConnection, setSalesforceConnection] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SALESFORCE_CONNECTION);
      return saved ? JSON.parse(saved) : { connected: false, status: 'DISCONNECTED' };
    } catch (e) {
      return { connected: false, status: 'DISCONNECTED' };
    }
  });

  const [salesforceObjects, setSalesforceObjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SALESFORCE_OBJECTS);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // User & Workspace Settings
  const [settings, setSettings] = useState(() => {
    const defaults = {
      workspaceName: 'Primary Workspace',
      slug: 'primary-workspace',
      domain: 'workspace.clientsync.io',
      timezone: 'UTC-05:00 (Eastern Time)',
      retentionDays: '90',
      userName: 'Workspace Admin',
      userEmail: 'admin@clientsync.io',
      userRole: 'Enterprise Admin',
      autoTrimWhitespace: true,
      strictEmailValidation: true,
      autoDeduplicate: false,
      delimiterDetection: 'auto',
      notifyEmailOnSuccess: true,
      notifyEmailOnFailure: true,
      notifySlack: false,
      slackWebhookUrl: '',
      apiKey: 'cs_live_9f8a32e18d94b0c72e519c23a78b',
    };
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch (e) {
      return defaults;
    }
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Save changes to localStorage so refreshing the page never loses edits or state
  useEffect(() => {
    try {
      if (activeImport) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_IMPORT, JSON.stringify(activeImport));
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_IMPORT);
      }
    } catch (e) {
      console.warn('LocalStorage save error for activeImport:', e);
    }
  }, [activeImport]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.IMPORT_HISTORY, JSON.stringify(importHistory));
    } catch (e) {
      console.warn('LocalStorage save error for importHistory:', e);
    }
  }, [importHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
    } catch (e) {
      console.warn('LocalStorage save error for customers:', e);
    }
  }, [customers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SCHEMAS, JSON.stringify(schemas));
    } catch (e) {
      console.warn('LocalStorage save error for schemas:', e);
    }
  }, [schemas]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MAPPING_TEMPLATES, JSON.stringify(mappingTemplates));
    } catch (e) {
      console.warn('LocalStorage save error for mappingTemplates:', e);
    }
  }, [mappingTemplates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SALESFORCE_CONNECTION, JSON.stringify(salesforceConnection));
    } catch (e) {
      console.warn('LocalStorage save error for salesforceConnection:', e);
    }
  }, [salesforceConnection]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SALESFORCE_OBJECTS, JSON.stringify(salesforceObjects));
    } catch (e) {
      console.warn('LocalStorage save error for salesforceObjects:', e);
    }
  }, [salesforceObjects]);

  useEffect(() => {
    try {
      if (activeMappingConfig) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_MAPPING, JSON.stringify(activeMappingConfig));
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_MAPPING);
      }
    } catch (e) {
      console.warn('LocalStorage save error for activeMappingConfig:', e);
    }
  }, [activeMappingConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSFORMATION_RULES, JSON.stringify(transformationRules));
    } catch (e) {
      console.warn('LocalStorage save error for transformationRules:', e);
    }
  }, [transformationRules]);

  useEffect(() => {
    try {
      if (activeValidationResult) {
        localStorage.setItem(STORAGE_KEYS.VALIDATION_RESULT, JSON.stringify(activeValidationResult));
      } else {
        localStorage.removeItem(STORAGE_KEYS.VALIDATION_RESULT);
      }
    } catch (e) {
      console.warn('LocalStorage save error for activeValidationResult:', e);
    }
  }, [activeValidationResult]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.warn('LocalStorage save error for settings:', e);
    }
  }, [settings]);

  // Toast notification helper
  const addToast = (message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Notification actions
  const markNotificationRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    addToast('All notifications marked as read', 'info');
  };

  const clearNotifications = () => {
    setNotifications([]);
    addToast('Notification panel cleared', 'info');
  };

  // Process and load real CSV uploaded from browser
  const loadCustomCSV = (fileName, fileSize, content, fileHash = null) => {
    // Duplicate upload prevention safeguard:
    if (fileHash) {
      const exactMatch = importHistory.find(
        item => item.workspaceId === activeWorkspace.id && item.fileHash === fileHash
      );
      if (exactMatch) {
        const msg = `Upload blocked: An identical CSV file (${exactMatch.fileName}) already exists in this workspace.`;
        addToast(msg, 'error', 5000);
        return { error: msg };
      }
    }
    const nameMatch = importHistory.find(
      item => item.workspaceId === activeWorkspace.id && item.fileName.toLowerCase() === fileName.toLowerCase()
    );
    if (nameMatch) {
      const msg = `Upload blocked: A CSV file named "${fileName}" already exists in this workspace.`;
      addToast(msg, 'error', 5000);
      return { error: msg };
    }

    const parsed = parseCSV(content);

    if (parsed.error) {
      addToast(`Parsing error: ${parsed.error}`, 'error');
      return { error: parsed.error };
    }

    const importId = `imp-${Date.now().toString(36).slice(-5)}`;
    const initialStatus = parsed.stats.isReady ? 'Ready for Review' : 'Attention Needed';

    // 1. Run Source Schema Detection Engine
    const detectedSourceSchema = detectSourceSchema(parsed.headers, parsed.rows);
    const initialVersions = createInitialVersions();
    const initialStageStatuses = createInitialStageStatuses();
    const immutableOriginalRows = JSON.parse(JSON.stringify(parsed.rows));

    const newImportData = {
      id: importId,
      workspaceId: activeWorkspace.id,
      fileName,
      fileSize,
      fileHash,
      uploadedAt: new Date().toISOString(),
      rawContent: content,
      ...parsed,
      originalRows: immutableOriginalRows, // Preserved immutable original records
      sourceSchema: detectedSourceSchema,
      status: initialStatus,
      versions: initialVersions,
      stageStatuses: initialStageStatuses,
      pipelineState: PIPELINE_STATE.UPLOADED,
      outdatedReasons: {},
    };

    setActiveImport(newImportData);

    // Add to real import history
    const newHistoryItem = {
      id: importId,
      workspaceId: activeWorkspace.id,
      fileName,
      fileHash,
      fileSize,
      uploadedDate: 'Just now',
      dateFormatted: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      records: parsed.rows.length,
      columnsCount: parsed.headers.length,
      errorCount: parsed.stats.errorCount,
      warningCount: parsed.stats.warningCount,
      status: initialStatus,
      duration: '—',
      initiatedBy: settings.userName,
      targetSystem: 'ClientSync Staging',
      rawContent: content,
      rows: parsed.rows,
      originalRows: immutableOriginalRows,
      headers: parsed.headers,
      columnMeta: parsed.columnMeta,
      stats: parsed.stats,
      sourceSchema: detectedSourceSchema,
      versions: initialVersions,
      stageStatuses: initialStageStatuses,
      pipelineState: PIPELINE_STATE.UPLOADED,
    };
    setImportHistory(prev => [newHistoryItem, ...prev]);

    // If file has customer columns, extract real customer records into directory
    const nameCol = parsed.headers.find(h => /name/i.test(h));
    const emailCol = parsed.headers.find(h => /email/i.test(h));
    const companyCol = parsed.headers.find(h => /company|org/i.test(h));
    const phoneCol = parsed.headers.find(h => /phone/i.test(h));
    const roleCol = parsed.headers.find(h => /role|title/i.test(h));

    if (nameCol || emailCol) {
      const extractedCustomers = parsed.rows.map((row, idx) => ({
        id: `CUST-${1001 + idx}`,
        name: row[nameCol] || (emailCol ? String(row[emailCol] || '').split('@')[0] : `Record ${idx + 1}`),
        email: emailCol ? row[emailCol] : '—',
        company: companyCol ? row[companyCol] : 'Direct Import',
        phone: phoneCol ? row[phoneCol] : '—',
        role: roleCol ? row[roleCol] : 'Imported Record',
        importedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        status: row._errorCount > 0 ? 'Attention Needed' : 'Active',
        tier: 'Standard',
        sourceFile: fileName,
        attributes: {}
      }));
      setCustomers(extractedCustomers);
    }

    // Add dynamic notification
    setNotifications(prev => [
      {
        id: `notif-${Date.now()}`,
        title: 'CSV File Ingested',
        message: `"${fileName}" parsed: ${parsed.rows.length} rows. Status: ${initialStatus}.`,
        time: 'Just now',
        read: false,
        type: parsed.stats.isReady ? 'success' : 'warning',
      },
      ...prev,
    ]);

    // Asynchronously register in backend API if available
    try {
      fetch('http://localhost:5000/api/imports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: importId,
          workspaceId: activeWorkspace.id,
          fileName,
          fileHash,
          fileSize: typeof fileSize === 'number' ? fileSize : 0,
          totalRows: parsed.rows.length,
          totalColumns: parsed.headers.length,
          status: initialStatus,
        }),
      }).catch(() => {
        // Silent catch if backend is offline during client dev
      });
    } catch (e) {
      // Ignore network error in client offline
    }

    addToast(`"${fileName}" loaded (${parsed.rows.length.toLocaleString()} rows, ${parsed.stats.errorCount} blocking errors)`, parsed.stats.isReady ? 'success' : 'info');
    return newImportData;
  };

  /**
   * FEATURE 1: Inline Cell Editing & Immediate Revalidation
   * Allows editing cells at any stage—including before, during, or after auto-corrections/transformations.
   * Updates cell value, preserves manual overrides, revalidates row and entire dataset,
   * keeps both source CSV and destination CRM representations in sync, and recalculates readiness.
   */
  const updateCell = (rowId, column, newValue, explicitDestField = null) => {
    if (!activeImport || !activeImport.rows) return;

    let trimmedValue = typeof newValue === 'string' ? newValue.trim() : newValue;
    const oldRow = activeImport.rows.find(r =>
      r._rowId == rowId ||
      r._rowNumber == rowId ||
      r.id == rowId ||
      (r._rowId !== undefined && String(r._rowId) === String(rowId))
    );
    if (!oldRow) return;

    // Bridge source column and destination field if mapping exists
    const allMappings = activeMappingConfig?.fieldMappings || activeMappingConfig?.mappings || [];
    let sourceCol = column;
    let destCol = explicitDestField || column;
    const mapping = allMappings.find(
      m => m.destinationField === column || m.sourceColumn === column
    );
    if (mapping) {
      sourceCol = mapping.sourceColumn;
      destCol = explicitDestField || mapping.destinationField;
    }

    // Auto-fix dates: If the target column is a date column or value is formatted like a date,
    // automatically normalize valid dates to clean ISO YYYY-MM-DD
    const isDateField = /(date|birthday|dob|created|joined|expiry)/i.test(column) ||
      /(date|birthday|dob|created|joined|expiry)/i.test(sourceCol) ||
      /(date|birthday|dob|created|joined|expiry)/i.test(destCol) ||
      activeImport.columnMeta?.some(m => (m.name === column || m.name === sourceCol) && m.type === 'date');

    if (isDateField && typeof trimmedValue === 'string' && trimmedValue) {
      const dateCheck = parseAndValidateDate(trimmedValue);
      if (dateCheck.isValid && dateCheck.normalized) {
        trimmedValue = dateCheck.normalized;
      }
    }

    const currentVal = oldRow[sourceCol] !== undefined ? oldRow[sourceCol] : oldRow[destCol];
    const hasCellIssue = oldRow._issues?.some(i => i.column === column || i.column === sourceCol || i.column === destCol);

    if (!hasCellIssue && currentVal === trimmedValue && oldRow[column] === trimmedValue && oldRow[destCol] === trimmedValue) return; // No change

    // 1. Update the row with new cell value on both source and destination keys
    const updatedRows = activeImport.rows.map(r => {
      const isTarget = r._rowId == rowId || r._rowNumber == rowId || r.id == rowId ||
                       (r._rowId !== undefined && String(r._rowId) === String(rowId));
      if (isTarget) {
        const updatedRow = {
          ...r,
          [sourceCol]: trimmedValue,
          [destCol]: trimmedValue,
          _transformed: {
            ...(r._transformed || {}),
            [destCol]: trimmedValue,
          },
          _userEdited: {
            ...(r._userEdited || {}),
            [sourceCol]: trimmedValue,
            [destCol]: trimmedValue,
            [column]: trimmedValue,
          },
        };

        // 2. Revalidate row immediately against source schema
        const rowValidation = validateRow(updatedRow, activeImport.headers, activeImport.columnMeta);
        return {
          ...updatedRow,
          _status: rowValidation.status,
          _issues: rowValidation.issues,
          _errorCount: rowValidation.errorCount,
          _warningCount: rowValidation.warningCount,
        };
      }
      return r;
    });

    // 3. Recalculate dataset-wide metrics
    let totalErrors = 0;
    let totalWarnings = 0;
    let validRowsCount = 0;
    let invalidRowsCount = 0;
    let warningRowsCount = 0;

    updatedRows.forEach(r => {
      totalErrors += r._errorCount || 0;
      totalWarnings += r._warningCount || 0;
      if (r._status === 'valid') validRowsCount++;
      else if (r._status === 'warning') warningRowsCount++;
      else if (r._status === 'invalid') invalidRowsCount++;
    });

    const isReady = totalErrors === 0 && updatedRows.length > 0;
    const newImportStatus = isReady ? 'Ready for Review' : 'Attention Needed';
    const healthScore = updatedRows.length > 0 ? Math.round((validRowsCount / updatedRows.length) * 100) : 100;

    // 4. Update transformedRows preserving user edits
    let transformedRows = (activeImport.transformedRows || updatedRows).map(tr => {
      const isTarget = tr._rowId == rowId || tr._rowNumber == rowId || tr.id == rowId ||
                       (tr._rowId !== undefined && String(tr._rowId) === String(rowId));
      if (isTarget) {
        return {
          ...tr,
          [sourceCol]: trimmedValue,
          [destCol]: trimmedValue,
          _transformed: {
            ...(tr._transformed || {}),
            [destCol]: trimmedValue,
          },
          _userEdited: {
            ...(tr._userEdited || {}),
            [sourceCol]: trimmedValue,
            [destCol]: trimmedValue,
            [column]: trimmedValue,
          },
        };
      }
      return tr;
    });

    // Re-run transformation pipeline on updated rows if rules exist, respecting manual edits
    if (activeMappingConfig && transformationRules && Object.keys(transformationRules).length > 0) {
      const transRes = applyTransformations(updatedRows, allMappings, transformationRules);
      transformedRows = transRes.transformedRows.map(tr => {
        // Overlay any manual user edits so auto-transformation never overwrites them
        const matchingRow = updatedRows.find(ur =>
          ur._rowId == tr._rowId || ur._rowNumber == tr._rowId || (ur._rowId !== undefined && String(ur._rowId) === String(tr._rowId))
        );
        if (matchingRow?._userEdited) {
          return {
            ...tr,
            ...matchingRow._userEdited,
            _userEdited: matchingRow._userEdited,
          };
        }
        return tr;
      });
    }

    const updatedImport = {
      ...activeImport,
      rows: updatedRows,
      transformedRows,
      stats: {
        ...activeImport.stats,
        errorCount: totalErrors,
        warningCount: totalWarnings,
        validRowsCount,
        warningRowsCount,
        invalidRowsCount,
        isReady,
        healthScore,
      },
      status: newImportStatus,
    };

    // 5. Immediate Destination Schema Revalidation
    if (activeMappingConfig && activeMappingConfig.destinationSchemaId) {
      const targetSchema = schemas.find(s => s.id === activeMappingConfig.destinationSchemaId);
      if (targetSchema) {
        const valRes = validateTransformedRecords(
          transformedRows,
          targetSchema,
          allMappings,
          { sourceHeaders: activeImport.headers }
        );
        setActiveValidationResult(valRes);
        updatedImport.validationResult = valRes;
      }
    }

    setActiveImport(updatedImport);

    // Update in import history as well
    setImportHistory(prev =>
      prev.map(item =>
        item.id === activeImport.id
          ? {
              ...item,
              errorCount: totalErrors,
              warningCount: totalWarnings,
              status: newImportStatus,
              rows: updatedRows,
              transformedRows,
            }
          : item
      )
    );

    // Check if a previously blocking error on this record was resolved
    const hadErrorsBefore = oldRow._errorCount > 0;
    const hasErrorsNow = updatedRows.find(r =>
      r._rowId == rowId || r._rowNumber == rowId || (r._rowId !== undefined && String(r._rowId) === String(rowId))
    )?._errorCount > 0;

    if (hadErrorsBefore && !hasErrorsNow) {
      addToast(`Record #${rowId} errors resolved! Now valid.`, 'success');
    } else {
      addToast(`Cell updated in row #${rowId}. Revalidated.`, 'info');
    }

    if (totalErrors === 0 && isReady) {
      addToast('All blocking errors resolved! Import is now Ready.', 'success', 5000);
    }
  };

  /**
   * Harmonizes dates to match the column's passed format.
   * Discovers the format used by passed/valid dates in each date column (e.g. DD-MM-YYYY)
   * and changes all inconsistent/error dates (month names like "03-Aug-2026", numbers,
   * alternate delimiters, and ambiguous dates) to match that exact passed format.
   */
  const harmonizeDatesToPassedFormat = (targetField = null) => {
    if (!activeImport || !activeImport.rows || activeImport.rows.length === 0) return { count: 0 };

    const mappings = activeMappingConfig?.fieldMappings || activeMappingConfig?.mappings || [];
    let fixedCount = 0;
    const detectedFormats = {};

    // 1. Identify date columns in dataset
    const dateHeaders = targetField ? [targetField] : activeImport.headers.filter(h => {
      const mapping = mappings.find(m => m.sourceColumn === h || m.destinationField === h);
      return /(date|birthday|dob|created|joined|expiry)/i.test(h) ||
        (mapping && /(date|birthday|dob|created|joined|expiry)/i.test(mapping.destinationField)) ||
        activeImport.columnMeta?.some(m => m.name === h && m.type === 'date');
    });

    if (dateHeaders.length === 0) {
      addToast('No date columns found in the active dataset to harmonize.', 'info');
      return { count: 0 };
    }

    // 2. Pre-detect the passed format for each date column
    dateHeaders.forEach(col => {
      const colValues = activeImport.rows.map(r => r[col]).filter(v => v !== undefined && v !== null && v !== '');
      const detected = detectPassedDateFormat(colValues);
      detectedFormats[col] = detected;
    });

    // 3. Transform dates in each row to match the column's passed format
    const updatedRows = activeImport.rows.map(row => {
      let rowModified = false;
      const newRow = { ...row };
      const autoCorrected = { ...(row._autoCorrected || {}) };
      const userEdited = { ...(row._userEdited || {}) };

      dateHeaders.forEach(col => {
        const val = row[col];
        if (val !== undefined && val !== null && String(val).trim()) {
          const detected = detectedFormats[col];
          const harmonized = harmonizeDateValue(val, detected);

          if (harmonized !== val) {
            newRow[col] = harmonized;
            const mapping = mappings.find(m => m.sourceColumn === col || m.destinationField === col);
            if (mapping?.destinationField) {
              newRow[mapping.destinationField] = harmonized;
              userEdited[mapping.destinationField] = harmonized;
            }
            autoCorrected[col] = {
              original: val,
              corrected: harmonized,
              reason: `Date changed to match column's passed format (${detected.formatPattern})`,
            };
            userEdited[col] = harmonized;
            rowModified = true;
            fixedCount++;
          }
        }
      });

      if (rowModified) {
        newRow._autoCorrected = autoCorrected;
        newRow._userEdited = userEdited;
        const rowValidation = validateRow(newRow, activeImport.headers, activeImport.columnMeta);
        return {
          ...newRow,
          _status: rowValidation.status,
          _issues: rowValidation.issues,
          _errorCount: rowValidation.errorCount,
          _warningCount: rowValidation.warningCount,
        };
      }
      return row;
    });

    let totalErrors = 0;
    let totalWarnings = 0;
    let validRowsCount = 0;
    let invalidRowsCount = 0;
    let warningRowsCount = 0;

    updatedRows.forEach(r => {
      totalErrors += r._errorCount || 0;
      totalWarnings += r._warningCount || 0;
      if (r._status === 'valid') validRowsCount++;
      else if (r._status === 'warning') warningRowsCount++;
      else if (r._status === 'invalid') invalidRowsCount++;
    });

    const isReady = totalErrors === 0 && updatedRows.length > 0;
    const newImportStatus = isReady ? 'Ready for Review' : 'Attention Needed';
    const healthScore = updatedRows.length > 0 ? Math.round((validRowsCount / updatedRows.length) * 100) : 100;

    // Re-run transformation pipeline on updated rows if rules exist
    let transformedRows = updatedRows;
    if (activeMappingConfig && transformationRules && Object.keys(transformationRules).length > 0) {
      const transRes = applyTransformations(updatedRows, mappings, transformationRules);
      transformedRows = transRes.transformedRows;
    }

    const updatedImport = {
      ...activeImport,
      rows: updatedRows,
      transformedRows,
      _harmonizedDates: true,
      stats: {
        ...activeImport.stats,
        errorCount: totalErrors,
        warningCount: totalWarnings,
        validRowsCount,
        warningRowsCount,
        invalidRowsCount,
        isReady,
        healthScore,
      },
      status: newImportStatus,
      importStatus: newImportStatus,
      isTransformed: true,
    };

    setActiveImport(updatedImport);
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_IMPORT, JSON.stringify(updatedImport));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }

    setImportHistory(prev =>
      prev.map(item =>
        item.id === activeImport.id
          ? {
              ...item,
              errorCount: totalErrors,
              warningCount: totalWarnings,
              status: newImportStatus,
              rows: updatedRows,
            }
          : item
      )
    );

    const primaryFormat = Object.values(detectedFormats)[0]?.formatPattern || 'DD-MM-YYYY';
    if (fixedCount > 0) {
      addToast(`Changed ${fixedCount} date(s) to match passed format (${primaryFormat})!`, 'success');
    } else {
      addToast(`All dates in column already match the passed format (${primaryFormat}).`, 'info');
    }

    return { count: fixedCount, format: primaryFormat };
  };

  /**
   * Auto-Fix All Dates: Uses passed date format detection to align inconsistent
   * and error dates with the valid dates in the dataset.
   */
  const autoFixAllDates = () => {
    const res = harmonizeDatesToPassedFormat();
    return res.count || 0;
  };

  /**
   * FEATURE 2: Check Duplicate Upload
   * Checks both backend API and local import history in workspace.
   */
  const checkDuplicateUpload = async (fileName, fileHash) => {
    // 1. Try Backend API first
    try {
      const res = await fetch('http://localhost:5000/api/imports/check-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          fileName,
          fileHash,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.data && json.data.isDuplicate) {
          return json.data;
        }
      }
    } catch (e) {
      // Backend may be offline or in development; proceed to workspace history check
    }

    // 2. Check local workspace import history
    if (fileHash) {
      const exactMatch = importHistory.find(
        item => item.workspaceId === activeWorkspace.id && item.fileHash === fileHash
      );
      if (exactMatch) {
        return {
          isDuplicate: true,
          conflictType: 'exact_duplicate',
          existingImport: exactMatch,
        };
      }
    }

    const nameMatch = importHistory.find(
      item => item.workspaceId === activeWorkspace.id && item.fileName.toLowerCase() === fileName.toLowerCase()
    );
    if (nameMatch) {
      return {
        isDuplicate: true,
        conflictType: 'filename_conflict',
        existingImport: nameMatch,
      };
    }

    return { isDuplicate: false, conflictType: 'none', existingImport: null };
  };

  const clearActiveImport = () => {
    setActiveImport(null);
    setActiveValidationResult(null);
    setActiveExportJob(null);
  };

  /**
   * Delete import by ID or filename from local state and backend database
   */
  const deleteImport = async (id) => {
    // 1. Identify target item to know its ID, fileName, and fileHash
    const targetItem = importHistory.find(item => item.id === id || item.fileName === id);
    const targetId = targetItem?.id || id;
    const workspaceId = targetItem?.workspaceId || activeWorkspace?.id || 'ws-default';

    // 2. Remove from local state immediately
    setImportHistory(prev => prev.filter(item => item.id !== targetId && item.id !== id && item.fileName !== id));
    if (activeImport?.id === targetId || activeImport?.id === id || activeImport?.fileName === id) {
      clearActiveImport();
    }

    // 3. Delete from backend database (Prisma / PostgreSQL) and resilient memory store
    try {
      const resp = await fetch(
        `http://localhost:5000/api/imports/${encodeURIComponent(targetId)}?workspaceId=${encodeURIComponent(workspaceId)}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
        }
      );
      if (resp.ok) {
        addToast('Import deleted from database and workspace successfully', 'info');
      } else {
        addToast('Import removed from history', 'info');
      }
    } catch (e) {
      // Backend offline or local fallback
      addToast('Import removed from local workspace', 'info');
    }
  };

  const toggleIntegration = (id) => {
    setIntegrations(prev =>
      prev.map(item => {
        if (item.id === id) {
          const nextState = !item.connected;
          addToast(
            nextState ? `${item.name} connected successfully` : `${item.name} disconnected`,
            nextState ? 'success' : 'info'
          );
          return {
            ...item,
            connected: nextState,
            syncStatus: nextState ? 'Connected just now' : 'Not Connected',
          };
        }
        return item;
      })
    );
  };

  const updateSettings = (partial) => {
    setSettings(prev => ({ ...prev, ...partial }));
    addToast('Settings saved successfully', 'success');
  };

  /**
   * Reusable Mapping Templates & Configurations
   */
  const saveTemplate = (templateData) => {
    const newTemplate = {
      id: `tmpl-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...templateData,
    };
    setMappingTemplates(prev => [newTemplate, ...prev.filter(t => t.name !== templateData.name)]);
    try {
      fetch('http://localhost:5000/api/schemas/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTemplate),
      }).catch(() => {});
    } catch (e) {}
    return newTemplate;
  };

  const deleteTemplate = (templateId) => {
    setMappingTemplates(prev => prev.filter(t => t.id !== templateId));
    try {
      fetch(`http://localhost:5000/api/schemas/templates/${templateId}`, {
        method: 'DELETE',
      }).catch(() => {});
    } catch (e) {}
  };

  const saveMappingConfig = (configData) => {
    const normalizedMappings = configData.fieldMappings || configData.mappings || [];
    const updated = {
      id: `mapcfg-${Date.now()}`,
      updatedAt: new Date().toISOString(),
      mappings: normalizedMappings,
      fieldMappings: normalizedMappings,
      ...configData,
    };
    setActiveMappingConfig(updated);

    if (activeImport) {
      const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
      const currentVersions = activeImport.versions || createInitialVersions();
      const currentReasons = activeImport.outdatedReasons || {};

      const { updatedStatuses, updatedVersions, updatedReasons } = pipelineInvalidateDownstream(
        PIPELINE_STAGES.MAPPING,
        'Field mappings reconfigured',
        currentStatuses,
        currentVersions,
        currentReasons
      );

      setActiveImport(prev => ({
        ...prev,
        stageStatuses: {
          ...updatedStatuses,
          [PIPELINE_STAGES.MAPPING]: STAGE_STATUS.COMPLETED,
        },
        versions: updatedVersions,
        outdatedReasons: updatedReasons,
        pipelineState: PIPELINE_STATE.MAPPING_CONFIRMED,
      }));
    }

    try {
      fetch('http://localhost:5000/api/schemas/mapping-configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch(() => {});
    } catch (e) {}
    return updated;
  };

  /**
   * Apply Transformed Rows to Active Import and Trigger Revalidation
   * Automatically reflects auto-corrected values on rows while preserving user manual edits.
   */
  const applyTransformationsToActiveImport = (pipelineResult) => {
    if (!activeImport || !pipelineResult) return;

    // Preserve auto-corrected values on rows while keeping any explicit manual edits
    const updatedRows = (pipelineResult.transformedRows || []).map((tr, idx) => {
      const origRow = activeImport.rows[idx] || {};
      const merged = {
        ...origRow,
        ...tr,
        _transformed: tr._transformed || {},
        _autoCorrected: { ...(origRow._autoCorrected || {}) },
      };

      // Map destination transformed values back to source columns as well
      activeMappingConfig?.mappings?.forEach(m => {
        if (m.sourceColumn && m.destinationField && tr[m.destinationField] !== undefined) {
          // If the user already manually edited this field, keep the manual edit
          if (origRow._userEdited?.[m.sourceColumn] !== undefined) {
            merged[m.sourceColumn] = origRow._userEdited[m.sourceColumn];
            merged[m.destinationField] = origRow._userEdited[m.destinationField];
          } else {
            merged[m.sourceColumn] = tr[m.destinationField];
            if (tr[m.destinationField] !== origRow[m.sourceColumn]) {
              merged._autoCorrected[m.sourceColumn] = tr[m.destinationField];
            }
          }
        }
      });
      return merged;
    });

    const validationResult = validateDataset(activeImport.headers, updatedRows, activeImport.columnMeta);

    const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
    const currentVersions = activeImport.versions || createInitialVersions();
    const currentReasons = activeImport.outdatedReasons || {};

    const { updatedStatuses, updatedVersions, updatedReasons } = pipelineInvalidateDownstream(
      PIPELINE_STAGES.TRANSFORMATION,
      'Data transformations updated or recalculated',
      currentStatuses,
      currentVersions,
      currentReasons
    );

    const updatedImport = {
      ...activeImport,
      rows: validationResult.rows,
      stats: {
        ...activeImport.stats,
        ...validationResult.stats,
      },
      transformedRows: pipelineResult.transformedRows,
      transformationStats: pipelineResult.stats,
      transformationErrors: pipelineResult.errors,
      transformationWarnings: pipelineResult.warnings,
      isTransformed: true,
      importStatus: validationResult.importStatus,
      stageStatuses: {
        ...updatedStatuses,
        [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.COMPLETED,
      },
      versions: updatedVersions,
      outdatedReasons: updatedReasons,
      pipelineState: PIPELINE_STATE.TRANSFORMATION_COMPLETED,
    };

    setActiveImport(updatedImport);

    try {
      fetch('http://localhost:5000/api/transformations/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          importId: activeImport.id,
          rulesApplied: transformationRules,
          errorsSummary: pipelineResult.errors,
          stats: pipelineResult.stats,
        }),
      }).catch(() => {});
    } catch (e) {}
  };

  /**
   * Phase 3C: Run Destination Schema Validation Engine
   */
  const runDestinationValidation = (customSchema = null, customMappings = null) => {
    if (!activeImport) return null;

    const targetSchema = customSchema || schemas.find(s => s.id === activeMappingConfig?.destinationSchemaId) || schemas[0];
    const targetMappings = customMappings || activeMappingConfig?.mappings || [];
    const rowsToValidate = activeImport.transformedRows || activeImport.rows || [];

    const valResult = validateTransformedRecords(
      rowsToValidate,
      targetSchema,
      targetMappings,
      { sourceHeaders: activeImport.headers }
    );

    const currentVersions = activeImport.versions || createInitialVersions();
    valResult.mappingVersion = currentVersions.mappingVersion;
    valResult.transformationVersion = currentVersions.transformationVersion;
    valResult.sourceSchemaVersion = currentVersions.sourceSchemaVersion;
    valResult.destinationSchemaVersion = currentVersions.destinationSchemaVersion;
    valResult.validatedAt = new Date().toISOString();

    setActiveValidationResult(valResult);

    const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
    const newVersions = {
      ...currentVersions,
      validationVersion: (currentVersions.validationVersion || 0) + 1,
    };
    const newStatuses = {
      ...currentStatuses,
      [PIPELINE_STAGES.VALIDATION]: STAGE_STATUS.COMPLETED,
      [PIPELINE_STAGES.EXPORT]: currentStatuses[PIPELINE_STAGES.EXPORT] === STAGE_STATUS.COMPLETED ? STAGE_STATUS.OUTDATED : currentStatuses[PIPELINE_STAGES.EXPORT],
    };
    const newReasons = {
      ...(activeImport.outdatedReasons || {}),
    };
    if (currentStatuses[PIPELINE_STAGES.EXPORT] === STAGE_STATUS.COMPLETED) {
      newReasons[PIPELINE_STAGES.EXPORT] = 'Validation was re-run with newer records';
    }

    const updatedImport = {
      ...activeImport,
      validationResult: valResult,
      stageStatuses: newStatuses,
      versions: newVersions,
      outdatedReasons: newReasons,
      pipelineState: PIPELINE_STATE.VALIDATION_COMPLETED,
    };
    setActiveImport(updatedImport);

    // Asynchronously register run in backend API
    try {
      fetch(`http://localhost:5000/api/validation/${activeImport.id}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          destinationSchema: targetSchema,
          activeMappings: targetMappings,
          records: rowsToValidate,
        }),
      }).catch(() => {});
    } catch (e) {}

    return valResult;
  };

  /**
   * Phase 3C: Generate and Download Destination Migration CSV
   */
  const downloadMigrationExport = (exportType = EXPORT_OPTIONS.READY_AND_WARNING) => {
    if (!activeImport) {
      addToast('No active import to export.', 'error');
      return null;
    }

    const targetSchema = schemas.find(s => s.id === activeMappingConfig?.destinationSchemaId) || schemas[0];
    const records = activeValidationResult?.validatedRecords || activeImport.transformedRows || activeImport.rows || [];

    try {
      const result = generateMigrationCSV(records, targetSchema, {
        exportType,
        fileName: activeImport.fileName || 'clientsync_export',
        sanitizeFormulas: true,
      });

      // Browser file download trigger
      const blob = new Blob([result.csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', result.fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Register export in backend API
      try {
        fetch(`http://localhost:5000/api/exports/${activeImport.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: activeWorkspace.id,
            destinationSchema: targetSchema,
            records,
            exportType,
            fileName: result.fileName,
          }),
        }).catch(() => {});
      } catch (e) {}

      addToast(`Export generated: ${result.exportedCount} records downloaded (${result.fileName}).`, 'success');
      return result;
    } catch (err) {
      addToast(`Export failed: ${err.message}`, 'error');
      return null;
    }
  };

  /**
   * Phase 3C: Download Detailed Validation Audit Report CSV
   */
  const downloadValidationReport = () => {
    if (!activeImport || !activeValidationResult) {
      addToast('Run validation first before downloading report.', 'error');
      return null;
    }

    const targetSchema = schemas.find(s => s.id === activeMappingConfig?.destinationSchemaId) || schemas[0];
    const reportCsv = generateValidationReportCSV(activeValidationResult, {
      fileName: activeImport.fileName,
      schemaName: targetSchema?.name || 'CRM Target',
    });

    const blob = new Blob([reportCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `validation_report_${activeImport.fileName || 'dataset'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast('Validation audit report downloaded.', 'info');
    return reportCsv;
  };

  /**
   * Pipeline Stage Invalidation: Invalidates downstream stages whenever an upstream stage changes.
   */
  const invalidateDownstream = (fromStage, reason = 'Configuration updated') => {
    if (!activeImport) return;
    const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
    const currentVersions = activeImport.versions || createInitialVersions();
    const currentReasons = activeImport.outdatedReasons || {};

    const { updatedStatuses, updatedVersions, updatedReasons } = pipelineInvalidateDownstream(
      fromStage,
      reason,
      currentStatuses,
      currentVersions,
      currentReasons
    );

    const updatedImport = {
      ...activeImport,
      stageStatuses: updatedStatuses,
      versions: updatedVersions,
      outdatedReasons: updatedReasons,
    };

    setActiveImport(updatedImport);
    return updatedImport;
  };

  /**
   * Step 2: Update Source Schema Extraction & Column Metadata
   */
  const updateSourceSchema = (newSourceSchema) => {
    if (!activeImport) return;
    const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
    const currentVersions = activeImport.versions || createInitialVersions();
    const currentReasons = activeImport.outdatedReasons || {};

    const { updatedStatuses, updatedVersions, updatedReasons } = pipelineInvalidateDownstream(
      PIPELINE_STAGES.SOURCE_SCHEMA,
      'Source schema column definitions or types were modified',
      currentStatuses,
      currentVersions,
      currentReasons
    );

    const updatedImport = {
      ...activeImport,
      sourceSchema: newSourceSchema,
      stageStatuses: {
        ...updatedStatuses,
        [PIPELINE_STAGES.SOURCE_SCHEMA]: STAGE_STATUS.COMPLETED,
      },
      versions: updatedVersions,
      outdatedReasons: updatedReasons,
      pipelineState: PIPELINE_STATE.SCHEMA_DETECTED,
    };

    setActiveImport(updatedImport);
    addToast('Source schema configuration saved', 'success');
    return updatedImport;
  };

  /**
   * Step 3: Set Selected Destination CRM Schema
   */
  const setSelectedDestinationSchema = (schema) => {
    if (!activeImport || !schema) return;
    const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
    const currentVersions = activeImport.versions || createInitialVersions();
    const currentReasons = activeImport.outdatedReasons || {};

    const { updatedStatuses, updatedVersions, updatedReasons } = pipelineInvalidateDownstream(
      PIPELINE_STAGES.DESTINATION,
      `Destination schema changed to "${schema.name}"`,
      currentStatuses,
      currentVersions,
      currentReasons
    );

    const updatedImport = {
      ...activeImport,
      destinationSchemaId: schema.id,
      destinationSchemaName: schema.name,
      selectedDestinationSchema: schema,
      stageStatuses: {
        ...updatedStatuses,
        [PIPELINE_STAGES.DESTINATION]: STAGE_STATUS.COMPLETED,
      },
      versions: updatedVersions,
      outdatedReasons: updatedReasons,
      pipelineState: PIPELINE_STATE.DESTINATION_SELECTED,
    };

    setActiveImport(updatedImport);
    setActiveMappingConfig(prev => ({
      ...(prev || {}),
      destinationSchemaId: schema.id,
      destinationSchemaName: schema.name,
    }));

    addToast(`Selected destination schema: "${schema.name}"`, 'success');
    return updatedImport;
  };

  /**
   * Restore all rows to original uploaded values (Undo all transformations)
   */
  const restoreOriginalRows = () => {
    if (!activeImport || !activeImport.originalRows) {
      addToast('No original uploaded records found to restore.', 'warning');
      return;
    }
    const restoredRows = JSON.parse(JSON.stringify(activeImport.originalRows));
    const validationResult = validateDataset(activeImport.headers, restoredRows, activeImport.columnMeta);

    const currentStatuses = activeImport.stageStatuses || createInitialStageStatuses();
    const currentVersions = activeImport.versions || createInitialVersions();
    const currentReasons = activeImport.outdatedReasons || {};
    const { updatedStatuses, updatedVersions, updatedReasons } = pipelineInvalidateDownstream(
      PIPELINE_STAGES.TRANSFORMATION,
      'Restored original uploaded records; transformation changes cleared',
      currentStatuses,
      currentVersions,
      currentReasons
    );

    const updatedImport = {
      ...activeImport,
      rows: validationResult.rows,
      transformedRows: null,
      transformationStats: null,
      transformationErrors: [],
      transformationWarnings: [],
      _harmonizedDates: false,
      isTransformed: false,
      stats: {
        ...activeImport.stats,
        ...validationResult.stats,
      },
      stageStatuses: {
        ...updatedStatuses,
        [PIPELINE_STAGES.TRANSFORMATION]: STAGE_STATUS.NOT_STARTED,
      },
      versions: updatedVersions,
      outdatedReasons: updatedReasons,
    };

    setActiveImport(updatedImport);
    addToast('Restored all records to original uploaded values. Transformations reset.', 'info');
    return updatedImport;
  };

  /**
   * Pattern batch propagation: Apply cell correction to all matching rows in dataset
   */
  const propagatePatternCorrection = (field, originalValue, correctedValue) => {
    if (!activeImport || !activeImport.rows) return { count: 0 };
    let count = 0;
    const updatedRows = activeImport.rows.map(row => {
      if (String(row[field] || '').trim() === String(originalValue || '').trim()) {
        count++;
        return {
          ...row,
          [field]: correctedValue,
          _transformed: {
            ...(row._transformed || {}),
            [field]: correctedValue,
          },
          _userEdited: {
            ...(row._userEdited || {}),
            [field]: correctedValue,
          },
        };
      }
      return row;
    });

    if (count > 0) {
      const validationResult = validateDataset(activeImport.headers, updatedRows, activeImport.columnMeta);
      const updatedImport = {
        ...activeImport,
        rows: validationResult.rows,
        transformedRows: updatedRows,
        stats: {
          ...activeImport.stats,
          ...validationResult.stats,
        },
      };
      setActiveImport(updatedImport);
      invalidateDownstream(PIPELINE_STAGES.TRANSFORMATION, `Propagated correction across ${count} records for "${field}"`);
      addToast(`Applied correction to ${count} matching records for "${field}"!`, 'success');
    }
    return { count };
  };

  /**
   * Check if current dataset is authorized to export
   */
  const checkCanExport = () => {
    return isExportAuthorized(activeImport, activeValidationResult);
  };

  // ----------------------------------------------------
  // PHASE 3D: SALESFORCE INTEGRATION & SCHEMA DISCOVERY
  // ----------------------------------------------------

  const API_BASE = 'http://localhost:5000/api';

  const fetchSalesforceStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/integrations/salesforce/status`, {
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': activeWorkspace.id,
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setSalesforceConnection(json.data);
          setIntegrations(prev =>
            prev.map(i =>
              i.id === 'salesforce'
                ? {
                    ...i,
                    connected: json.data.connected,
                    syncStatus: json.data.connected ? `Connected (${json.data.organizationName || 'Org'})` : 'Not Connected',
                  }
                : i
            )
          );
          return json.data;
        }
      }
    } catch (err) {
      console.warn('Could not fetch Salesforce status from backend:', err.message);
    }
    return salesforceConnection;
  };

  const initiateSalesforceConnect = async (environment = 'production') => {
    try {
      const res = await fetch(`${API_BASE}/integrations/salesforce/connect?environment=${environment}&workspaceId=${activeWorkspace.id}`, {
        headers: { 'X-Workspace-Id': activeWorkspace.id },
      });
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (err) {
      addToast(`Error connecting to Salesforce: ${err.message}`, 'error');
    }
    return null;
  };

  const disconnectSalesforce = async () => {
    try {
      await fetch(`${API_BASE}/integrations/salesforce/disconnect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': activeWorkspace.id,
        },
        body: JSON.stringify({ workspaceId: activeWorkspace.id }),
      });
    } catch (e) {}

    const disconnected = { connected: false, status: 'DISCONNECTED' };
    setSalesforceConnection(disconnected);
    setIntegrations(prev =>
      prev.map(i => (i.id === 'salesforce' ? { ...i, connected: false, syncStatus: 'Not Connected' } : i))
    );
    addToast('Salesforce disconnected successfully', 'info');
  };

  const fetchSalesforceObjects = async () => {
    try {
      const res = await fetch(`${API_BASE}/integrations/salesforce/objects`, {
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': activeWorkspace.id,
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.objects) {
          setSalesforceObjects(json.data.objects);
          return json.data.objects;
        }
      }
    } catch (err) {
      addToast(`Error fetching Salesforce objects: ${err.message}`, 'error');
    }
    return salesforceObjects;
  };

  const describeAndSyncSalesforceObject = async (objectApiName) => {
    try {
      const res = await fetch(`${API_BASE}/integrations/salesforce/objects/${objectApiName}/fields`, {
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': activeWorkspace.id,
        },
      });
      if (res.ok) {
        const json = await res.json();
        const data = json.data;
        if (data?.schema) {
          setSchemas(prev => {
            const filtered = prev.filter(s => s.id !== data.schema.id && s.objectApiName !== objectApiName);
            return [data.schema, ...filtered];
          });
          addToast(`Discovered ${data.totalFields} fields from Salesforce ${data.objectLabel}`, 'success');
          return data.schema;
        }
      }
    } catch (err) {
      addToast(`Error describing Salesforce fields: ${err.message}`, 'error');
    }
    return null;
  };

  const syncSalesforceMetadata = async (objectApiName) => {
    try {
      const res = await fetch(`${API_BASE}/integrations/salesforce/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': activeWorkspace.id,
        },
        body: JSON.stringify({ objectApiName, workspaceId: activeWorkspace.id }),
      });
      if (res.ok) {
        const json = await res.json();
        const data = json.data;
        await describeAndSyncSalesforceObject(objectApiName);
        addToast(`Synchronized metadata for ${data.objectLabel}. Added: ${data.addedCount}, Changed: ${data.changedCount}, Removed: ${data.removedCount}`, 'success');
        return data;
      }
    } catch (err) {
      addToast(`Error synchronizing metadata: ${err.message}`, 'error');
    }
    return null;
  };

  /**
   * Interactive Sandbox Demonstration Connection for UI Review
   * Connects a high-fidelity Salesforce org environment (00D5g000004XYZ) with
   * standard objects (Account, Contact, Lead, Opportunity) and custom objects
   * (Customer_Project__c, Subscription__c) with actual standard & custom fields.
   */
  const simulateSalesforceDemoConnection = async () => {
    const demoConnection = {
      connected: true,
      status: 'CONNECTED',
      organizationId: '00D5g000004XYZ1EAA',
      organizationName: 'Acme Enterprise (Salesforce Production)',
      instanceUrl: 'https://acme-enterprise.my.salesforce.com',
      userName: 'admin@acme-enterprise.com',
      userEmail: 'admin@acme-enterprise.com',
      environment: 'production',
      lastSyncedAt: new Date().toISOString(),
    };

    setSalesforceConnection(demoConnection);

    const demoObjects = [
      { name: 'Contact', label: 'Contacts', isCustom: false, createable: true, updateable: true, queryable: true },
      { name: 'Lead', label: 'Leads', isCustom: false, createable: true, updateable: true, queryable: true },
      { name: 'Account', label: 'Accounts', isCustom: false, createable: true, updateable: true, queryable: true },
      { name: 'Opportunity', label: 'Opportunities', isCustom: false, createable: true, updateable: true, queryable: true },
      { name: 'Customer_Project__c', label: 'Customer Projects', isCustom: true, createable: true, updateable: true, queryable: true },
      { name: 'Subscription__c', label: 'Subscriptions', isCustom: true, createable: true, updateable: true, queryable: true },
    ];
    setSalesforceObjects(demoObjects);

    // Auto-discover Contacts and Custom Objects schemas
    const contactSchema = {
      id: 'sf-schema-contact-live',
      workspaceId: activeWorkspace.id,
      name: 'Salesforce: Contacts (Contact)',
      description: 'Live discovered Salesforce standard Contact schema with custom fields from Org 00D5g000004XYZ1EAA.',
      provider: 'salesforce',
      salesforceOrgId: '00D5g000004XYZ1EAA',
      objectApiName: 'Contact',
      objectLabel: 'Contacts',
      isCustomObject: false,
      lastSyncedAt: new Date().toISOString(),
      fields: [
        { id: 'sf-c-1', name: 'FirstName', apiName: 'FirstName', label: 'First Name', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 1 },
        { id: 'sf-c-2', name: 'LastName', apiName: 'LastName', label: 'Last Name', dataType: 'String', isRequired: true, isCustom: false, orderIndex: 2 },
        { id: 'sf-c-3', name: 'Email', apiName: 'Email', label: 'Email', dataType: 'Email', isRequired: true, isCustom: false, orderIndex: 3 },
        { id: 'sf-c-4', name: 'Phone', apiName: 'Phone', label: 'Phone', dataType: 'Phone', isRequired: false, isCustom: false, orderIndex: 4 },
        { id: 'sf-c-5', name: 'MobilePhone', apiName: 'MobilePhone', label: 'Mobile Phone', dataType: 'Phone', isRequired: false, isCustom: false, orderIndex: 5 },
        { id: 'sf-c-6', name: 'Title', apiName: 'Title', label: 'Job Title', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 6 },
        { id: 'sf-c-7', name: 'Department', apiName: 'Department', label: 'Department', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 7 },
        { id: 'sf-c-8', name: 'MailingStreet', apiName: 'MailingStreet', label: 'Mailing Street', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 8 },
        { id: 'sf-c-9', name: 'MailingCity', apiName: 'MailingCity', label: 'Mailing City', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 9 },
        { id: 'sf-c-10', name: 'MailingState', apiName: 'MailingState', label: 'Mailing State', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 10 },
        { id: 'sf-c-11', name: 'MailingPostalCode', apiName: 'MailingPostalCode', label: 'Mailing Postal Code', dataType: 'String', isRequired: false, isCustom: false, orderIndex: 11 },
        { id: 'sf-c-12', name: 'LeadSource', apiName: 'LeadSource', label: 'Lead Source', dataType: 'String', isRequired: false, isCustom: false, picklistValues: [{ value: 'Web', label: 'Web' }, { value: 'Phone Inquiry', label: 'Phone Inquiry' }, { value: 'Partner Referral', label: 'Partner Referral' }, { value: 'Purchased List', label: 'Purchased List' }], orderIndex: 12 },
        { id: 'sf-c-13', name: 'Customer_Tier__c', apiName: 'Customer_Tier__c', label: 'Customer Tier', dataType: 'String', isRequired: false, isCustom: true, picklistValues: [{ value: 'Bronze', label: 'Bronze' }, { value: 'Silver', label: 'Silver' }, { value: 'Gold', label: 'Gold' }, { value: 'Enterprise', label: 'Enterprise' }], orderIndex: 13 },
        { id: 'sf-c-14', name: 'CreatedDate', apiName: 'CreatedDate', label: 'Created Date', dataType: 'Date', isRequired: false, isCustom: false, isCreateable: false, orderIndex: 14 },
      ],
    };

    const projectSchema = {
      id: 'sf-schema-project-custom-live',
      workspaceId: activeWorkspace.id,
      name: 'Salesforce: Customer Projects (Customer_Project__c)',
      description: 'Live discovered Salesforce custom object schema for customer onboarding projects.',
      provider: 'salesforce',
      salesforceOrgId: '00D5g000004XYZ1EAA',
      objectApiName: 'Customer_Project__c',
      objectLabel: 'Customer Projects',
      isCustomObject: true,
      lastSyncedAt: new Date().toISOString(),
      fields: [
        { id: 'sf-p-1', name: 'Name', apiName: 'Name', label: 'Project Name', dataType: 'String', isRequired: true, isCustom: false, orderIndex: 1 },
        { id: 'sf-p-2', name: 'Customer_Name__c', apiName: 'Customer_Name__c', label: 'Customer Name', dataType: 'String', isRequired: true, isCustom: true, orderIndex: 2 },
        { id: 'sf-p-3', name: 'Customer_Email__c', apiName: 'Customer_Email__c', label: 'Customer Email', dataType: 'Email', isRequired: true, isCustom: true, orderIndex: 3 },
        { id: 'sf-p-4', name: 'Mobile__c', apiName: 'Mobile__c', label: 'Mobile', dataType: 'Phone', isRequired: false, isCustom: true, orderIndex: 4 },
        { id: 'sf-p-5', name: 'Project_Budget__c', apiName: 'Project_Budget__c', label: 'Project Budget', dataType: 'Decimal', isRequired: false, isCustom: true, precision: 16, scale: 2, orderIndex: 5 },
        { id: 'sf-p-6', name: 'Start_Date__c', apiName: 'Start_Date__c', label: 'Start Date', dataType: 'Date', isRequired: false, isCustom: true, orderIndex: 6 },
        { id: 'sf-p-7', name: 'Customer_Tier__c', apiName: 'Customer_Tier__c', label: 'Customer Tier', dataType: 'String', isRequired: false, isCustom: true, picklistValues: [{ value: 'Bronze', label: 'Bronze' }, { value: 'Silver', label: 'Silver' }, { value: 'Gold', label: 'Gold' }, { value: 'Enterprise', label: 'Enterprise' }], orderIndex: 7 },
      ],
    };

    setSchemas(prev => {
      const filtered = prev.filter(s => s.id !== contactSchema.id && s.id !== projectSchema.id);
      return [contactSchema, projectSchema, ...filtered];
    });

    setIntegrations(prev =>
      prev.map(i => (i.id === 'salesforce' ? { ...i, connected: true, syncStatus: 'Connected (Acme Enterprise)' } : i))
    );

    addToast('Connected to Salesforce Org (00D5g000004XYZ1EAA) — 6 objects and live schemas discovered!', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        setActiveWorkspace,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        toasts,
        addToast,
        removeToast,
        activeImport,
        setActiveImport,
        loadCustomCSV,
        updateCell,
        autoFixAllDates,
        harmonizeDatesToPassedFormat,
        checkDuplicateUpload,
        clearActiveImport,
        deleteImport,
        importHistory,
        setImportHistory,
        customers,
        setCustomers,
        selectedCustomer,
        setSelectedCustomer,
        isCustomerDrawerOpen,
        setIsCustomerDrawerOpen,
        selectedImport,
        setSelectedImport,
        isImportDrawerOpen,
        setIsImportDrawerOpen,
        integrations,
        toggleIntegration,
        settings,
        updateSettings,
        schemas,
        setSchemas,
        mappingTemplates,
        setMappingTemplates,
        saveTemplate,
        deleteTemplate,
        activeMappingConfig,
        setActiveMappingConfig,
        saveMappingConfig,
        transformationRules,
        setTransformationRules,
        applyTransformationsToActiveImport,
        activeValidationResult,
        setActiveValidationResult,
        runDestinationValidation,
        downloadMigrationExport,
        downloadValidationReport,
        invalidateDownstream,
        updateSourceSchema,
        setSelectedDestinationSchema,
        restoreOriginalRows,
        propagatePatternCorrection,
        checkCanExport,
        isMobileSidebarOpen,
        setIsMobileSidebarOpen,
        salesforceConnection,
        setSalesforceConnection,
        salesforceObjects,
        setSalesforceObjects,
        fetchSalesforceStatus,
        initiateSalesforceConnect,
        disconnectSalesforce,
        fetchSalesforceObjects,
        describeAndSyncSalesforceObject,
        syncSalesforceMetadata,
        simulateSalesforceDemoConnection,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
