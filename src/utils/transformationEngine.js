/**
 * ClientSync Data Transformation Engine
 * 
 * Deterministic, non-destructive data conversion engine converting source CSV values
 * into formats accepted by target destination CRM schemas.
 * 
 * Supports:
 * - String transformations (trim, uppercase, lowercase, titlecase, replace, empty_to_null)
 * - Date transformations (DD-MM-YYYY, DD/MM/YYYY, YYYY/MM/DD to YYYY-MM-DD; ambiguous date detection; calendar validation)
 * - Numeric transformations (integer/decimal parsing, currency/thousands separator removal, precision control)
 * - Boolean transformations (normalization of YES/NO, 1/0, TRUE/FALSE, Y/N)
 * - Phone transformations (formatting cleanup, international E.164 normalization, length validation without assuming country)
 */

// Supported Transformation Rule Types
export const TRANSFORMATION_TYPES = {
  // String
  TRIM: 'trim',
  UPPERCASE: 'uppercase',
  LOWERCASE: 'lowercase',
  TITLECASE: 'titlecase',
  REPLACE: 'replace',
  EMPTY_TO_NULL: 'empty_to_null',
  
  // Date
  DATE_FORMAT: 'date_format',
  
  // Numeric
  TO_INTEGER: 'to_integer',
  TO_DECIMAL: 'to_decimal',
  REMOVE_CURRENCY: 'remove_currency',
  
  // Boolean
  TO_BOOLEAN: 'to_boolean',
  
  // Phone
  PHONE_NORMALIZE: 'phone_normalize',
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
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

/**
 * Pad a single digit number with a leading zero.
 */
function pad2(num) {
  return String(num).padStart(2, '0');
}

/**
 * String Title Case Converter
 */
export function toTitleCase(str) {
  if (!str) return str;
  return str.toLowerCase().replace(/(?:^|\s|-|\/)\S/g, (match) => match.toUpperCase());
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
 * Deconstructs any valid date representation into calendar year, month, and day components.
 * Supports:
 * - Named month strings: "03-Aug-2026", "17-Feb-2026", "07-Sep-2025", "Aug 3, 2026"
 * - Excel serial dates: e.g. 45872 -> 2025-08-03
 * - Compact 8-digit numbers: 20260803, 03082026
 * - Delimited numbers: 25-11-2026, 11/04/2026, 2026-11-25
 */
export function parseDateComponents(rawVal, columnDateFormat = null) {
  if (rawVal === null || rawVal === undefined) return null;
  const val = String(rawVal).trim();
  if (!val) return null;

  // 1. Numeric (Excel serial or compact date)
  if (/^\d+(\.\d+)?$/.test(val)) {
    const num = parseFloat(val);
    if (num >= 1 && num <= 100000) {
      const dFromExcel = new Date(Math.round((num - 25569) * 86400 * 1000));
      if (!isNaN(dFromExcel.getTime())) {
        const y = dFromExcel.getUTCFullYear();
        const m = dFromExcel.getUTCMonth() + 1;
        const d = dFromExcel.getUTCDate();
        if (isValidCalendarDate(y, m, d)) {
          return { year: y, month: m, day: d };
        }
      }
    }
    if (val.length === 8) {
      const y1 = parseInt(val.slice(0, 4), 10);
      const m1 = parseInt(val.slice(4, 6), 10);
      const d1 = parseInt(val.slice(6, 8), 10);
      if (y1 >= 1900 && y1 <= 2100 && isValidCalendarDate(y1, m1, d1)) {
        return { year: y1, month: m1, day: d1 };
      }
      const d2 = parseInt(val.slice(0, 2), 10);
      const m2 = parseInt(val.slice(2, 4), 10);
      const y2 = parseInt(val.slice(4, 8), 10);
      if (y2 >= 1900 && y2 <= 2100 && isValidCalendarDate(y2, m2, d2)) {
        return { year: y2, month: m2, day: d2 };
      }
    }
  }

  // 2. Delimited by -, /, ., or whitespace
  const parts = val.split(/[-/.\s,]+/).filter(Boolean).map(p => p.trim());
  if (parts.length === 3) {
    const p1 = parts[0];
    const p2 = parts[1];
    const p3 = parts[2];

    const p1Month = MONTH_NAME_MAP[p1.toLowerCase()];
    const p2Month = MONTH_NAME_MAP[p2.toLowerCase()];

    if (p2Month !== undefined) {
      const d = parseInt(p1, 10);
      const yr = parseInt(p3, 10);
      const y = yr < 100 ? 2000 + yr : yr;
      if (isValidCalendarDate(y, p2Month, d)) {
        return { year: y, month: p2Month, day: d };
      }
    } else if (p1Month !== undefined) {
      const d = parseInt(p2, 10);
      const yr = parseInt(p3, 10);
      const y = yr < 100 ? 2000 + yr : yr;
      if (isValidCalendarDate(y, p1Month, d)) {
        return { year: y, month: p1Month, day: d };
      }
    } else {
      const num1 = parseInt(p1, 10);
      const num2 = parseInt(p2, 10);
      const num3 = parseInt(p3, 10);

      if (!isNaN(num1) && !isNaN(num2) && !isNaN(num3)) {
        if (num1 > 1000) {
          // YYYY-MM-DD
          if (isValidCalendarDate(num1, num2, num3)) {
            return { year: num1, month: num2, day: num3 };
          }
        } else {
          const yr = num3 < 100 ? 2000 + num3 : num3;
          if (num1 > 12 && num2 <= 12) {
            // Unambiguously Day first
            if (isValidCalendarDate(yr, num2, num1)) {
              return { year: yr, month: num2, day: num1 };
            }
          } else if (num2 > 12 && num1 <= 12) {
            // Unambiguously Month first
            if (isValidCalendarDate(yr, num1, num2)) {
              return { year: yr, month: num1, day: num2 };
            }
          } else if (num1 <= 12 && num2 <= 12) {
            // Ambiguous: check columnDateFormat or default to Day first
            if (columnDateFormat?.order === 'MM-DD-YYYY') {
              if (isValidCalendarDate(yr, num1, num2)) {
                return { year: yr, month: num1, day: num2, isAmbiguous: true };
              }
            } else {
              if (isValidCalendarDate(yr, num2, num1)) {
                return { year: yr, month: num2, day: num1, isAmbiguous: true };
              }
            }
          }
        }
      }
    }
  }

  // 3. Fallback: Date.parse
  const parsed = Date.parse(val);
  if (!isNaN(parsed)) {
    const d = new Date(parsed);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const dt = d.getDate();
    if (isValidCalendarDate(y, m, dt)) {
      return { year: y, month: m, day: dt };
    }
  }

  return null;
}

/**
 * Formats a calendar date component object to a target pattern and delimiter.
 * E.g. { year: 2026, month: 8, day: 3 }, 'DD-MM-YYYY', '-' -> "03-08-2026"
 */
export function formatDateToPattern(comp, formatPattern = 'DD-MM-YYYY', delimiter = '-') {
  if (!comp || !isValidCalendarDate(comp.year, comp.month, comp.day)) return null;
  const dStr = pad2(comp.day);
  const mStr = pad2(comp.month);
  const yStr = String(comp.year);

  const upperPattern = String(formatPattern).toUpperCase();
  if (upperPattern.startsWith('YYYY')) {
    return [yStr, mStr, dStr].join(delimiter);
  } else if (upperPattern.startsWith('MM')) {
    return [mStr, dStr, yStr].join(delimiter);
  }
  return [dStr, mStr, yStr].join(delimiter);
}

/**
 * Inspects all non-empty values in a date column to detect the format of passed/valid dates.
 * Discovers whether passed dates are DD-MM-YYYY, MM-DD-YYYY, or YYYY-MM-DD,
 * and identifies the dominant delimiter (-, /, .).
 */
export function detectPassedDateFormat(vals = []) {
  let dayFirstSignals = 0;
  let monthFirstSignals = 0;
  let yearFirstSignals = 0;
  let hyphenCount = 0;
  let slashCount = 0;
  let dotCount = 0;
  const passedSamples = [];

  for (const v of vals) {
    if (v === null || v === undefined) continue;
    const str = String(v).trim();
    if (!str) continue;

    if (str.includes('-')) hyphenCount++;
    if (str.includes('/')) slashCount++;
    if (str.includes('.')) dotCount++;

    const parts = str.split(/[-/.\s,]+/).filter(Boolean);
    if (parts.length === 3) {
      const p1 = parts[0], p2 = parts[1], p3 = parts[2];
      const m2 = MONTH_NAME_MAP[p2.toLowerCase()];
      const m1 = MONTH_NAME_MAP[p1.toLowerCase()];

      if (m2 !== undefined) {
        dayFirstSignals += 5;
        passedSamples.push(str);
      } else if (m1 !== undefined) {
        monthFirstSignals += 5;
        passedSamples.push(str);
      } else {
        const n1 = parseInt(p1, 10);
        const n2 = parseInt(p2, 10);
        const n3 = parseInt(p3, 10);

        if (!isNaN(n1) && !isNaN(n2) && !isNaN(n3)) {
          if (n1 > 1000) {
            yearFirstSignals += 10;
            passedSamples.push(str);
          } else if (n3 > 1000 || (p3.length === 2 && n3 >= 0)) {
            if (n1 > 12 && n2 <= 12) {
              dayFirstSignals += 10; // e.g. 25-11-2026 proves DD-MM-YYYY
              passedSamples.push(str);
            } else if (n2 > 12 && n1 <= 12) {
              monthFirstSignals += 10; // e.g. 11-25-2026 proves MM-DD-YYYY
              passedSamples.push(str);
            } else if (n1 <= 12 && n2 <= 12) {
              // Ambiguous single row
              passedSamples.push(str);
            }
          }
        }
      }
    }
  }

  const delimiter = hyphenCount >= slashCount && hyphenCount >= dotCount ? '-' : (slashCount >= dotCount ? '/' : '.');
  let order = 'DD-MM-YYYY';
  if (yearFirstSignals > dayFirstSignals && yearFirstSignals > monthFirstSignals) {
    order = 'YYYY-MM-DD';
  } else if (monthFirstSignals > dayFirstSignals) {
    order = 'MM-DD-YYYY';
  } else {
    order = 'DD-MM-YYYY';
  }

  const formatPattern = order.replace(/-/g, delimiter);
  return {
    order,
    delimiter,
    formatPattern,
    hasStrongSignal: dayFirstSignals >= 10 || monthFirstSignals >= 10 || yearFirstSignals >= 10,
    dominantDelimiter: delimiter,
    samplePassed: passedSamples[0] || '25-11-2026',
    dayFirstSignals,
    monthFirstSignals,
    yearFirstSignals,
  };
}

/**
 * Analyzes the date profile of a dataset column:
 * Inferred dominant format, delimiter, ambiguous dates, Excel serial counts, and textual months.
 */
export function analyzeDateColumnProfile(values = [], columnHeader = '') {
  const passedDetection = detectPassedDateFormat(values);
  let totalNonEmpty = 0;
  let normalizedCount = 0;
  let ambiguousCount = 0;
  let invalidCount = 0;
  let excelSerialCount = 0;
  let textMonthCount = 0;

  values.forEach(v => {
    if (v === undefined || v === null || String(v).trim() === '') return;
    totalNonEmpty++;
    const str = String(v).trim();
    if (/^\d{5}$/.test(str)) excelSerialCount++;
    if (/[a-zA-Z]/.test(str)) textMonthCount++;

    const parsed = parseDateComponents(str, passedDetection);
    if (!parsed) {
      invalidCount++;
    } else if (parsed.isAmbiguous) {
      ambiguousCount++;
    } else {
      normalizedCount++;
    }
  });

  const totalValid = normalizedCount + ambiguousCount;
  const confidence = totalNonEmpty > 0 ? Math.round((totalValid / totalNonEmpty) * 100) : 100;

  return {
    columnHeader,
    totalNonEmpty,
    dominantFormat: passedDetection.formatPattern,
    dominantDelimiter: passedDetection.dominantDelimiter,
    hasStrongSignal: passedDetection.hasStrongSignal,
    confidence,
    normalizedCount,
    ambiguousCount,
    invalidCount,
    excelSerialCount,
    textMonthCount,
    sampleValidDate: passedDetection.samplePassed,
  };
}

/**
 * Harmonizes any date value (including month names, serial dates, mixed delimiters)
 * into the detected passed format of the column.
 */
export function harmonizeDateValue(rawVal, columnDateFormat = null) {
  if (rawVal === null || rawVal === undefined) return rawVal;
  const str = String(rawVal).trim();
  if (!str) return rawVal;

  const comp = parseDateComponents(str, columnDateFormat);
  if (!comp) return rawVal;

  const targetPattern = columnDateFormat?.formatPattern || 'DD-MM-YYYY';
  const delimiter = columnDateFormat?.delimiter || '-';
  const formatted = formatDateToPattern(comp, targetPattern, delimiter);
  return formatted || rawVal;
}

/**
 * Parses and converts a date string into standard YYYY-MM-DD.
 * Supports:
 * - Dates with month names/abbreviations: "03-Aug-2026", "17-Feb-2026", "07-Sep-2025", "Aug 3 2026"
 * - Dates as numbers: Excel serial numbers (e.g. 45872 -> 2025-08-03), 8-digit compact dates (20260803), or Unix timestamps
 * - All standard writing orders: DD-MM-YYYY, YYYY-MM-DD, MM/DD/YYYY, etc.
 * Detects ambiguous dates when inputFormat is unspecified.
 * Rejects invalid dates instead of silently rolling them over.
 */
export function transformDate(rawVal, options = {}) {
  if (rawVal === null || rawVal === undefined) return { value: rawVal, error: null, warning: null };
  const val = String(rawVal).trim();
  if (val === '') return { value: '', error: null, warning: null };

  const inputFormat = options.inputFormat || 'auto'; // 'auto', 'DD-MM-YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', 'YYYY/MM/DD'
  const outputFormat = options.outputFormat || 'YYYY-MM-DD';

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
            value: `${y}-${pad2(m)}-${pad2(d)}`,
            error: null,
            warning: null,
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
            value: `${y}-${pad2(m)}-${pad2(day)}`,
            error: null,
            warning: null,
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
          value: `${y1}-${pad2(m1)}-${pad2(d1)}`,
          error: null,
          warning: null,
        };
      }
      const d2 = parseInt(val.slice(0, 2), 10);
      const m2 = parseInt(val.slice(2, 4), 10);
      const y2 = parseInt(val.slice(4, 8), 10);
      if (y2 >= 1900 && y2 <= 2100 && isValidCalendarDate(y2, m2, d2)) {
        return {
          value: `${y2}-${pad2(m2)}-${pad2(d2)}`,
          error: null,
          warning: null,
        };
      }
    }
  }

  // 2. Check delimited date parts: -, /, ., or whitespace
  const parts = val.split(/[-/.\s,]+/).filter(Boolean).map(p => p.trim());

  let year, month, day;
  let isAmbiguous = false;

  if (parts.length === 3) {
    const p1 = parts[0];
    const p2 = parts[1];
    const p3 = parts[2];

    const p1Month = MONTH_NAME_MAP[p1.toLowerCase()];
    const p2Month = MONTH_NAME_MAP[p2.toLowerCase()];

    if (p2Month !== undefined) {
      // Named month in the middle (e.g. "03-Aug-2026", "17-Feb-2026", "07-Sep-2025")
      day = parseInt(p1, 10);
      month = p2Month;
      const parsedYear = parseInt(p3, 10);
      year = parsedYear < 100 ? 2000 + parsedYear : parsedYear;
      isAmbiguous = false;
    } else if (p1Month !== undefined) {
      // Named month at the beginning (e.g. "Aug-03-2026", "August 3, 2026")
      month = p1Month;
      day = parseInt(p2, 10);
      const parsedYear = parseInt(p3, 10);
      year = parsedYear < 100 ? 2000 + parsedYear : parsedYear;
      isAmbiguous = false;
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
            return { value: `${y}-${pad2(m)}-${pad2(dt)}`, error: null, warning: null };
          }
        }
        return { value: val, error: `Invalid date components in "${val}"`, warning: null };
      }

      // Explicit Format Handling
      if (inputFormat === 'DD-MM-YYYY' || inputFormat === 'DD/MM/YYYY') {
        day = num1;
        month = num2;
        year = num3 < 100 ? 2000 + num3 : num3;
      } else if (inputFormat === 'MM/DD/YYYY' || inputFormat === 'MM-DD-YYYY') {
        month = num1;
        day = num2;
        year = num3 < 100 ? 2000 + num3 : num3;
      } else if (inputFormat === 'YYYY-MM-DD' || inputFormat === 'YYYY/MM/DD') {
        year = num1;
        month = num2;
        day = num3;
      } else {
        // 'auto' Detection Mode
        if (num1 > 1000) {
          // YYYY-MM-DD or YYYY/MM/DD
          year = num1;
          month = num2;
          day = num3;
        } else if (num3 > 1000 || (p3.length === 2 && num3 >= 0)) {
          // DD-MM-YYYY vs MM-DD-YYYY
          year = num3 < 100 ? 2000 + num3 : num3;
          if (num1 > 12 && num2 <= 12) {
            // Definitely DD-MM-YYYY (e.g., 25-11-2026)
            day = num1;
            month = num2;
          } else if (num2 > 12 && num1 <= 12) {
            // Definitely MM-DD-YYYY (e.g., 11-25-2026)
            month = num1;
            day = num2;
          } else if (num1 <= 12 && num2 <= 12) {
            // Check if column-level passed format resolves the ambiguity without warnings
            if (options.columnDateFormat?.hasStrongSignal) {
              if (options.columnDateFormat.order === 'MM-DD-YYYY') {
                month = num1;
                day = num2;
              } else {
                day = num1;
                month = num2;
              }
              isAmbiguous = false;
            } else {
              // AMBIGUOUS: e.g. 05/06/2026 could be May 6 or June 5
              isAmbiguous = true;
              // Default to International Standard DD-MM-YYYY but generate a warning
              day = num1;
              month = num2;
            }
          } else {
            return { value: val, error: `Invalid day/month combination in "${val}"`, warning: null };
          }
        } else {
          return { value: val, error: `Unrecognized year component in date "${val}"`, warning: null };
        }
      }
    }
  } else {
    // Attempt standard Date.parse if non-standard or textual string
    const parsedTimestamp = Date.parse(val);
    if (!isNaN(parsedTimestamp)) {
      const d = new Date(parsedTimestamp);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const dt = d.getDate();
      if (isValidCalendarDate(y, m, dt)) {
        return { value: `${y}-${pad2(m)}-${pad2(dt)}`, error: null, warning: null };
      }
    }
    return {
      value: val,
      error: `Invalid date format "${val}". Expected valid calendar date in any standard order.`,
      warning: null,
    };
  }

  // Calendar Validity Verification
  if (!isValidCalendarDate(year, month, day)) {
    return {
      value: val,
      error: `Invalid calendar date "${val}". Month ${month} does not have day ${day} in year ${year}.`,
      warning: null,
    };
  }

  const formattedResult = `${year}-${pad2(month)}-${pad2(day)}`;

  const warningMsg = isAmbiguous
    ? `Ambiguous date "${val}": day (${day}) and month (${month}) are both <= 12. Interpreted as DD-MM-YYYY. Configure explicit format if needed.`
    : null;

  return {
    value: formattedResult,
    error: null,
    warning: warningMsg,
  };
}

