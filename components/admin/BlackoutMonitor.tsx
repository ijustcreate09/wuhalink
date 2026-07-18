import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SUB_CITIES, WOREDAS } from '../../constants';
import { AlertTriangle, MapPin, Search, Plus, Trash2, ShieldAlert, CheckCircle, ChevronRight, Layers } from 'lucide-react';

const BlackoutMonitor: React.FC = () => {
  const { blackoutZones, triggerBlackout, resolveBlackout } = useApp();
  const [selectedSubCity, setSelectedSubCity] = useState<string>(SUB_CITIES[0]);
  const [selectedWoreda, setSelectedWoreda] = useState<string>(WOREDAS[0]);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Generated kebeles for selection
  const kebeles = ['Kebele 01', 'Kebele 02', 'Kebele 03'];

  const toggleSubCityBlackout = (subCityName: string) => {
    if (blackoutZones.includes(subCityName)) {
      resolveBlackout(subCityName);
    } else {
      triggerBlackout(subCityName);
    }
  };

  const toggleWoredaBlackout = (subCityName: string, woredaName: string) => {
    const zoneStr = `${subCityName} - Woreda ${woredaName}`;
    if (blackoutZones.includes(zoneStr)) {
      resolveBlackout(zoneStr);
    } else {
      triggerBlackout(zoneStr);
    }
  };

  const toggleKebeleBlackout = (subCityName: string, woredaName: string, kebeleName: string) => {
    const zoneStr = `${subCityName} - Woreda ${woredaName} - ${kebeleName}`;
    if (blackoutZones.includes(zoneStr)) {
      resolveBlackout(zoneStr);
    } else {
      triggerBlackout(zoneStr);
    }
  };

  const isZoneBlackout = (zoneStr: string) => {
    return blackoutZones.includes(zoneStr);
  };

  // Filtered active blackout zones list
  const activeBlackouts = blackoutZones.filter(zone => 
    zone.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <AlertTriangle className="text-yellow-500 animate-bounce" />
            Administrative Blackout Monitor
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Manage water ration shortages down to specific sub-cities, woredas, and kebeles.
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search active alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-950 dark:text-white w-full md:w-64"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left pane: Nested administrative levels manager */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-200/50 dark:border-slate-800/40">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5">
              <Layers size={14} /> Quick-Toggle Controls
            </h3>

            {/* Sub-Cities Tabs */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {SUB_CITIES.map(sub => {
                const subCityBlackout = isZoneBlackout(sub);
                return (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubCity(sub)}
                    className={`px-3 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 border cursor-pointer ${
                      selectedSubCity === sub
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                        : subCityBlackout
                        ? 'bg-red-500/10 border-red-500/30 text-red-500 hover:bg-red-500/20'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <MapPin size={12} />
                    {sub}
                    {subCityBlackout && (
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* selected sub-city full panel */}
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-100 dark:border-slate-800/60 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-800 dark:text-white">
                    {selectedSubCity} Sub-City Controls
                  </h4>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500">
                    Control rationing alerts at Sub-City or individual subdivision levels.
                  </p>
                </div>
                <button
                  onClick={() => toggleSubCityBlackout(selectedSubCity)}
                  className={`px-3 py-1.5 text-[10px] font-extrabold uppercase rounded-lg border transition-all cursor-pointer ${
                    isZoneBlackout(selectedSubCity)
                      ? 'bg-red-600 border-red-600 text-white hover:bg-red-700'
                      : 'bg-green-600/10 border-green-600/20 text-green-600 hover:bg-green-600/20 dark:text-green-400'
                  }`}
                >
                  {isZoneBlackout(selectedSubCity) ? 'Resolve Sub-City' : 'Trigger Sub-City'}
                </button>
              </div>

              {/* Woredas list of selected subcity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {WOREDAS.map(woredaNum => {
                  const woredaLabel = `Woreda ${woredaNum}`;
                  const woredaKey = `${selectedSubCity} - Woreda ${woredaNum}`;
                  const woredaBlackout = isZoneBlackout(woredaKey);

                  return (
                    <div 
                      key={woredaNum}
                      className={`p-3 rounded-xl border transition-all space-y-2.5 ${
                        selectedWoreda === woredaNum ? 'ring-2 ring-blue-500' : ''
                      } ${
                        woredaBlackout
                          ? 'bg-red-500/5 border-red-500/20'
                          : 'bg-slate-50/50 dark:bg-slate-950/40 border-slate-100 dark:border-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => setSelectedWoreda(woredaNum)}
                          className="font-extrabold text-xs text-slate-700 dark:text-slate-300 hover:text-blue-500 flex items-center gap-1 cursor-pointer"
                        >
                          Woreda {woredaNum}
                          <ChevronRight size={14} className="opacity-50" />
                        </button>
                        <button
                          onClick={() => toggleWoredaBlackout(selectedSubCity, woredaNum)}
                          className={`text-[9px] font-bold px-2 py-1 rounded transition-all cursor-pointer border ${
                            woredaBlackout
                              ? 'bg-red-600/20 border-red-600/30 text-red-500'
                              : 'bg-slate-200/50 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {woredaBlackout ? 'Alert On' : 'Shortage?'}
                        </button>
                      </div>

                      {/* Kebeles within this Woreda */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {kebeles.map(kebele => {
                          const kebeleKey = `${selectedSubCity} - Woreda ${woredaNum} - ${kebele}`;
                          const kebeleBlackout = isZoneBlackout(kebeleKey);

                          return (
                            <button
                              key={kebele}
                              onClick={() => toggleKebeleBlackout(selectedSubCity, woredaNum, kebele)}
                              className={`px-2 py-1 text-[9px] font-bold rounded-md border transition-all cursor-pointer ${
                                kebeleBlackout
                                  ? 'bg-red-500 border-red-500 text-white shadow-sm'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              {kebele}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right pane: Active Alerts Feed & Overview */}
        <div className="space-y-4">
          <div className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200/50 dark:border-slate-800/40 rounded-xl">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5">
              <ShieldAlert size={14} className="text-red-500" /> Active Shortage Alerts
            </h3>

            {activeBlackouts.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="mx-auto text-green-500 mb-2 opacity-80 animate-pulse" size={32} />
                <p className="text-xs text-slate-500 font-medium">All Water Networks Normal</p>
                <p className="text-[10px] text-slate-400 mt-1">No blackout reports are active</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {activeBlackouts.map(zone => (
                  <div
                    key={zone}
                    className="flex justify-between items-center p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg shadow-sm"
                  >
                    <div className="space-y-0.5">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 block">
                        {zone}
                      </span>
                      <span className="text-[9px] bg-red-150 text-red-600 dark:bg-red-950/40 dark:text-red-400 font-extrabold uppercase px-1.5 py-0.5 rounded">
                        SHORTAGE AREA
                      </span>
                    </div>
                    <button
                      onClick={() => resolveBlackout(zone)}
                      className="p-1 text-slate-400 hover:text-green-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all cursor-pointer"
                      title="Resolve Alert"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-blue-500/5 dark:bg-blue-500/10 border border-blue-200/30 dark:border-blue-500/20 p-4 rounded-xl space-y-2">
            <h4 className="font-bold text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
              💡 System Advisory
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
              Blackouts can be resolved from here instantly. Once resolved, standard users in these districts can resume normal water tanker ordering options immediately without restriction prompts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlackoutMonitor;
