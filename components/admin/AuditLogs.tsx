import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/dateUtils';
import { exportAuditLogsExcel } from '../../utils/excelExport';
import { Activity, Download, FileText } from 'lucide-react';

const AuditLogs: React.FC = () => {
  const { adminActionLogs, showToast } = useApp();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sortField, setSortField] = React.useState<'timestamp' | 'actionType' | 'adminId' | 'notes'>('timestamp');
  const [sortOrder, setSortOrder] = React.useState<'desc' | 'asc'>('desc');

  const filteredAndSortedLogs = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = adminActionLogs.filter(log => {
      return (
        log.actionType.toLowerCase().includes(q) ||
        (log.adminId && log.adminId.toLowerCase().includes(q)) ||
        (log.notes && log.notes.toLowerCase().includes(q)) ||
        (log.targetUserId && log.targetUserId.toLowerCase().includes(q)) ||
        (log.orderId && log.orderId.toLowerCase().includes(q))
      );
    });

    return filtered.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (aVal === undefined) aVal = '';
      if (bVal === undefined) bVal = '';

      if (typeof aVal === 'string') {
        return sortOrder === 'asc' 
          ? aVal.localeCompare(bVal) 
          : bVal.localeCompare(aVal);
      } else {
        return sortOrder === 'asc' 
          ? (aVal > bVal ? 1 : -1) 
          : (bVal > aVal ? 1 : -1);
      }
    });
  }, [adminActionLogs, searchQuery, sortField, sortOrder]);

  // Group logs by day for superior information density
  const groupedLogs = React.useMemo(() => {
    const groups: { [key: string]: typeof filteredAndSortedLogs } = {};
    filteredAndSortedLogs.forEach(log => {
      const dateKey = new Date(log.timestamp).toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(log);
    });
    return Object.entries(groups);
  }, [filteredAndSortedLogs]);

  const handleSort = (field: 'timestamp' | 'actionType' | 'adminId' | 'notes') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleExportCSV = () => {
    if (adminActionLogs.length === 0) return;
    exportAuditLogsExcel(filteredAndSortedLogs);
    showToast("Audit logs exported to Excel", "success");
  };

  const getActionBadge = (action: string) => {
    const label = action.replace(/_/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    const lower = action.toLowerCase();
    
    if (lower.includes('suspend') || lower.includes('block') || lower.includes('penalty') || lower.includes('deduct') || lower.includes('reject')) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-900">
          {label}
        </span>
      );
    }
    if (lower.includes('approve') || lower.includes('activate') || lower.includes('verify') || lower.includes('recharge') || lower.includes('deposit') || lower.includes('resolve')) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
          {label}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
        {label}
      </span>
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-50 dark:bg-slate-950/10">
        <h2 className="font-bold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
            <Activity className="text-blue-500" size={20} />
            System Audit & Log Management
        </h2>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, ID, notes..."
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-48"
          />
          <button 
              onClick={handleExportCSV}
              className="bg-blue-600 hover:bg-blue-500 text-slate-900 dark:text-white px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
          >
              <Download size={14} /> Export Excel
          </button>
        </div>
      </div>
      
      <div className="overflow-auto flex-grow">
        <table className="w-full text-left text-sm text-slate-500 dark:text-slate-400">
          <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 font-bold uppercase text-[10px] sm:text-xs sticky top-0">
            <tr>
              <th className="p-4 cursor-pointer select-none hover:text-slate-900 dark:text-white" onClick={() => handleSort('timestamp')}>
                Time {sortField === 'timestamp' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-4 cursor-pointer select-none hover:text-slate-900 dark:text-white" onClick={() => handleSort('actionType')}>
                Action {sortField === 'actionType' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-4 cursor-pointer select-none hover:text-slate-900 dark:text-white" onClick={() => handleSort('adminId')}>
                Admin ID {sortField === 'adminId' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-4">Target / Order</th>
              <th className="p-4 hidden sm:table-cell cursor-pointer select-none hover:text-slate-900 dark:text-white" onClick={() => handleSort('notes')}>
                Notes {sortField === 'notes' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-700">
            {groupedLogs.length === 0 ? (
                <tr>
                    <td colSpan={5} className="p-10 text-center">
                        <FileText size={48} className="mx-auto text-slate-600 mb-4" />
                        <p className="text-slate-500">No matching log entries found.</p>
                        <p className="text-xs text-slate-650">Try broadening your search criteria.</p>
                    </td>
                </tr>
            ) : (
                groupedLogs.map(([dateKey, logs]) => (
                  <React.Fragment key={dateKey}>
                    <tr className="bg-slate-50/90 dark:bg-slate-800/80 sticky top-[36px] z-10 border-y border-slate-150 dark:border-slate-850">
                      <td colSpan={5} className="px-4 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider bg-slate-50/95 dark:bg-slate-800/95">
                        🗓️ {dateKey}
                      </td>
                    </tr>
                    {logs.map(log => (
                      <tr key={log.logId} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="p-4 whitespace-nowrap">
                              <div className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                                {new Date(log.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                              </div>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                              {getActionBadge(log.actionType)}
                          </td>
                          <td className="p-4 font-mono text-[10px] text-slate-600 dark:text-slate-300">{log.adminId}</td>
                          <td className="p-4 font-mono text-[10px] text-slate-500">
                              {log.targetUserId && <div>User: <span className="text-slate-600 dark:text-slate-300">{log.targetUserId}</span></div>}
                              {log.orderId && <div>Order: <span className="text-slate-600 dark:text-slate-300">{log.orderId}</span></div>}
                          </td>
                          <td className="p-4 hidden sm:table-cell text-xs font-medium text-slate-700 dark:text-slate-300 max-w-xs truncate">
                              {log.notes}
                          </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLogs;
