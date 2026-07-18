const fs = require('fs');

const code = fs.readFileSync('./components/admin/DriverApproval.tsx', 'utf8');

const oldBlock = `<div className="p-5 flex-grow overflow-y-auto">
          <p className="text-sm mb-4">Type: {app.type}</p>
          <p className="text-sm mb-4">Subcity: {app.subCity}</p>
          {app.carNumber && <p className="text-sm mb-4">Plate: {app.carNumber}</p>}
        </div>`;

const newBlock = `<div className="p-5 flex-grow overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 gap-4">
             <div>
               <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Account Type</p>
               <p className="text-sm font-semibold">{app.type}</p>
             </div>
             <div>
               <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Woreda / Subcity</p>
               <p className="text-sm font-semibold">{app.woreda || 'N/A'} / {app.subCity || 'N/A'}</p>
             </div>

             {app.type === 'DRIVER' && (
                <>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Plate Number</p>
                    <p className="text-sm font-semibold">{app.carNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Capacity</p>
                    <p className="text-sm font-semibold">{app.driverCapacity || 'N/A'} L</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Initial Deposit</p>
                    <p className="text-sm font-semibold">{app.walletBalance || 0} ETB</p>
                  </div>
                </>
             )}

             {app.type === 'INSTITUTION' && (
                <>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">TIN Number</p>
                    <p className="text-sm font-semibold">{app.tinNumber || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Company Name</p>
                    <p className="text-sm font-semibold">{app.companyName || app.name || 'N/A'}</p>
                  </div>
                </>
             )}
          </div>
        </div>`;

fs.writeFileSync('./components/admin/DriverApproval.tsx', code.replace(oldBlock, newBlock));
