/**
 * ClientSync Generic CRM Automatic Field Mapping Engine
 * 
 * Provides multi-signal matching:
 * - Exact field-name matching
 * - Case-insensitive matching
 * - Normalized string matching
 * - Reusable CRM alias dictionary
 * - Source/destination data type compatibility
 * - Sample-value pattern scoring
 * 
 * Generates confidence scores (High, Medium, Low, Unmapped) and safely
 * handles ambiguous suggestions and duplicate destination conflicts.
 */

import { DATA_TYPES } from './schemaDetection.js';

// Confidence Level Thresholds & Identifiers
export const CONFIDENCE_LEVELS = {
  HIGH: 'High confidence',
  MEDIUM: 'Medium confidence',
  LOW: 'Low confidence',
  UNMAPPED: 'Unmapped',
};

// Reusable CRM Field Alias Dictionary
export const CRM_FIELD_ALIASES = {
  first_name: [
    'first_name', 'firstname', 'fname', 'given_name', 'first', 'forename', 'givenname',
  ],
  last_name: [
    'last_name', 'lastname', 'lname', 'surname', 'family_name', 'familyname',
  ],
  full_name: [
    'full_name', 'fullname', 'name', 'cust_name', 'customer_name', 'client_name',
    'contact_name', 'lead_name', 'contact', 'customer',
  ],
  email: [
    'email', 'email_address', 'cust_email', 'mail', 'e_mail', 'work_email',
    'personal_email', 'contact_email', 'emailaddress1', 'email_addr', 'primary_email',
  ],
  phone: [
    'phone', 'mobile_no', 'phone_number', 'mobile', 'telephone', 'tel', 'cell',
    'cellphone', 'contact_no', 'telephone1', 'telephone2', 'phone1', 'phone2', 'work_phone', 'mobilephone', 'primary_phone',
  ],
  company: [
    'company', 'company_name', 'organization', 'org', 'account', 'account_name',
    'business_name', 'employer', 'parentcustomerid', 'companyname',
  ],
  title: [
    'title', 'job_title', 'jobtitle', 'designation', 'role', 'position', 'occupation',
  ],
  department: [
    'department', 'dept', 'division', 'unit', 'team',
  ],
  street: [
    'street', 'address', 'address_1', 'address1', 'addr', 'mailingstreet',
    'street_address', 'address1_line1', 'billingstreet',
  ],
  city: [
    'city', 'town', 'municipality', 'mailingcity', 'address1_city', 'billingcity',
  ],
  state: [
    'state', 'province', 'region', 'mailingstate', 'address1_stateorprovince', 'billingstate',
  ],
  postal_code: [
    'postal_code', 'zip', 'zip_code', 'postcode', 'pincode', 'mailingpostalcode',
    'address1_postalcode', 'billingpostalcode',
  ],
  country: [
    'country', 'nation', 'mailingcountry', 'address1_country', 'billingcountry',
  ],
  created_at: [
    'created_at', 'createdate', 'created_date', 'creation_date', 'joining_date',
    'signup_date', 'registered_at', 'registration_date', 'created_time', 'createddate',
  ],
  lead_source: [
    'lead_source', 'source', 'leadsource', 'origin', 'acquisition_channel', 'channel',
    'utm_source', 'referral',
  ],
  status: [
    'status', 'lead_status', 'stage', 'lifecyclestage', 'lifecycle_stage',
    'hs_lead_status', 'statecode', 'leadstatus',
  ],
  revenue: [
    'revenue', 'annual_revenue', 'annualrevenue', 'turnover', 'deal_value', 'amount',
  ],
  notes: [
    'notes', 'description', 'comments', 'memo', 'remarks',
  ],
  website: [
    'website', 'url', 'web', 'company_website', 'domain',
  ],
};

/**
 * Normalizes field name by stripping special characters, underscores, hyphens, and casing.
 * e.g. "cust_name" -> "custname", "First-Name" -> "firstname"
 */
export function normalizeFieldName(name) {
  if (!name) return '';
  let str = String(name).toLowerCase().trim();
  // Strip custom field/relationship suffix from CRM API names (e.g. Customer_Name__c -> Customer_Name)
  if (str.endsWith('__c') || str.endsWith('__r')) {
    str = str.slice(0, -3);
  }
  return str.replace(/[^a-z0-9]/g, '');
}

/**
 * Checks type compatibility between a source column and a destination field.
 * Returns { isCompatible: boolean, penalty: number, reason: string }
 */