/**
 * Strips currency symbols and thousands separators from a numeric string.
 */
export function cleanNumericString(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/[\$,€£¥₹\s]/g, '') // remove currency symbols and whitespace
    .replace(/,/g, '');          // remove thousands comma
}

/**
 * Transforms a value into an integer. Rejects invalid strings without silent rounding.
 */
export function transformInteger(rawVal) {
  if (rawVal === null || rawVal === undefined) return { value: rawVal, error: null };
  const val = String(rawVal).trim();
  if (val === '') return { value: null, error: null };

  const cleaned = cleanNumericString(val);
  // Match integer pattern (optional sign, followed by digits)
  if (!/^-?\d+$/.test(cleaned)) {
    // If it has decimals, fail if strict integer required
    if (/^-?\d+\.\d+$/.test(cleaned)) {
      return {
        value: val,
        error: `Value "${val}" contains decimal fraction; expected an integer without fractional parts.`,
      };
    }
    return {
      value: val,
      error: `Cannot convert "${val}" to an integer. Contains non-numeric characters.`,
    };
  }

  const parsed = parseInt(cleaned, 10);
  if (isNaN(parsed)) {
    return { value: val, error: `Invalid integer value "${val}"` };
  }

  return { value: parsed, error: null };
}

/**
 * Transforms a value into a decimal with optional precision control.
 */
