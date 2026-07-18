const fs = require('fs');

function updateFile(filePath) {
  let code = fs.readFileSync(filePath, 'utf8');

  const oldBlock = `{isPendingApproval && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-amber-800 dark:text-amber-400 uppercase">Pending Approval</h4>
                        <p className="text-[11px] text-amber-700 dark:text-amber-500 mt-1">Your institution account is awaiting admin approval.</p>
                      </div>
                    </div>
                  </div>
                )}`;

  const newBlock = `{user?.type === UserType.INSTITUTION && user?.approvalStatus !== 'APPROVED' && user?.approvalStatus !== 'REJECTED' && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-amber-800 dark:text-amber-400 uppercase">Approval Required</h4>
                        <p className="text-[11px] text-amber-700 dark:text-amber-500 mt-1 mb-2">You must be approved by an administrator to start ordering.</p>
                        <button type="button" onClick={() => { showToast("Application for approval submitted to Admin!", "success"); updateUser({ approvalStatus: 'PENDING' }); }} className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 rounded-xl text-xs transition-colors">Apply for Approval</button>
                      </div>
                    </div>
                  </div>
                )}`;

  code = code.replace(oldBlock, newBlock);
  fs.writeFileSync(filePath, code);
}

updateFile('./pages/CreateWaterOrder.tsx');
updateFile('./pages/CreateWasteOrder.tsx');