export function checkTypeCompatibility(sourceType, destType) {
  if (!sourceType || !destType) {
    return { isCompatible: true, penalty: 0, reason: '' };
  }

  const s = sourceType.toLowerCase();
  const d = destType.toLowerCase();

  // Exact type match
  if (s === d) {
    return { isCompatible: true, penalty: 0, reason: 'Exact data type match' };
  }

  // Permissive string destination
  if (d === 'string') {
    return { isCompatible: true, penalty: 0.05, reason: 'Safe string conversion' };
  }

  // Email destination
  if (d === 'email') {
    if (s === 'email') return { isCompatible: true, penalty: 0, reason: 'Email match' };
    if (s === 'string') return { isCompatible: true, penalty: 0.15, reason: 'String to Email requires format validation' };
    return { isCompatible: false, penalty: 0.6, reason: `Incompatible: ${sourceType} cannot be safely mapped to Email` };
  }

  // Phone destination
  if (d === 'phone') {
    if (s === 'phone') return { isCompatible: true, penalty: 0, reason: 'Phone match' };
    if (s === 'string' || s === 'integer') return { isCompatible: true, penalty: 0.15, reason: 'Number/String to Phone format conversion' };
    return { isCompatible: false, penalty: 0.6, reason: `Incompatible: ${sourceType} cannot be mapped to Phone` };
  }

  // Numeric destinations
  if (d === 'integer' || d === 'decimal') {
    if (s === 'integer' || s === 'decimal') return { isCompatible: true, penalty: 0, reason: 'Numeric match' };
    if (s === 'string') return { isCompatible: true, penalty: 0.2, reason: 'String to Numeric parsing' };
    return { isCompatible: false, penalty: 0.7, reason: `Incompatible: Cannot convert ${sourceType} to Numeric` };
  }

  // Date destination
  if (d === 'date') {
    if (s === 'date') return { isCompatible: true, penalty: 0, reason: 'Date match' };
    if (s === 'string') return { isCompatible: true, penalty: 0.2, reason: 'String date parsing required' };
    return { isCompatible: false, penalty: 0.7, reason: `Incompatible: Cannot convert ${sourceType} to Date` };
  }

  // Boolean destination
  if (d === 'boolean') {
    if (s === 'boolean') return { isCompatible: true, penalty: 0, reason: 'Boolean match' };
    if (s === 'string' || s === 'integer') return { isCompatible: true, penalty: 0.25, reason: 'Truthiness conversion' };
    return { isCompatible: false, penalty: 0.6, reason: `Incompatible: Cannot convert ${sourceType} to Boolean` };
  }

  return { isCompatible: true, penalty: 0.1, reason: 'General conversion' };
}

/**
 * Checks if a source column name and a destination field match via known CRM alias groups.
 */
export function checkAliasMatch(sourceName, destName) {
  const normSource = normalizeFieldName(sourceName);
  const normDest = normalizeFieldName(destName);

  for (const group of Object.values(CRM_FIELD_ALIASES)) {
    const normalizedGroup = group.map(normalizeFieldName);
    const sourceInGroup = normalizedGroup.includes(normSource);
    const destInGroup = normalizedGroup.includes(normDest);

    if (sourceInGroup && destInGroup) {
      return true;
    }
  }

  return false;
}

/**
 * Computes match score between a source column and a destination field.
 * Returns { score: number, confidence: string, matchReason: string, isCompatible: boolean }
 */
