const fs = require('fs');
let content = fs.readFileSync('components/admin/OrderTable.tsx', 'utf8');

// Replace tabs
const newTabs = `<button
            onClick={() => setActiveTab(OrderType.WATER)}
            className={\`flex-1 py-2.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-300 \${
              activeTab === OrderType.WATER
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
            }\`}
          >
            Water
          </button>
          <button
            onClick={() => setActiveTab(OrderType.WASTE)}
            className={\`flex-1 py-2.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-300 \${
              activeTab === OrderType.WASTE
                ? 'bg-green-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
            }\`}
          >
            Solid Waste
          </button>
          <button
            onClick={() => setActiveTab(OrderType.LIQUID_WASTE)}
            className={\`flex-1 py-2.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-300 \${
              activeTab === OrderType.LIQUID_WASTE
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
            }\`}
          >
            Sewage
          </button>
          <button
            onClick={() => setActiveTab(OrderType.EVENT)}
            className={\`flex-1 py-2.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all duration-300 \${
              activeTab === OrderType.EVENT
                ? 'bg-orange-600 text-white shadow-md'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
            }\`}
          >
            Events
          </button>`;

content = content.replace(/<button\s*onClick=\{\(\) => setActiveTab\(OrderType\.WATER\)\}[\s\S]*?Waste\s*<\/button>/m, newTabs);

fs.writeFileSync('components/admin/OrderTable.tsx', content);