export function transformDecimal(rawVal, options = {}) {
  if (rawVal === null || rawVal === undefined) return { value: rawVal, error: null };
  const val = String(rawVal).trim();
  if (val === '') return { value: null, error: null };

  const cleaned = cleanNumericString(val);
  if (isNaN(Number(cleaned)) || cleaned === '') {
    return {
      value: val,
      error: `Cannot convert "${val}" to a decimal number. Contains non-numeric characters.`,
    };
  }

  const num = parseFloat(cleaned);
  if (isNaN(num)) {
    return { value: val, error: `Invalid decimal value "${val}"` };
  }

  if (options.precision !== undefined && options.precision !== null && options.precision !== '') {
    const prec = parseInt(options.precision, 10);
    if (!isNaN(prec) && prec >= 0) {
      return { value: parseFloat(num.toFixed(prec)), error: null };
    }
  }

  return { value: num, error: null };
}

/**
 * Normalizes boolean values (YES, NO, 1, 0, TRUE, FALSE, Y, N).
 */
export function transformBoolean(rawVal) {
  if (rawVal === null || rawVal === undefined) return { value: rawVal, error: null };
  if (typeof rawVal === 'boolean') return { value: rawVal, error: null };

  const str = String(rawVal).trim().toLowerCase();
  if (str === '') return { value: null, error: null };

  if (['true', 'yes', 'y', '1', 't'].includes(str)) {
    return { value: true, error: null };
  }
  if (['false', 'no', 'n', '0', 'f'].includes(str)) {
    return { value: false, error: null };
  }

  return {
    value: rawVal,
    error: `Invalid boolean value "${rawVal}". Expected YES/NO, TRUE/FALSE, 1/0, or Y/N.`,
  };
}

