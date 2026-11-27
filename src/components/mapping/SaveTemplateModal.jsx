import React, { useState } from 'react';
import { Bookmark, Check, AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';

export default function SaveTemplateModal({
  isOpen,
  onClose,
  onSave,
  sourceSignature = '',
  destinationSchemaName = '',
  mappedFieldsCount = 0,
}) {
  const [templateName, setTemplateName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!templateName.trim()) {
      setError('Please provide a name for this mapping template.');
      return;
    }

    onSave({
      name: templateName.trim(),
      description: description.trim(),
    });
    setTemplateName('');
    setDescription('');
    setError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Save Mapping Template"
      subtitle="Save this mapping configuration to automatically apply it to future CSVs matching this schema."
    >
      <div className="space-y-4 text-xs">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <div className="p-3 bg-surface-subtle border border-border rounded-xl space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-content-secondary">Destination Schema:</span>
            <span className="font-semibold text-content-primary">{destinationSchemaName || '—'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-content-secondary">Mapped Columns:</span>
            <span className="font-semibold text-teal font-mono">{mappedFieldsCount} fields</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-content-secondary">Source Signature:</span>
            <span className="font-mono text-[10px] text-content-muted truncate max-w-[220px]" title={sourceSignature}>
              {sourceSignature ? sourceSignature.substring(0, 32) + '...' : 'Auto-detected'}
            </span>
          </div>
        </div>

        <div>
          <label className="block font-medium text-content-primary mb-1">
            Template Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="e.g. HubSpot CRM Contact Export Template"
            className="w-full px-3 py-2 bg-white border border-border rounded-lg text-xs text-content-primary focus:outline-none focus:border-teal"
          />
        </div>

        <div>
          <label className="block font-medium text-content-primary mb-1">
            Description <span className="text-content-muted font-normal">(Optional)</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Notes on this schema mapping (e.g. used for daily lead exports from legacy CRM)"
            className="w-full px-3 py-2 bg-white border border-border rounded-lg text-xs text-content-primary focus:outline-none focus:border-teal resize-none"
          />
        </div>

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
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save Template</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