export function calculateFieldMatchScore(sourceCol, destField) {
  const sName = sourceCol.name;
  const dName = destField.name;
  const dLabel = destField.label || destField.name;

  let baseScore = 0;
  let matchReason = '';

  const normSource = normalizeFieldName(sName);
  const normDest = normalizeFieldName(dName);
  const normLabel = normalizeFieldName(dLabel);

  // 1. Exact match (case-sensitive)
  if (sName === dName || sName === dLabel) {
    baseScore = 1.0;
    matchReason = 'Exact field name match';
  }
  // 2. Case-insensitive match
  else if (sName.toLowerCase() === dName.toLowerCase() || sName.toLowerCase() === dLabel.toLowerCase()) {
    baseScore = 0.96;
    matchReason = 'Case-insensitive name match';
  }
  // 3. Normalized string match
  else if (normSource === normDest || normSource === normLabel) {
    baseScore = 0.92;
    matchReason = 'Normalized name match';
  }
  // 4. CRM Alias Dictionary match
  else if (checkAliasMatch(sName, dName) || checkAliasMatch(sName, dLabel)) {
    baseScore = 0.88;
    matchReason = 'Recognized CRM field alias';
  }
  // 5. Substring / Prefix match
  else if (normSource.includes(normDest) || normDest.includes(normSource)) {
    if (normSource.length >= 4 && normDest.length >= 4) {
      baseScore = 0.65;
      matchReason = 'Partial name match';
    }
  }

  // 6. Value pattern signals (e.g. sample values match destination data type)
  if (destField.dataType === DATA_TYPES.EMAIL && sourceCol.detectedType === DATA_TYPES.EMAIL) {
    baseScore = Math.max(baseScore, 0.82);
    matchReason = matchReason || 'Email pattern and type match';
  } else if (destField.dataType === DATA_TYPES.PHONE && sourceCol.detectedType === DATA_TYPES.PHONE) {
    baseScore = Math.max(baseScore, 0.80);
    matchReason = matchReason || 'Phone pattern and type match';
  }

  // 7. Check Data Type Compatibility
  const compatibility = checkTypeCompatibility(sourceCol.detectedType, destField.dataType);
  let finalScore = Math.max(0, baseScore - compatibility.penalty);

  if (!compatibility.isCompatible) {
    finalScore = Math.min(finalScore, 0.40); // Cap incompatible mappings at Low confidence
  }

  // Map to Confidence Level
  let confidence = CONFIDENCE_LEVELS.UNMAPPED;
  if (finalScore >= 0.85) {
    confidence = CONFIDENCE_LEVELS.HIGH;
  } else if (finalScore >= 0.50) {
    confidence = CONFIDENCE_LEVELS.MEDIUM;
  } else if (finalScore >= 0.20) {
    confidence = CONFIDENCE_LEVELS.LOW;
  }

  return {
    score: Math.round(finalScore * 100) / 100,
    confidence,
    matchReason: matchReason || 'No direct match signal',
    isCompatible: compatibility.isCompatible,
    compatibilityNote: compatibility.reason,
  };
}

/**
 * Automatically maps source columns to destination schema fields.
 * Ambiguous matches are flagged and not automatically approved.
 * 
 * @param {Array<Object>} sourceColumns - detected columns from CSV
 * @param {Array<Object>} destinationFields - fields in destination schema
 * @returns {Array<Object>} List of field mappings
 */
export function generateMappingSuggestions(sourceColumns = [], destinationFields = []) {
  if (!Array.isArray(sourceColumns) || !Array.isArray(destinationFields)) {
    return [];
  }

  const mappedDestFieldIds = new Set();

  return sourceColumns.map((sourceCol) => {
    // Score all destination fields for this source column
    const candidates = destinationFields.map((destField) => {
      const match = calculateFieldMatchScore(sourceCol, destField);
      return {
        destField,
        ...match,
      };
    });

    // Sort by score descending
    candidates.sort((a, b) => b.score - a.score);

    const bestCandidate = candidates[0];

    // Check if there is ambiguity: top 2 candidates have very close score (within 0.05) and both >= 0.50
    let isAmbiguous = false;
    if (
      candidates.length > 1 &&
      candidates[0].score >= 0.50 &&
      candidates[1].score >= 0.50 &&
      (candidates[0].score - candidates[1].score) < 0.06
    ) {
      isAmbiguous = true;
    }

    if (bestCandidate && bestCandidate.score >= 0.50) {
      // High or Medium Confidence Suggestion
      return {
        sourceColumn: sourceCol.name,
        sourceType: sourceCol.detectedType,
        sampleValues: sourceCol.sampleValues,
        sampleDisplay: sourceCol.sampleDisplay,
        destinationField: bestCandidate.destField.name,
        destinationFieldLabel: bestCandidate.destField.label || bestCandidate.destField.name,
        destinationType: bestCandidate.destField.dataType,
        apiName: bestCandidate.destField.apiName || bestCandidate.destField.name,
        isCustom: !!bestCandidate.destField.isCustom,
        picklistValues: bestCandidate.destField.picklistValues || null,
        isRequired: !!bestCandidate.destField.isRequired,
        confidence: isAmbiguous ? CONFIDENCE_LEVELS.MEDIUM : bestCandidate.confidence,
        score: bestCandidate.score,
        matchReason: bestCandidate.matchReason,
        isCompatible: bestCandidate.isCompatible,
        compatibilityNote: bestCandidate.compatibilityNote,
        isAmbiguous,
        // Auto-approve only if High confidence and NOT ambiguous
        status: (bestCandidate.confidence === CONFIDENCE_LEVELS.HIGH && !isAmbiguous) ? 'suggested_high' : 'needs_review',
        isConfirmed: false,
        defaultValue: bestCandidate.destField.defaultValue || '',
      };
    }

    // Low confidence or unmapped
    return {
      sourceColumn: sourceCol.name,
      sourceType: sourceCol.detectedType,
      sampleValues: sourceCol.sampleValues,
      sampleDisplay: sourceCol.sampleDisplay,
      destinationField: (bestCandidate && bestCandidate.score >= 0.20) ? bestCandidate.destField.name : null,
      destinationFieldLabel: (bestCandidate && bestCandidate.score >= 0.20) ? (bestCandidate.destField.label || bestCandidate.destField.name) : null,
      destinationType: (bestCandidate && bestCandidate.score >= 0.20) ? bestCandidate.destField.dataType : null,
      isRequired: false,
      confidence: (bestCandidate && bestCandidate.score >= 0.20) ? CONFIDENCE_LEVELS.LOW : CONFIDENCE_LEVELS.UNMAPPED,
      score: bestCandidate ? bestCandidate.score : 0,
      matchReason: bestCandidate ? bestCandidate.matchReason : 'No signal found',
      isCompatible: bestCandidate ? bestCandidate.isCompatible : true,
      compatibilityNote: bestCandidate ? bestCandidate.compatibilityNote : '',
      isAmbiguous: false,
      status: 'unmapped',
      isConfirmed: false,
      defaultValue: '',
    };
  });
}

