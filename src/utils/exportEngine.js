/**
 * ClientSync Migration-Ready CSV Export Engine (Phase 3C)
 * 
 * Generates RFC 4180 compliant CSV files with:
 * - Confirmed destination field names as column headers (never source headers)
 * - Transformed, destination-compatible values
 * - Protection against CSV formula injection (=, +, -, @)
 * - Safe comma, quote, and newline escaping
 * - Support for Ready Records, Ready Only, and All Records (Audit) exports
 * - Comprehensive audit report generation
 */

export const EXPORT_OPTIONS = {
  READY_AND_WARNING: 'READY_AND_WARNING', // Default: Ready + Warning (excludes Blocked)
  READY_ONLY: 'READY_ONLY',               // Only clean Ready records
  ALL_RECORDS: 'ALL_RECORDS',             // All records for audit with status column
};

/**
 * Protects against CSV Formula Injection (Spreadsheet Command Execution).
 * If a string starts with =, +, -, @, \t, or \r, prefixes with a single quote (')
 * so spreadsheet tools render it as literal text rather than evaluating formulas.
 */
export function escapeCSVFormula(value) {
  if (typeof value !== 'string') return value;
  if (value.length === 0) return value;

  const firstChar = value.charAt(0);
  if (['=', '+', '-', '@', '\t', '\r'].includes(firstChar)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Formats a single cell value for RFC 4180 CSV output.
 */
export function formatCSVCell(value, options = {}) {
  const sanitizeFormulas = options.sanitizeFormulas !== false;

  if (value === null || value === undefined) {
    return '';
  }

  let str;
  if (typeof value === 'boolean') {
    str = value ? 'TRUE' : 'FALSE';
  } else if (typeof value === 'object' && value instanceof Date) {
    str = value.toISOString().split('T')[0];
  } else {
    str = String(value);
  }

  // Prevent formula injection
  if (sanitizeFormulas) {
    str = escapeCSVFormula(str);
  }

  // RFC 4180: If string contains comma, quote, newline, or carriage return, enclose in quotes and escape quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Generates a migration-ready CSV file.
 * 
 * @param {Array} records - Records containing transformed and validated values
 * @param {Object} destinationSchema - Confirmed destination CRM schema
 * @param {Object} options - Export configuration
 * @returns {Object} { csvContent, totalRecords, exportedCount, excludedCount, fileName, exportType }
 */
export function generateMigrationCSV(records = [], destinationSchema = null, options = {}) {
  if (!destinationSchema || !Array.isArray(destinationSchema.fields)) {
    throw new Error('Destination CRM schema with defined fields is required for export.');
  }

  const exportType = options.exportType || EXPORT_OPTIONS.READY_AND_WARNING;
  const sanitizeFormulas = options.sanitizeFormulas !== false;
  const destFields = destinationSchema.fields;

  // 1. Filter Records based on Export Option
  let filteredRecords = [];
  if (exportType === EXPORT_OPTIONS.READY_AND_WARNING) {
    filteredRecords = records.filter(
      r => r._validationStatus === 'READY' || r._validationStatus === 'WARNING' || !r._validationStatus
    );
  } else if (exportType === EXPORT_OPTIONS.READY_ONLY) {
    filteredRecords = records.filter(r => r._validationStatus === 'READY');
  } else if (exportType === EXPORT_OPTIONS.ALL_RECORDS) {
    filteredRecords = [...records];
  }

  // 2. Build Destination Header Row
  const headerCols = destFields.map(f => f.name);
  if (exportType === EXPORT_OPTIONS.ALL_RECORDS) {
    headerCols.push('_MigrationStatus', '_ValidationIssues');
  }

  const headerLine = headerCols.map(h => formatCSVCell(h, { sanitizeFormulas: false })).join(',');

  // 3. Build Record Data Rows
  const dataLines = filteredRecords.map(record => {
    const rowCells = destFields.map(field => {
      let val = record[field.name];
      if (val === undefined && record._transformed) {
        val = record._transformed[field.name];
      }
      if (val === undefined || val === null || val === '') {
        if (field.defaultValue !== undefined && field.defaultValue !== null && field.defaultValue !== '') {
          val = field.defaultValue;
        } else {
          val = '';
        }
      }
      return formatCSVCell(val, { sanitizeFormulas });
    });

    if (exportType === EXPORT_OPTIONS.ALL_RECORDS) {
      rowCells.push(formatCSVCell(record._validationStatus || 'READY', { sanitizeFormulas: false }));
      const issues = (record._validationIssues || []).map(i => i.message).join('; ');
      rowCells.push(formatCSVCell(issues, { sanitizeFormulas }));
    }

    return rowCells.join(',');
  });

  // Standard RFC 4180 CRLF line terminators
  const csvContent = [headerLine, ...dataLines].join('\r\n');

  const baseName = (options.fileName || 'clientsync_migration').replace(/\.[^/.]+$/, '');
  const suffix = exportType === EXPORT_OPTIONS.READY_ONLY
    ? 'ready_only'
    : exportType === EXPORT_OPTIONS.ALL_RECORDS
      ? 'all_records_audit'
      : 'migration_ready';
  const fileName = `${baseName}_${suffix}.csv`;

  return {
    csvContent,
    totalRecords: records.length,
    exportedCount: dataLines.length,
    excludedCount: records.length - dataLines.length,
    fileName,
    exportType,
  };
}

/**
 * Generates a comprehensive validation and audit report in CSV format.
 */
export function generateValidationReportCSV(validationResult = {}, metadata = {}) {
  const summary = validationResult.summary || {};
  const records = validationResult.validatedRecords || [];

  const lines = [
    '# CLIENTSYNC CRM MIGRATION VALIDATION AUDIT REPORT',
    `# Generated At: ${new Date().toISOString()}`,
    `# Source Import: ${metadata.fileName || 'Imported File'}`,
    `# Destination CRM Schema: ${metadata.schemaName || 'Target Schema'}`,
    `# Total Records: ${summary.totalRecords || 0}`,
    `# Ready Records: ${summary.readyCount || 0}`,
    `# Warning Records: ${summary.warningCount || 0}`,
    `# Blocked Records: ${summary.blockedCount || 0}`,
    `# Total Errors: ${summary.totalErrors || 0}`,
    `# Total Warnings: ${summary.totalWarnings || 0}`,
    `# Duplicate Records: ${summary.duplicateCount || 0}`,
    `# Overall Migration Readiness: ${validationResult.isMigrationReady ? 'READY' : 'ACTION REQUIRED'}`,
    '#',
    'Row Number,Record ID,Destination Field,Issue Type,Severity,Error Message,Current Transformed Value',
  ];

  // Schema-level issues
  if (Array.isArray(validationResult.schemaIssues)) {
    validationResult.schemaIssues.forEach(iss => {
      const row = [
        'ALL',
        'SCHEMA',
        formatCSVCell(iss.destinationField || iss.sourceField || 'SCHEMA'),
        formatCSVCell(iss.issueType),
        formatCSVCell(iss.severity),
        formatCSVCell(iss.message),
        '—',
      ];
      lines.push(row.join(','));
    });
  }

  // Row-level issues
  records.forEach(rec => {
    if (Array.isArray(rec._validationIssues)) {
      rec._validationIssues.forEach(iss => {
        const row = [
          rec._rowNumber || '',
          formatCSVCell(rec._recordId || ''),
          formatCSVCell(iss.field || ''),
          formatCSVCell(iss.issueType || ''),
          formatCSVCell(iss.severity || ''),
          formatCSVCell(iss.message || ''),
          formatCSVCell(iss.currentValue !== undefined ? iss.currentValue : ''),
        ];
        lines.push(row.join(','));
      });
    }
  });

  return lines.join('\r\n');
}
