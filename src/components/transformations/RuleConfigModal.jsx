import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Check,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  Sliders,
  HelpCircle,
  Calendar,
  Phone,
  Hash,
  Type,
  CheckSquare
} from 'lucide-react';
import Modal from '../common/Modal';
import { TRANSFORMATION_TYPES } from '../../utils/transformationEngine';

export default function RuleConfigModal({
  isOpen,
  onClose,
  fieldMapping,
  initialRules = [],
  onSave,
}) {
  const [rules, setRules] = useState([]);

  useEffect(() => {
    if (isOpen) {
      if (initialRules && initialRules.length > 0) {
        setRules(initialRules.map(r => ({ ...r })));
      } else {
        setRules([]);
      }
    }
  }, [isOpen, initialRules]);

  if (!fieldMapping) return null;

  const destField = fieldMapping.destinationField;
  const destType = fieldMapping.destinationType || 'String';
  const sourceCol = fieldMapping.sourceColumn;

  const handleToggleRule = (ruleId) => {
    setRules(prev =>
      prev.map(r => r.id === ruleId ? { ...r, enabled: !r.enabled } : r)
    );
  };

  const handleDeleteRule = (ruleId) => {
    setRules(prev => prev.filter(r => r.id !== ruleId));
  };

  const handleUpdateOption = (ruleId, key, val) => {
    setRules(prev =>
      prev.map(r => r.id === ruleId ? { ...r, [key]: val } : r)
    );
  };

  const handleAddRule = (type) => {
    let newRule = {
      id: `rule-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      enabled: true,
    };

    switch (type) {
      case TRANSFORMATION_TYPES.TRIM:
        newRule.label = 'Trim Leading/Trailing Spaces';
        break;
      case TRANSFORMATION_TYPES.UPPERCASE:
        newRule.label = 'Convert to UPPERCASE';
        break;
      case TRANSFORMATION_TYPES.LOWERCASE:
        newRule.label = 'Convert to lowercase';
        break;
      case TRANSFORMATION_TYPES.TITLECASE:
        newRule.label = 'Convert to Title Case';
        break;
      case TRANSFORMATION_TYPES.REPLACE:
        newRule.label = 'Replace Specified Text';
        newRule.find = '';
        newRule.replaceWith = '';
        break;
      case TRANSFORMATION_TYPES.EMPTY_TO_NULL:
        newRule.label = 'Convert Empty Strings to Null';
        break;
      case TRANSFORMATION_TYPES.DATE_FORMAT:
        newRule.label = 'Convert Date to YYYY-MM-DD';
        newRule.inputFormat = 'auto';
        newRule.outputFormat = 'YYYY-MM-DD';
        break;
      case TRANSFORMATION_TYPES.TO_INTEGER:
        newRule.label = 'Convert to Integer';
        break;
      case TRANSFORMATION_TYPES.TO_DECIMAL:
        newRule.label = 'Convert to Decimal';
        newRule.precision = 2;
        break;
      case TRANSFORMATION_TYPES.REMOVE_CURRENCY:
        newRule.label = 'Remove Currency Symbols & Separators';
        break;
      case TRANSFORMATION_TYPES.TO_BOOLEAN:
        newRule.label = 'Normalize Boolean (YES/NO, 1/0 to true/false)';
        break;
      case TRANSFORMATION_TYPES.PHONE_NORMALIZE:
        newRule.label = 'Normalize Phone Number (E.164)';
        newRule.defaultCountryCode = '';
        break;
      default:
        newRule.label = type;
        break;
    }

    setRules(prev => [...prev, newRule]);
  };

  const handleSave = () => {
    onSave(destField, rules);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Configure Transformations: ${destField}`}
      subtitle={`Transform source column "${sourceCol}" into target format for ${destField} (${destType}).`}
      size="lg"
    >
      <div className="space-y-4 text-xs">
        {/* Field Mapping Context Pill */}
        <div className="p-3 bg-surface-subtle border border-border rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-mono text-content-primary font-semibold">{sourceCol}</span>
            <span className="text-teal font-bold">→</span>
            <span className="font-mono text-teal font-semibold">{destField}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-white text-content-secondary border border-border font-sans font-semibold">
              {destType}
            </span>
          </div>
          <span className="text-[11px] text-content-muted">
            {rules.filter(r => r.enabled).length} active rule(s)
          </span>
        </div>

        {/* Rules List */}
        <div className="space-y-2.5">
          <span className="font-semibold text-content-primary block">
            Applied Transformation Pipeline (Ordered)
          </span>

          {rules.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-border rounded-xl bg-surface-subtle/50 text-content-muted">
              <Sliders className="w-6 h-6 mx-auto mb-1.5 text-content-muted" />
              <p className="font-medium text-content-primary">No transformations configured</p>
              <p className="text-[11px]">Select a rule below to transform values for this column.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className={`p-3 rounded-xl border transition-all ${
                    rule.enabled
                      ? 'bg-white border-border shadow-sm'
                      : 'bg-surface-subtle/60 border-border-subtle opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleRule(rule.id)}
                        className="text-teal hover:text-teal-hover focus:outline-none"
                      >
                        {rule.enabled ? (
                          <ToggleRight className="w-5 h-5 text-teal" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-content-muted" />
                        )}
                      </button>
                      <span className="font-semibold text-content-primary text-xs">
                        {rule.label || rule.type}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteRule(rule.id)}
                      className="p-1 text-content-muted hover:text-rose-600 rounded transition-colors"
                      title="Remove rule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Rule Specific Configurations */}
                  {rule.type === TRANSFORMATION_TYPES.DATE_FORMAT && (
                    <div className="mt-2 pt-2 border-t border-border/60 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <label className="block text-content-muted mb-0.5">Input Format</label>
                        <select
                          value={rule.inputFormat || 'auto'}
                          onChange={(e) => handleUpdateOption(rule.id, 'inputFormat', e.target.value)}
                          className="w-full p-1.5 bg-surface-subtle border border-border rounded text-xs text-content-primary focus:outline-none focus:border-teal"
                        >
                          <option value="auto">Auto-Detect (Warn on Ambiguity)</option>
                          <option value="DD-MM-YYYY">DD-MM-YYYY (e.g. 25-11-2026)</option>
                          <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 25/11/2026)</option>
                          <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 11/25/2026)</option>
                          <option value="YYYY/MM/DD">YYYY/MM/DD (e.g. 2026/11/25)</option>
                          <option value="YYYY-MM-DD">YYYY-MM-DD (ISO 8601)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-content-muted mb-0.5">Target Output Format</label>
                        <input
                          type="text"
                          disabled
                          value="YYYY-MM-DD (CRM Standard)"
                          className="w-full p-1.5 bg-slate-100 border border-border rounded text-xs text-content-muted"
                        />
                      </div>
                    </div>
                  )}

                  {rule.type === TRANSFORMATION_TYPES.REPLACE && (
                    <div className="mt-2 pt-2 border-t border-border/60 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <label className="block text-content-muted mb-0.5">Find Text</label>
                        <input
                          type="text"
                          value={rule.find || ''}
                          onChange={(e) => handleUpdateOption(rule.id, 'find', e.target.value)}
                          placeholder="Text to find"
                          className="w-full p-1.5 bg-white border border-border rounded text-xs text-content-primary focus:outline-none focus:border-teal"
                        />
                      </div>
                      <div>
                        <label className="block text-content-muted mb-0.5">Replace With</label>
                        <input
                          type="text"
                          value={rule.replaceWith || ''}
                          onChange={(e) => handleUpdateOption(rule.id, 'replaceWith', e.target.value)}
                          placeholder="Replacement text"
                          className="w-full p-1.5 bg-white border border-border rounded text-xs text-content-primary focus:outline-none focus:border-teal"
                        />
                      </div>
                    </div>
                  )}

                  {rule.type === TRANSFORMATION_TYPES.TO_DECIMAL && (
                    <div className="mt-2 pt-2 border-t border-border/60 flex items-center gap-3 text-[11px]">
                      <label className="text-content-secondary">Decimal Places Precision:</label>
                      <input
                        type="number"
                        min="0"
                        max="6"
                        value={rule.precision !== undefined ? rule.precision : 2}
                        onChange={(e) => handleUpdateOption(rule.id, 'precision', e.target.value)}
                        className="w-20 p-1.5 bg-white border border-border rounded text-xs font-mono text-content-primary focus:outline-none focus:border-teal"
                      />
                    </div>
                  )}

                  {rule.type === TRANSFORMATION_TYPES.PHONE_NORMALIZE && (
                    <div className="mt-2 pt-2 border-t border-border/60 flex items-center gap-3 text-[11px]">
                      <label className="text-content-secondary">Default Country Code (if unstated):</label>
                      <input
                        type="text"
                        value={rule.defaultCountryCode || ''}
                        onChange={(e) => handleUpdateOption(rule.id, 'defaultCountryCode', e.target.value)}
                        placeholder="e.g. +1, +44, +91 (optional)"
                        className="w-48 p-1.5 bg-white border border-border rounded text-xs font-mono text-content-primary focus:outline-none focus:border-teal"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Rule Palette */}
        <div className="pt-2">
          <span className="text-[11px] font-semibold text-content-muted uppercase block mb-1.5">
            Add Transformation Rule
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.TRIM)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Type className="w-3.5 h-3.5 text-teal flex-shrink-0" />
              <span className="truncate">Trim Spaces</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.TITLECASE)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Type className="w-3.5 h-3.5 text-teal flex-shrink-0" />
              <span className="truncate">Title Case</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.EMPTY_TO_NULL)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Type className="w-3.5 h-3.5 text-teal flex-shrink-0" />
              <span className="truncate">Empty to Null</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.DATE_FORMAT)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span className="truncate">Date Conversion</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.PHONE_NORMALIZE)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Phone className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
              <span className="truncate">Phone E.164</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.TO_BOOLEAN)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <CheckSquare className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span className="truncate">Normalize Boolean</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.TO_INTEGER)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Hash className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
              <span className="truncate">To Integer</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.TO_DECIMAL)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Hash className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
              <span className="truncate">To Decimal</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddRule(TRANSFORMATION_TYPES.REPLACE)}
              className="p-2 text-left rounded-lg border border-border bg-white hover:bg-surface-subtle transition-colors flex items-center gap-2"
            >
              <Type className="w-3.5 h-3.5 text-teal flex-shrink-0" />
              <span className="truncate">Replace Text</span>
            </button>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="pt-3 flex items-center justify-end gap-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-content-secondary hover:text-content-primary transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save Rules</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
