import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Toast from '../common/Toast';
import CustomerDrawer from '../drawers/CustomerDrawer';
import ImportDrawer from '../drawers/ImportDrawer';

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-surface-bg flex">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Workspace Area (offset by 16rem / 64 on desktop) */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Sticky Topbar */}
        <Topbar />

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Slide-over Drawers & Toast Notifications */}
      <CustomerDrawer />
      <ImportDrawer />
      <Toast />
    </div>
  );
}
