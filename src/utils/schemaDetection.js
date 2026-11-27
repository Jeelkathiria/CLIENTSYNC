/**
 * ClientSync Source Schema Detection Engine
 * 
 * Dataset-level schema analysis that inspects full column populations:
 * - Detects 8 standard CRM data types: String, Integer, Decimal, Boolean, Date, Email, Phone, URL
 * - Suggests normalized field names while preserving original CSV headers
 * - Calculates completeness %, distinct count, empty count, and sample values
 * - Detects dominant type, identifies formatting inconsistencies & invalid values
 * - Supports editable schema definitions: user type overrides, renaming, and column ignoring
 */

export const DATA_TYPES = {
  STRING: 'String',
  INTEGER: 'Integer',
  DECIMAL: 'Decimal',
  BOOLEAN: 'Boolean',
  DATE: 'Date',
  EMAIL: 'Email',
  PHONE: 'Phone',
  URL: 'URL',
};

// Common Date Patterns
const DATE_PATTERNS = [
  /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/,       // YYYY-MM-DD or YYYY/MM/DD
  /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/,     // DD-MM-YYYY or MM/DD/YYYY
  /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/,   // Jan 15, 2026 or January 15 2026
];

// Standard E.164 / International Phone Pattern
const PHONE_PATTERN = /^(\+?\d{1,4}[-.\s]?)?(\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}$/;

// RFC 5322 simplified Email Pattern
const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

// Standard URL Pattern
const URL_PATTERN = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d+)?(\/[^\s]*)?$/i;

/**
 * Normalizes a raw CSV header into a clean, suggested field label/name.
 * E.g., "cust_name" -> "Customer Name", "is_active?" -> "Is Active", "work_email" -> "Work Email"
 */
export function suggestNormalizedFieldName(header) {
  if (!header || typeof header !== 'string') return 'Field';
  
  let clean = header.trim()
    .replace(/[^\w\s-]/g, '') // remove special characters
    .replace(/[_-]+/g, ' ');   // convert underscores and dashes to space

  // Common abbreviation expansions
  clean = clean.replace(/\bcust\b/gi, 'Customer')
    .replace(/\bfname\b/gi, 'First Name')
    .replace(/\blname\b/gi, 'Last Name')
    .replace(/\baddr\b/gi, 'Address')
    .replace(/\btel\b/gi, 'Telephone')
    .replace(/\bmob\b/gi, 'Mobile')
    .replace(/\bdob\b/gi, 'Date of Birth');

  // Convert to Title Case
  return clean
    .split(' ')
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Infer the likely data type of an individual string value.
 * @param {string} rawVal
 * @param {string} colName (optional hint)
 * @returns {string} One of DATA_TYPES
 */
export function inferValueType(rawVal, colName = '') {
  if (rawVal === undefined || rawVal === null) return DATA_TYPES.STRING;
  const val = String(rawVal).trim();
  if (!val) return DATA_TYPES.STRING;

  // 1. Email check
  if (EMAIL_PATTERN.test(val)) {
    return DATA_TYPES.EMAIL;
  }

  // 2. URL check (starts with http/https or contains dot-domain format and not email)
  if (URL_PATTERN.test(val) && (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('www.') || /website|url|domain|link/i.test(colName))) {
    return DATA_TYPES.URL;
  }

  // 3. Phone check (at least 7 digits, phone format or phone-related column hint)
  const digitsOnly = val.replace(/\D/g, '');
  const isPhoneColumn = /phone|mobile|cell|tel|fax/i.test(colName);
  if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
    if (isPhoneColumn || PHONE_PATTERN.test(val) || val.startsWith('+')) {
      return DATA_TYPES.PHONE;
    }
  }

  // 4. Boolean check
  const lower = val.toLowerCase();
  if (['true', 'false', 'yes', 'no', 't', 'f', '1', '0', 'y', 'n'].includes(lower) && (/is_|has_|active|flag|status|opt/i.test(colName) || ['true', 'false', 'yes', 'no'].includes(lower))) {
    return DATA_TYPES.BOOLEAN;
  }

  // 5. Date check
  const isDateColumn = /date|birthday|dob|created|joined|expiry|time/i.test(colName);
  if (isDateColumn && /^\d+$/.test(val)) {
    const num = parseInt(val, 10);
    // Excel serial numbers (e.g. 45872) or 8-digit compact dates (20260803)
    if ((num >= 1000 && num <= 100000) || val.length === 8) {
      return DATA_TYPES.DATE;
    }
  }

  const hasDateDelimiters = val.includes('-') || val.includes('/') || val.includes('.');
  if (hasDateDelimiters) {
    const parts = val.split(/[-/.]/);
    if (parts.length === 3) {
      const p1 = parseInt(parts[0], 10);
      const p2 = parseInt(parts[1], 10);
      const p3 = parseInt(parts[2], 10);
      // DD-MM-YYYY or MM-DD-YYYY
      if (p3 >= 1900 && p3 <= 2100 && ((p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) || (p2 >= 1 && p2 <= 12 && p1 >= 1 && p1 <= 31))) {
        return DATA_TYPES.DATE;
      }
      // YYYY-MM-DD
      if (p1 >= 1900 && p1 <= 2100 && p2 >= 1 && p2 <= 12 && p3 >= 1 && p3 <= 31) {
        return DATA_TYPES.DATE;
      }
      // Textual month (e.g. 03-Aug-2026 or Aug 3, 2026)
      if (!isNaN(Date.parse(val))) {
        return DATA_TYPES.DATE;
      }
    }
    const matchesPattern = DATE_PATTERNS.some(pat => pat.test(val)) || /^\d{1,2}[-/.]?[A-Za-z]{3,9}[-/.]?\d{2,4}$/.test(val);
    if (matchesPattern || !isNaN(Date.parse(val))) {
      return DATA_TYPES.DATE;
    }
  }

  // 6. Numeric (Integer vs Decimal check, stripping currency symbols and separators)
  const cleanNum = val.replace(/[\$,€£¥₹\s,]/g, '');
  if (!isNaN(Number(cleanNum)) && cleanNum !== '') {
    if (cleanNum.includes('.')) {
      return DATA_TYPES.DECIMAL;
    }
    // If it's a 10-12 digit number and column says phone, it's phone
    if (isPhoneColumn && digitsOnly.length >= 10 && digitsOnly.length <= 12) {
      return DATA_TYPES.PHONE;
    }
    return DATA_TYPES.INTEGER;
  }

  return DATA_TYPES.STRING;
}

