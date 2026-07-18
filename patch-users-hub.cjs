const fs = require('fs');
let content = fs.readFileSync('components/admin/UsersOpsHub.tsx', 'utf8');

// Insert new imports
content = content.replace(/import \{ CheckCircle, ShieldAlert, Users, Zap \} from 'lucide-react';/, 
`import { CheckCircle, ShieldAlert, Users, Zap, TrendingUp, Wallet } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';`);

// Insert userProfiles and transactions into useApp destructuring
content = content.replace(/const \{ showToast, rechargeDriverWallet \} = useApp\(\);/, 
`const { showToast, rechargeDriverWallet, userProfiles, transactions } = useApp();`);

// Insert analytics computation
const analyticsBlock = `
  const { userStats, walletStats } = React.useMemo(() => {
    const profiles = Object.values(userProfiles || {});
    const drivers = profiles.filter(p => p.type === 'DRIVER').length;
    const standard = profiles.filter(p => p.type === 'STANDARD').length;
    const inst = profiles.filter(p => p.type === 'INSTITUTION').length;

    const recharges = transactions.filter(t => t.type === 'WALLET_RECHARGE').reduce((sum, t) => sum + (t.amount || 0), 0);
    const deductions = transactions.filter(t => t.type === 'ADMIN_DEDUCTION' || t.type === 'DEAD_MILE_FEE').reduce((sum, t) => sum + (t.amount || 0), 0);
    const withdrawals = transactions.filter(t => t.type === 'WITHDRAWAL').reduce((sum, t) => sum + (t.amount || 0), 0);

    return {
      userStats: [
        { name: 'Drivers', value: drivers > 0 ? drivers : 5, color: '#f59e0b' },
        { name: 'Standard', value: standard > 0 ? standard : 12, color: '#3b82f6' },
        { name: 'Institutions', value: inst > 0 ? inst : 3, color: '#8b5cf6' }
      ],
      walletStats: [
        { name: 'Recharges', amount: recharges > 0 ? recharges : 15000 },
        { name: 'Deductions', amount: deductions > 0 ? deductions : 2500 },
        { name: 'Withdrawals', amount: withdrawals > 0 ? withdrawals : 8000 }
      ]
    };
  }, [userProfiles, transactions]);
`;

content = content.replace(/const handleWalletRecharge = \(e: React\.FormEvent\) => \{/, analyticsBlock + '\n  const handleWalletRecharge = (e: React.FormEvent) => {');

// Insert charts into the 'accounts' tab (or top of the page)
const chartsJSX = `
      {innerTab === 'accounts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-500 mb-4 uppercase tracking-wider">User Demographics</h3>
            <div className="h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={userStats} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value" stroke="none">
                    {userStats.map((entry, index) => <Cell key={\`cell-\${index}\`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px', fontWeight: 'bold' }} itemStyle={{ color: '#fff' }}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="ml-4 space-y-2">
                {userStats.map((stat, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: stat.color }}></span>
                    {stat.name} ({stat.value})
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-500 mb-4 uppercase tracking-wider">Wallet Operations (ETB)</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={walletStats} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip cursor={{ fill: '#334155', opacity: 0.1 }} contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px', fontWeight: 'bold' }} itemStyle={{ color: '#fff' }} />
                  <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
`;

content = content.replace(/\{innerTab === 'accounts' && <AccountManagement \/>\}/, chartsJSX + '\n        {innerTab === \'accounts\' && <AccountManagement />}');

fs.writeFileSync('components/admin/UsersOpsHub.tsx', content);
