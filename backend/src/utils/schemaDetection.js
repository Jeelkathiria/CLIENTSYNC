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
};

const DATE_PATTERNS = [
  /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/,
  /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/,
  /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/,
];

const PHONE_PATTERN = /^(\+?\d{1,3}[-.\s]?)?(\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}$/;
const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function inferValueType(rawVal, colName = '') {
  if (rawVal === undefined || rawVal === null) return DATA_TYPES.STRING;
  const val = String(rawVal).trim();
  if (!val) return DATA_TYPES.STRING;

  if (EMAIL_PATTERN.test(val)) return DATA_TYPES.EMAIL;

  const digitsOnly = val.replace(/\D/g, '');
  const isPhoneColumn = /phone|mobile|cell|tel|fax/i.test(colName);
  if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
    if (isPhoneColumn || PHONE_PATTERN.test(val) || val.startsWith('+')) {
      return DATA_TYPES.PHONE;
    }
  }

  const lower = val.toLowerCase();
  if (['true', 'false', 'yes', 'no', 't', 'f'].includes(lower)) return DATA_TYPES.BOOLEAN;

  // Check if date column has numbers (Excel serial date e.g. 45872 or 8-digit date 20260803)
  const isDateCol = /date|birthday|dob|created|joined|expiry/i.test(colName);
  if (isDateCol && /^\d+$/.test(val)) {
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
    if (matchesPattern || !isNaN(Date.parse(val))) return DATA_TYPES.DATE;
  }

  const cleanNum = val.replace(/[\$,€£¥\s,]/g, '');
  if (!isNaN(Number(cleanNum)) && cleanNum !== '') {
    if (cleanNum.includes('.')) return DATA_TYPES.DECIMAL;
    if (isPhoneColumn && digitsOnly.length >= 10 && digitsOnly.length <= 12) return DATA_TYPES.PHONE;
    return DATA_TYPES.INTEGER;
  }

  return DATA_TYPES.STRING;
}

export function detectSourceSchema(headers = [], rows = []) {
  if (!Array.isArray(headers) || headers.length === 0) {
    return {
      columns: [],
      totalRecords: 0,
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
    const colName = header.trim() || `Column_${colIndex + 1}`;
    let filledCount = 0;
    const typeFrequencies = {
      [DATA_TYPES.EMAIL]: 0,
      [DATA_TYPES.PHONE]: 0,
      [DATA_TYPES.DATE]: 0,
      [DATA_TYPES.BOOLEAN]: 0,
      [DATA_TYPES.INTEGER]: 0,
      [DATA_TYPES.DECIMAL]: 0,
      [DATA_TYPES.STRING]: 0,
    };

    const distinctSamples = [];

    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      const val = row[header] !== undefined ? String(row[header]).trim() : '';

      if (val !== '') {
        filledCount++;
        if (distinctSamples.length < 4 && !distinctSamples.includes(val)) {
          distinctSamples.push(val);
        }
        const inferred = inferValueType(val, colName);
        typeFrequencies[inferred]++;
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
      } else if (typeFrequencies[DATA_TYPES.DATE] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.DATE;
      } else if (typeFrequencies[DATA_TYPES.BOOLEAN] / filledCount >= 0.7) {
        detectedType = DATA_TYPES.BOOLEAN;
      } else if (typeFrequencies[DATA_TYPES.DECIMAL] / filledCount >= 0.5) {
        detectedType = DATA_TYPES.DECIMAL;
      } else if (typeFrequencies[DATA_TYPES.INTEGER] / filledCount >= 0.6) {
        detectedType = DATA_TYPES.INTEGER;
      } else if ((typeFrequencies[DATA_TYPES.INTEGER] + typeFrequencies[DATA_TYPES.DECIMAL]) / filledCount >= 0.6) {
        detectedType = DATA_TYPES.DECIMAL;
      }
    }

    return {
      index: colIndex,
      name: colName,
      detectedType,
      sampleValues: distinctSamples,
      sampleDisplay: distinctSamples.slice(0, 2).join(', ') || '—',
      filledCount,
      emptyCount,
      isEmpty,
      fillRate: totalRecords > 0 ? Math.round((filledCount / totalRecords) * 100) : 0,
      isDuplicate: duplicateColumns.some(d => d.name.toLowerCase() === colName.toLowerCase()),
    };
  });

  const signatureRaw = columns
    .map(c => `${c.name.trim().toLowerCase()}:${c.detectedType}`)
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