/**
 * Validates whether a specific value conforms to an expected type.
 */
export function isValueCompatibleWithType(val, expectedType, colName = '') {
  if (val === undefined || val === null || String(val).trim() === '') return true;
  const inferred = inferValueType(val, colName);
  if (expectedType === DATA_TYPES.STRING) return true;
  if (expectedType === inferred) return true;
  if (expectedType === DATA_TYPES.DECIMAL && inferred === DATA_TYPES.INTEGER) return true;
  return false;
}

/**
 * Detect full source schema from parsed CSV columns and rows.
 * @param {string[]} headers
 * @param {Array<Object>} rows
 * @returns {Object} Detected source schema metadata with dataset-level metrics
 */
export function detectSourceSchema(headers = [], rows = []) {
  if (!Array.isArray(headers) || headers.length === 0) {
    return {
      columns: [],
      totalRecords: 0,
      totalColumns: 0,
      emptyColumns: [],
      duplicateColumns: [],
      schemaSignature: '',
      detectedAt: new Date().toISOString(),
    };
  }

  const totalRecords = rows.length;

  // Check duplicate column names
  const headerCountMap = new Map();
  const duplicateColumns = [];

  headers.forEach((h, idx) => {
    const normalizedName = h.trim().toLowerCase();
    if (headerCountMap.has(normalizedName)) {
      duplicateColumns.push({
        name: h,
        index: idx,
        originalIndex: headerCountMap.get(normalizedName),
      });
    } else {
      headerCountMap.set(normalizedName, idx);
    }
  });

  const emptyColumns = [];

  // Analyze each column across the full dataset
  const columns = headers.map((header, colIndex) => {
    const originalName = header;
    const colName = header.trim() || `Column_${colIndex + 1}`;
    const suggestedName = suggestNormalizedFieldName(colName);

    let filledCount = 0;
    const typeFrequencies = {
      [DATA_TYPES.EMAIL]: 0,
      [DATA_TYPES.PHONE]: 0,
      [DATA_TYPES.URL]: 0,
      [DATA_TYPES.DATE]: 0,
      [DATA_TYPES.BOOLEAN]: 0,
      [DATA_TYPES.INTEGER]: 0,
      [DATA_TYPES.DECIMAL]: 0,
      [DATA_TYPES.STRING]: 0,
    };

    const distinctValuesSet = new Set();
    const sampleValues = [];

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const val = row[header] !== undefined && row[header] !== null ? String(row[header]).trim() : '';

      if (val !== '') {
        filledCount++;
        distinctValuesSet.add(val);

        if (sampleValues.length < 5 && !sampleValues.includes(val)) {
          sampleValues.push(val);
        }

        const inferred = inferValueType(val, colName);
        typeFrequencies[inferred] = (typeFrequencies[inferred] || 0) + 1;
      }
    }

    const emptyCount = totalRecords - filledCount;
    const isEmpty = filledCount === 0;

    if (isEmpty) {
      emptyColumns.push(colName);
    }

    // Determine dominant detected type
    let detectedType = DATA_TYPES.STRING;

    if (filledCount > 0) {
      if (typeFrequencies[DATA_TYPES.EMAIL] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.EMAIL;
      } else if (typeFrequencies[DATA_TYPES.PHONE] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.PHONE;
      } else if (typeFrequencies[DATA_TYPES.URL] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.URL;
      } else if (typeFrequencies[DATA_TYPES.DATE] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.DATE;
      } else if (typeFrequencies[DATA_TYPES.BOOLEAN] / filledCount >= 0.6) {
        detectedType = DATA_TYPES.BOOLEAN;
      } else if (typeFrequencies[DATA_TYPES.DECIMAL] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.DECIMAL;
      } else if (typeFrequencies[DATA_TYPES.INTEGER] / filledCount >= 0.6) {
        detectedType = DATA_TYPES.INTEGER;
      } else if ((typeFrequencies[DATA_TYPES.INTEGER] + typeFrequencies[DATA_TYPES.DECIMAL]) / filledCount >= 0.6) {
        detectedType = DATA_TYPES.DECIMAL;
      }
    }

    // Identify inconsistent and invalid values against the dominant type
    const inconsistentSamples = [];
    let inconsistenciesCount = 0;

    if (detectedType !== DATA_TYPES.STRING && filledCount > 0) {
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const val = row[header] !== undefined && row[header] !== null ? String(row[header]).trim() : '';
        if (val !== '') {
          if (!isValueCompatibleWithType(val, detectedType, colName)) {
            inconsistenciesCount++;
            if (inconsistentSamples.length < 3 && !inconsistentSamples.includes(val)) {
              inconsistentSamples.push(val);
            }
          }
        }
      }
    }

    const completenessPercent = totalRecords > 0 ? Math.round((filledCount / totalRecords) * 100) : 0;

    return {
      index: colIndex,
      originalName,
      name: colName,
      suggestedName,
      customName: colName, // User editable name
      detectedType,
      customType: detectedType, // User editable type
      isIgnored: false, // User can mark as ignored
      sampleValues,
      sampleDisplay: sampleValues.slice(0, 3).join(', ') || '—',
      filledCount,
      emptyCount,
      isEmpty,
      distinctCount: distinctValuesSet.size,
      completenessPercent,
      fillRate: completenessPercent,
      inconsistenciesCount,
      inconsistentSamples,
      hasInconsistencies: inconsistenciesCount > 0,
      isDuplicate: duplicateColumns.some(d => d.name.toLowerCase() === colName.toLowerCase()),
      typeFrequencies,
    };
  });

  // Deterministic source schema signature:
  // e.g. "col1:String|col2:Email|col3:Phone"
  const signatureRaw = columns
    .map(c => `${c.originalName.trim().toLowerCase()}:${c.detectedType}`)
    .sort()
    .join('|');

  return {
    columns,
    totalRecords,
    totalColumns: columns.length,
    emptyColumns,
    duplicateColumns,
    schemaSignature: signatureRaw,
    detectedAt: new Date().toISOString(),
  };
}
