import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  Download,
  Plus,
  Eye,
  Mail,
  Phone,
  Building2,
  UploadCloud,
  CheckCircle2
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import SearchInput from '../components/common/SearchInput';
import FilterDropdown from '../components/common/FilterDropdown';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { useApp } from '../context/AppContext';

export default function Customers() {
  const navigate = useNavigate();
  const {
    customers,
    setCustomers,
    setSelectedCustomer,
    setIsCustomerDrawerOpen,
    addToast
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Customer Form State
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    role: '',
    tier: 'Standard',
  });

  // Extract unique companies for filter
  const companyOptions = useMemo(() => {
    const set = new Set(customers.map(c => c.company).filter(Boolean));
    return [
      { label: 'All Companies', value: 'all' },
      ...Array.from(set).map(comp => ({ label: comp, value: comp }))
    ];
  }, [customers]);

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    let result = [...customers];

    if (statusFilter !== 'all') {
      result = result.filter(c => c.status.toLowerCase() === statusFilter.toLowerCase());
    }

    if (companyFilter !== 'all') {
      result = result.filter(c => c.company === companyFilter);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(c =>
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q))
      );
    }

    return result;
  }, [customers, statusFilter, companyFilter, searchTerm]);

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredCustomers.length / pageSize);

  const handleOpenCustomer = (customer) => {
    setSelectedCustomer(customer);
    setIsCustomerDrawerOpen(true);
  };

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.email) {
      addToast('Name and email are required', 'warning');
      return;
    }

    const created = {
      id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newCustomer.name,
      email: newCustomer.email,
      company: newCustomer.company || 'Direct Entry',
      phone: newCustomer.phone || '—',
      role: newCustomer.role || 'Member',
      importedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Active',
      tier: newCustomer.tier,
      sourceFile: 'Manual Entry',
      attributes: {}
    };

    setCustomers(prev => [created, ...prev]);
    setIsAddModalOpen(false);
    setNewCustomer({ name: '', email: '', company: '', phone: '', role: '', tier: 'Standard' });
    addToast(`Customer "${created.name}" created successfully`, 'success');
  };

  const handleExportCustomers = () => {
    if (filteredCustomers.length === 0) {
      addToast('No customer records to export', 'warning');
      return;
    }

    const headers = ['ID', 'Name', 'Email', 'Company', 'Phone', 'Role', 'Status', 'Imported Date'];
    const rows = filteredCustomers.map(c => [
      c.id,
      `"${c.name}"`,
      `"${c.email}"`,
      `"${c.company}"`,
      `"${c.phone}"`,
      `"${c.role}"`,
      c.status,
      `"${c.importedDate}"`
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clientsync_customers_directory.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast(`Exported ${filteredCustomers.length.toLocaleString()} customer records to CSV`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Customers"
        subtitle="Unified directory of customer records from CSV onboarding and migrations."
        badge={
          <span className="px-2 py-0.5 rounded-full bg-surface-subtle text-content-secondary border border-border text-xs font-semibold">
            {customers.length.toLocaleString()} total
          </span>
        }
        actions={
          <>
            <button
              onClick={() => navigate('/app/import')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5 text-content-secondary" />
              <span>Import via CSV</span>
            </button>
            <button
              onClick={handleExportCustomers}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-content-secondary" />
              <span>Export</span>
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Customer</span>
            </button>
          </>
        }
      />

      {/* Filter and Search Controls */}
      <div className="bg-white rounded-card border border-border p-3.5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 flex-wrap">
          <SearchInput
            value={searchTerm}
            onChange={(val) => {
              setSearchTerm(val);
              setCurrentPage(1);
            }}
            placeholder="Search by name, email, or company..."
            className="w-full sm:w-72"
          />

          {companyOptions.length > 2 && (
            <FilterDropdown
              label="Company"
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setCurrentPage(1);
              }}
              options={companyOptions}
            />
          )}

          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { label: 'All Statuses', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Attention Needed', value: 'attention needed' },
            ]}
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-card border border-border shadow-card overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customer records in directory"
            description="You haven't imported or added any customer records yet. Upload a CSV spreadsheet or add customer records manually."
            actionLabel="Add Customer"
            onAction={() => setIsAddModalOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-content-secondary uppercase text-[10px] tracking-wider border-b border-border font-semibold">
                <tr>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Imported Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border/60">
                {paginatedCustomers.map((cust) => {
                  const initials = (cust.name || 'C')
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2);

                  return (
                    <tr
                      key={cust.id}
                      onClick={() => handleOpenCustomer(cust)}
                      className="hover:bg-surface-subtle/70 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-navy-900 text-teal font-semibold text-xs flex items-center justify-center flex-shrink-0 group-hover:ring-2 group-hover:ring-teal/30 transition-all">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-content-primary group-hover:text-teal transition-colors">
                              {cust.name}
                            </p>
                            <p className="text-[11px] text-content-muted">
                              {cust.role || 'Member'} • <span className="font-mono">{cust.id}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-content-secondary max-w-[200px] truncate">
                        <span className="font-mono text-[11px]">{cust.email}</span>
                      </td>

                      <td className="py-3.5 px-4 text-content-primary font-medium">
                        {cust.company}
                      </td>

                      <td className="py-3.5 px-4 text-content-secondary font-mono text-[11px]">
                        {cust.phone || <span className="text-content-muted italic">none</span>}
                      </td>

                      <td className="py-3.5 px-4 text-content-secondary text-[11px]">
                        {cust.importedDate}
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge status={cust.status} size="xs" />
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCustomer(cust);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-content-secondary hover:text-content-primary hover:bg-surface-subtle rounded border border-border transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredCustomers.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredCustomers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Add Customer Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Customer Record"
        subtitle="Manually create a new customer record in your workspace"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-content-primary mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={newCustomer.name}
              onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
              placeholder="e.g. Eleanor Vance"
              className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
            />
          </div>

          <div>
            <label className="block font-medium text-content-primary mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={newCustomer.email}
              onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
              placeholder="e.g. eleanor.vance@apexfin.com"
              className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-content-primary mb-1">Company</label>
              <input
                type="text"
                value={newCustomer.company}
                onChange={(e) => setNewCustomer({ ...newCustomer, company: e.target.value })}
                placeholder="e.g. Apex Financial"
                className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
              />
            </div>
            <div>
              <label className="block font-medium text-content-primary mb-1">Role / Job Title</label>
              <input
                type="text"
                value={newCustomer.role}
                onChange={(e) => setNewCustomer({ ...newCustomer, role: e.target.value })}
                placeholder="e.g. VP Operations"
                className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-content-primary mb-1">Phone</label>
              <input
                type="text"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                placeholder="e.g. +1 (415) 892-4100"
                className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
              />
            </div>
            <div>
              <label className="block font-medium text-content-primary mb-1">Tier</label>
              <select
                value={newCustomer.tier}
                onChange={(e) => setNewCustomer({ ...newCustomer, tier: e.target.value })}
                className="w-full p-2.5 bg-white border border-border rounded-lg text-content-primary focus:outline-none focus:border-teal"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-content-secondary hover:text-content-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm"
            >
              Create Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
