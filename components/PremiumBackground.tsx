import React from 'react';
import { motion } from 'motion/react';

// Custom wireframe water tanker vehicle SVG
const TankerSVG = () => (
  <svg viewBox="0 0 100 45" className="w-full h-full fill-none stroke-current" strokeWidth="1.2">
    {/* Cab */}
    <path d="M 70 30 L 78 30 L 85 36 L 85 40 L 70 40 Z" />
    {/* Cab window */}
    <path d="M 73 32 L 77 32 L 81 36 L 73 36 Z" fill="currentColor" fillOpacity="0.1" />
    {/* Tanker body */}
    <rect x="15" y="15" width="52" height="25" rx="8" />
    {/* Tanker structural bands */}
    <line x1="28" y1="15" x2="28" y2="40" strokeDasharray="2 2" className="opacity-60" />
    <line x1="41" y1="15" x2="41" y2="40" strokeDasharray="2 2" className="opacity-60" />
    <line x1="54" y1="15" x2="54" y2="40" strokeDasharray="2 2" className="opacity-60" />
    {/* Chassis */}
    <line x1="12" y1="40" x2="70" y2="40" strokeWidth="1.5" />
    {/* Wheels */}
    <circle cx="25" cy="40" r="4" />
    <circle cx="35" cy="40" r="4" />
    <circle cx="58" cy="40" r="4" />
    <circle cx="75" cy="40" r="4" />
    {/* Badge: Water droplet icon inside the tank */}
    <path d="M 41 23 C 41 23 37 27 37 29.5 C 37 31.7 38.8 33 41 33 C 43.2 33 45 31.7 45 29.5 C 45 27 41 23 41 23 Z" fill="currentColor" fillOpacity="0.15" />
  </svg>
);

// Custom wireframe waste truck SVG
const WasteTruckSVG = () => (
  <svg viewBox="0 0 100 45" className="w-full h-full fill-none stroke-current" strokeWidth="1.2">
    {/* Cab */}
    <path d="M 70 30 L 78 30 L 85 36 L 85 40 L 70 40 Z" />
    {/* Cab window */}
    <path d="M 73 32 L 77 32 L 81 36 L 73 36 Z" fill="currentColor" fillOpacity="0.1" />
    {/* Waste disposal backend container body */}
    <path d="M 15 16 L 58 16 L 68 23 L 68 40 L 15 40 Z" />
    {/* Diagonal packer slider mechanism lines */}
    <line x1="56" y1="16" x2="22" y2="40" className="opacity-50" />
    <line x1="61" y1="21" x2="61" y2="40" strokeDasharray="1.5 1.5" />
    <line x1="38" y1="16" x2="38" y2="40" className="opacity-40" />
    {/* Chassis */}
    <line x1="12" y1="40" x2="70" y2="40" strokeWidth="1.5" />
    {/* Wheels */}
    <circle cx="25" cy="40" r="4" />
    <circle cx="35" cy="40" r="4" />
    <circle cx="58" cy="40" r="4" />
    <circle cx="75" cy="40" r="4" />
    {/* Recycle/Action emblem */}
    <circle cx="38" cy="26" r="4.5" fill="currentColor" fillOpacity="0.1" />
    <path d="M 36.5 26.5 L 38 25 L 39.5 26.5 M 38 25 L 38 28.5" />
  </svg>
);

