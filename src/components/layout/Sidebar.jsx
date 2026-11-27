import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  UploadCloud,
  Table,
  History,
  Users,
  Settings,
  ChevronDown,
  Building2,
  Check,
  LogOut,
  User,
  Shield,
  ShieldCheck,
  Layers,
  Sliders,
  Sparkles,
  Cloud,
  FileCode,
  Download,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ClientSyncIcon } from '../common/ClientSyncLogo';

export default function Sidebar() {
  const location = useLocation();
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    settings,
    activeImport,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    addToast
  } = useApp();

  const [isWorkspaceDropdownOpen, setIsWorkspaceDropdownOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // 7-Step Guided Migration Pipeline
  const pipelineSteps = [
    { step: 1, name: '1. CSV Upload', path: '/app/import', icon: UploadCloud },
    { step: 2, name: '2. Source Schema', path: '/app/source-schema', icon: FileCode },
    { step: 3, name: '3. Destination CRM', path: '/app/destination', icon: Cloud },
    { step: 4, name: '4. Field Mapping', path: '/app/mapping', icon: Layers },
    { step: 5, name: '5. Transformations', path: '/app/transformations', icon: Sliders },
    { step: 6, name: '6. Final Validation', path: '/app/validation', icon: ShieldCheck },
    { step: 7, name: '7. Migration Export', path: '/app/export', icon: Download },
  ];

  // Additional Data & Management Tools
  const secondaryNavItems = [
    { name: 'Data Preview', path: '/app/preview', icon: Table },
    { name: 'Import History', path: '/app/history', icon: History },
    { name: 'Customers', path: '/app/customers', icon: Users },
    { name: 'Settings', path: '/app/settings', icon: Settings },
  ];

  const handleWorkspaceChange = (ws) => {
    setActiveWorkspace(ws);
    setIsWorkspaceDropdownOpen(false);
    addToast(`Switched workspace to "${ws.name}"`, 'info');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300 border-r border-navy-800 select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-navy-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ClientSyncIcon size={34} variant="dark" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base tracking-tight text-white">ClientSync</span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded bg-teal/20 text-teal border border-teal/30">
                  PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-normal">
                Move data. Not complexity.
              </p>
            </div>
          </div>
          {/* Mobile close button */}
          <button
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Selector */}
        <div className="relative mt-4">
          <button
            type="button"
            onClick={() => setIsWorkspaceDropdownOpen(!isWorkspaceDropdownOpen)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg bg-navy-800 hover:bg-navy-700/80 border border-navy-700 text-slate-200 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Building2 className="w-3.5 h-3.5 text-teal flex-shrink-0" />
              <div className="text-left truncate">
                <p className="font-medium text-white truncate text-xs">{activeWorkspace.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{activeWorkspace.plan}</p>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1 flex-shrink-0" />
          </button>

          {isWorkspaceDropdownOpen && (
            <div className="absolute left-0 right-0 mt-1.5 bg-navy-800 border border-navy-700 rounded-lg shadow-dropdown z-40 py-1 text-xs">
              <div className="px-3 py-1.5 text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                Workspaces
              </div>
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => handleWorkspaceChange(ws)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-navy-700 transition-colors text-slate-200"
                >
                  <div>
                    <p className={`font-medium ${ws.id === activeWorkspace.id ? 'text-teal' : 'text-slate-200'}`}>
                      {ws.name}
                    </p>
                    <p className="text-[10px] text-slate-400">{ws.plan} • {ws.members} seats</p>
                  </div>
                  {ws.id === activeWorkspace.id && <Check className="w-3.5 h-3.5 text-teal" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-3 px-3 space-y-4 overflow-y-auto">
        {/* Dashboard Overview */}
        <div>
          <NavLink
            to="/app"
            end
            onClick={() => setIsMobileSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-teal/15 text-teal border-l-2 border-teal shadow-sm font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-navy-800/80'
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4 text-slate-400" />
            <span>Dashboard Overview</span>
          </NavLink>
        </div>

        {/* Guided Migration Pipeline */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-3 pb-1.5">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Migration Pipeline
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-teal/20 text-teal font-semibold">
              7 STEPS
            </span>
          </div>

          {pipelineSteps.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileSidebarOpen(false)}
                className={({ isActive: active }) =>
                  `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                    active
                      ? 'bg-teal/15 text-teal border-l-2 border-teal shadow-sm font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-navy-800/80'
                  }`
                }
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-teal' : 'text-slate-400'}`} />
                  <span className="truncate">{item.name}</span>
                </div>
              </NavLink>
            );
          })}
        </div>

        {/* Workspace Management Tools */}
        <div className="space-y-1">
          <div className="px-3 pb-1.5 text-[10px] uppercase tracking-wider font-semibold text-slate-400">
            Data & Management
          </div>

          {secondaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileSidebarOpen(false)}
                className={({ isActive: active }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                    active
                      ? 'bg-teal/15 text-teal border-l-2 border-teal shadow-sm font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-navy-800/80'
                  }`
                }
              >
                <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-teal' : 'text-slate-400'}`} />
                <span className="truncate">{item.name}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Feature badge banner */}
        <div className="pt-6 px-1">
          <div className="p-3 rounded-lg bg-navy-800/80 border border-navy-700/80 text-xs">
            <div className="flex items-center gap-1.5 text-teal font-semibold text-[11px] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smart Type Detection</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Auto-infers currencies, ISO dates, and sanitized phone formats.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom User Profile Section */}
      <div className="p-3 border-t border-navy-800 relative">
        <button
          type="button"
          onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
          className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-navy-800 text-left transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-teal/20 border border-teal/40 text-teal flex items-center justify-center font-bold text-xs flex-shrink-0">
              {settings.userName.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="truncate">
              <p className="text-xs font-medium text-white truncate leading-tight">
                {settings.userName}
              </p>
              <p className="text-[10px] text-slate-400 truncate leading-tight mt-0.5">
                {settings.userRole}
              </p>
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
        </button>

        {isUserMenuOpen && (
          <div className="absolute bottom-16 left-3 right-3 bg-navy-800 border border-navy-700 rounded-lg shadow-dropdown z-40 py-1 text-xs">
            <div className="px-3 py-2 border-b border-navy-700">
              <p className="font-semibold text-white truncate">{settings.userName}</p>
              <p className="text-[10px] text-slate-400 truncate">{settings.userEmail}</p>
            </div>
            <NavLink
              to="/app/settings"
              onClick={() => {
                setIsUserMenuOpen(false);
                setIsMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2 px-3 py-2 hover:bg-navy-700 text-slate-200 transition-colors"
            >
              <User className="w-3.5 h-3.5 text-teal" />
              <span>User Profile</span>
            </NavLink>
            <div
              onClick={() => {
                setIsUserMenuOpen(false);
                addToast('Session refreshed', 'info');
              }}
              className="flex items-center gap-2 px-3 py-2 hover:bg-navy-700 text-slate-200 cursor-pointer transition-colors"
            >
              <Shield className="w-3.5 h-3.5 text-slate-400" />
              <span>Security & 2FA</span>
            </div>
            <div className="border-t border-navy-700 my-1" />
            <div
              onClick={() => {
                setIsUserMenuOpen(false);
                addToast('Demonstration session active', 'info');
              }}
              className="flex items-center gap-2 px-3 py-2 hover:bg-navy-700 text-rose-400 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 h-screen fixed inset-y-0 left-0 z-30">
        {navContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