/**
 * Normalizes phone numbers to standard format (E.164 compliant digits with leading +).
 * Supports configurable default country codes without assuming every customer is in India or US.
 */
export function transformPhone(rawVal, options = {}) {
  if (rawVal === null || rawVal === undefined) return { value: rawVal, error: null };
  const val = String(rawVal).trim();
  if (val === '') return { value: '', error: null };

  const defaultCountryCode = options.defaultCountryCode ? String(options.defaultCountryCode).trim() : '';

  // Extract all digits and check if leading + was present
  const hasLeadingPlus = val.startsWith('+');
  const digitsOnly = val.replace(/\D/g, '');

  if (!digitsOnly) {
    return {
      value: val,
      error: `Phone number "${val}" contains no numeric digits.`,
    };
  }

  let finalDigits = digitsOnly;
  let countryPrefix = '';

  if (hasLeadingPlus) {
    // Preserve existing international prefix
    countryPrefix = '+';
  } else if (defaultCountryCode) {
    // Clean default country code
    const cleanPrefix = defaultCountryCode.replace(/\D/g, '');
    // If the digits don't already start with the country code
    if (!digitsOnly.startsWith(cleanPrefix)) {
      countryPrefix = `+${cleanPrefix}`;
    } else {
      countryPrefix = '+';
    }
  } else {
    // No country code configured and none provided
    countryPrefix = '';
  }

  const fullNormalized = `${countryPrefix}${finalDigits}`;

  // Length check: E.164 recommends 7 to 15 digits total
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return {
      value: fullNormalized,
      error: `Invalid phone length (${digitsOnly.length} digits) in "${val}". Must contain between 7 and 15 digits.`,
    };
  }

  return {
    value: fullNormalized,
    error: null,
  };
}

