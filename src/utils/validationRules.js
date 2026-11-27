/**
 * ClientSync Validation Rules Engine & Classifier
 * 
 * Rules clearly distinguish:
 * - ERRORS (Blocking): Missing required identifiers, invalid email formats, malformed numbers/dates.
 *   Prevents import from becoming "Ready" until all blocking errors are corrected.
 * - WARNINGS (Non-blocking): Empty optional fields, short phone numbers.
 *   Informational; do not block dataset readiness.
 */

export const IssueSeverity = {
  ERROR: 'error',
  WARNING: 'warning',
};

// RFC 5322 compliant simplified email regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z0-9-]{2,}$/;

/**
 * Checks if a year is a leap year
 */
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Validates whether day/month/year exists on the real calendar
 */
export function isValidCalendarDate(year, month, day) {
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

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
 * Universal Date Parser & Normalizer
 * Recognizes ANY date writing order and format:
 * - Dates with month names: "03-Aug-2026", "17-Feb-2026", "07-Sep-2025", "Aug 3 2026"
 * - Dates as pure numbers: Excel serial dates (e.g. 45872 -> 2025-08-03), 8-digit compact dates (20260803), Unix timestamps
 * - Standard writing orders: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, MM/DD/YYYY
 * - Short years: DD-MM-YY, MM-DD-YY
 * - Standard ISO timestamps
 * Verifies real calendar correctness (e.g., February leap years, valid days in month).
 * Automatically normalizes valid dates into standard ISO (YYYY-MM-DD).
 */
export function parseAndValidateDate(rawVal) {
  if (rawVal === undefined || rawVal === null) {
    return { isValid: false, normalized: '', message: 'Date value is empty' };
  }
  const val = String(rawVal).trim();
  if (!val) {
    return { isValid: false, normalized: '', message: 'Date value is empty' };
  }

  // 1. Check if the date is purely numeric (Excel serial date, 8-digit compact date, or Unix timestamp)
  if (/^\d+(\.\d+)?$/.test(val)) {
    const num = parseFloat(val);
    // Excel serial date (e.g. 45872 -> 2025-08-03, 44196 -> 2021-01-01)
    if (num >= 1 && num <= 100000) {
      const dateFromExcel = new Date(Math.round((num - 25569) * 86400 * 1000));
      if (!isNaN(dateFromExcel.getTime())) {
        const y = dateFromExcel.getUTCFullYear();
        const m = dateFromExcel.getUTCMonth() + 1;
        const d = dateFromExcel.getUTCDate();
        if (isValidCalendarDate(y, m, d)) {
          return {
            isValid: true,
            normalized: `${y}-${pad2(m)}-${pad2(d)}`,
            year: y,
            month: m,
            day: d,
            message: null,
          };
        }
      }
    }
    // Unix timestamp in seconds (10 digits) or milliseconds (13 digits)
    if (val.length === 10 || val.length === 13) {
      const ms = val.length === 10 ? num * 1000 : num;
      const d = new Date(ms);
      if (!isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const day = d.getDate();
        if (isValidCalendarDate(y, m, day)) {
          return {
            isValid: true,
            normalized: `${y}-${pad2(m)}-${pad2(day)}`,
            year: y,
            month: m,
            day,
            message: null,
          };
        }
      }
    }
    // 8-digit compact date: YYYYMMDD (e.g. 20260803) or DDMMYYYY (e.g. 03082026)
    if (val.length === 8) {
      const y1 = parseInt(val.slice(0, 4), 10);
      const m1 = parseInt(val.slice(4, 6), 10);
      const d1 = parseInt(val.slice(6, 8), 10);
      if (y1 >= 1900 && y1 <= 2100 && isValidCalendarDate(y1, m1, d1)) {
        return {
          isValid: true,
          normalized: `${y1}-${pad2(m1)}-${pad2(d1)}`,
          year: y1,
          month: m1,
          day: d1,
          message: null,
        };
      }
      const d2 = parseInt(val.slice(0, 2), 10);
      const m2 = parseInt(val.slice(2, 4), 10);
      const y2 = parseInt(val.slice(4, 8), 10);
      if (y2 >= 1900 && y2 <= 2100 && isValidCalendarDate(y2, m2, d2)) {
        return {
          isValid: true,
          normalized: `${y2}-${pad2(m2)}-${pad2(d2)}`,
          year: y2,
          month: m2,
          day: d2,
          message: null,
        };
      }
    }
  }

  // 2. Check delimited date parts: -, /, ., or whitespace
  const parts = val.split(/[-/.\s,]+/).filter(Boolean).map(p => p.trim());

  if (parts.length === 3) {
    const p1 = parts[0];
    const p2 = parts[1];
    const p3 = parts[2];

    const p1Month = MONTH_NAME_MAP[p1.toLowerCase()];
    const p2Month = MONTH_NAME_MAP[p2.toLowerCase()];

    let year, month, day;

    if (p2Month !== undefined) {
      // Named month in the middle (e.g. "03-Aug-2026", "17-Feb-2026", "07-Sep-2025")
      day = parseInt(p1, 10);
      month = p2Month;
      const parsedYear = parseInt(p3, 10);
      year = parsedYear < 100 ? 2000 + parsedYear : parsedYear;
    } else if (p1Month !== undefined) {
      // Named month at the beginning (e.g. "Aug-03-2026", "August 3, 2026")
      month = p1Month;
      day = parseInt(p2, 10);
      const parsedYear = parseInt(p3, 10);
      year = parsedYear < 100 ? 2000 + parsedYear : parsedYear;
    } else {
      // Numeric date components
      const num1 = parseInt(p1, 10);
      const num2 = parseInt(p2, 10);
      const num3 = parseInt(p3, 10);

      if (isNaN(num1) || isNaN(num2) || isNaN(num3)) {
        // Fallback to Date.parse if non-standard string
        const parsedTimestamp = Date.parse(val);
        if (!isNaN(parsedTimestamp)) {
          const d = new Date(parsedTimestamp);
          const y = d.getFullYear();
          const m = d.getMonth() + 1;
          const dt = d.getDate();
          if (isValidCalendarDate(y, m, dt)) {
            return {
              isValid: true,
              normalized: `${y}-${pad2(m)}-${pad2(dt)}`,
              year: y,
              month: m,
              day: dt,
              message: null,
            };
          }
        }
        return {
          isValid: false,
          normalized: val,
          message: `Invalid numeric components in date "${val}".`,
        };
      }

      if (num1 > 1000) {
        // YYYY-MM-DD or YYYY/MM/DD
        year = num1;
        month = num2;
        day = num3;
      } else if (num3 > 1000 || (parts[2].length === 2 && num3 >= 0)) {
        // Year is at the end: DD-MM-YYYY vs MM-DD-YYYY vs short year
        year = num3 < 100 ? 2000 + num3 : num3;

        if (num1 > 12 && num2 <= 12) {
          // Definitely DD-MM-YYYY (e.g. 25-11-2026)
          day = num1;
          month = num2;
        } else if (num2 > 12 && num1 <= 12) {
          // Definitely MM-DD-YYYY (e.g. 11-25-2026)
          month = num1;
          day = num2;
        } else if (num1 <= 12 && num2 <= 12) {
          // Both <= 12: Default to International standard DD-MM-YYYY
          day = num1;
          month = num2;
        } else {
          return {
            isValid: false,
            normalized: val,
            message: `Invalid day/month values in date "${val}".`,
          };
        }
      } else {
        return {
          isValid: false,
          normalized: val,
          message: `Unrecognized year component in date "${val}". Expected 4-digit or 2-digit year.`,
        };
      }
    }

    // Verify calendar date validity (month bounds, days per month, leap years)
    if (!isValidCalendarDate(year, month, day)) {
      return {
        isValid: false,
        normalized: val,
        message: `Invalid calendar date: "${val}". Month ${month} does not have day ${day} in year ${year}.`,
      };
    }

    const normalized = `${year}-${pad2(month)}-${pad2(day)}`;
    return {
      isValid: true,
      normalized,
      year,
      month,
      day,
      message: null,
    };
  }

  // Attempt standard Date.parse if non-standard or textual string (e.g., "Nov 25, 2026", "2026-11-25T00:00:00Z")
  const parsedTimestamp = Date.parse(val);
  if (!isNaN(parsedTimestamp)) {
    const d = new Date(parsedTimestamp);
    const normalized = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    return {
      isValid: true,
      normalized,
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
      message: null,
    };
  }

  return {
    isValid: false,
    normalized: val,
    message: `Invalid date: "${val}". Expected valid calendar date in any format (e.g. DD-MM-YYYY, YYYY-MM-DD, MM/DD/YYYY, 03-Aug-2026).`,
  };
}

/**
 * Validates a single cell value based on header name and detected data type
 */
export function validateCell(header, value, meta = null) {
  const issues = [];
  const lowerHeader = header.toLowerCase().trim();
  const rawStr = value !== undefined && value !== null ? String(value).trim() : '';
  const isEmpty = rawStr === '';

  // 1. Required Customer ID / Identifier Rules
  const isIdentifier = /^(customer[_\s]?id|id|external[_\s]?id|user[_\s]?id|client[_\s]?id)$/i.test(lowerHeader);
  if (isIdentifier) {
    if (isEmpty) {
      issues.push({
        column: header,
        severity: IssueSeverity.ERROR,
        type: 'REQUIRED_IDENTIFIER',
        message: `${header} is required and cannot be empty.`,
      });
    }
    return issues;
  }

  // 2. Customer Name Rules
  const isName = /^(full[_\s]?name|name|first[_\s]?name|last[_\s]?name|contact[_\s]?name)$/i.test(lowerHeader);
  if (isName) {
    if (isEmpty) {
      issues.push({
        column: header,
        severity: IssueSeverity.ERROR,
        type: 'REQUIRED_NAME',
        message: `${header} is required for customer records.`,
      });
    }
    return issues;
  }

  // 3. Email Address Rules
  const isEmail = lowerHeader.includes('email') || (meta && meta.type === 'email');
  if (isEmail) {
    if (isEmpty) {
      issues.push({
        column: header,
        severity: IssueSeverity.ERROR,
        type: 'REQUIRED_EMAIL',
        message: 'Email address cannot be empty.',
      });
    } else if (!EMAIL_REGEX.test(rawStr)) {
      issues.push({
        column: header,
        severity: IssueSeverity.ERROR,
        type: 'INVALID_EMAIL_FORMAT',
        message: `Invalid email address format: "${rawStr}". Must include valid @ and domain.`,
      });
    }
    return issues;
  }

  // 4. Numeric & Financial Rules (ARR, Revenue, Amount, Price, Balance)
  const isNumericField = /(arr|revenue|mrr|amount|price|cost|salary|balance|count|quantity)/i.test(lowerHeader) || (meta && meta.type === 'number');
  if (isNumericField && !isEmpty) {
    // Strip standard currency symbols and commas
    const cleanNum = rawStr.replace(/[\$,€£¥\s]/g, '');
    if (isNaN(Number(cleanNum)) || cleanNum === '') {
      issues.push({
        column: header,
        severity: IssueSeverity.ERROR,
        type: 'INVALID_NUMBER_FORMAT',
        message: `Invalid number: "${rawStr}". Expected numeric value.`,
      });
    }
    return issues;
  }

  // 5. Date Field Rules (Supports any date writing order: DD-MM-YYYY, YYYY-MM-DD, MM/DD/YYYY, etc.)
  const isDateField = lowerHeader.includes('date') || lowerHeader.includes('birthday') || lowerHeader.includes('dob') || (meta && meta.type === 'date');
  if (isDateField && !isEmpty) {
    const dateCheck = parseAndValidateDate(rawStr);
    if (!dateCheck.isValid) {
      issues.push({
        column: header,
        severity: IssueSeverity.ERROR,
        type: 'INVALID_DATE_FORMAT',
        message: dateCheck.message || `Invalid date: "${rawStr}". Expected valid calendar date in any standard format (DD-MM-YYYY, YYYY-MM-DD, MM/DD/YYYY).`,
      });
    }
    return issues;
  }

  // 6. Phone Number Rules (Non-blocking Warnings)
  const isPhone = lowerHeader.includes('phone') || lowerHeader.includes('mobile') || lowerHeader.includes('tel');
  if (isPhone) {
    if (isEmpty) {
      issues.push({
        column: header,
        severity: IssueSeverity.WARNING,
        type: 'EMPTY_PHONE',
        message: 'Phone number is empty.',
      });
    } else {
      const digitsOnly = rawStr.replace(/\D/g, '');
      if (digitsOnly.length < 7) {
        issues.push({
          column: header,
          severity: IssueSeverity.WARNING,
          type: 'SHORT_PHONE',
          message: `Phone number "${rawStr}" appears short (fewer than 7 digits).`,
        });
      }
    }
    return issues;
  }

  // 7. General Empty Cell Warning for other columns
  if (isEmpty) {
    issues.push({
      column: header,
      severity: IssueSeverity.WARNING,
      type: 'EMPTY_CELL',
      message: `Optional column "${header}" is blank.`,
    });
  }

  return issues;
}

/**
 * Validates an entire row and computes its status and issue collection
 */
export function validateRow(row, headers, columnMeta = []) {
  const allIssues = [];

  headers.forEach((header) => {
    const val = row[header];
    const meta = columnMeta.find((m) => m.name === header) || null;
    const cellIssues = validateCell(header, val, meta);
    allIssues.push(...cellIssues);
  });

  const errors = allIssues.filter((i) => i.severity === IssueSeverity.ERROR);
  const warnings = allIssues.filter((i) => i.severity === IssueSeverity.WARNING);

  // Status computation
  let status = 'valid';
  if (errors.length > 0) {
    status = 'invalid';
  } else if (warnings.length > 0) {
    status = 'warning';
  }

  return {
    status,
    issues: allIssues,
    errorCount: errors.length,
    warningCount: warnings.length,
    hasErrors: errors.length > 0,
    hasWarnings: warnings.length > 0,
  };
}

/**
 * Validates the full dataset and calculates global metrics & readiness
 */
export function validateDataset(headers, rows, columnMeta = []) {
  let totalErrors = 0;
  let totalWarnings = 0;
  let validRowsCount = 0;
  let invalidRowsCount = 0;
  let warningRowsCount = 0;

  const validatedRows = rows.map((row) => {
    const res = validateRow(row, headers, columnMeta);
    totalErrors += res.errorCount;
    totalWarnings += res.warningCount;

    if (res.status === 'valid') validRowsCount++;
    else if (res.status === 'warning') warningRowsCount++;
    else if (res.status === 'invalid') invalidRowsCount++;

    return {
      ...row,
      _status: res.status,
      _issues: res.issues,
      _errorCount: res.errorCount,
      _warningCount: res.warningCount,
    };
  });

  // Entire import is Ready ONLY when all blocking errors are resolved (totalErrors === 0)
  const isReady = totalErrors === 0 && rows.length > 0;
  const healthScore = rows.length > 0 ? Math.round((validRowsCount / rows.length) * 100) : 100;

  return {
    rows: validatedRows,
    stats: {
      totalRows: rows.length,
      totalColumns: headers.length,
      errorCount: totalErrors,
      warningCount: totalWarnings,
      validRowsCount,
      warningRowsCount,
      invalidRowsCount,
      isReady,
      healthScore,
    },
    importStatus: isReady ? 'Ready for Review' : 'Attention Needed',
  };
}
