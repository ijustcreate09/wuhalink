import React, { useState, useEffect } from 'react';
import { UserType, User, OrderStatus } from '../../types';
import { useApp } from '../../context/AppContext';
import { CheckCircle, XCircle, FileCheck, Search, Image as ImageIcon, Save } from 'lucide-react';

type ApplicationType = 'Driver' | 'Institution' | 'Customer';

const DriverApproval: React.FC = () => {
  const { showToast, logAdminAction, userProfiles, transferScreenshots, updateScreenshotStatus, updateUser, orders, modifyOrder } = useApp();
  const [activeTab, setActiveTab] = useState<ApplicationType>('Driver');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  const pendingUsers = Object.values(userProfiles || {}).filter(u => u.approvalStatus === 'PENDING' || u.status === 'PENDING_APPROVAL');
  const drivers = pendingUsers.filter(u => u.type === UserType.DRIVER);
  const institutions = pendingUsers.filter(u => u.type === UserType.INSTITUTION);
  const screenshots = (transferScreenshots || []).filter(s => s.status === 'PENDING');

  const getList = () => {
    if (activeTab === 'Driver') return drivers;
    if (activeTab === 'Institution') return institutions;
    return screenshots;
  };

  const handleRejectUser = async (user: User) => {
    updateUser({ ...user, approvalStatus: 'REJECTED' });
    showToast(`${user.type} rejected!`, 'info');
    logAdminAction('reject_user', user.id, 'Rejected');
    setSelectedAppId(null);
  };

  const handleApproveScreenshot = (screenshotId: string, orderId: string) => {
    updateScreenshotStatus(screenshotId, 'APPROVED');
    showToast('Screenshot approved. Order proceeds normally.', 'success');
    setSelectedAppId(null);
  };

  const handleRejectScreenshot = (screenshotId: string, orderId: string) => {
    updateScreenshotStatus(screenshotId, 'REJECTED');
    const order = orders.find(o => o.id === orderId);
    if(order) {
       logAdminAction('reject_screenshot', order.creatorId, `Order ${orderId} cancelled due to bad screenshot`);
       modifyOrder(orderId, { status: OrderStatus.CANCELLED });
    }
    showToast('Screenshot rejected. Associated order cancelled.', 'info');
    setSelectedAppId(null);
  };

  const renderSelectedView = () => {
    if (!selectedAppId) {
      return (
        <div className="flex-grow flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 p-8 text-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
          <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-full mb-4">
             <FileCheck size={32} className="text-slate-500" />
          </div>
          <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">No Application Selected</p>
          <p className="text-sm">Select an application from the queue to review their documents</p>
        </div>
      );
    }

    if (activeTab === 'Customer') {
      const ts = screenshots.find(s => s.id === selectedAppId);
      if (!ts) return null;
      const user = userProfiles[ts.userId];
      return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col p-6">
           <h3 className="text-lg font-bold mb-4 text-slate-800 dark:text-slate-200">Transfer Screenshot</h3>
           <p className="text-sm font-semibold mb-2">User: {user?.name || ts.userId}</p>
           <p className="text-sm font-semibold mb-4">Amount: {ts.amount} ETB</p>
           <img src={ts.imageUrl} alt="Transfer Proof" className="w-full max-w-sm rounded-lg border mb-4" />
           <div className="flex gap-3 mt-4">
             <button onClick={() => handleRejectScreenshot(ts.id, ts.orderId)} className="flex-1 py-3 flex items-center justify-center gap-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-bold">
               <XCircle size={18} /> Reject
             </button>
             <button onClick={() => handleApproveScreenshot(ts.id, ts.orderId)} className="flex-1 py-3 flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold">
               <CheckCircle size={18} /> Approve
             </button>
           </div>
        </div>
      );
    }

    const app = getList().find((u: any) => u.id === selectedAppId) as User;
    if (!app) return null;

    return <ApplicationReviewForm app={app} onReject={() => handleRejectUser(app)} />;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          {(['Driver', 'Institution', 'Customer'] as ApplicationType[]).map((tab) => {
            const count = tab === 'Driver' ? drivers.length : tab === 'Institution' ? institutions.length : screenshots.length;
            return (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setSelectedAppId(null); }}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  activeTab === tab
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab === 'Customer' ? 'Transfer Screenshots' : `${tab}s`}
                {count > 0 && (
                  <span className="ml-2 bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300 px-1.5 py-0.5 rounded-full text-[10px]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col h-[600px] overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800">
             <div className="relative">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
               <input type="text" placeholder="Search queue..." className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm" />
             </div>
          </div>
          <div className="flex-grow overflow-y-auto p-2 space-y-2">
            {getList().length === 0 ? (
              <p className="text-center text-slate-400 text-sm mt-10">No {activeTab.toLowerCase()} applications found.</p>
            ) : (
              getList().map((item: any) => (
                <div 
                  key={item.id} 
                  onClick={() => setSelectedAppId(item.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex justify-between items-center ${
                    selectedAppId === item.id 
                      ? 'bg-blue-50 border-blue-200' 
                      : 'border-slate-100 hover:border-blue-100 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <h4 className="font-bold text-sm text-slate-800">
                      {activeTab === 'Customer' ? (userProfiles[item.userId]?.name || `Customer (ID: ${item.userId})`) : item.name}
                    </h4>
                    <p className="text-[11px] text-slate-500">{activeTab === 'Customer' ? 'Screenshot Uploaded' : item.phoneNumber}</p>
                  </div>
                  {activeTab === 'Customer' && <ImageIcon size={16} className="text-slate-400" />}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          {renderSelectedView()}
        </div>
      </div>
    </div>
  );
};

const Section = ({ title, children }: any) => (
  <div className="mb-6">
    <h4 className="font-bold text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">{title}</h4>
    <div className="grid grid-cols-2 gap-4">
      {children}
    </div>
  </div>
);

const Input = ({ label, name, value, onChange, type = "text", disabled = false }: any) => (
  <div>
    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">{label}</label>
    <input 
      type={type} 
      name={name} 
      value={value} 
      onChange={onChange} 
      disabled={disabled}
      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
    />
  </div>
);

const Checkbox = ({ id, label, checked, onChange }: any) => (
  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer mb-2">
    <input 
      type="checkbox" 
      checked={checked} 
      onChange={() => onChange(id)}
      className="rounded text-blue-600 focus:ring-blue-500 bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700"
    />
    {label}
  </label>
);

const ApplicationReviewForm: React.FC<{ app: User, onReject: () => void }> = ({ app, onReject }) => {
  const { updateUser, showToast, logAdminAction } = useApp();
  
  const [formData, setFormData] = useState({
    name: app.name || '',
    phoneNumber: app.phoneNumber || '',
    woreda: app.woreda || '',
    subCity: app.subCity || '',
    nationalId: app.nationalId || '',
    carNumber: app.carNumber || '',
    driverCapacity: app.driverCapacity || 5000,
    walletBalance: app.walletBalance || 0,
    entityName: app.entityName || '',
    contactPhone: app.contactPhone || '',
    licenseNumber: app.licenseNumber || '',
    tinNumber: app.tinNumber || '',
    email: app.email || '',
    password: app.password || '*** Locked / Encrypted ***',
  });

  const [checks, setChecks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFormData({
      name: app.name || '',
      phoneNumber: app.phoneNumber || '',
      woreda: app.woreda || '',
      subCity: app.subCity || '',
      nationalId: app.nationalId || '',
      carNumber: app.carNumber || '',
      driverCapacity: app.driverCapacity || 5000,
      walletBalance: app.walletBalance || 0,
      entityName: app.entityName || '',
      contactPhone: app.contactPhone || '',
      licenseNumber: app.licenseNumber || '',
      tinNumber: app.tinNumber || '',
      email: app.email || '',
      password: app.password || '*** Locked / Encrypted ***',
    });
    setChecks({});
  }, [app]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheck = (key: string) => {
    setChecks(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApprove = () => {
    if (app.type === 'DRIVER') {
      if (!checks.license || !checks.libre || !checks.gps) {
        showToast("Please complete all checklist items.", "error");
        return;
      }
    } else {
      if (!checks.tin || !checks.location || !checks.profile || !checks.compliance) {
        showToast("Please complete all checklist items.", "error");
        return;
      }
    }

    updateUser({ 
      ...app, 
      ...formData,
      approvalStatus: 'APPROVED', 
      status: 'ACTIVE' 
    });
    showToast(`${app.type} approved successfully!`, 'success');
    logAdminAction('verify_user', app.id, 'Approved');
  };

  const handleSaveOnly = () => {
    updateUser({
      ...app,
      ...formData
    });
    showToast("Application data saved.", "success");
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col h-[600px]">
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-start">
        <div>
          <h3 className="font-black text-lg text-slate-900 dark:text-white uppercase">{app.type === 'DRIVER' ? 'DRIVER VERIFICATION & APPROVAL' : 'B2B (INSTITUTION) VERIFICATION & APPROVAL'}</h3>
          <p className="text-sm text-slate-500 font-semibold">{app.phoneNumber}</p>
        </div>
        <span className="text-xs font-bold px-2 py-1 bg-amber-100 text-amber-700 rounded-lg">Pending</span>
      </div>

      <div className="p-5 flex-grow overflow-y-auto">
        {app.type === 'DRIVER' ? (
          <>
            <Section title="1. Account & Personal Details">
              <Input label="Name / Company" name="name" value={formData.name} onChange={handleChange} />
              <Input label="Phone Number" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} />
              <Input label="Woreda" name="woreda" value={formData.woreda} onChange={handleChange} />
              <Input label="Sub-City" name="subCity" value={formData.subCity} onChange={handleChange} />
              <Input label="National ID #" name="nationalId" value={formData.nationalId} onChange={handleChange} />
              <Input label="License Number" name="licenseNumber" value={formData.licenseNumber} onChange={handleChange} />
            </Section>

            <Section title="2. Vehicle & Operations">
              <Input label="Plate Number" name="carNumber" value={formData.carNumber} onChange={handleChange} />
              <Input label="Capacity (L)" name="driverCapacity" type="number" value={formData.driverCapacity} onChange={handleChange} />
            </Section>

            <Section title="3. Financials">
              <Input label="Deposit (Birr)" name="walletBalance" type="number" value={formData.walletBalance} onChange={handleChange} />
            </Section>

            <div className="mb-6">
              <h4 className="font-bold text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">4. Inspection Checklist</h4>
              <p className="text-xs text-slate-500 mb-3">Reviewers must verify that all the following criteria are met before approval.</p>
              <Checkbox id="license" label="Valid Driving License (Grade 4 or higher)" checked={!!checks.license} onChange={handleCheck} />
              <Checkbox id="libre" label="Libre Matches Plate (Verify registration)" checked={!!checks.libre} onChange={handleCheck} />
              <Checkbox id="gps" label="GPS Device Functional (Ensure tracking is active)" checked={!!checks.gps} onChange={handleCheck} />
            </div>
          </>
        ) : (
          <>
            <Section title="1. Primary Account Details">
              <Input label="Name / Company" name="name" value={formData.name} onChange={handleChange} />
              <Input label="TIN Number" name="tinNumber" value={formData.tinNumber} onChange={handleChange} />
              <Input label="Phone Number" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} />
              <Input label="Email (Optional)" name="email" type="email" value={formData.email} onChange={handleChange} />
            </Section>

            <Section title="2. Location Data">
              <Input label="Sub-City" name="subCity" value={formData.subCity} onChange={handleChange} />
              <Input label="Woreda" name="woreda" value={formData.woreda} onChange={handleChange} />
            </Section>

            <div className="mb-6">
              <h4 className="font-bold text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">3. Inspection Checklist</h4>
              <p className="text-xs text-slate-500 mb-3">Reviewer Verification:</p>
              <Checkbox id="tin" label="TIN Number matches official tax registry" checked={!!checks.tin} onChange={handleCheck} />
              <Checkbox id="location" label="Sub-City and Woreda data confirmed" checked={!!checks.location} onChange={handleCheck} />
              <Checkbox id="profile" label="Institutional Profile & Contact details verified" checked={!!checks.profile} onChange={handleCheck} />
              <Checkbox id="compliance" label="Corporate compliance requirements met" checked={!!checks.compliance} onChange={handleCheck} />
            </div>
          </>
        )}
      </div>

      <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex gap-3">
        <button onClick={onReject} className="px-4 py-3 flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 font-bold border border-slate-200">
          <XCircle size={18} /> Reject
        </button>
        <button onClick={handleSaveOnly} className="px-4 py-3 flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold border border-slate-200">
          <Save size={18} /> Save
        </button>
        <button onClick={handleApprove} className="flex-1 py-3 flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold">
          <CheckCircle size={18} /> Approve & Activate
        </button>
      </div>
    </div>
  );
};

export default DriverApproval;