/**
 * Transforms a single field value through an ordered pipeline of configured rules.
 */
export function applyFieldTransformations(rawValue, rules = [], context = {}) {
  let currentValue = rawValue;
  const appliedRules = [];
  const errors = [];
  const warnings = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;

    const beforeVal = currentValue;

    switch (rule.type) {
      // 1. String: Trim
      case TRANSFORMATION_TYPES.TRIM:
        if (typeof currentValue === 'string') {
          currentValue = currentValue.trim();
        }
        break;

      // 2. String: Uppercase
      case TRANSFORMATION_TYPES.UPPERCASE:
        if (typeof currentValue === 'string') {
          currentValue = currentValue.toUpperCase();
        }
        break;

      // 3. String: Lowercase
      case TRANSFORMATION_TYPES.LOWERCASE:
        if (typeof currentValue === 'string') {
          currentValue = currentValue.toLowerCase();
        }
        break;

      // 4. String: Title Case
      case TRANSFORMATION_TYPES.TITLECASE:
        if (typeof currentValue === 'string') {
          currentValue = toTitleCase(currentValue);
        }
        break;

      // 5. String: Text Replace
      case TRANSFORMATION_TYPES.REPLACE:
        if (typeof currentValue === 'string' && rule.find !== undefined && rule.find !== '') {
          const findText = rule.find;
          const replaceText = rule.replaceWith !== undefined ? rule.replaceWith : '';
          currentValue = currentValue.replaceAll(findText, replaceText);
        }
        break;

      // 6. String: Empty to Null
      case TRANSFORMATION_TYPES.EMPTY_TO_NULL:
        if (currentValue === '' || (typeof currentValue === 'string' && currentValue.trim() === '')) {
          currentValue = null;
        }
        break;

      // 7. Date Format Conversion
      case TRANSFORMATION_TYPES.DATE_FORMAT: {
        const res = transformDate(currentValue, {
          inputFormat: rule.inputFormat || 'auto',
          outputFormat: rule.outputFormat || 'YYYY-MM-DD',
          columnDateFormat: context.columnDateFormat || null,
        });
        currentValue = res.value;
        if (res.error) errors.push(res.error);
        if (res.warning) warnings.push(res.warning);
        break;
      }

      // 8. Numeric: To Integer
      case TRANSFORMATION_TYPES.TO_INTEGER: {
        const res = transformInteger(currentValue);
        currentValue = res.value;
        if (res.error) errors.push(res.error);
        break;
      }

      // 9. Numeric: To Decimal
      case TRANSFORMATION_TYPES.TO_DECIMAL: {
        const res = transformDecimal(currentValue, {
          precision: rule.precision,
        });
        currentValue = res.value;
        if (res.error) errors.push(res.error);
        break;
      }

      // 10. Numeric: Remove Currency & Symbols
      case TRANSFORMATION_TYPES.REMOVE_CURRENCY: {
        if (typeof currentValue === 'string') {
          currentValue = cleanNumericString(currentValue);
        }
        break;
      }

      // 11. Boolean: To Boolean
      case TRANSFORMATION_TYPES.TO_BOOLEAN: {
        const res = transformBoolean(currentValue);
        currentValue = res.value;
        if (res.error) errors.push(res.error);
        break;
      }

      // 12. Phone: Normalize Phone
      case TRANSFORMATION_TYPES.PHONE_NORMALIZE: {
        const res = transformPhone(currentValue, {
          defaultCountryCode: rule.defaultCountryCode || context.defaultCountryCode || '',
        });
        currentValue = res.value;
        if (res.error) errors.push(res.error);
        break;
      }

      default:
        break;
    }

    if (currentValue !== beforeVal) {
      appliedRules.push(rule.type);
    }
  }

  return {
    value: currentValue,
    isChanged: currentValue !== rawValue,
    appliedRules,
    errors,
    warnings,
  };
}