/**
 * Validates the full mapping configuration against rules:
 * 1. Checks duplicate destination fields (collisions).
 * 2. Checks required destination fields that have no mapping or default value.
 * 3. Checks incompatible data types.
 * 4. Checks extra unmapped source columns.
 * 
 * @param {Array<Object>} mappings - Current mapping state
 * @param {Array<Object>} destinationFields - All fields in destination schema
 * @param {Array<Object>} sourceColumns - All source columns from CSV
 * @returns {Object} Validation report
 */
export function validateMappingConfiguration(mappings = [], destinationFields = [], sourceColumns = []) {
  const errors = [];
  const warnings = [];
  const duplicateCollisions = [];
  const unmappedRequiredFields = [];
  const typeIncompatibilities = [];

  // 1. Detect duplicate destination field collisions
  const destCountMap = new Map();
  mappings.forEach((m) => {
    if (m.destinationField) {
      const dest = m.destinationField;
      if (!destCountMap.has(dest)) {
        destCountMap.set(dest, []);
      }
      destCountMap.get(dest).push(m.sourceColumn);
    }
  });

  destCountMap.forEach((sources, dest) => {
    if (sources.length > 1) {
      duplicateCollisions.push({
        destinationField: dest,
        sourceColumns: sources,
      });
      errors.push(`Duplicate Mapping: Multiple source columns (${sources.join(', ')}) are mapped to "${dest}". Each destination field can only receive one source column.`);
    }
  });

  // 2. Detect unmapped required destination fields
  const mappedDestNames = new Set(
    mappings.filter(m => m.destinationField).map(m => m.destinationField)
  );

  destinationFields.forEach((field) => {
    if (field.isRequired && !mappedDestNames.has(field.name)) {
      const hasDefault = field.defaultValue && String(field.defaultValue).trim().length > 0;
      if (!hasDefault) {
        unmappedRequiredFields.push(field);
        errors.push(`Required Field Missing: "${field.label || field.name}" is required by the destination schema but has no mapped source column or default value.`);
      }
    }
  });

  // 3. Detect Incompatible Type Mappings
  mappings.forEach((m) => {
    if (m.destinationField && m.destinationType && m.sourceType) {
      const comp = checkTypeCompatibility(m.sourceType, m.destinationType);
      if (!comp.isCompatible) {
        typeIncompatibilities.push({
          sourceColumn: m.sourceColumn,
          sourceType: m.sourceType,
          destinationField: m.destinationField,
          destinationType: m.destinationType,
          reason: comp.reason,
        });
        warnings.push(`Type Incompatibility Warning: Column "${m.sourceColumn}" (${m.sourceType}) mapped to "${m.destinationField}" (${m.destinationType}). ${comp.reason}`);
      }
    }
  });

  // 4. Extra unmapped source columns
  const unmappedSourceColumns = mappings
    .filter(m => !m.destinationField)
    .map(m => m.sourceColumn);

  const mappedCount = mappings.filter(m => !!m.destinationField).length;
  const isComplete = errors.length === 0 && mappedCount > 0;

  return {
    isValid: errors.length === 0,
    isComplete,
    errors,
    warnings,
    duplicateCollisions,
    unmappedRequiredFields,
    typeIncompatibilities,
    unmappedSourceColumns,
    stats: {
      totalSourceColumns: sourceColumns.length || mappings.length,
      mappedColumnsCount: mappedCount,
      unmappedColumnsCount: unmappedSourceColumns.length,
      totalDestinationFields: destinationFields.length,
      errorCount: errors.length,
      warningCount: warnings.length,
    },
  };
}