export const PremiumBackground: React.FC = () => {

  // Floating dots/nodes to simulate dispatch locations
  const nodes = [
    { id: 1, top: '15%', left: '10%', size: 4 },
    { id: 2, top: '45%', left: '85%', size: 6 },
    { id: 3, top: '75%', left: '20%', size: 5 },
    { id: 4, top: '25%', left: '70%', size: 5 },
    { id: 5, top: '60%', left: '40%', size: 4 },
    { id: 6, top: '80%', left: '80%', size: 4 },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none bg-white dark:bg-[#050505]">
      {/* Elegant Mesh Grid Lines (Map Matrix style) */}
      <div 
        className="absolute inset-0 opacity-[0.4] dark:opacity-[0.25]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(148, 163, 184, 0.1) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(148, 163, 184, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '80px 80px',
        }}
      />

      {/* Floating Network Dispatch Connecting Lines */}
      <svg className="absolute inset-0 w-full h-full opacity-10 dark:opacity-20 stroke-slate-400 dark:stroke-slate-700" strokeWidth="0.8" fill="none">
        <path d="M -100 150 C 150 120, 200 450, 450 400 S 700 100, 1000 250 S 1300 650, 1800 550" />
        <path d="M 100 900 C 350 720, 600 850, 850 600 S 1100 200, 1500 350 S 1700 800, 2000 700" strokeDasharray="4 4" />
      </svg>

      {/* Dynamic flowing light pulses along the routes */}
      <div className="absolute inset-0 w-full h-full">
        <motion.div
          animate={{
            x: ['-10%', '110%'],
            y: ['10%', '55%'],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute w-2 h-2 rounded-full bg-blue-500 dark:bg-blue-400 blur-[2px] opacity-40"
        />
        <motion.div
          animate={{
            x: ['110%', '-10%'],
            y: ['80%', '20%'],
          }}
          transition={{
            duration: 28,
            repeat: Infinity,
            ease: 'linear',
            delay: 4,
          }}
          className="absolute w-2.5 h-2.5 rounded-full bg-indigo-500 dark:bg-indigo-400 blur-[2px] opacity-30"
        />
      </div>

      {/* Static grid nodes with pulse animations */}
      {nodes.map((node) => (
        <div
          key={node.id}
          className="absolute"
          style={{ top: node.top, left: node.left }}
        >
          <div 
            className="rounded-full bg-slate-300 dark:bg-slate-800 border border-slate-400/20 dark:border-slate-700/50 flex items-center justify-center"
            style={{ width: node.size * 3.5, height: node.size * 3.5 }}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500/60 dark:bg-blue-400/60 animate-ping" />
          </div>
        </div>
      ))}

      {/* Slowly Drifting Water Tanker Vehicles */}
      <motion.div
        initial={{ x: '-20%', y: '18%', opacity: 0 }}
        animate={{ 
          x: '120%', 
          y: ['18%', '20%', '18%'],
          opacity: [0, 0.7, 0.7, 0],
        }}
        transition={{
          x: { duration: 42, repeat: Infinity, ease: 'linear' },
          y: { duration: 10, repeat: Infinity, ease: 'easeInOut' },
          opacity: { times: [0, 0.1, 0.9, 1], duration: 42, repeat: Infinity, ease: 'linear' },
        }}
        className="absolute w-44 h-20 text-blue-500/20 dark:text-blue-400/10 pointer-events-none"
      >
        <TankerSVG />
        <span className="absolute -top-3 left-6 text-[8px] font-mono font-bold tracking-widest uppercase text-blue-500/30 dark:text-blue-400/20">W-04 DISPATCHED</span>
      </motion.div>

      <motion.div
        initial={{ x: '120%', y: '58%', scaleX: -1, opacity: 0 }}
        animate={{ 
          x: '-20%', 
          y: ['58%', '60%', '58%'],
          opacity: [0, 0.6, 0.6, 0],
        }}
        transition={{
          x: { duration: 50, repeat: Infinity, ease: 'linear', delay: 15 },
          y: { duration: 12, repeat: Infinity, ease: 'easeInOut' },
          opacity: { times: [0, 0.1, 0.9, 1], duration: 50, repeat: Infinity, ease: 'linear', delay: 15 },
        }}
        className="absolute w-44 h-20 text-indigo-500/25 dark:text-indigo-400/10 pointer-events-none"
      >
        <TankerSVG />
        <span className="absolute -top-3 right-6 text-[8px] font-mono font-bold tracking-widest uppercase text-indigo-500/30 dark:text-indigo-400/20 [transform:scaleX(-1)]">W-12 ARRIVING</span>
      </motion.div>

      {/* Slowly Drifting Waste Collector Vehicles */}
      <motion.div
        initial={{ x: '-20%', y: '38%', opacity: 0 }}
        animate={{ 
          x: '120%', 
          y: ['38%', '36%', '38%'],
          opacity: [0, 0.6, 0.6, 0],
        }}
        transition={{
          x: { duration: 46, repeat: Infinity, ease: 'linear', delay: 8 },
          y: { duration: 9, repeat: Infinity, ease: 'easeInOut' },
          opacity: { times: [0, 0.1, 0.9, 1], duration: 46, repeat: Infinity, ease: 'linear', delay: 8 },
        }}
        className="absolute w-44 h-20 text-emerald-500/25 dark:text-emerald-400/10 pointer-events-none"
      >
        <WasteTruckSVG />
        <span className="absolute -top-3 left-6 text-[8px] font-mono font-bold tracking-widest uppercase text-emerald-500/30 dark:text-emerald-400/20">S-02 ECO-ROUTE</span>
      </motion.div>

      <motion.div
        initial={{ x: '120%', y: '78%', scaleX: -1, opacity: 0 }}
        animate={{ 
          x: '-20%', 
          y: ['78%', '81%', '78%'],
          opacity: [0, 0.7, 0.7, 0],
        }}
        transition={{
          x: { duration: 40, repeat: Infinity, ease: 'linear', delay: 24 },
          y: { duration: 14, repeat: Infinity, ease: 'easeInOut' },
          opacity: { times: [0, 0.1, 0.9, 1], duration: 40, repeat: Infinity, ease: 'linear', delay: 24 },
        }}
        className="absolute w-44 h-20 text-amber-500/25 dark:text-amber-400/10 pointer-events-none"
      >
        <WasteTruckSVG />
        <span className="absolute -top-3 right-6 text-[8px] font-mono font-bold tracking-widest uppercase text-amber-500/30 dark:text-amber-400/20 [transform:scaleX(-1)]">L-08 VACUUM</span>
      </motion.div>

      {/* Rising pure water drop particles to add ambient micro-depth */}
      <div className="absolute inset-0">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
              opacity: 0, 
              y: '105%', 
              x: `${15 + i * 15}%` 
            }}
            animate={{ 
              opacity: [0, 0.3, 0.3, 0],
              y: '-5%' 
            }}
            transition={{
              duration: 18 + i * 4,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 3,
            }}
            className="absolute"
          >
            {/* Water droplet shape or eco leaf sparkle shape alternating */}
            {i % 2 === 0 ? (
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-blue-400/20 dark:text-blue-400/15 fill-current">
                <path d="M12,2.69C12,2.69,6,10,6,14a6,6,0,0,0,12,0C18,10,12,2.69,12,2.69Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-emerald-400/20 dark:text-emerald-400/15 fill-current">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
              </svg>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
