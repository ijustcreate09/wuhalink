const fs = require('fs');

const code = `import React, { useState, useMemo, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { Users, Search, AlertTriangle, Plus, ShieldCheck, UserCheck, UserX, Truck, Edit2, Check, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { UserType, User } from "../../types";

const AccountManagement: React.FC = () => {
  const { accountStatuses, toggleUserStatus, showToast, userProfiles, addUserProfile } = useApp();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    phone: "",
    password: "",
    woreda: "",
    tin: "",
    plateNumber: "",
    capacity: "",
    nationalId: "",
    deposit: "",
    type: "STANDARD" as "STANDARD" | "DRIVER" | "INSTITUTION"
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    currentStatus: "ACTIVE" | "SUSPENDED";
    reason: string;
  } | null>(null);

  useEffect(() => {
    const prefill = localStorage.getItem("admin_search_prefill");
    if (prefill) {
      setSearchTerm(prefill);
      localStorage.removeItem("admin_search_prefill");
    }
  }, [userProfiles]);

  const realAccounts = useMemo(() => {
    return Object.values(userProfiles).map((p: any) => ({
      id: p.id,
      name: p.name,
      phone: p.phoneNumber,
      type: p.type || "STANDARD",
      initialCapacity: p.tankCapacity || p.driverCapacity || 0,
      initialBalance: p.balance || p.walletBalance || 0,
    }));
  }, [userProfiles]);

  const handleConfirmAction = () => {
    if (!confirmModal) return;
    const { userId, reason } = confirmModal;
    toggleUserStatus(userId, reason);
    setConfirmModal(null);
    showToast(\`Account status updated successfully.\`, "success");
  };

  const handleCreateUser = () => {
    // Validation
    if (!newUserForm.name || !newUserForm.phone || !newUserForm.password || !newUserForm.woreda) {
      return showToast("Please fill all required basic fields.", "error");
    }
    
    // Check duplicates
    const allProfiles = Object.values(userProfiles);
    const phoneExists = allProfiles.find(p => p.phoneNumber === newUserForm.phone);
    if (phoneExists) {
      return showToast("Phone number already exists in the system.", "error");
    }

    if (newUserForm.type === "DRIVER") {
      if (!newUserForm.plateNumber || !newUserForm.capacity || !newUserForm.nationalId || !newUserForm.deposit) {
        return showToast("Please fill all driver-specific fields.", "error");
      }
      const plateExists = allProfiles.find(p => p.carNumber === newUserForm.plateNumber);
      if (plateExists) {
        return showToast("Plate number already exists.", "error");
      }
    }

    if (newUserForm.type === "INSTITUTION") {
      if (!newUserForm.tin) {
        return showToast("TIN is required for Institutions.", "error");
      }
      const tinExists = allProfiles.find(p => p.tinNumber === newUserForm.tin);
      if (tinExists) {
         return showToast("TIN number already exists.", "error");
      }
    }

    const newId = \`user-\${newUserForm.phone}\`;
    
    const newUser: User = {
      id: newId,
      name: newUserForm.name,
      phoneNumber: newUserForm.phone,
      type: newUserForm.type === "DRIVER" ? UserType.DRIVER : newUserForm.type === "INSTITUTION" ? UserType.INSTITUTION : UserType.STANDARD,
      status: "ACTIVE",
      approvalStatus: newUserForm.type === "STANDARD" ? "APPROVED" : "PENDING",
      woreda: newUserForm.woreda,
      walletBalance: newUserForm.type === "DRIVER" ? Number(newUserForm.deposit) : 0,
      subCity: "N/A"
    };

    if (newUserForm.type === "DRIVER") {
      newUser.carNumber = newUserForm.plateNumber;
      newUser.driverCapacity = Number(newUserForm.capacity);
      // We don't have a specific field for national ID in User interface, but we can store it
      // if needed, or just validate it. We'll add it as a dynamically added property or ignore storing.
    } else if (newUserForm.type === "INSTITUTION") {
      newUser.tinNumber = newUserForm.tin;
      newUser.companyName = newUserForm.name;
    }

    // Save password in auth db
    const allUsersAuth = JSON.parse(localStorage.getItem("all_users_auth") || "{}");
    allUsersAuth[newUserForm.phone] = { password: newUserForm.password, id: newId, type: newUser.type };
    localStorage.setItem("all_users_auth", JSON.stringify(allUsersAuth));
    
    // Save balance
    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
    balances[newId] = newUser.walletBalance;
    localStorage.setItem("user_balances", JSON.stringify(balances));

    addUserProfile(newUser);
    setIsAddModalOpen(false);
    setNewUserForm({ name: "", phone: "", password: "", woreda: "", tin: "", plateNumber: "", capacity: "", nationalId: "", deposit: "", type: "STANDARD" });
    showToast("Account successfully created!", "success");
  };

  const filtered = realAccounts.filter(a => 
    a.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.id?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.phone?.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="text-blue-500" size={20} /> Account Registry
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">View, search, and securely manage platform access control credentials.</p>
          </div>
          <div className="relative w-full md:w-64">
             <Search className="absolute left-3.5 top-2.5 text-slate-400" size={16} />
             <input
               type="text"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               placeholder="Search by name, ID, phone..."
               className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-white font-extrabold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
             />                    
          </div>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors"
          >
            <Plus size={16} /> Add Account
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600 dark:text-slate-400">
            <thead className="bg-slate-50/80 dark:bg-slate-900/85 text-slate-400 uppercase text-[10px] font-bold tracking-widest sticky top-0 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="p-4 rounded-tl-xl">Account</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Type</th>
                <th className="p-4">Status</th>
                <th className="p-4 rounded-tr-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900">
              {filtered.map(acc => {
                const status = accountStatuses[acc.id] || accountStatuses[acc.phone] || { status: 'ACTIVE' };
                const isSuspended = status.status === 'SUSPENDED';

                return (
                  <tr key={acc.id} className="hover:bg-slate-50/45 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="text-slate-900 dark:text-white font-black text-xs">{acc.name}</span>
                        <span className="text-[10px] font-mono text-slate-400 mt-0.5">{acc.id}</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs text-slate-500">{acc.phone}</td>
                    <td className="p-4">
                      <span className={\`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wide \${
                        acc.type === 'DRIVER' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400' :
                        acc.type === 'INSTITUTION' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400' :
                        'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }\`}>
                        {acc.type === 'DRIVER' && <Truck size={12} />}
                        {acc.type === 'INSTITUTION' && <ShieldCheck size={12} />}
                        {acc.type === 'STANDARD' && <Users size={12} />}
                        {acc.type}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={\`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wide \${
                        isSuspended 
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                      }\`}>
                        {isSuspended ? <UserX size={12} /> : <UserCheck size={12} />}
                        {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                      </span>
                    </td>
                    <td className="p-4">
                       <button
                         onClick={() => setConfirmModal({
                           isOpen: true,
                           userId: acc.id,
                           userName: acc.name,
                           currentStatus: isSuspended ? 'SUSPENDED' : 'ACTIVE',
                           reason: ''
                         })}
                         className={\`px-3 py-1.5 rounded-lg text-xs font-bold transition-all \${
                           isSuspended
                             ? 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                             : 'bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400'
                         }\`}
                       >
                         {isSuspended ? 'Reactivate' : 'Suspend'}
                       </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 font-bold text-xs">
                    No accounts found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-md w-full relative overflow-hidden my-8"
            >
              <h4 className="text-lg font-black tracking-tight text-slate-900 dark:text-white mb-4">
                Add New Account
              </h4>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Account Type</label>
                  <select value={newUserForm.type} onChange={e => setNewUserForm({...newUserForm, type: e.target.value as any})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none">
                    <option value="STANDARD">Standard User</option>
                    <option value="DRIVER">Driver</option>
                    <option value="INSTITUTION">Institution (B2B)</option>
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Name / Company</label>
                    <input type="text" value={newUserForm.name} onChange={e => setNewUserForm({...newUserForm, name: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="Full name or Institution name" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                    <input type="tel" value={newUserForm.phone} onChange={e => setNewUserForm({...newUserForm, phone: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="09..." />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Password</label>
                    <input type="password" value={newUserForm.password} onChange={e => setNewUserForm({...newUserForm, password: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="***" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Woreda</label>
                    <input type="text" value={newUserForm.woreda} onChange={e => setNewUserForm({...newUserForm, woreda: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="e.g. 02" />
                  </div>
                </div>

                {newUserForm.type === 'INSTITUTION' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">TIN Number</label>
                    <input type="text" value={newUserForm.tin} onChange={e => setNewUserForm({...newUserForm, tin: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="Tax Identification Number" />
                  </div>
                )}

                {newUserForm.type === 'DRIVER' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Plate Number</label>
                      <input type="text" value={newUserForm.plateNumber} onChange={e => setNewUserForm({...newUserForm, plateNumber: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="Plate #" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Capacity (L)</label>
                      <input type="number" value={newUserForm.capacity} onChange={e => setNewUserForm({...newUserForm, capacity: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="e.g. 5000" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">National ID #</label>
                      <input type="text" value={newUserForm.nationalId} onChange={e => setNewUserForm({...newUserForm, nationalId: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="ID Number" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Deposit (Birr)</label>
                      <input type="number" value={newUserForm.deposit} onChange={e => setNewUserForm({...newUserForm, deposit: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none" placeholder="e.g. 3000" />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 justify-end">
                <button onClick={() => setIsAddModalOpen(false)} className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl">Cancel</button>
                <button onClick={handleCreateUser} className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all active:scale-95">Create Account</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Account Confirmation Modal Dialog */}
      <AnimatePresence>
        {confirmModal && confirmModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-md w-full relative overflow-hidden"
            >
              <div className="flex items-center gap-3 mb-4 text-rose-500 dark:text-rose-400">
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/30 rounded-2xl"><AlertTriangle size={24} /></div>
                <h4 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  {confirmModal.currentStatus === 'ACTIVE' ? \`Suspend Account?\` : \`Reactivate Account?\`}
                </h4>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4 font-semibold space-y-1">
                <p>You are about to modify access permissions for <span className="font-extrabold text-slate-900 dark:text-white underline">{confirmModal.userName}</span> ({confirmModal.userId}).</p>
                {confirmModal.currentStatus === 'ACTIVE' ? (
                  <p className="text-red-500 font-extrabold">Warning: Suspension will immediately prevent this user from placing water orders, accepting dispatches, or executing wallet withdrawals.</p>
                ) : (
                  <p className="text-emerald-500 font-extrabold">Reactivating this account will restore standard water request, waste dispatch, and wallet services.</p>
                )}
              </div>
              <div className="mb-6">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Specify Reason:</label>
                <input 
                  type="text"
                  value={confirmModal.reason}
                  onChange={(e) => setConfirmModal({ ...confirmModal, reason: e.target.value })}
                  placeholder="Compliance infraction detail..."
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
                  required
                />
              </div>
              <div className="flex items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  className={\`px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-lg active:scale-95 transition-all \${
                    confirmModal.currentStatus === 'ACTIVE' 
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20' 
                      : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                  }\`}
                >
                  Yes, Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AccountManagement;
`

fs.writeFileSync('./components/admin/AccountManagement.tsx', code);
