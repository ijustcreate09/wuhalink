const fs = require('fs');
let content = fs.readFileSync('components/admin/OrderTable.tsx', 'utf8');

content = content.replace(/bg-yellow-900\/30 text-yellow-500/g, 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-500');
content = content.replace(/bg-blue-900\/30 text-blue-500/g, 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-500');
content = content.replace(/bg-orange-900\/30 text-orange-500/g, 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-500');
content = content.replace(/bg-green-900\/30 text-green-500/g, 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-500');
content = content.replace(/bg-slate-700 text-slate-400/g, 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400');

fs.writeFileSync('components/admin/OrderTable.tsx', content);
