/**
 * ClientSync Destination Schema Validation Engine (Phase 3C)
 * 
 * Reusable validation engine that validates transformed values against target CRM schemas.
 * Strictly distinguishes blocking errors from non-blocking warnings, performs duplicate
 * detection across dataset, enforces field constraints, and assigns statuses (READY, WARNING, BLOCKED).
 */

export const VALIDATION_STATUS = {
  READY: 'READY',
  WARNING: 'WARNING',
  BLOCKED: 'BLOCKED',
};

export const ISSUE_SEVERITY = {
  ERROR: 'ERROR',
  WARNING: 'WARNING',
  INFO: 'INFO',
};

export const ISSUE_TYPES = {
  REQUIRED_FIELD_MISSING: 'REQUIRED_FIELD_MISSING',
  INVALID_DATA_TYPE: 'INVALID_DATA_TYPE',
  INVALID_EMAIL: 'INVALID_EMAIL',
  INVALID_PHONE: 'INVALID_PHONE',
  INVALID_DATE: 'INVALID_DATE',
  INVALID_INTEGER: 'INVALID_INTEGER',
  INVALID_DECIMAL: 'INVALID_DECIMAL',
  INVALID_BOOLEAN: 'INVALID_BOOLEAN',
  INVALID_URL: 'INVALID_URL',
  MAX_LENGTH_EXCEEDED: 'MAX_LENGTH_EXCEEDED',
  MIN_LENGTH_VIOLATION: 'MIN_LENGTH_VIOLATION',
  NUMERIC_OUT_OF_RANGE: 'NUMERIC_OUT_OF_RANGE',
  DECIMAL_PRECISION_EXCEEDED: 'DECIMAL_PRECISION_EXCEEDED',
  INVALID_PICKLIST_OPTION: 'INVALID_PICKLIST_OPTION',
  DUPLICATE_EMAIL: 'DUPLICATE_EMAIL',
  DUPLICATE_PHONE: 'DUPLICATE_PHONE',
  DUPLICATE_UNIQUE_FIELD: 'DUPLICATE_UNIQUE_FIELD',
  DUPLICATE_COMPOSITE: 'DUPLICATE_COMPOSITE',
  UNMAPPED_REQUIRED_FIELD: 'UNMAPPED_REQUIRED_FIELD',
  DUPLICATE_DESTINATION_MAPPING: 'DUPLICATE_DESTINATION_MAPPING',
  UNMAPPED_SOURCE_FIELD: 'UNMAPPED_SOURCE_FIELD',
};

export const MONTH_NAME_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

/**
 * Checks if a year is a leap year.
 */
function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Validates whether a day/month/year combination exists in the real calendar.
 */
