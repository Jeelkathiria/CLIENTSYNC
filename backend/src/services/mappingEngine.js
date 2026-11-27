/**
 * ClientSync Generic CRM Automatic Field Mapping Engine (Backend Service)
 */

import { DATA_TYPES } from '../utils/schemaDetection.js';

export const CONFIDENCE_LEVELS = {
  HIGH: 'High confidence',
  MEDIUM: 'Medium confidence',
  LOW: 'Low confidence',
  UNMAPPED: 'Unmapped',
};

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

export function normalizeFieldName(name) {
  if (!name) return '';
  let str = String(name).toLowerCase().trim();
  // Strip custom field/relationship suffix from CRM API names (e.g. Customer_Name__c -> Customer_Name)
  if (str.endsWith('__c') || str.endsWith('__r')) {
    str = str.slice(0, -3);
  }
  return str.replace(/[^a-z0-9]/g, '');
}

export function checkTypeCompatibility(sourceType, destType) {
  if (!sourceType || !destType) {
    return { isCompatible: true, penalty: 0, reason: '' };
  }

  const s = sourceType.toLowerCase();
  const d = destType.toLowerCase();

  if (s === d) {
    return { isCompatible: true, penalty: 0, reason: 'Exact data type match' };
  }

  if (d === 'string') {
    return { isCompatible: true, penalty: 0.05, reason: 'Safe string conversion' };
  }

  if (d === 'email') {
    if (s === 'email') return { isCompatible: true, penalty: 0, reason: 'Email match' };
    if (s === 'string') return { isCompatible: true, penalty: 0.15, reason: 'String to Email validation required' };
    return { isCompatible: false, penalty: 0.6, reason: `Incompatible: ${sourceType} cannot be mapped to Email` };
  }

  if (d === 'phone') {
    if (s === 'phone') return { isCompatible: true, penalty: 0, reason: 'Phone match' };
    if (s === 'string' || s === 'integer') return { isCompatible: true, penalty: 0.15, reason: 'Phone format conversion' };
    return { isCompatible: false, penalty: 0.6, reason: `Incompatible: ${sourceType} cannot be mapped to Phone` };
  }

  if (d === 'integer' || d === 'decimal') {
    if (s === 'integer' || s === 'decimal') return { isCompatible: true, penalty: 0, reason: 'Numeric match' };
    if (s === 'string') return { isCompatible: true, penalty: 0.2, reason: 'String to Numeric parsing' };
    return { isCompatible: false, penalty: 0.7, reason: `Incompatible: Cannot convert ${sourceType} to Numeric` };
  }

  if (d === 'date') {
    if (s === 'date') return { isCompatible: true, penalty: 0, reason: 'Date match' };
    if (s === 'string') return { isCompatible: true, penalty: 0.2, reason: 'Date parsing required' };
    return { isCompatible: false, penalty: 0.7, reason: `Incompatible: Cannot convert ${sourceType} to Date` };
  }

  if (d === 'boolean') {
    if (s === 'boolean') return { isCompatible: true, penalty: 0, reason: 'Boolean match' };
    if (s === 'string' || s === 'integer') return { isCompatible: true, penalty: 0.25, reason: 'Truthiness conversion' };
    return { isCompatible: false, penalty: 0.6, reason: `Incompatible: Cannot convert ${sourceType} to Boolean` };
  }

  return { isCompatible: true, penalty: 0.1, reason: 'General conversion' };
}

export function checkAliasMatch(sourceName, destName) {
  const normSource = normalizeFieldName(sourceName);
  const normDest = normalizeFieldName(destName);

  for (const group of Object.values(CRM_FIELD_ALIASES)) {
    const normalizedGroup = group.map(normalizeFieldName);
    if (normalizedGroup.includes(normSource) && normalizedGroup.includes(normDest)) {
      return true;
    }
  }

  return false;
}

export function calculateFieldMatchScore(sourceCol, destField) {
  const sName = sourceCol.name;
  const dName = destField.name;
  const dLabel = destField.label || destField.name;

  let baseScore = 0;
  let matchReason = '';

  const normSource = normalizeFieldName(sName);
  const normDest = normalizeFieldName(dName);
  const normLabel = normalizeFieldName(dLabel);

  if (sName === dName || sName === dLabel) {
    baseScore = 1.0;
    matchReason = 'Exact field name match';
  } else if (sName.toLowerCase() === dName.toLowerCase() || sName.toLowerCase() === dLabel.toLowerCase()) {
    baseScore = 0.96;
    matchReason = 'Case-insensitive name match';
  } else if (normSource === normDest || normSource === normLabel) {
    baseScore = 0.92;
    matchReason = 'Normalized name match';
  } else if (checkAliasMatch(sName, dName) || checkAliasMatch(sName, dLabel)) {
    baseScore = 0.88;
    matchReason = 'Recognized CRM field alias';
  } else if (normSource.includes(normDest) || normDest.includes(normSource)) {
    if (normSource.length >= 4 && normDest.length >= 4) {
      baseScore = 0.65;
      matchReason = 'Partial name match';
    }
  }

  if (destField.dataType === DATA_TYPES.EMAIL && sourceCol.detectedType === DATA_TYPES.EMAIL) {
    baseScore = Math.max(baseScore, 0.82);
    matchReason = matchReason || 'Email pattern and type match';
  } else if (destField.dataType === DATA_TYPES.PHONE && sourceCol.detectedType === DATA_TYPES.PHONE) {
    baseScore = Math.max(baseScore, 0.80);
    matchReason = matchReason || 'Phone pattern and type match';
  }

  const compatibility = checkTypeCompatibility(sourceCol.detectedType, destField.dataType);
  let finalScore = Math.max(0, baseScore - compatibility.penalty);

  if (!compatibility.isCompatible) {
    finalScore = Math.min(finalScore, 0.40);
  }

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

export function generateMappingSuggestions(sourceColumns = [], destinationFields = []) {
  if (!Array.isArray(sourceColumns) || !Array.isArray(destinationFields)) {
    return [];
  }

  return sourceColumns.map((sourceCol) => {
    const candidates = destinationFields.map((destField) => {
      const match = calculateFieldMatchScore(sourceCol, destField);
      return {
        destField,
        ...match,
      };
    });

    candidates.sort((a, b) => b.score - a.score);
    const bestCandidate = candidates[0];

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
        status: (bestCandidate.confidence === CONFIDENCE_LEVELS.HIGH && !isAmbiguous) ? 'suggested_high' : 'needs_review',
        isConfirmed: false,
        defaultValue: bestCandidate.destField.defaultValue || '',
      };
    }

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

export function validateMappingConfiguration(mappings = [], destinationFields = [], sourceColumns = []) {
  const errors = [];
  const warnings = [];
  const duplicateCollisions = [];
  const unmappedRequiredFields = [];
  const typeIncompatibilities = [];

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
        warnings.push(`Type Incompatibility: Column "${m.sourceColumn}" (${m.sourceType}) mapped to "${m.destinationField}" (${m.destinationType}). ${comp.reason}`);
      }
    }
  });

  const unmappedSourceColumns = mappings
    .filter(m => !m.destinationField)
    .map(m => m.sourceColumn);

  const mappedCount = mappings.filter(m => !!m.destinationField).length;

  return {
    isValid: errors.length === 0,
    isComplete: errors.length === 0 && mappedCount > 0,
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
