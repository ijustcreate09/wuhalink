const fs = require('fs');
let code = fs.readFileSync('./pages/CreateWaterOrder.tsx', 'utf8');

const replacement = `
                {user?.type === UserType.INSTITUTION && user?.approvalStatus === "REJECTED" && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-red-800 dark:text-red-400 uppercase">Application Rejected</h4>
                        <p className="text-[11px] text-red-700 dark:text-red-500 mt-1 mb-2">Your previous application was rejected. Please review and reapply.</p>
                        <button type="button" onClick={() => { updateUser({ approvalStatus: 'PENDING' }); showToast("Application resubmitted!", "success"); }} className="w-full bg-red-600 text-white font-bold py-2 rounded-xl text-xs">Re-Apply for Approval</button>
                      </div>
                    </div>
                  </div>
                )}
                {isPendingApproval && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-amber-800 dark:text-amber-400 uppercase">Pending Approval</h4>
                        <p className="text-[11px] text-amber-700 dark:text-amber-500 mt-1">Your institution account is awaiting admin approval.</p>
                      </div>
                    </div>
                  </div>
                )}
`;

code = code.replace(
  /{\s*isPendingApproval && \(\s*<div className="p-4 bg-amber-50[\s\S]*?<\/div>\s*\)\s*}/,
  replacement
);

code = code.replace(
  'disabled={isSubmitting || isDepositUnpaid || isPendingApproval || isSuccess || user?.status === "PENDING_APPROVAL"}',
  'disabled={isSubmitting || isDepositUnpaid || isPendingApproval || isSuccess || user?.status === "PENDING_APPROVAL" || user?.approvalStatus === "REJECTED"}'
);

fs.writeFileSync('./pages/CreateWaterOrder.tsx', code);
