import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import AppLayout from './components/layout/AppLayout';
import Overview from './pages/Overview';
import NewImport from './pages/NewImport';
import SourceSchema from './pages/SourceSchema';
import DestinationSelection from './pages/DestinationSelection';
import SchemaMapping from './pages/SchemaMapping';
import Transformations from './pages/Transformations';
import ValidationReview from './pages/ValidationReview';
import ExportReview from './pages/ExportReview';
import DataPreview from './pages/DataPreview';
import ImportHistory from './pages/ImportHistory';
import Customers from './pages/Customers';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<LandingPage />} />

      {/* Internal ClientSync SaaS Dashboard */}
      <Route path="/app" element={<AppLayout />}>
        <Route index element={<Overview />} />
        <Route path="overview" element={<Navigate to="/app" replace />} />
        <Route path="import" element={<NewImport />} />
        <Route path="source-schema" element={<SourceSchema />} />
        <Route path="destination" element={<DestinationSelection />} />
        <Route path="mapping" element={<SchemaMapping />} />
        <Route path="transformations" element={<Transformations />} />
        <Route path="validation" element={<ValidationReview />} />
        <Route path="export" element={<ExportReview />} />
        <Route path="preview" element={<DataPreview />} />
        <Route path="history" element={<ImportHistory />} />
        <Route path="customers" element={<Customers />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Fallback redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
