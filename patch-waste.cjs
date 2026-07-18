const fs = require('fs');
let code = fs.readFileSync('./pages/CreateWasteOrder.tsx', 'utf8');

code = code.replace(
  'const { user, language, addOrder, isOnline, blackoutZones, showToast, orders, updateUser } = useApp();',
  'const { user, language, addOrder, isOnline, blackoutZones, showToast, orders, updateUser, addTransferScreenshot } = useApp();'
);

code = code.replace(
  'const hasPaidDeposit = (user?.antiSpamDeposit || 0) >= 200;',
  'const hasPaidDeposit = (user?.antiSpamDeposit || 0) >= 200;\n  const [screenshotUrl, setScreenshotUrl] = useState<string>("");\n  const [hasConfirmedTransfer, setHasConfirmedTransfer] = useState(false);\n  const isPendingApproval = user?.type === UserType.INSTITUTION && user?.approvalStatus !== "APPROVED";'
);

code = code.replace(
  'const isDepositUnpaid = isFirstOrder && !hasPaidDeposit;',
  'const isDepositUnpaid = isFirstOrder && user?.type !== UserType.INSTITUTION && (!hasConfirmedTransfer || !screenshotUrl);'
);

// We replace the deposit rendering section. First we find it. Let's just use string replacement on a known chunk.
const startMarker = '{/* Antispam First Order Refundable deposit screen block */}';
const endMarker = '</div>\n                  </div>\n                )}';

const startIndex = code.indexOf(startMarker);
if (startIndex !== -1) {
  const endIndex = code.indexOf(endMarker, startIndex) + endMarker.length;
  
  const replacement = `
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
                {isDepositUnpaid && !isPendingApproval && (
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-blue-800 dark:text-blue-400 uppercase">First Order Verification</h4>
                        <p className="text-[11px] text-blue-700 dark:text-blue-500 mt-1">Please transfer your payment and upload the screenshot.</p>
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-blue-100 dark:border-blue-800/30">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            setScreenshotUrl(URL.createObjectURL(e.target.files[0]));
                          }
                        }}
                        className="text-[10px] w-full mb-3"
                      />
                      <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-3 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={hasConfirmedTransfer}
                          onChange={(e) => setHasConfirmedTransfer(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500 bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700"
                        />
                        I have completed the transfer
                      </label>
                    </div>
                  </div>
                )}
  `;
  
  code = code.substring(0, startIndex) + replacement + code.substring(endIndex);
}

code = code.replace(
  'disabled={isSubmitting || isDepositUnpaid || isSuccess || user?.status === "PENDING_APPROVAL"}',
  'disabled={isSubmitting || isDepositUnpaid || isPendingApproval || isSuccess || user?.status === "PENDING_APPROVAL"}'
);

code = code.replace(
  '        addOrder(newOrder);',
  '        addOrder(newOrder);\n        if (isDepositUnpaid && screenshotUrl && user) {\n          addTransferScreenshot({\n            id: Date.now().toString(),\n            userId: user.id,\n            orderId: newOrder.id,\n            imageUrl: screenshotUrl,\n            status: "PENDING",\n            amount: 200,\n            createdAt: Date.now()\n          });\n          updateUser({ antiSpamDeposit: 200 });\n        }'
);

fs.writeFileSync('./pages/CreateWasteOrder.tsx', code);
