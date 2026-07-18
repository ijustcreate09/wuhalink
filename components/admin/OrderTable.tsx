import React, { useMemo, useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { OrderStatus, OrderType } from '../../types';
import { formatDate } from '../../utils/dateUtils';
import { exportOrderLedgerExcel } from '../../utils/excelExport';
import { Clock, CheckCircle, Truck, Check, Search, Download, Calendar, Filter, Layers, X, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const OrderTable: React.FC = () => {
  const { orders, userProfiles, showToast, modifyOrder, addOrder, createBatchOrder } = useApp();
  const [selectedTypes, setSelectedTypes] = useState<OrderType[]>([
    OrderType.WATER,
    OrderType.WASTE,
    OrderType.LIQUID_WASTE,
    OrderType.EVENT
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'createdAt' | 'id' | 'status' | 'price' | 'subCity'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showOnlyUrgent, setShowOnlyUrgent] = useState(false);

  // Performance & Lazy Loading States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | 'week'>('all');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');

  // Manual Batching States
  const [isBatchingMode, setIsBatchingMode] = useState(false);
  const [selectedForBatch, setSelectedForBatch] = useState<string[]>([]);

  useEffect(() => {
    const prefill = localStorage.getItem('admin_search_prefill');
    if (prefill) {
      setSearchQuery(prefill);
      localStorage.removeItem('admin_search_prefill');
    }
  }, [orders]);

  // Reset pagination on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTypes, showOnlyUrgent, timeFilter, statusFilter]);

  // Date check utilities
  const isToday = (timestamp: number) => {
    const d1 = new Date(timestamp);
    const d2 = new Date();
    return d1.getDate() === d2.getDate() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getFullYear() === d2.getFullYear();
  };

  const isThisWeek = (timestamp: number) => {
    const d = new Date(timestamp);
    const now = new Date();
    const oneWeekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    return d.getTime() >= oneWeekAgo;
  };

  const filteredAndSortedOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = orders.filter((o) => {
      if (o.groupId && !o.isAggregated) return false; // Filter out child orders from master ledger
      if (showOnlyUrgent && !o.isEmergency) return false; // Urgent triage filter
      
      // Batching mode forces only PENDING non-emergency WATER orders
      if (isBatchingMode && (o.status !== OrderStatus.PENDING || o.isEmergency || o.groupId || o.type !== OrderType.WATER)) return false;

      // Status pre-filter
      if (!isBatchingMode && statusFilter !== 'all' && o.status !== statusFilter) return false;

      // Timeframe pre-filter
      if (timeFilter === 'today' && !isToday(o.createdAt)) return false;
      if (timeFilter === 'week' && !isThisWeek(o.createdAt)) return false;

      const profile = userProfiles[o.creatorId] || {};
      const matchesType = selectedTypes.includes(o.type);
      if (!matchesType) return false;
      
      const matchesSearch = 
        o.id.toLowerCase().includes(q) ||
        (profile.subCity && profile.subCity.toLowerCase().includes(q)) ||
        (profile.woreda && profile.woreda.toLowerCase().includes(q)) ||
        (o.driverId && o.driverId.toLowerCase().includes(q)) ||
        (o.price && o.price.toString().includes(q)) ||
        (o.status && o.status.toLowerCase().includes(q)) ||
        (profile.name && profile.name.toLowerCase().includes(q)) ||
        (profile.phoneNumber && profile.phoneNumber.toLowerCase().includes(q));
      return matchesSearch;
    });

    return filtered.sort((a, b) => {
      let aVal: any;
      let bVal: any;
      const profileA = userProfiles[a.creatorId] || {};
      const profileB = userProfiles[b.creatorId] || {};

      if (sortField === 'subCity') {
        aVal = profileA.subCity || '';
        bVal = profileB.subCity || '';
      } else if (sortField === 'price') {
        aVal = a.price || 0;
        bVal = b.price || 0;
      } else {
        aVal = a[sortField];
        bVal = b[sortField];
      }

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
  }, [orders, selectedTypes, searchQuery, sortField, sortOrder, showOnlyUrgent, timeFilter, statusFilter, userProfiles, isBatchingMode]);

  // Paginated/Lazy-loaded Subset of orders (Performance Tweak)
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedOrders.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedOrders, currentPage, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedOrders.length / pageSize));

  const toggleTypeFilter = (type: OrderType) => {
    if (selectedTypes.length === 1 && selectedTypes[0] === type) {
      selectAllTypes();
    } else {
      setSelectedTypes([type]);
    }
  };
  
  const selectAllTypes = () => {
    setSelectedTypes([OrderType.WATER, OrderType.WASTE, OrderType.LIQUID_WASTE, OrderType.EVENT]);
  };

  const handleSort = (field: 'createdAt' | 'id' | 'status' | 'price' | 'subCity') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Status Badge Helper
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING: return <span className="px-2 py-1 rounded text-[10px] font-black bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-500">PENDING</span>;
      case OrderStatus.ACCEPTED: return <span className="px-2 py-1 rounded text-[10px] font-black bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-500">ACCEPTED</span>;
      case OrderStatus.ARRIVING: return <span className="px-2 py-1 rounded text-[10px] font-black bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-500">ARRIVING</span>;
      case OrderStatus.COMPLETED: return <span className="px-2 py-1 rounded text-[10px] font-black bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-500">DONE</span>;
      default: return <span className="px-2 py-1 rounded text-[10px] font-black bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">{status}</span>;
    }
  };

  // Job Duration Helper
  const getCompletionDuration = (order: any) => {
    let acceptedTime = order.acceptedAt;
    let completedTime = order.completedAt;

    // Fallback to history if properties are not directly available
    if (order.history) {
      if (!acceptedTime) {
        const acceptEntry = order.history.find((h: any) => 
          h.action.toLowerCase().includes('accepted') || 
          h.action.toLowerCase().includes('status: accepted')
        );
        if (acceptEntry) {
          acceptedTime = acceptEntry.timestamp;
        }
      }
      if (!completedTime) {
        const completeEntry = order.history.find((h: any) => 
          h.action.toLowerCase().includes('completed') || 
          h.action.toLowerCase().includes('status: completed') ||
          h.action.toLowerCase().includes('force update: completed')
        );
        if (completeEntry) {
          completedTime = completeEntry.timestamp;
        }
      }
    }

    if (acceptedTime && completedTime && completedTime >= acceptedTime) {
      const diffMs = completedTime - acceptedTime;
      const diffMins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      if (diffMins > 0) {
        return `${diffMins}m ${secs}s`;
      }
      return `${secs}s`;
    }

    if (acceptedTime && (order.status === OrderStatus.ACCEPTED || order.status === OrderStatus.ARRIVING)) {
      const diffMs = Date.now() - acceptedTime;
      const diffMins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      if (diffMins > 0) {
        return `${diffMins}m ${secs}s (Active)`;
      }
      return `${secs}s (Active)`;
    }

    return '—';
  };

  const handleExportCSV = () => {
    if (filteredAndSortedOrders.length === 0) return;
    exportOrderLedgerExcel(filteredAndSortedOrders, userProfiles);
  };

  const handleToggleBatchMode = () => {
    setIsBatchingMode(!isBatchingMode);
    setSelectedForBatch([]);
    if (!isBatchingMode) {
      showToast("Batching mode activated. Select pending regular orders to group.", "info");
      setSearchQuery('');
    }
  };

  const handleToggleOrderSelection = (orderId: string) => {
    setSelectedForBatch(prev => 
      prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]
    );
  };

  const handleConfirmBatch = () => {
    if (selectedForBatch.length < 2) {
      showToast("Please select at least 2 orders to create a batch.", "error");
      return;
    }

    const selectedOrderObjs = orders.filter(o => selectedForBatch.includes(o.id));
    
    // Quick validation: Ensure they are same type
    const firstType = selectedOrderObjs[0].type;
    if (!selectedOrderObjs.every(o => o.type === firstType)) {
      showToast("Cannot batch orders of different service types.", "error");
      return;
    }

    // Determine common location for the batch (use first order's location as reference)
    const firstCreatorProf = userProfiles[selectedOrderObjs[0].creatorId] || {};
    const batchSubCity = selectedOrderObjs[0].details?.subCity || firstCreatorProf.subCity || 'Mixed';
    const batchWoreda = selectedOrderObjs[0].details?.woreda || firstCreatorProf.woreda || 'Mixed';
    const totalBatchPrice = selectedOrderObjs.reduce((acc, order) => acc + (order.price || 0), 0);

    createBatchOrder(selectedForBatch, firstType, batchSubCity, batchWoreda, totalBatchPrice);
    setIsBatchingMode(false);
    setSelectedForBatch([]);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-full relative">
      
      {/* Top Ledger Filters & Search Panel */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-4 bg-slate-50/50 dark:bg-slate-900/50">
        
        {/* Header and Tabs */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="font-black font-display text-lg text-slate-900 dark:text-white tracking-tight">Master Order Ledger</h2>
            <div className="flex items-center gap-2 mt-2 bg-slate-200/50 dark:bg-slate-800/50 p-1 rounded-lg w-fit border border-slate-300/50 dark:border-slate-700/50">
              <button
                onClick={() => {
                  setIsBatchingMode(false);
                  setSelectedForBatch([]);
                }}
                className={`px-3 py-1 text-xs font-black rounded-md transition-colors ${
                  !isBatchingMode
                    ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                All Orders
              </button>
              <button
                onClick={() => {
                  setIsBatchingMode(true);
                  setSelectedForBatch([]);
                  setSearchQuery('');
                }}
                className={`px-3 py-1 text-xs font-black rounded-md transition-colors ${
                  isBatchingMode
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                Batch Orders
              </button>
            </div>
          </div>
          
          {/* Search Input and Export Button */}
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            {!isBatchingMode && (
              <div className="relative group flex-1 sm:w-72">
                <Search className="absolute left-3.5 top-2.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} strokeWidth={2.5} />
                <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search user, phone, driver ID, location, status..." 
                    className="pl-10 pr-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-full transition-all duration-300 placeholder:text-slate-400 dark:text-white"
                />
              </div>
            )}
            
            {!isBatchingMode && (
              <button 
                  onClick={handleExportCSV}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-4 py-2.5 rounded-2xl transition-all shadow-sm shrink-0 font-bold text-xs flex items-center gap-2 cursor-pointer"
                  title="Export Filtered Excel"
              >
                  <Download size={14} strokeWidth={2.5} /> Export
              </button>
            )}
          </div>
        </div>
        
        {/* Advanced Pre-Filters and Today's Toggle Rows */}
        <AnimatePresence>
          {!isBatchingMode && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex flex-wrap items-center justify-between gap-3 w-full border-t border-slate-200/55 dark:border-slate-800 pt-3 overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 bg-white dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px]">
                  <Calendar size={13} className="text-slate-400 ml-2" />
                  <span className="text-slate-400 font-extrabold mr-1">Timeframe:</span>
                  <button onClick={() => setTimeFilter('all')} className={`px-2 py-1 rounded-lg font-black transition-all ${timeFilter === 'all' ? 'bg-blue-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>All Time</button>
                  <button onClick={() => setTimeFilter('today')} className={`px-2 py-1 rounded-lg font-black transition-all ${timeFilter === 'today' ? 'bg-blue-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Today's Orders</button>
                  <button onClick={() => setTimeFilter('week')} className={`px-2 py-1 rounded-lg font-black transition-all ${timeFilter === 'week' ? 'bg-blue-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Past Week</button>
                </div>

                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-black">
                  <Filter size={13} className="text-slate-400" />
                  <span className="text-slate-400 font-extrabold">Status:</span>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="bg-transparent border-none text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer text-[11px]">
                    <option value="all">All Statuses</option>
                    <option value={OrderStatus.PENDING}>Pending Only</option>
                    <option value={OrderStatus.ACCEPTED}>Accepted Only</option>
                    <option value={OrderStatus.ARRIVING}>Arriving Only</option>
                    <option value={OrderStatus.COMPLETED}>Done Only</option>
                  </select>
                </div>
              </div>

              <button
                onClick={() => setShowOnlyUrgent(!showOnlyUrgent)}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all border flex items-center gap-1.5 ${
                  showOnlyUrgent
                    ? 'bg-red-600 text-white border-red-600 shadow-md animate-pulse'
                    : 'bg-white dark:bg-slate-900 text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850'
                }`}
              >
                ⚠️ {showOnlyUrgent ? 'Showing Urgent Active' : 'Urgent Dispatch Only'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Batching Controls Sub-header */}
        <AnimatePresence>
          {isBatchingMode && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="w-full border-t border-indigo-200 dark:border-indigo-900/50 pt-3 flex items-center justify-between overflow-hidden"
            >
              <div className="text-xs font-bold text-indigo-800 dark:text-indigo-400">
                <span className="font-black text-sm mr-2">{selectedForBatch.length}</span> orders selected for batching.
              </div>
              <button
                onClick={handleConfirmBatch}
                disabled={selectedForBatch.length < 2}
                className="px-4 py-2 bg-indigo-600 text-white font-black text-xs rounded-xl shadow-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
              >
                <PlusCircle size={14} /> Create Batch
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Service Type Pills Selection */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100/50 dark:bg-slate-800/50 p-2 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm w-full">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 ml-2 mr-1">Categories:</span>
          <button
            onClick={selectAllTypes}
            className={`py-1 px-2.5 rounded-xl text-[10px] font-black transition-all ${
              selectedTypes.length === 4
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            All Services
          </button>
          {[
            { id: OrderType.WATER, label: 'Water', colorClass: 'bg-blue-600 text-white border-blue-600' },
            { id: OrderType.WASTE, label: 'Solid Waste', colorClass: 'bg-green-600 text-white border-green-600' },
            { id: OrderType.LIQUID_WASTE, label: 'Sewage', colorClass: 'bg-purple-600 text-white border-purple-600' },
            { id: OrderType.EVENT, label: 'Events', colorClass: 'bg-orange-600 text-white border-orange-600' },
          ].map((srv) => {
            const isSelected = selectedTypes.includes(srv.id) && selectedTypes.length < 4;
            return (
              <button
                key={srv.id}
                onClick={() => toggleTypeFilter(srv.id)}
                className={`py-1 px-2.5 rounded-xl text-[10px] font-bold transition-all border ${
                  isSelected
                    ? `${srv.colorClass} shadow-sm`
                    : 'bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                {srv.label} {isSelected && '✓'}
              </button>
            )
          })}
        </div>

      </div>
      
      {/* Table Data Panel */}
      <div className="overflow-auto flex-grow">
        <table className="w-full text-left text-sm text-slate-600 dark:text-slate-400">
          <thead className="bg-slate-50/80 dark:bg-slate-900/80 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[9px] sticky top-0 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 z-10">
            <tr>
              {isBatchingMode && <th className="p-5 w-10"></th>}
              <th className="p-5 cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-300 transition-colors" onClick={() => handleSort('id')}>
                ID {sortField === 'id' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-5 cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-300 transition-colors" onClick={() => handleSort('subCity')}>
                Location {sortField === 'subCity' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-5">Customer Info</th>
              <th className="p-5 cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-300 transition-colors" onClick={() => handleSort('createdAt')}>
                Date/Time {sortField === 'createdAt' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-5 cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-300 transition-colors text-right" onClick={() => handleSort('price')}>
                Est. Price {sortField === 'price' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-5">Driver ID</th>
              <th className="p-5 cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-300 transition-colors" onClick={() => handleSort('status')}>
                Status {sortField === 'status' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="p-5">Job Duration</th>
              <th className="p-5 text-right">Audit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900">
            {paginatedOrders.map(order => {
              const profile = userProfiles[order.creatorId] || {};
              const isSlaBreach = order.status === OrderStatus.PENDING && (Date.now() - order.createdAt) > 15 * 60 * 1000;
              const isSelected = selectedForBatch.includes(order.id);
              
              return (
                <tr 
                  key={order.id} 
                  className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group ${
                    isSelected ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''
                  }`}
                  onClick={() => {
                    if (isBatchingMode) handleToggleOrderSelection(order.id);
                  }}
                  style={{ cursor: isBatchingMode ? 'pointer' : 'default' }}
                >
                  {isBatchingMode && (
                    <td className="p-5 text-center">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer pointer-events-none"
                        checked={isSelected}
                        readOnly
                      />
                    </td>
                  )}
                  <td className="p-5 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {order.id.slice(-6)}
                    {order.type === OrderType.WATER && order.details?.quantity && (
                      <span className="ml-2 text-blue-600 bg-blue-50 dark:bg-blue-500/10 text-[9px] font-black border border-blue-200 dark:border-blue-500/20 px-1.5 py-0.5 rounded-md">
                        {order.details.quantity >= 1000 ? `${order.details.quantity / 1000}k` : `${order.details.quantity}`}
                      </span>
                    )}
                    {order.isEmergency && <span className="ml-2 text-red-600 bg-red-50 dark:bg-red-500/10 text-[9px] font-black border border-red-200 dark:border-red-500/20 px-1.5 py-0.5 rounded-md">URGENT</span>}
                    {isSlaBreach && <span className="ml-2 text-amber-600 bg-amber-50 dark:bg-amber-500/10 text-[9px] font-black border border-amber-200 dark:border-amber-500/20 px-1.5 py-0.5 rounded-md animate-pulse">DELAYED</span>}
                  </td>
                  <td className="p-5 text-slate-900 dark:text-white font-medium">
                    {order.details.subCity || profile.subCity || 'Unknown'} <span className="text-slate-400 dark:text-slate-500 font-normal">({order.details.woreda || profile.woreda || 'N/A'})</span>
                  </td>
                  <td className="p-5">
                    <div className="font-bold text-slate-900 dark:text-white text-xs">
                      {profile.name || order.clientName || 'Abebe Household'}
                      {order.details.branchName && (
                        <span className="text-purple-600 dark:text-purple-400 font-extrabold text-[9px] block uppercase mt-0.5 tracking-wider">🏢 Branch: {order.details.branchName}</span>
                      )}
                    </div>
                    <div className="text-[10px] text-blue-600 dark:text-blue-400 font-mono font-bold mt-0.5">{profile.phoneNumber || order.clientPhone || '+251 911 000000'}</div>
                  </td>
                  <td className="p-5 whitespace-nowrap">
                    <div className="text-slate-900 dark:text-white font-semibold text-xs">{formatDate(order.createdAt)}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">{new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                  </td>
                  <td className="p-5 text-slate-900 dark:text-white text-right font-mono text-xs font-bold">
                    {order.price ? `${order.price} ETB` : 'Pending'}
                  </td>
                  <td className="p-5 font-mono text-xs">
                    {order.driverId ? (
                      <span className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2 py-1 rounded-md border border-blue-100 dark:border-blue-500/20 font-black">
                        {order.driverId}
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500 italic font-medium">Unassigned</span>
                    )}
                  </td>
                  <td className="p-5">{getStatusBadge(order.status)}</td>
                  <td className="p-5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <Clock size={12} className="text-slate-400" />
                      <span>{getCompletionDuration(order)}</span>
                    </div>
                  </td>
                  <td className="p-5 text-right">
                    {!isBatchingMode && (
                      <div className="group/audit relative inline-block">
                        <button className="text-xs font-black text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">History</button>
                        {/* Tooltip */}
                        <div className="absolute right-0 top-6 w-64 bg-slate-900 dark:bg-slate-800 border border-slate-700 rounded-xl p-4 z-50 hidden group-hover/audit:block shadow-xl">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 border-b border-slate-700/50 pb-2 text-left">Audit Log</p>
                          {order.history?.map((h, i) => (
                            <div key={i} className="mb-2.5 text-[10px] text-left">
                               <span className="text-slate-400 font-mono">{new Date(h.timestamp).toLocaleTimeString()}:</span> 
                               <span className="text-white ml-1.5 font-medium">{h.action}</span>
                               <div className="text-slate-500 italic mt-0.5">by {h.actor}</div>
                            </div>
                          ))}
                          {!order.history && <p className="text-[10px] text-slate-400">No history</p>}
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        
        {filteredAndSortedOrders.length === 0 && (
          <div className="p-16 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 space-y-2">
            <Search size={32} className="text-slate-300 dark:text-slate-600" />
            <p className="font-bold text-sm">No matching orders found.</p>
          </div>
        )}
      </div>

      {/* Pagination Footer (Performance Tweak: Lazy load / paginate) */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-bold text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <span>Show</span>
          <select 
            value={pageSize} 
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }} 
            className="p-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
          >
            <option value={5}>5 rows</option>
            <option value={10}>10 rows</option>
            <option value={20}>20 rows</option>
            <option value={50}>50 rows</option>
          </select>
          <span>of {filteredAndSortedOrders.length} records</span>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl disabled:opacity-40 transition-all cursor-pointer text-[11px]"
          >
            Previous
          </button>
          <span className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-300 text-[10px]">
            Page {currentPage} of {totalPages}
          </span>
          <button 
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl disabled:opacity-40 transition-all cursor-pointer text-[11px]"
          >
            Next
          </button>
        </div>
      </div>

    </div>
  );
};

export default OrderTable;
