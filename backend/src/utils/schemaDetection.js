/**
 * ClientSync Source Schema Detection Engine (Backend Module)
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

const DATE_PATTERNS = [
  /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/,
  /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/,
  /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/,
];

const PHONE_PATTERN = /^(\+?\d{1,4}[-.\s]?)?(\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}$/;
const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const URL_PATTERN = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d+)?(\/[^\s]*)?$/i;

export function suggestNormalizedFieldName(header) {
  if (!header || typeof header !== 'string') return 'Field';
  let clean = header.trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[_-]+/g, ' ');

  clean = clean.replace(/\bcust\b/gi, 'Customer')
    .replace(/\bfname\b/gi, 'First Name')
    .replace(/\blname\b/gi, 'Last Name')
    .replace(/\baddr\b/gi, 'Address')
    .replace(/\btel\b/gi, 'Telephone')
    .replace(/\bmob\b/gi, 'Mobile')
    .replace(/\bdob\b/gi, 'Date of Birth');

  return clean
    .split(' ')
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function inferValueType(rawVal, colName = '') {
  if (rawVal === undefined || rawVal === null) return DATA_TYPES.STRING;
  const val = String(rawVal).trim();
  if (!val) return DATA_TYPES.STRING;

  if (EMAIL_PATTERN.test(val)) return DATA_TYPES.EMAIL;

  if (URL_PATTERN.test(val) && (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('www.') || /website|url|domain|link/i.test(colName))) {
    return DATA_TYPES.URL;
  }

  const digitsOnly = val.replace(/\D/g, '');
  const isPhoneColumn = /phone|mobile|cell|tel|fax/i.test(colName);
  if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
    if (isPhoneColumn || PHONE_PATTERN.test(val) || val.startsWith('+')) {
      return DATA_TYPES.PHONE;
    }
  }

  const lower = val.toLowerCase();
  if (['true', 'false', 'yes', 'no', 't', 'f', '1', '0', 'y', 'n'].includes(lower) && (/is_|has_|active|flag|status|opt/i.test(colName) || ['true', 'false', 'yes', 'no'].includes(lower))) {
    return DATA_TYPES.BOOLEAN;
  }

  const isDateColumn = /date|birthday|dob|created|joined|expiry|time/i.test(colName);
  if (isDateColumn && /^\d+$/.test(val)) {
    const num = parseInt(val, 10);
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
      if (p3 >= 1900 && p3 <= 2100 && ((p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) || (p2 >= 1 && p2 <= 12 && p1 >= 1 && p1 <= 31))) {
        return DATA_TYPES.DATE;
      }
      if (p1 >= 1900 && p1 <= 2100 && p2 >= 1 && p2 <= 12 && p3 >= 1 && p3 <= 31) {
        return DATA_TYPES.DATE;
      }
      if (!isNaN(Date.parse(val))) {
        return DATA_TYPES.DATE;
      }
    }
    const matchesPattern = DATE_PATTERNS.some(pat => pat.test(val)) || /^\d{1,2}[-/.]?[A-Za-z]{3,9}[-/.]?\d{2,4}$/.test(val);
    if (matchesPattern || !isNaN(Date.parse(val))) {
      return DATA_TYPES.DATE;
    }
  }

  const cleanNum = val.replace(/[\$,€£¥₹\s,]/g, '');
  if (!isNaN(Number(cleanNum)) && cleanNum !== '') {
    if (cleanNum.includes('.')) {
      return DATA_TYPES.DECIMAL;
    }
    if (isPhoneColumn && digitsOnly.length >= 10 && digitsOnly.length <= 12) {
      return DATA_TYPES.PHONE;
    }
    return DATA_TYPES.INTEGER;
  }

  return DATA_TYPES.STRING;
}

export function isValueCompatibleWithType(val, expectedType, colName = '') {
  if (val === undefined || val === null || String(val).trim() === '') return true;
  const inferred = inferValueType(val, colName);
  if (expectedType === DATA_TYPES.STRING) return true;
  if (expectedType === inferred) return true;
  if (expectedType === DATA_TYPES.DECIMAL && inferred === DATA_TYPES.INTEGER) return true;
  return false;
}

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
      customName: colName,
      detectedType,
      customType: detectedType,
      isIgnored: false,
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
