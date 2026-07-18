const fs = require('fs');
const content = fs.readFileSync('components/admin/AccountManagement.tsx', 'utf8');

const regex = /const STATIC_ACCOUNTS: PlatformAccount\[\] = \[[\s\S]*?\];/m;

const replacement = `
const AccountManagement: React.FC = () => {
  const { accountStatuses, toggleUserStatus, updateDriverCapacity, showToast } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [reason, setReason] = useState("");
  const [targetId, setTargetId] = useState("");
  const [editingCapacityId, setEditingCapacityId] = useState<string | null>(null);
  const [tempCapacity, setTempCapacity] = useState("");

  const [realAccounts, setRealAccounts] = useState<any[]>([]);

  React.useEffect(() => {
    const profiles = JSON.parse(localStorage.getItem('user_profiles') || '{}');
    const arr = Object.values(profiles).map((p: any) => ({
      id: p.id,
      name: p.name,
      phone: p.phoneNumber,
      type: p.type || "STANDARD",
      initialCapacity: p.tankCapacity || 0,
      initialBalance: p.balance || 0,
    }));
    setRealAccounts(arr);
  }, []);

  const handleToggle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId || !reason) {
      showToast("User ID/Phone and Reason are mandatory.", "error");
      return;
    }
    toggleUserStatus(targetId, reason);
    setTargetId("");
    setReason("");
  };

  const handleQuickStatus = (id: string, currentStatus: string) => {
    toggleUserStatus(id, currentStatus === "ACTIVE" ? "Admin Suspension" : "Admin Reactivation");
  };

  const handleSaveCapacity = (id: string) => {
    if(!tempCapacity) return;
    updateDriverCapacity(id, Number(tempCapacity));
    setEditingCapacityId(null);
    showToast(\`Updated capacity for \${id}\`, "success");
    
    // Update local state to reflect change immediately
    setRealAccounts(prev => prev.map(a => a.id === id ? {...a, initialCapacity: Number(tempCapacity)} : a));
  };

  const filtered = realAccounts.filter(a => 
    a.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.id?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    a.phone?.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="text-blue-400" size={20} /> Account Registry
            </h3>
            <p className="text-slate-400 text-sm mt-1">View and manage all registered platform users.</p>
          </div>
          <div className="relative w-64">
             <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
             <input
               type="text"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               placeholder="Search by name, ID, phone..."
               className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
             />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="bg-slate-900/50 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
              <tr>
                <th className="p-4 rounded-tl-lg">Account</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Type</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {filtered.map(acc => {
                const status = accountStatuses[acc.id] || accountStatuses[acc.phone] || { status: 'ACTIVE' };
                const isSuspended = status.status === 'SUSPENDED';

                return (
                  <tr key={acc.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="text-white font-bold">{acc.name}</span>
                        <span className="text-[10px] font-mono text-slate-500">{acc.id}</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-xs">{acc.phone}</td>
                    <td className="p-4">
                      <span className={\`px-2 py-1 rounded text-[10px] font-bold \${
                        acc.type === 'DRIVER' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 
                        acc.type === 'INSTITUTION' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 
                        'bg-slate-700 text-slate-300'
                      }\`}>
                        {acc.type}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {isSuspended ? (
                          <span className="flex items-center gap-1 text-red-400 text-xs font-bold">
                            <UserX size={14} /> Suspended
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-emerald-400 text-xs font-bold">
                            <UserCheck size={14} /> Active
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                       <button
                         onClick={() => handleQuickStatus(acc.id, status.status)}
                         className={\`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors \${
                           isSuspended 
                             ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400' 
                             : 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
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
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No accounts found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AccountManagement;
`;

const updated = content.replace(/const AccountManagement: React\.FC = \(\) => \{[\s\S]*?(?=export default AccountManagement;)/, replacement).replace(regex, '');

fs.writeFileSync('components/admin/AccountManagement.tsx', updated);
