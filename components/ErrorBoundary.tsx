import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RotateCcw, AlertTriangle, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught React Error caught by ErrorBoundary:", error, errorInfo);
  }

  private handleResetAndReload = () => {
    try {
      // Clear potentially corrupt storage keys if they caused the crash
      const keysToKeep = ['user', 'user_profiles', 'orders', 'transfer_screenshots'];
      const keptData: Record<string, string | null> = {};
      
      keysToKeep.forEach(key => {
        keptData[key] = localStorage.getItem(key);
      });
      
      localStorage.clear();
      
      keysToKeep.forEach(key => {
        if (keptData[key]) {
          localStorage.setItem(key, keptData[key]!);
        }
      });
    } catch (e) {
      console.error("Failed to safely clear storage:", e);
    }
    
    // Reload the page
    window.location.reload();
  };

  private handleFullReset = () => {
    try {
      localStorage.clear();
    } catch (e) {
      console.error("Failed to clear storage:", e);
    }
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800 text-center relative overflow-hidden">
            {/* Top decorative gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-500 via-amber-500 to-yellow-500" />
            
            <div className="inline-flex p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 mb-6">
              <AlertTriangle size={36} />
            </div>
            
            <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 mb-3 tracking-tight">
              Something went wrong
            </h1>
            
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              The application encountered an unexpected rendering error. Rather than leaving you with a blank screen, we've caught it safely.
            </p>

            {this.state.error && (
              <div className="mb-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-left">
                <span className="font-mono text-[11px] text-red-500 dark:text-red-400 font-bold block mb-1">
                  ERROR LOG:
                </span>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-300 break-words leading-tight">
                  {this.state.error.message || String(this.state.error)}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={this.handleResetAndReload}
                className="w-full py-3.5 px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw size={16} />
                Refresh and Reload App
              </button>
              
              <button
                onClick={this.handleFullReset}
                className="w-full py-3.5 px-5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home size={16} />
                Clear Cache & Start Fresh
              </button>
            </div>
            
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-6 italic">
              Your active orders and profiles remain safe during reload.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