function isValidCalendarDate(year, month, day) {
  if (isNaN(year) || isNaN(month) || isNaN(day)) return false;
  if (year < 1000 || year > 3000) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

/**
 * Validates a single value against a destination field definition.
 * Returns an array of issues ({ field, issueType, severity, message }).
 */
export function validateFieldValue(val, fieldDef) {
  const issues = [];
  const fieldName = fieldDef.name;
  const fieldLabel = fieldDef.label || fieldName;
  const isRequired = fieldDef.isRequired === true;
  const dataType = fieldDef.dataType || 'String';

  // 1. Required Check
  const isEmpty = val === null || val === undefined || String(val).trim() === '';
  if (isEmpty) {
    if (isRequired) {
      issues.push({
        field: fieldName,
        fieldLabel,
        issueType: ISSUE_TYPES.REQUIRED_FIELD_MISSING,
        severity: ISSUE_SEVERITY.ERROR,
        message: `Missing required field "${fieldLabel}". Value cannot be empty.`,
      });
    }
    return issues;
  }

  const strVal = String(val).trim();

  // 2. Data Type & Format Validation
  switch (dataType) {
    case 'String': {
      if (fieldDef.minLength !== undefined && strVal.length < fieldDef.minLength) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.MIN_LENGTH_VIOLATION,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Length of ${strVal.length} characters is below minimum required length of ${fieldDef.minLength}.`,
        });
      }
      const maxLen = fieldDef.maxLength !== undefined ? fieldDef.maxLength : fieldDef.length;
      if (maxLen !== undefined && maxLen !== null && strVal.length > maxLen) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.MAX_LENGTH_EXCEEDED,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Length of ${strVal.length} characters exceeds maximum allowed length of ${maxLen}.`,
        });
      }

      const picklistOptions = Array.isArray(fieldDef.allowedValues)
        ? fieldDef.allowedValues
        : (Array.isArray(fieldDef.picklistValues)
            ? fieldDef.picklistValues.map(p => typeof p === 'string' ? p : p.value || p.label)
            : null);

      if (Array.isArray(picklistOptions) && picklistOptions.length > 0) {
        const matchesOption = picklistOptions.some(
          opt => String(opt).toLowerCase() === strVal.toLowerCase()
        );
        if (!matchesOption) {
          issues.push({
            field: fieldName,
            fieldLabel,
            issueType: ISSUE_TYPES.INVALID_PICKLIST_OPTION,
            severity: ISSUE_SEVERITY.ERROR,
            message: `Value "${strVal}" is not an allowed option. Allowed options: ${picklistOptions.join(', ')}.`,
          });
        }
      }
      break;
    }

    case 'Integer': {
      const isPureInteger = typeof val === 'number'
        ? Number.isInteger(val)
        : /^-?\d+$/.test(strVal);

      if (!isPureInteger) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_INTEGER,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Invalid integer "${strVal}". Must be a valid whole number with no decimals or characters.`,
        });
      } else {
        const num = parseInt(strVal, 10);
        if (fieldDef.minValue !== undefined && num < fieldDef.minValue) {
          issues.push({
            field: fieldName,
            fieldLabel,
            issueType: ISSUE_TYPES.NUMERIC_OUT_OF_RANGE,
            severity: ISSUE_SEVERITY.ERROR,
            message: `Value ${num} is below minimum allowed value of ${fieldDef.minValue}.`,
          });
        }
        if (fieldDef.maxValue !== undefined && num > fieldDef.maxValue) {
          issues.push({
            field: fieldName,
            fieldLabel,
            issueType: ISSUE_TYPES.NUMERIC_OUT_OF_RANGE,
            severity: ISSUE_SEVERITY.ERROR,
            message: `Value ${num} exceeds maximum allowed value of ${fieldDef.maxValue}.`,
          });
        }
      }
      break;
    }

    case 'Decimal': {
      // Must be a valid numeric amount (allows negative, decimal points)
      const num = Number(strVal);
      const isPureDecimal = !isNaN(num) && /^-?\d+(\.\d+)?$/.test(strVal);

      if (!isPureDecimal) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_DECIMAL,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Invalid decimal "${strVal}". Must be a valid numeric amount.`,
        });
      } else {
        if (fieldDef.minValue !== undefined && num < fieldDef.minValue) {
          issues.push({
            field: fieldName,
            fieldLabel,
            issueType: ISSUE_TYPES.NUMERIC_OUT_OF_RANGE,
            severity: ISSUE_SEVERITY.ERROR,
            message: `Value ${num} is below minimum allowed value of ${fieldDef.minValue}.`,
          });
        }
        if (fieldDef.maxValue !== undefined && num > fieldDef.maxValue) {
          issues.push({
            field: fieldName,
            fieldLabel,
            issueType: ISSUE_TYPES.NUMERIC_OUT_OF_RANGE,
            severity: ISSUE_SEVERITY.ERROR,
            message: `Value ${num} exceeds maximum allowed value of ${fieldDef.maxValue}.`,
          });
        }
        if (fieldDef.precision !== undefined) {
          const parts = strVal.split('.');
          if (parts[1] && parts[1].length > fieldDef.precision) {
            issues.push({
              field: fieldName,
              fieldLabel,
              issueType: ISSUE_TYPES.DECIMAL_PRECISION_EXCEEDED,
              severity: ISSUE_SEVERITY.WARNING,
              message: `Decimal precision of ${parts[1].length} decimal places exceeds schema limit of ${fieldDef.precision}.`,
            });
          }
        }
      }
      break;
    }

    case 'Boolean': {
      const lower = strVal.toLowerCase();
      const validBooleans = ['true', 'false', '1', '0', 'yes', 'no', 'y', 'n'];
      if (!validBooleans.includes(lower)) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_BOOLEAN,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Invalid boolean "${strVal}". Expected TRUE, FALSE, Yes, No, 1, or 0.`,
        });
      }
      break;
    }

    case 'Date': {
      // Validate calendar date representation (expects YYYY-MM-DD or standard delimited dates or numeric/month names)
      let isValid = false;

      // Pure number check (e.g. Excel serial date)
      if (/^\d+(\.\d+)?$/.test(strVal)) {
        const num = parseFloat(strVal);
        if (num >= 1 && num <= 100000) {
          const d = new Date(Math.round((num - 25569) * 86400 * 1000));
          isValid = !isNaN(d.getTime()) && isValidCalendarDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
        } else if (strVal.length === 8) {
          const y1 = parseInt(strVal.slice(0, 4), 10);
          const m1 = parseInt(strVal.slice(4, 6), 10);
          const d1 = parseInt(strVal.slice(6, 8), 10);
          isValid = y1 >= 1900 && y1 <= 2100 && isValidCalendarDate(y1, m1, d1);
        }
      }

      if (!isValid) {
        const parts = strVal.split(/[-/.\s,]+/).filter(Boolean);
        if (parts.length === 3) {
          let year, month, day;
          const p1Month = MONTH_NAME_MAP[parts[0].toLowerCase()];
          const p2Month = MONTH_NAME_MAP[parts[1].toLowerCase()];

          if (p2Month !== undefined) {
            day = parseInt(parts[0], 10);
            month = p2Month;
            const py = parseInt(parts[2], 10);
            year = py < 100 ? 2000 + py : py;
          } else if (p1Month !== undefined) {
            month = p1Month;
            day = parseInt(parts[1], 10);
            const py = parseInt(parts[2], 10);
            year = py < 100 ? 2000 + py : py;
          } else if (parts[0].length === 4) {
            year = parseInt(parts[0], 10);
            month = parseInt(parts[1], 10);
            day = parseInt(parts[2], 10);
          } else if (parts[2].length === 4 || parts[2].length === 2) {
            const py = parseInt(parts[2], 10);
            year = py < 100 ? 2000 + py : py;
            day = parseInt(parts[0], 10);
            month = parseInt(parts[1], 10);
            if (month > 12 && day <= 12) {
              const temp = day;
              day = month;
              month = temp;
            }
          }
          isValid = isValidCalendarDate(year, month, day);
        } else {
          const parsed = Date.parse(strVal);
          isValid = !isNaN(parsed);
        }
      }

      if (!isValid) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_DATE,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Invalid calendar date "${strVal}". Date does not exist on the calendar.`,
        });
      }
      break;
    }

    case 'Email': {
      // RFC 5322 compatible regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(strVal)) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_EMAIL,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Malformed email address "${strVal}". Must be a valid email (e.g. user@domain.com).`,
        });
      }
      break;
    }

    case 'Phone': {
      // Must contain between 7 and 15 digits; may include +, (, ), -, spaces
      const hasAlpha = /[a-zA-Z]/.test(strVal);
      const digits = strVal.replace(/\D/g, '');

      if (hasAlpha || digits.length < 7 || digits.length > 15) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_PHONE,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Invalid phone number "${strVal}". Expected 7 to 15 digits with optional country code.`,
        });
      }
      break;
    }

    case 'URL': {
      const urlRegex = /^(https?:\/\/)?([\w.-]+)+[\w\-._~:/?#[\]@!$&'()*+,;=.]+$/i;
      if (!urlRegex.test(strVal)) {
        issues.push({
          field: fieldName,
          fieldLabel,
          issueType: ISSUE_TYPES.INVALID_URL,
          severity: ISSUE_SEVERITY.ERROR,
          message: `Invalid URL "${strVal}". Must be a valid web address.`,
        });
      }
      break;
    }

    default:
      break;
  }

  return issues;
}

/**
 * Detects duplicates across records in the current import.
 * Detects:
 * - Duplicate email
 * - Duplicate phone
 * - Configured unique destination fields
 * - Composite duplicate detection
 */
export function detectDatasetDuplicates(records = [], destinationSchema = null, options = {}) {
  const emailMap = new Map();
  const phoneMap = new Map();
  const uniqueFieldMaps = new Map();
  const compositeMap = new Map();

  const uniqueFields = options.uniqueFields || [];
  const compositeKeys = options.compositeKeys || []; // Array of field name arrays e.g. [['FirstName', 'LastName']]

  // Determine email and phone fields from schema
  const fields = destinationSchema?.fields || [];
  const emailFields = fields.filter(f => f.dataType === 'Email').map(f => f.name);
  const phoneFields = fields.filter(f => f.dataType === 'Phone').map(f => f.name);
  const schemaUniqueFields = fields.filter(f => f.isUnique === true).map(f => f.name);

  // Combine unique fields
  const allUniqueFields = Array.from(new Set([...uniqueFields, ...schemaUniqueFields]));

  allUniqueFields.forEach(f => uniqueFieldMaps.set(f, new Map()));

  // 1. Group records by unique identifiers
  records.forEach((row, idx) => {
    const rowNumber = row._rowId !== undefined ? row._rowId : idx + 1;

    // Check emails
    emailFields.forEach(fieldName => {
      const val = row[fieldName] ?? row._transformed?.[fieldName];
      if (val && String(val).trim()) {
        const norm = String(val).trim().toLowerCase();
        if (!emailMap.has(norm)) emailMap.set(norm, []);
        emailMap.get(norm).push({ rowNumber, fieldName, rawVal: val });
      }
    });

    // Check phones
    phoneFields.forEach(fieldName => {
      const val = row[fieldName] ?? row._transformed?.[fieldName];
      if (val && String(val).trim()) {
        let digits = String(val).replace(/\D/g, '');
        if (digits.length === 11 && digits.startsWith('1')) {
          digits = digits.slice(1);
        }
        if (digits.length >= 7) {
          if (!phoneMap.has(digits)) phoneMap.set(digits, []);
          phoneMap.get(digits).push({ rowNumber, fieldName, rawVal: val });
        }
      }
    });

    // Check unique fields
    allUniqueFields.forEach(fieldName => {
      const val = row[fieldName] ?? row._transformed?.[fieldName];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        const key = String(val).trim().toLowerCase();
        const map = uniqueFieldMaps.get(fieldName);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ rowNumber, fieldName, rawVal: val });
      }
    });

    // Check composite keys
    compositeKeys.forEach(compFields => {
      const compKey = compFields.map(f => String(row[f] ?? row._transformed?.[f] ?? '').trim().toLowerCase()).join(':::');
      const allPresent = compFields.every(f => {
        const v = row[f] ?? row._transformed?.[f];
        return v !== undefined && v !== null && String(v).trim() !== '';
      });

      if (allPresent) {
        if (!compositeMap.has(compKey)) compositeMap.set(compKey, []);
        compositeMap.get(compKey).push({ rowNumber, fields: compFields });
      }
    });
  });

  // 2. Identify duplicate issues mapped by rowNumber
  const rowDuplicateIssues = new Map();
  const duplicateRowNumbers = new Set();

  function addRowIssue(rowNumber, issue) {
    if (!rowDuplicateIssues.has(rowNumber)) rowDuplicateIssues.set(rowNumber, []);
    rowDuplicateIssues.get(rowNumber).push(issue);
    duplicateRowNumbers.add(rowNumber);
  }

  // Email duplicates
  emailMap.forEach((occurrences, normEmail) => {
    if (occurrences.length > 1) {
      const rowList = occurrences.map(o => `#${o.rowNumber}`).join(', ');
      occurrences.forEach(occ => {
        addRowIssue(occ.rowNumber, {
          field: occ.fieldName,
          issueType: ISSUE_TYPES.DUPLICATE_EMAIL,
          severity: ISSUE_SEVERITY.WARNING,
          message: `Duplicate email "${occ.rawVal}" detected across records (${rowList}).`,
        });
      });
    }
  });

  // Phone duplicates
  phoneMap.forEach((occurrences) => {
    if (occurrences.length > 1) {
      const rowList = occurrences.map(o => `#${o.rowNumber}`).join(', ');
      occurrences.forEach(occ => {
        addRowIssue(occ.rowNumber, {
          field: occ.fieldName,
          issueType: ISSUE_TYPES.DUPLICATE_PHONE,
          severity: ISSUE_SEVERITY.WARNING,
          message: `Duplicate phone number "${occ.rawVal}" detected across records (${rowList}).`,
        });
      });
    }
  });

  // Unique fields duplicates
  uniqueFieldMaps.forEach((map, fieldName) => {
    map.forEach((occurrences, keyVal) => {
      if (occurrences.length > 1) {
        const rowList = occurrences.map(o => `#${o.rowNumber}`).join(', ');
        occurrences.forEach(occ => {
          addRowIssue(occ.rowNumber, {
            field: fieldName,
            issueType: ISSUE_TYPES.DUPLICATE_UNIQUE_FIELD,
            severity: ISSUE_SEVERITY.ERROR,
            message: `Unique field violation on "${fieldName}": value "${occ.rawVal}" is duplicated across rows (${rowList}).`,
          });
        });
      }
    });
  });

  // Composite duplicates
  compositeMap.forEach((occurrences) => {
    if (occurrences.length > 1) {
      const rowList = occurrences.map(o => `#${o.rowNumber}`).join(', ');
      const fieldsName = occurrences[0].fields.join(' + ');
      occurrences.forEach(occ => {
        addRowIssue(occ.rowNumber, {
          field: occurrences[0].fields[0],
          fields: occurrences[0].fields,
          issueType: ISSUE_TYPES.DUPLICATE_COMPOSITE,
          severity: ISSUE_SEVERITY.WARNING,
          message: `Duplicate composite combination (${fieldsName}) detected across records (${rowList}).`,
        });
      });
    }
  });

  return {
    rowDuplicateIssues,
    duplicateCount: duplicateRowNumbers.size,
    duplicateRowNumbers,
  };
}

