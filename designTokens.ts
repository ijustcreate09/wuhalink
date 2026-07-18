// Unified Global Design Tokens
// Defines standard typography, responsive spacing scales, visual feedback durations, and theme styling colors

export const DESIGN_TOKENS = {
  // Theme Colors
  colors: {
    primary: "bg-blue-600 dark:bg-blue-500",
    primaryText: "text-blue-600 dark:text-blue-400",
    primaryBorder: "border-blue-200 dark:border-blue-900/30",
    primaryBg: "bg-blue-50/60 to-blue-100/30 dark:bg-blue-950/20",
    
    secondary: "bg-slate-600 dark:bg-slate-500",
    secondaryText: "text-slate-600 dark:text-slate-400",
    secondaryBorder: "border-slate-200 dark:border-slate-800",
    
    success: "bg-emerald-600 dark:bg-emerald-500",
    successText: "text-emerald-600 dark:text-emerald-400",
    successBg: "bg-emerald-50 dark:bg-emerald-950/20",
    
    warning: "bg-amber-500 dark:bg-amber-400",
    warningText: "text-amber-500 dark:text-amber-400",
    warningBg: "bg-amber-50 dark:bg-amber-950/20",
    
    error: "bg-rose-600 dark:bg-rose-500",
    errorText: "text-rose-600 dark:text-rose-400",
    errorBg: "bg-rose-50 dark:bg-rose-950/20",
    
    bgCard: "bg-white dark:bg-slate-900",
    bgCanvas: "bg-slate-50 dark:bg-slate-950",
    textMain: "text-slate-900 dark:text-white",
    textMuted: "text-slate-500 dark:text-slate-400",
  },
  
  // Responsive Touch Targets & Spacing
  spacing: {
    touchTargetMin: "min-h-[44px] min-w-[44px]", // Strictly guarantees touch safety
    cardPadding: "p-4 sm:p-5 md:p-6",
    innerGap: "space-y-3 sm:space-y-4",
    flexGap: "gap-2 sm:gap-3",
  },
  
  // Global Rounded scale
  radii: {
    card: "rounded-2xl sm:rounded-3xl",
    button: "rounded-xl sm:rounded-2xl",
    badge: "rounded-full",
  },
  
  // Animation Definitions for Motion React
  animations: {
    tapReaction: { scale: 0.97 },
    hoverReaction: { scale: 1.02, y: -2 },
    fadeIn: {
      initial: { opacity: 0, y: 10 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.3 }
    }
  },
  
  // Typography Pairings
  typography: {
    display: "font-sans font-extrabold tracking-tight text-slate-900 dark:text-white",
    body: "font-sans text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed",
    mono: "font-mono text-xs text-slate-500 dark:text-slate-400",
    badgeLabel: "text-[10px] sm:text-xs font-black uppercase tracking-wider",
  }
};
