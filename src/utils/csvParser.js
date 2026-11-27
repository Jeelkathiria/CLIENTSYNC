/**
 * ClientSync Browser-Side CSV Parser
 * Robust RFC 4180 compliant parser for real uploaded CSV files.
 * Handles quoted fields, escaped quotes (""), embedded commas and newlines,
 * delimiter auto-detection, and UTF-8 BOM stripping.
 * Automatically runs the validation engine classifying Errors vs Warnings.
 */

import { validateDataset, parseAndValidateDate } from './validationRules.js';

export function parseCSV(csvText) {
  if (!csvText || typeof csvText !== 'string') {
    return {
      headers: [],
      rows: [],
      columnMeta: [],
      stats: { totalRows: 0, totalColumns: 0, errorCount: 0, warningCount: 0, validRowsCount: 0, isReady: false, completenessRate: 100 },
      error: 'File is empty'
    };
  }

  // Strip UTF-8 Byte Order Mark (BOM) if present
  let cleanText = csvText;
  if (cleanText.charCodeAt(0) === 0xFEFF) {
    cleanText = cleanText.slice(1);
  }

  // Normalize line endings
  cleanText = cleanText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (!cleanText.trim()) {
    return {
      headers: [],
      rows: [],
      columnMeta: [],
      stats: { totalRows: 0, totalColumns: 0, errorCount: 0, warningCount: 0, validRowsCount: 0, isReady: false, completenessRate: 100 },
      error: 'CSV file contains no content'
    };
  }

  // Auto-detect delimiter from the first line (comma, semicolon, tab, pipe)
  const firstLineEnd = cleanText.indexOf('\n');
  const sampleFirstLine = firstLineEnd !== -1 ? cleanText.slice(0, firstLineEnd) : cleanText;
  let delimiter = ',';
  const delimiters = [',', ';', '\t', '|'];
  let maxCount = 0;

  for (const d of delimiters) {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < sampleFirstLine.length; i++) {
      if (sampleFirstLine[i] === '"') inQuotes = !inQuotes;
      else if (sampleFirstLine[i] === d && !inQuotes) count++;
    }
    if (count > maxCount) {
      maxCount = count;
      delimiter = d;
    }
  }

  // Parse CSV records respecting quotes and multiline fields
  const parsedRecords = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;
  let fieldQuoted = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      fieldQuoted = true;
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      currentRow.push(fieldQuoted ? currentField : currentField.trim());
      currentField = '';
      fieldQuoted = false;
    } else if (char === '\n' && !inQuotes) {
      currentRow.push(fieldQuoted ? currentField : currentField.trim());
      currentField = '';
      fieldQuoted = false;

      if (currentRow.some(val => val.length > 0)) {
        parsedRecords.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  // Flush remaining field/row if any
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(fieldQuoted ? currentField : currentField.trim());
    if (currentRow.some(val => val.length > 0)) {
      parsedRecords.push(currentRow);
    }
  }

  if (parsedRecords.length === 0) {
    return {
      headers: [],
      rows: [],
      columnMeta: [],
      stats: { totalRows: 0, totalColumns: 0, errorCount: 0, warningCount: 0, validRowsCount: 0, isReady: false, completenessRate: 100 },
      error: 'No valid data rows found in CSV'
    };
  }

  // Headers extraction from the first line
  const rawHeaders = parsedRecords[0];
  const headers = rawHeaders.map((h, idx) => (h && h.trim().length > 0 ? h.trim() : `Column_${idx + 1}`));

  // Raw row extraction
  const rawRows = [];
  let totalEmptyCells = 0;
  let totalFilledCells = 0;

  for (let r = 1; r < parsedRecords.length; r++) {
    const record = parsedRecords[r];
    const rowObj = { _rowId: r };

    headers.forEach((header, colIdx) => {
      const val = record[colIdx] !== undefined ? record[colIdx] : '';
      rowObj[header] = val;

      if (val === '') {
        totalEmptyCells++;
      } else {
        totalFilledCells++;
      }
    });

    rawRows.push(rowObj);
  }

  // Column metadata detection based on real parsed cell contents
  const columnMeta = headers.map((header) => {
    let filled = 0;
    let numberCount = 0;
    let emailCount = 0;
    let dateCount = 0;

    rawRows.forEach((r) => {
      const val = r[header];
      if (val !== undefined && val !== '') {
        filled++;
        const numClean = val.replace(/[\$,€£¥\s]/g, '').trim();
        if (!isNaN(Number(numClean)) && numClean !== '') {
          numberCount++;
        }
        if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
          emailCount++;
        }
        const dateCheck = parseAndValidateDate(val);
        if (dateCheck.isValid && (val.includes('-') || val.includes('/') || val.includes('.'))) {
          dateCount++;
        }
      }
    });

    let detectedType = 'text';
    if (filled > 0) {
      if (emailCount / filled > 0.5) detectedType = 'email';
      else if (numberCount / filled > 0.5) detectedType = 'number';
      else if (dateCount / filled > 0.5) detectedType = 'date';
    }

    return {
      name: header,
      type: detectedType,
      filledCount: filled,
      missingCount: rawRows.length - filled,
    };
  });

  // Run validation engine on rawRows to classify errors vs warnings
  const validationResult = validateDataset(headers, rawRows, columnMeta);

  const totalCells = totalFilledCells + totalEmptyCells;
  const completenessRate = totalCells > 0 ? Math.round((totalFilledCells / totalCells) * 100) : 100;

  return {
    headers,
    rows: validationResult.rows,
    columnMeta,
    stats: {
      ...validationResult.stats,
      emptyCellCount: totalEmptyCells,
      filledCellCount: totalFilledCells,
      completenessRate,
    },
    importStatus: validationResult.importStatus,
  };
}
