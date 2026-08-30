/**
 * @file src/frontend/components/ErrorBoundaryPage.tsx
 * @author c-stxrm
 * @purpose Modern, cyber-themed React Router Error Boundary fallback component.
 * Features keyboard shortcuts (ESC key navigation), full i18n support, detailed stack trace 
 * diagnostics, and window state recovery controls.
 */

import React, { useEffect, useState } from 'react';
import { useRouteError, useNavigate } from 'react-router-dom';
import { 
  AlertTriangle, 
  RefreshCw, 
  Home, 
  Terminal, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Check, 
  Keyboard 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Shape of generic routing or execution error payloads thrown in React Router.
 */
interface ExtendedRouteError {
  status?: number;
  statusText?: string;
  message?: string;
  stack?: string;
  data?: unknown;
}

/**
 * ErrorBoundaryPage Component
 * 
 * Intercepts uncaught routing or render exceptions within the React tree, preventing native
 * app termination in desktop environments like Electron. Provides contextual debugging details,
 * one-click stack trace copy, and keyboard-driven recovery (`ESC` key to navigate home).
 */
export default function ErrorBoundaryPage(): React.JSX.Element {
  const rawError = useRouteError();
  const error = (rawError ?? {}) as ExtendedRouteError;
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [showStack, setShowStack] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Extract human-readable error message and fallback string
  const errorMessage =
    error.statusText || 
    error.message || 
    (typeof rawError === 'string' ? rawError : t('errorBoundary.unknownError', 'Unknown runtime exception execution failure'));

  const errorStatus = error.status ? `${error.status} ${error.statusText || ''}`.trim() : '500 Internal Failure';
  const stackTrace = error.stack || (typeof rawError === 'object' ? JSON.stringify(rawError, null, 2) : '');

  /**
   * Resets application state by reloading the browser window/renderer process.
   */
  const handleReload = (): void => {
    window.location.reload();
  };

  /**
   * Copies raw error diagnostics and stack traces to the system clipboard.
   */
  const handleCopyDiagnostics = async (): Promise<	void> => {
    const diagnosticPayload = [
      `[ERROR STATUS]: ${errorStatus}`,
      `[MESSAGE]: ${errorMessage}`,
      `[TIMESTAMP]: ${new Date().toISOString()}`,
      `[STACK TRACE]:\n${stackTrace || 'No stack trace available.'}`
    ].join('\n');

    try {
      await navigator.clipboard.writeText(diagnosticPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API fails
    }
  };

  // Bind keyboard 'Escape' key to navigate back to root route
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        navigate('/');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4.5rem)] w-full overflow-y-auto p-4 antialiased animate-in fade-in zoom-in-95 duration-200">
      
      <div className="w-full max-w-2xl bg-surface border border-border rounded-xl p-6 shadow-2xl flex flex-col space-y-5 max-h-[90vh]">
        
        {/* --- HEADER --- */}
        <header className="flex items-start justify-between pb-4 border-b border-border/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-500">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <h2 className="text-sm font-bold uppercase tracking-wider text-text">
                {t('errorBoundary.title', 'Runtime Exception Intercepted')}
              </h2>
            </div>
            <p className="text-[10px] text-text-muted mt-1 font-mono uppercase tracking-wide">
              {t('errorBoundary.subtitle', 'Core_Engine // Memory_Boundary')}
            </p>
          </div>

          {/* Quick status badge */}
          <div className="px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 font-mono text-[10px] font-bold">
            {errorStatus}
          </div>
        </header>

        {/* --- ERROR DETAILS BOX --- */}
        <div className="bg-rose-500/5 border border-rose-500/20 p-4 rounded-lg flex flex-col space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wide text-rose-500 font-bold">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              <span>{t('errorBoundary.statusLabel', 'Error Status')}</span>
            </div>

            <button
              onClick={handleCopyDiagnostics}
              className="flex items-center gap-1 text-[10px] font-sans text-text-muted hover:text-text transition-colors bg-surface px-2 py-1 rounded border border-border"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span className="text-emerald-500">{t('errorBoundary.copied', 'Copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{t('errorBoundary.copyLog', 'Copy Diagnostic')}</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] font-mono text-rose-300 wrap-break-word leading-relaxed bg-background/60 p-3 rounded border border-rose-500/10 whitespace-pre-wrap max-h-36 overflow-y-auto">
            {errorMessage}
          </p>

          {/* Stack trace accordion toggle */}
          {stackTrace && (
            <div className="pt-1">
              <button
                onClick={() => setShowStack(!showStack)}
                className="flex items-center gap-1 text-[10px] font-mono text-text-muted hover:text-text transition-colors"
              >
                {showStack ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                <span>
                  {showStack 
                    ? t('errorBoundary.hideStack', 'Hide Stack Trace') 
                    : t('errorBoundary.showStack', 'Inspect Stack Trace')}
                </span>
              </button>

              {showStack && (
                <pre className="mt-2 p-3 text-[10px] font-mono text-text-muted bg-background/80 rounded border border-border/60 overflow-x-auto max-h-48 leading-normal">
                  {stackTrace}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* --- ISOLATION INFO / ESC SHORTCUT BANNER --- */}
        <div className="p-3.5 border border-dashed border-border/60 rounded-lg bg-background/40 flex items-center justify-between gap-3 text-[11px] font-mono text-text-muted uppercase tracking-wide">
          <span>{t('errorBoundary.isolationNote', 'Process isolated to prevent native App Crash // State preserved')}</span>
          <div className="flex items-center gap-1 text-[10px] bg-surface border border-border px-2 py-0.5 rounded text-text font-sans">
            <Keyboard className="w-3 h-3 text-text-muted" />
            <kbd className="font-mono font-bold text-primary">ESC</kbd>
          </div>
        </div>

        {/* --- FOOTER ACTIONS --- */}
        <footer className="flex items-center justify-between pt-2 border-t border-border/40">
          <span className="text-[10px] font-mono text-text-muted hidden sm:inline-block">
            {t('errorBoundary.keyboardTip', 'Press ESC to quick return')}
          </span>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button 
              onClick={() => navigate('/')}
              className="flex items-center justify-center gap-1.5 border border-border bg-surface hover:bg-surface-hover text-text font-semibold text-xs tracking-wide px-3.5 py-2 rounded-md transition-all duration-200 active:scale-[0.98]"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t('errorBoundary.actions.returnMain', 'Return Main')}</span>
            </button>

            <button 
              onClick={handleReload}
              className="flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs tracking-wide px-3.5 py-2 rounded-md shadow-sm transition-all duration-200 active:scale-[0.98]"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
              <span>{t('errorBoundary.actions.reload', 'Hot Reload Window')}</span>
            </button>
          </div>
        </footer>

      </div>
    </div>
  );
}