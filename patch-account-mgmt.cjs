const fs = require('fs');
let code = fs.readFileSync('./components/admin/AccountManagement.tsx', 'utf8');

code = code.replace(
  'import { motion, AnimatePresence } from "motion/react";',
  'import { motion, AnimatePresence } from "motion/react";\nimport { UserType, User } from "../../types";\nimport { Plus } from "lucide-react";'
);

code = code.replace(
  'const { accountStatuses, toggleUserStatus, updateDriverCapacity, showToast, userProfiles } = useApp();',
  'const { accountStatuses, toggleUserStatus, updateDriverCapacity, showToast, userProfiles, addUserProfile } = useApp();\n  const [isAddModalOpen, setIsAddModalOpen] = useState(false);\n  const [newUserForm, setNewUserForm] = useState({ name: "", phone: "", type: "STANDARD" as "STANDARD" | "DRIVER" | "INSTITUTION" });'
);

const buttonAdd = `
          </div>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors"
          >
            <Plus size={16} /> Add User
          </button>
        </div>
`;

code = code.replace(
  '</div>\n        </div>',
  buttonAdd
);

const modalAdd = `
      {/* Add User Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-md w-full relative overflow-hidden"
            >
              <h4 className="text-lg font-black tracking-tight text-slate-900 dark:text-white mb-4">
                Add New Account
              </h4>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Name / Company</label>
                  <input type="text" value={newUserForm.name} onChange={e => setNewUserForm({...newUserForm, name: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" placeholder="Full name or Institution name" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                  <input type="tel" value={newUserForm.phone} onChange={e => setNewUserForm({...newUserForm, phone: e.target.value})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm" placeholder="09..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Account Type</label>
                  <select value={newUserForm.type} onChange={e => setNewUserForm({...newUserForm, type: e.target.value as any})} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm">
                    <option value="STANDARD">Standard User</option>
                    <option value="DRIVER">Driver</option>
                    <option value="INSTITUTION">Institution</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-3 justify-end">
                <button onClick={() => setIsAddModalOpen(false)} className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl">Cancel</button>
                <button onClick={() => {
                  if(!newUserForm.name || !newUserForm.phone) return showToast("Name and phone are required", "error");
                  const newId = \`USR_\${Date.now()}\`;
                  const newUser: User = {
                    id: newId,
                    name: newUserForm.name,
                    phoneNumber: newUserForm.phone,
                    type: newUserForm.type === "DRIVER" ? UserType.DRIVER : newUserForm.type === "INSTITUTION" ? UserType.INSTITUTION : UserType.STANDARD,
                    status: "ACTIVE",
                    approvalStatus: newUserForm.type === "STANDARD" ? "APPROVED" : "PENDING",
                    subCity: "N/A"
                  };
                  addUserProfile(newUser);
                  setIsAddModalOpen(false);
                  setNewUserForm({ name: "", phone: "", type: "STANDARD" });
                }} className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl">Create Account</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
`;

code = code.replace(
  '{/* Account Confirmation Modal Dialog */}',
  modalAdd + '\n      {/* Account Confirmation Modal Dialog */}'
);

fs.writeFileSync('./components/admin/AccountManagement.tsx', code);