/**
 * Validates transformed records against destination CRM schema.
 * 
 * Returns:
 * - validatedRecords: each row augmented with _validationStatus, _validationIssues, _errorCount, _warningCount, _isDuplicate
 * - summary: totalRecords, readyCount, warningCount, blockedCount, totalErrors, totalWarnings, duplicateCount
 * - schemaIssues: mapping completeness and schema-level conflicts
 * - isMigrationReady: boolean flag indicating if dataset is fully ready for export
 */
export function validateTransformedRecords(
  records = [],
  destinationSchema = null,
  activeMappings = [],
  options = {}
) {
  if (!destinationSchema || !Array.isArray(destinationSchema.fields)) {
    return {
      validatedRecords: records,
      summary: {
        totalRecords: records.length,
        readyCount: 0,
        warningCount: 0,
        blockedCount: records.length,
        totalErrors: 1,
        totalWarnings: 0,
        duplicateCount: 0,
      },
      schemaIssues: [{
        issueType: 'MISSING_SCHEMA',
        severity: ISSUE_SEVERITY.ERROR,
        message: 'No destination CRM schema selected for validation.',
      }],
      isMigrationReady: false,
    };
  }

  const schemaIssues = [];
  const destFields = destinationSchema.fields;

  // 1. Mapping Completeness Check
  const mappedDestFieldNames = activeMappings.map(m => m.destinationField).filter(Boolean);
  const destCountMap = {};
  mappedDestFieldNames.forEach(f => {
    destCountMap[f] = (destCountMap[f] || 0) + 1;
  });

  // Duplicate destination mappings
  Object.entries(destCountMap).forEach(([field, count]) => {
    if (count > 1) {
      schemaIssues.push({
        issueType: ISSUE_TYPES.DUPLICATE_DESTINATION_MAPPING,
        severity: ISSUE_SEVERITY.ERROR,
        destinationField: field,
        message: `Destination field "${field}" is mapped multiple times (${count} mappings).`,
      });
    }
  });

  // Required destination fields without mapping or default value
  destFields.forEach(field => {
    if (field.isRequired) {
      const isMapped = mappedDestFieldNames.includes(field.name);
      const hasDefault = field.defaultValue !== null && field.defaultValue !== undefined && String(field.defaultValue).trim() !== '';
      if (!isMapped && !hasDefault) {
        schemaIssues.push({
          issueType: ISSUE_TYPES.UNMAPPED_REQUIRED_FIELD,
          severity: ISSUE_SEVERITY.ERROR,
          destinationField: field.name,
          message: `Required destination field "${field.label || field.name}" is unmapped and has no default value.`,
        });
      }
    }
  });

  // Unmapped source fields warning
  if (Array.isArray(options.sourceHeaders)) {
    const mappedSourceCols = activeMappings.map(m => m.sourceColumn).filter(Boolean);
    options.sourceHeaders.forEach(col => {
      if (!mappedSourceCols.includes(col)) {
        schemaIssues.push({
          issueType: ISSUE_TYPES.UNMAPPED_SOURCE_FIELD,
          severity: ISSUE_SEVERITY.WARNING,
          sourceField: col,
          message: `Source column "${col}" is not mapped and will be omitted from the destination CRM migration.`,
        });
      }
    });
  }

  // 2. Duplicate Detection
  const { rowDuplicateIssues, duplicateCount, duplicateRowNumbers } = detectDatasetDuplicates(
    records,
    destinationSchema,
    options
  );

  // 3. Row-by-Row Field Validation
  const validatedRecords = [];
  let totalErrors = 0;
  let totalWarnings = 0;
  let readyCount = 0;
  let warningCount = 0;
  let blockedCount = 0;

  const errorsByField = {};
  const warningsByField = {};

  records.forEach((row, idx) => {
    const rowNumber = row._rowId !== undefined ? row._rowId : idx + 1;
    const recordId = row.id || row.Id || row._recordId || `REC-${rowNumber}`;
    const rowIssues = [];

    // Validate each destination field
    destFields.forEach(fieldDef => {
      // Priority: row[destField] -> row._transformed[destField] -> fieldDef.defaultValue -> null
      let val = row[fieldDef.name];
      if (val === undefined && row._transformed) {
        val = row._transformed[fieldDef.name];
      }
      if (val === undefined || val === null || val === '') {
        if (fieldDef.defaultValue !== undefined && fieldDef.defaultValue !== null && fieldDef.defaultValue !== '') {
          val = fieldDef.defaultValue;
        }
      }

      const fieldIssues = validateFieldValue(val, fieldDef);
      fieldIssues.forEach(iss => {
        rowIssues.push({
          ...iss,
          rowNumber,
          recordId,
          currentValue: val !== undefined ? val : null,
        });
      });
    });

    // Attach dataset-level duplicate issues for this row
    if (rowDuplicateIssues.has(rowNumber)) {
      const dupIssues = rowDuplicateIssues.get(rowNumber);
      dupIssues.forEach(dupIss => {
        rowIssues.push({
          ...dupIss,
          rowNumber,
          recordId,
          fieldLabel: destFields.find(f => f.name === dupIss.field)?.label || dupIss.field,
          currentValue: row[dupIss.field] ?? row._transformed?.[dupIss.field] ?? '',
        });
      });
    }

    // Tally issues
    const rowErrors = rowIssues.filter(i => i.severity === ISSUE_SEVERITY.ERROR);
    const rowWarnings = rowIssues.filter(i => i.severity === ISSUE_SEVERITY.WARNING);

    rowErrors.forEach(err => {
      const fName = err.field || 'General';
      if (!errorsByField[fName]) errorsByField[fName] = { count: 0, issues: [] };
      errorsByField[fName].count++;
      errorsByField[fName].issues.push(err);
    });

    rowWarnings.forEach(warn => {
      const fName = warn.field || 'General';
      if (!warningsByField[fName]) warningsByField[fName] = { count: 0, issues: [] };
      warningsByField[fName].count++;
      warningsByField[fName].issues.push(warn);
    });

    totalErrors += rowErrors.length;
    totalWarnings += rowWarnings.length;

    // Assign record status
    let status = VALIDATION_STATUS.READY;
    if (rowErrors.length > 0) {
      status = VALIDATION_STATUS.BLOCKED;
      blockedCount++;
    } else if (rowWarnings.length > 0) {
      status = VALIDATION_STATUS.WARNING;
      warningCount++;
    } else {
      readyCount++;
    }

    validatedRecords.push({
      ...row,
      _rowNumber: rowNumber,
      _recordId: recordId,
      _validationStatus: status,
      _validationIssues: rowIssues,
      _errorCount: rowErrors.length,
      _warningCount: rowWarnings.length,
      _isDuplicate: duplicateRowNumbers.has(rowNumber),
    });
  });

  // Add schema-level issues to error/warning totals
  const schemaErrors = schemaIssues.filter(i => i.severity === ISSUE_SEVERITY.ERROR);
  const schemaWarnings = schemaIssues.filter(i => i.severity === ISSUE_SEVERITY.WARNING);
  totalErrors += schemaErrors.length;
  totalWarnings += schemaWarnings.length;

  const isMigrationReady = blockedCount === 0 && schemaErrors.length === 0 && (readyCount + warningCount > 0);

  return {
    validatedRecords,
    summary: {
      totalRecords: records.length,
      readyCount,
      warningCount,
      blockedCount,
      totalErrors,
      totalWarnings,
      duplicateCount,
    },
    schemaIssues,
    errorsByField,
    warningsByField,
    isMigrationReady,
  };
}