/**
 * Executes full transformation pipeline across all dataset rows.
 * Generates transformed rows, before/after preview diffs, and structured error/warning records.
 * Leaves the original raw CSV rows completely intact.
 * 
 * @param {Array<Object>} rows - Original source rows
 * @param {Array<Object>} mappings - Confirmed schema field mappings
 * @param {Object} fieldRules - Map of destinationField -> Array<Rule>
 * @param {Object} options - Configuration options (e.g. defaultCountryCode)
 */
export function executeTransformationPipeline({
  rows = [],
  mappings = [],
  fieldRules = {},
  options = {},
}) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      transformedRows: [],
      previewDiff: [],
      errors: [],
      warnings: [],
      stats: { totalRows: 0, changedCount: 0, errorCount: 0, warningCount: 0 },
    };
  }

  // Active mappings that have both sourceColumn and destinationField
  const activeMappings = mappings.filter(m => m.sourceColumn && m.destinationField);

  // Pre-calculate column date formats across all rows for mapped date fields
  const columnDateContext = {};
  activeMappings.forEach((mapItem) => {
    const src = mapItem.sourceColumn;
    const dest = mapItem.destinationField;
    const rules = fieldRules[dest] || [];
    const hasDateRule = rules.some(r => r.type === TRANSFORMATION_TYPES.DATE_FORMAT);
    const isDateField = hasDateRule ||
      /(date|birthday|dob|joined|created)/i.test(src) ||
      /(date|birthday|dob|joined|created)/i.test(dest);

    if (isDateField) {
      const colValues = rows.map(r => r[src]).filter(v => v !== undefined && v !== null && v !== '');
      const detected = detectPassedDateFormat(colValues);
      columnDateContext[dest] = detected;
      columnDateContext[src] = detected;
    }
  });

  const transformedRows = [];
  const previewDiff = [];
  const allErrors = [];
  const allWarnings = [];

  let changedFieldsCount = 0;
  let changedRowsCount = 0;

  rows.forEach((row, rowIdx) => {
    const rowNumber = row._rowId !== undefined ? row._rowId : rowIdx + 1;
    const transformedRow = { ...row, _transformed: {} };
    let rowHasChanges = false;

    activeMappings.forEach((mapItem) => {
      const sourceCol = mapItem.sourceColumn;
      const destField = mapItem.destinationField;
      const rawVal = row[sourceCol];

      // Check if user manually edited / corrected this field
      const userEditedVal = row._userEdited?.[destField] ?? row._userEdited?.[sourceCol];

      let result;
      if (userEditedVal !== undefined) {
        // User explicitly corrected this cell - respect manual correction and clear blocking errors
        result = {
          value: userEditedVal,
          isChanged: userEditedVal !== rawVal,
          appliedRules: ['Manual Correction'],
          errors: [],
          warnings: [],
        };
      } else {
        // Get configured rules for this destination field
        const rules = fieldRules[destField] || [];

        // Execute transformations with detected column date format
        result = applyFieldTransformations(rawVal, rules, {
          defaultCountryCode: options.defaultCountryCode || '',
          columnDateFormat: columnDateContext[destField] || columnDateContext[sourceCol] || null,
        });
      }

      // Store transformed value in the row under destination field name and internal tracking
      transformedRow[destField] = result.value;
      transformedRow._transformed[destField] = result.value;

      if (result.isChanged) {
        rowHasChanges = true;
        changedFieldsCount++;
      }

      // Record any errors
      result.errors.forEach((errMsg) => {
        allErrors.push({
          rowNumber,
          sourceField: sourceCol,
          destinationField: destField,
          originalValue: rawVal,
          transformedValue: result.value,
          message: errMsg,
          severity: 'error',
        });
      });

      // Record any warnings (e.g. ambiguous dates)
      result.warnings.forEach((warnMsg) => {
        allWarnings.push({
          rowNumber,
          sourceField: sourceCol,
          destinationField: destField,
          originalValue: rawVal,
          transformedValue: result.value,
          message: warnMsg,
          severity: 'warning',
        });
      });

      // Before-and-After Preview Record
      previewDiff.push({
        rowNumber,
        sourceField: sourceCol,
        destinationField: destField,
        originalValue: rawVal !== undefined ? rawVal : '',
        transformedValue: result.value !== undefined ? result.value : '',
        isChanged: result.isChanged,
        hasError: result.errors.length > 0,
        hasWarning: result.warnings.length > 0,
        error: result.errors[0] || null,
        warning: result.warnings[0] || null,
        appliedRules: result.appliedRules,
      });
    });

    if (rowHasChanges) {
      changedRowsCount++;
    }

    transformedRows.push(transformedRow);
  });

  return {
    transformedRows,
    previewDiff,
    errors: allErrors,
    warnings: allWarnings,
    columnDateFormats: columnDateContext,
    stats: {
      totalRows: rows.length,
      changedRowsCount,
      changedFieldsCount,
      errorCount: allErrors.length,
      warningCount: allWarnings.length,
    },
  };
}

