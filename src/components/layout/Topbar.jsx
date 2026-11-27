import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Search,
  UploadCloud,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Info,
  Check,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    setIsMobileSidebarOpen,
    activeWorkspace,
    settings,
    addToast
  } = useApp();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const notifRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Map route to breadcrumb label
  const routeMap = {
    '/app': 'Overview',
    '/app/overview': 'Overview',
    '/app/import': 'New Import',
    '/app/preview': 'Data Preview',
    '/app/history': 'Import History',
    '/app/customers': 'Customers',
    '/app/settings': 'Settings',
  };

  const currentLabel = routeMap[location.pathname] || 'Dashboard';
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (!globalSearchTerm.trim()) return;

    // Route search to appropriate page
    const term = globalSearchTerm.toLowerCase();
    if (term.includes('cust') || term.includes('user') || term.includes('@') || term.includes('inc') || term.includes('llc')) {
      navigate('/app/customers');
      addToast(`Showing customer results for "${globalSearchTerm}"`, 'info');
    } else if (term.includes('import') || term.includes('csv') || term.includes('file')) {
      navigate('/app/history');
      addToast(`Showing import history for "${globalSearchTerm}"`, 'info');
    } else {
      navigate('/app/customers');
      addToast(`Searching for "${globalSearchTerm}"`, 'info');
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-border flex items-center justify-between px-4 sm:px-6">
      {/* Left: Mobile hamburger & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsMobileSidebarOpen(true)}
          className="lg:hidden p-2 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
          title="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-1.5 text-xs text-content-secondary font-medium">
          <Link to="/app" className="hover:text-content-primary transition-colors">
            {activeWorkspace.name}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-content-muted" />
          <span className="text-content-primary font-semibold">{currentLabel}</span>
        </nav>
      </div>

      {/* Right: Search, Notifications, Quick Action */}
      <div className="flex items-center gap-3">
        {/* Global Search Bar */}
        <form onSubmit={handleGlobalSearch} className="relative hidden md:block w-64 lg:w-72">
          <Search className="w-3.5 h-3.5 text-content-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearchTerm}
            onChange={(e) => setGlobalSearchTerm(e.target.value)}
            placeholder="Search customers, imports..."
            className="w-full pl-8 pr-12 py-1.5 text-xs bg-surface-subtle border border-border rounded-lg text-content-primary placeholder:text-content-muted focus:outline-none focus:bg-white focus:border-teal focus:ring-1 focus:ring-teal transition-all"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1 py-0.5 text-[9px] font-mono text-content-muted bg-white border border-border rounded">
            ↵ Enter
          </kbd>
        </form>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 rounded-lg text-content-secondary hover:text-content-primary hover:bg-surface-subtle transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-teal animate-pulse" />
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-border rounded-xl shadow-dropdown z-40 overflow-hidden text-xs">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-surface-subtle/50">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-content-primary">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-teal-50 text-teal font-semibold text-[10px] border border-teal/20">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={markAllNotificationsRead}
                    className="p-1 text-content-secondary hover:text-content-primary hover:bg-surface-subtle rounded transition-colors"
                    title="Mark all as read"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={clearNotifications}
                    className="p-1 text-content-secondary hover:text-rose-600 hover:bg-surface-subtle rounded transition-colors"
                    title="Clear all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-content-muted">
                    No new notifications
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => markNotificationRead(item.id)}
                      className={`p-3.5 hover:bg-surface-subtle cursor-pointer transition-colors flex items-start gap-3 ${
                        !item.read ? 'bg-teal-50/20' : ''
                      }`}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {item.type === 'success' && <CheckCircle2 className="w-4 h-4 text-brand-success" />}
                        {item.type === 'warning' && <AlertTriangle className="w-4 h-4 text-brand-warning" />}
                        {item.type === 'info' && <Info className="w-4 h-4 text-teal" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`text-xs font-semibold ${!item.read ? 'text-content-primary' : 'text-content-secondary'}`}>
                            {item.title}
                          </p>
                          <span className="text-[10px] text-content-muted">{item.time}</span>
                        </div>
                        <p className="text-[11px] text-content-secondary mt-0.5 line-clamp-2 leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick New Import Button */}
        <Link
          to="/app/import"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal hover:bg-teal-hover rounded-lg shadow-teal-sm transition-all"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>New Import</span>
        </Link>
      </div>
    </header>
  );
}
