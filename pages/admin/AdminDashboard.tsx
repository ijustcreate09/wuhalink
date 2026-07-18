import React, { useState } from 'react';
import AdminLayout from '../../components/layouts/AdminLayout';
import OrderTable from '../../components/admin/OrderTable';
import DemoControls from '../../components/admin/DemoControls';
import BlackoutMonitor from '../../components/admin/BlackoutMonitor';
import AuditLogs from '../../components/admin/AuditLogs';
import WoredaWarsAdmin from '../../components/admin/WoredaWarsAdmin';
import UsersOpsHub from '../../components/admin/UsersOpsHub';
import DashboardAnalytics from '../../components/admin/DashboardAnalytics';

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardAnalytics />;
      case 'users-ops':
        return <UsersOpsHub />;
      case 'orders':
        return <OrderTable />;
      case 'woreda-wars':
        return <WoredaWarsAdmin />;
      case 'audit':
        return <AuditLogs />;
      case 'blackout':
        return <BlackoutMonitor />;
      case 'demo':
        return <DemoControls />;
      default:
        return <DashboardAnalytics />;
    }
  };

  return (
    <AdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {renderContent()}
    </AdminLayout>
  );
};

export default AdminDashboard;