/**
 * Generates sensible default transformation rules based on destination schema field types.
 */
export function generateDefaultTransformationRules(destinationFields = []) {
  const rules = {};

  destinationFields.forEach((field) => {
    const fieldRules = [];

    // All strings get a safe trim by default
    if (field.dataType === 'String') {
      fieldRules.push({
        id: `rule-${field.name}-trim`,
        type: TRANSFORMATION_TYPES.TRIM,
        label: 'Trim Leading/Trailing Spaces',
        enabled: true,
      });
    }

    // Dates get ISO format conversion
    if (field.dataType === 'Date') {
      fieldRules.push({
        id: `rule-${field.name}-date`,
        type: TRANSFORMATION_TYPES.DATE_FORMAT,
        label: 'Convert Date to YYYY-MM-DD',
        inputFormat: 'auto',
        outputFormat: 'YYYY-MM-DD',
        enabled: true,
      });
    }

    // Integers get integer conversion and currency cleanup
    if (field.dataType === 'Integer') {
      fieldRules.push({
        id: `rule-${field.name}-int`,
        type: TRANSFORMATION_TYPES.TO_INTEGER,
        label: 'Convert to Integer (Strip Currency/Separators)',
        enabled: true,
      });
    }

    // Decimals get decimal conversion and currency cleanup
    if (field.dataType === 'Decimal') {
      fieldRules.push({
        id: `rule-${field.name}-dec`,
        type: TRANSFORMATION_TYPES.TO_DECIMAL,
        label: 'Convert to Decimal',
        precision: 2,
        enabled: true,
      });
    }

    // Booleans get normalization
    if (field.dataType === 'Boolean') {
      fieldRules.push({
        id: `rule-${field.name}-bool`,
        type: TRANSFORMATION_TYPES.TO_BOOLEAN,
        label: 'Normalize Boolean (YES/NO, 1/0 to true/false)',
        enabled: true,
      });
    }

    // Phones get normalization
    if (field.dataType === 'Phone') {
      fieldRules.push({
        id: `rule-${field.name}-phone`,
        type: TRANSFORMATION_TYPES.PHONE_NORMALIZE,
        label: 'Normalize Phone Number',
        defaultCountryCode: '',
        enabled: true,
      });
    }

    if (fieldRules.length > 0) {
      rules[field.name] = fieldRules;
    }
  });

  return rules;
}

/**
 * Convenient helper to apply transformations directly with positional arguments.
 */
export function applyTransformations(rows = [], mappings = [], fieldRules = {}, options = {}) {
  return executeTransformationPipeline({ rows, mappings, fieldRules, options });
}

