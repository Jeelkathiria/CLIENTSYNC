import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Sparkles,
  AlertCircle,
  Check,
  Layers,
  HelpCircle
} from 'lucide-react';
import Modal from '../common/Modal';
import { DATA_TYPES } from '../../utils/schemaDetection';
import { STARTER_TEMPLATES } from '../../data/starterTemplates';

export default function SchemaBuilderModal({
  isOpen,
  onClose,
  onSave,
  initialSchema = null,
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState([]);
  const [selectedStarterTemplate, setSelectedStarterTemplate] = useState('');
  const [error, setError] = useState('');

  // Supported Field Data Types
  const availableTypes = [
    DATA_TYPES.STRING,
    DATA_TYPES.INTEGER,
    DATA_TYPES.DECIMAL,
    DATA_TYPES.BOOLEAN,
    DATA_TYPES.DATE,
    DATA_TYPES.EMAIL,
    DATA_TYPES.PHONE,
  ];

  useEffect(() => {
    if (isOpen) {
      if (initialSchema) {
        setName(initialSchema.name || '');
        setDescription(initialSchema.description || '');
        setFields(
          (initialSchema.fields || []).map(f => ({
            id: f.id || `fld-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            name: f.name || '',
            label: f.label || f.name || '',
            dataType: f.dataType || DATA_TYPES.STRING,
            isRequired: !!f.isRequired,
            defaultValue: f.defaultValue || '',
          }))
        );
        setSelectedStarterTemplate(initialSchema.templateKey || '');
      } else {
        setName('');
        setDescription('');
        setSelectedStarterTemplate('');
        // Start with sensible default fields
        setFields([
          { id: 'f-1', name: 'first_name', label: 'First Name', dataType: DATA_TYPES.STRING, isRequired: false, defaultValue: '' },
          { id: 'f-2', name: 'last_name', label: 'Last Name', dataType: DATA_TYPES.STRING, isRequired: true, defaultValue: '' },
          { id: 'f-3', name: 'email', label: 'Email', dataType: DATA_TYPES.EMAIL, isRequired: true, defaultValue: '' },
          { id: 'f-4', name: 'phone', label: 'Phone', dataType: DATA_TYPES.PHONE, isRequired: false, defaultValue: '' },
        ]);
      }
      setError('');
    }
  }, [isOpen, initialSchema]);

  // Handle Loading a Starter Template
  const handleApplyTemplate = (tmplKey) => {
    const tmpl = STARTER_TEMPLATES.find(t => t.templateKey === tmplKey);
    if (!tmpl) return;

    setSelectedStarterTemplate(tmplKey);
    setName(initialSchema ? name : `${tmpl.name} (Customized)`);
    setDescription(tmpl.description);
    setFields(
      tmpl.fields.map(f => ({
        id: `fld-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: f.name,
        label: f.label || f.name,
        dataType: f.dataType,
        isRequired: !!f.isRequired,
        defaultValue: f.defaultValue || '',
      }))
    );
    setError('');
  };

  const handleAddField = () => {
    setFields(prev => [
      ...prev,
      {
        id: `fld-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: '',
        label: '',
        dataType: DATA_TYPES.STRING,
        isRequired: false,
        defaultValue: '',
      },
    ]);
  };

  const handleUpdateField = (id, key, val) => {
    setFields(prev =>
      prev.map(f => {
        if (f.id !== id) return f;
        const updated = { ...f, [key]: val };
        // Auto-fill label if editing name and label was empty or matching
        if (key === 'name' && (!f.label || f.label === f.name)) {
          updated.label = val;
        }
        return updated;
      })
    );
  };

  const handleDeleteField = (id) => {
    if (fields.length <= 1) {
      setError('A schema must have at least one field.');
      return;
    }
    setFields(prev => prev.filter(f => f.id !== id));
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Please provide a schema name.');
      return;
    }

    if (fields.length === 0) {
      setError('At least one field is required in the destination schema.');
      return;
    }

    // Check empty field names
    for (const f of fields) {
      if (!f.name.trim()) {
        setError('All fields must have a valid Field Name.');
        return;
      }
    }

    // Check unique field names
    const namesSet = new Set();
    for (const f of fields) {
      const norm = f.name.trim().toLowerCase();
      if (namesSet.has(norm)) {
        setError(`Duplicate field name "${f.name}". Field names must be unique within the schema.`);
        return;
      }
      namesSet.add(norm);
    }

    const payload = {
      id: initialSchema?.id,
      name: name.trim(),
      description: description.trim(),
      templateKey: selectedStarterTemplate || null,
      fields: fields.map((f, idx) => ({
        ...f,
        name: f.name.trim(),
        label: (f.label || f.name).trim(),
        orderIndex: idx + 1,
      })),
    };

    onSave(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialSchema ? 'Edit Destination Schema' : 'Create Destination CRM Schema'}
      subtitle="Define destination field names, target data types, requirements, and default fallback values."
      size="xl"
    >
      <div className="space-y-5 text-xs">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Starter Template Preloader */}
        <div className="p-3.5 bg-surface-subtle border border-border rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-teal" />
              <span className="font-semibold text-content-primary">Starter Templates</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal/10 text-teal font-medium border border-teal/20">
                Customizable
              </span>
            </div>
            <span className="text-[11px] text-content-muted">Pre-populate standard CRM field structures</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STARTER_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.templateKey}
                type="button"
                onClick={() => handleApplyTemplate(tmpl.templateKey)}
                className={`p-2 rounded-lg border text-left transition-all ${
                  selectedStarterTemplate === tmpl.templateKey
                    ? 'border-teal bg-teal/5 ring-1 ring-teal text-teal'
                    : 'border-border bg-white hover:border-border-strong text-content-secondary'
                }`}
              >
                <p className="font-medium text-content-primary text-[11px] truncate">{tmpl.name}</p>
                <p className="text-[10px] text-content-muted">{tmpl.fields.length} fields</p>
              </button>
            ))}
          </div>
        </div>

        {/* Schema Name and Description */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-content-primary mb-1">
              Schema Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. HubSpot Contacts, Custom CRM Leads"
              className="w-full px-3 py-2 bg-white border border-border rounded-lg text-xs text-content-primary focus:outline-none focus:border-teal"
            />
          </div>
          <div>
            <label className="block font-medium text-content-primary mb-1">
              Description <span className="text-content-muted font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Target schema for quarterly customer migration"
              className="w-full px-3 py-2 bg-white border border-border rounded-lg text-xs text-content-primary focus:outline-none focus:border-teal"
            />
          </div>
        </div>

        {/* Fields List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="font-semibold text-content-primary">Destination Fields</span>
              <span className="ml-2 text-[11px] text-content-muted">({fields.length} defined)</span>
            </div>
            <button
              type="button"
              onClick={handleAddField}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal bg-teal/10 hover:bg-teal/20 rounded-md transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Field</span>
            </button>
          </div>

          <div className="border border-border rounded-xl overflow-hidden bg-white max-h-[360px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-subtle text-[11px] text-content-secondary uppercase font-semibold border-b border-border">
                  <th className="py-2 px-3">Field Name *</th>
                  <th className="py-2 px-3">Label</th>
                  <th className="py-2 px-3">Data Type</th>
                  <th className="py-2 px-3 text-center">Required</th>
                  <th className="py-2 px-3">Default Value</th>
                  <th className="py-2 px-2 text-center w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {fields.map((f, idx) => (
                  <tr key={f.id} className="hover:bg-surface-subtle/50 transition-colors">
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={f.name}
                        onChange={(e) => handleUpdateField(f.id, 'name', e.target.value)}
                        placeholder="field_name"
                        className="w-full px-2 py-1 bg-white border border-border rounded text-xs font-mono text-content-primary focus:outline-none focus:border-teal"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={f.label}
                        onChange={(e) => handleUpdateField(f.id, 'label', e.target.value)}
                        placeholder="Display Label"
                        className="w-full px-2 py-1 bg-white border border-border rounded text-xs text-content-primary focus:outline-none focus:border-teal"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <select
                        value={f.dataType}
                        onChange={(e) => handleUpdateField(f.id, 'dataType', e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-border rounded text-xs text-content-primary focus:outline-none focus:border-teal"
                      >
                        {availableTypes.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={f.isRequired}
                        onChange={(e) => handleUpdateField(f.id, 'isRequired', e.target.checked)}
                        className="w-4 h-4 text-teal rounded border-border focus:ring-teal cursor-pointer"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={f.defaultValue}
                        onChange={(e) => handleUpdateField(f.id, 'defaultValue', e.target.value)}
                        placeholder="e.g. Web, 0"
                        className="w-full px-2 py-1 bg-white border border-border rounded text-xs text-content-primary focus:outline-none focus:border-teal"
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteField(f.id)}
                        className="p-1 text-content-muted hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
                        title="Delete field"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 flex items-center justify-between border-t border-border">
          <button
            type="button"
            onClick={handleAddField}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-content-secondary hover:text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>

          <div className="flex items-center gap-2">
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
              <span>Save Schema</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
