const fs = require('fs');
let content = fs.readFileSync('components/admin/BlackoutMonitor.tsx', 'utf8');

content = content.replace(/bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 h-full/g, 'bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 h-full shadow-sm');
content = content.replace(/bg-red-900\/40 border-red-500 animate-pulse/g, 'bg-red-50 dark:bg-red-500/10 border-red-500 text-red-600 dark:text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]');
content = content.replace(/bg-slate-700\/50 border-slate-600 hover:border-blue-500/g, 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-700 dark:text-slate-300');
content = content.replace(/bg-red-900\/60/g, 'bg-red-500/10');
content = content.replace(/text-slate-400/g, 'text-slate-500 dark:text-slate-400');
content = content.replace(/text-slate-300/g, 'text-slate-600 dark:text-slate-300');

fs.writeFileSync('components/admin/BlackoutMonitor.tsx', content);
