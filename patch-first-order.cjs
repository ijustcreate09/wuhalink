const fs = require('fs');

const files = ['./pages/CreateWaterOrder.tsx', './pages/CreateWasteOrder.tsx'];

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let code = fs.readFileSync(file, 'utf8');

  // Change isDepositUnpaid condition
  code = code.replace(/const isDepositUnpaid = isFirstOrder && user\?\.type !== UserType\.INSTITUTION && \(\!hasConfirmedTransfer \|\| \!screenshotUrl\);/g, "const isDepositUnpaid = isFirstOrder && user?.type !== UserType.INSTITUTION && !hasConfirmedTransfer;");

  // Replace the UI block
  const oldUIBlock = /\{isDepositUnpaid && \!isPendingApproval && \(\s*<div className="p-4 bg-blue-50[\s\S]*?I have completed the transfer\s*<\/label>\s*<\/div>\s*<\/div>\s*\)\}/;

  const newUIBlock = `{isDepositUnpaid && !isPendingApproval && (
                  <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-rose-800 dark:text-rose-400 uppercase tracking-wide">Spam Prevention Guarantee</h4>
                        <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-1.5 leading-relaxed font-semibold">
                          To authorize prompt logistics dispatch on your very first order, CBE requires a fully refundable deposit of 200 ETB. This is deducted directly from your driver's cash payment.
                        </p>
                      </div>
                    </div>
                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 text-slate-300">
                      <p className="text-xs font-bold text-white mb-2">Authorize transfer channels:</p>
                      <ul className="list-disc pl-4 text-[11px] space-y-1 mb-4 font-mono">
                        <li>Telebirr wallet: 0911234567</li>
                        <li>CBE Birr transfer: 1000123456789</li>
                      </ul>
                      
                      {!screenshotUrl ? (
                         <>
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
                            <button
                              type="button"
                              disabled
                              className="w-full bg-slate-800 text-slate-500 font-bold py-3 rounded-xl text-xs transition-colors cursor-not-allowed"
                            >
                              PLEASE UPLOAD SCREENSHOT FIRST
                            </button>
                         </>
                      ) : (
                         <button
                           type="button"
                           onClick={() => setHasConfirmedTransfer(true)}
                           className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl text-xs transition-colors"
                         >
                           I HAVE TRANSFERRED 200 ETB
                         </button>
                      )}
                    </div>
                  </div>
                )}`;

  code = code.replace(oldUIBlock, newUIBlock);
  fs.writeFileSync(file, code);
}
