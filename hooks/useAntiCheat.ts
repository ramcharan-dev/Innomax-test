"use client";

import { useEffect, useCallback, useRef } from 'react';
import { useTestStore } from '@/store/testStore';
import { ViolationType } from '@/types';

interface UseAntiCheatOptions {
  enabled?: boolean;
  onViolation?: (type: ViolationType, count: number) => void;
  maxViolations?: number;
  onMaxViolationsReached?: () => void;
}

/**
 * useAntiCheat Hook
 * 
 * PRODUCTION-GRADE ANTI-CHEAT IMPLEMENTATION
 * 
 * Key improvements:
 * - THROTTLING: Prevents violation spam (max 1 per type per 3 seconds)
 * - PERSISTENCE: Violations stored in testStore, persisted via auto-save
 * - SMART BLOCKING: Doesn't block essential OS shortcuts (Ctrl+T, Cmd+W, etc.)
 * - ALLOW CODING: Copy/paste allowed in Monaco editor (coding questions)
 * - UX-SAFE: Clear messaging, recovery instructions
 * 
 * What's monitored:
 * - Tab switches (visibilitychange)
 * - Window blur (focus loss)
 * - Copy/paste (in non-editor areas)
 * - Right-click (context menu)
 * - Dev tools shortcuts (F12, Ctrl+Shift+I)
 * 
 * What's NOT blocked:
 * - Browser tabs/windows management (Ctrl+T, Ctrl+W, Ctrl+Tab)
 * - System functions (Cmd+Space, Win key, Alt+Tab)
 * - Text editing in code editor
 * - Refresh (Ctrl+R) - handled gracefully by resume system
 */
export function useAntiCheat(options: UseAntiCheatOptions = {}) {
  const {
    enabled = true,
    onViolation,
    maxViolations = 5,
    onMaxViolationsReached,
  } = options;

  // Use selector to avoid full store subscription
  const addViolation = useTestStore((state) => state.addViolation);
  const violationCount = useTestStore((state) => state.violations.length);
  
  const isActiveRef = useRef(true);
  const lastViolationTime = useRef<Record<ViolationType, number>>({} as any);
  
  const THROTTLE_MS = 3000; // Max 1 violation per type per 3 seconds

  // Report a violation with throttling
  const reportViolation = useCallback(
    (type: ViolationType, details?: string) => {
      if (!enabled || !isActiveRef.current) return;

      // Throttle: ignore if same type reported recently
      const now = Date.now();
      const lastTime = lastViolationTime.current[type] || 0;
      
      if (now - lastTime < THROTTLE_MS) {
        return; // Throttled
      }

      lastViolationTime.current[type] = now;

      // Add to store (will be persisted via auto-save)
      addViolation({
        type,
        timestamp: new Date().toISOString(),
        details,
      });

      // Notify parent component
      const newCount = violationCount + 1;
      onViolation?.(type, newCount);

      // Check max violations
      if (newCount >= maxViolations) {
        onMaxViolationsReached?.();
      }
    },
    [enabled, maxViolations, onViolation, onMaxViolationsReached, addViolation, violationCount]
  );

  // Handle visibility change (tab switch)
  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportViolation('TAB_SWITCH', 'User switched to another tab or minimized window');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, reportViolation]);

  // Handle window blur (clicked outside window)
  useEffect(() => {
    if (!enabled) return;

    const handleBlur = () => {
      // Only report if document is still visible (not just a dialog)
      if (!document.hidden) {
        reportViolation('WINDOW_BLUR', 'Window lost focus');
      }
    };

    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('blur', handleBlur);
    };
  }, [enabled, reportViolation]);

  // Prevent copy/paste (but allow in Monaco editor)
  useEffect(() => {
    if (!enabled) return;

    const handleCopy = (e: ClipboardEvent) => {
      // Allow copy in Monaco editor (has class 'monaco-editor')
      const target = e.target as HTMLElement;
      if (target.closest('.monaco-editor')) {
        return; // Allow
      }
      
      e.preventDefault();
      reportViolation('COPY_PASTE', 'Copy attempted outside code editor');
    };

    const handlePaste = (e: ClipboardEvent) => {
      // Allow paste in Monaco editor and input fields
      const target = e.target as HTMLElement;
      if (target.closest('.monaco-editor') || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return; // Allow
      }
      
      e.preventDefault();
      reportViolation('COPY_PASTE', 'Paste attempted outside allowed areas');
    };

    const handleCut = (e: ClipboardEvent) => {
      // Allow cut in Monaco editor
      const target = e.target as HTMLElement;
      if (target.closest('.monaco-editor')) {
        return; // Allow
      }
      
      e.preventDefault();
      reportViolation('COPY_PASTE', 'Cut attempted outside code editor');
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('cut', handleCut);

    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('cut', handleCut);
    };
  }, [enabled, reportViolation]);

  // Prevent right-click
  useEffect(() => {
    if (!enabled) return;

    const handleContextMenu = (e: MouseEvent) => {
      // Allow right-click in Monaco editor (for refactoring, etc.)
      const target = e.target as HTMLElement;
      if (target.closest('.monaco-editor')) {
        return; // Allow
      }

      e.preventDefault();
      reportViolation('RIGHT_CLICK', 'Right-click attempted');
    };

    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [enabled, reportViolation]);

  // Prevent dangerous keyboard shortcuts (but allow essential browser functions)
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      
      // F12 - developer tools
      if (key === 'f12') {
        e.preventDefault();
        reportViolation('KEYBOARD_SHORTCUT', 'F12 (DevTools) attempted');
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        // Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C - developer tools
        if (e.shiftKey && ['i', 'j', 'c'].includes(key)) {
          e.preventDefault();
          reportViolation('KEYBOARD_SHORTCUT', `Ctrl+Shift+${key.toUpperCase()} (DevTools) attempted`);
          return;
        }

        // Ctrl+U - view source
        if (key === 'u') {
          e.preventDefault();
          reportViolation('KEYBOARD_SHORTCUT', 'Ctrl+U (View Source) attempted');
          return;
        }

        // NOTE: We do NOT block:
        // - Ctrl+T (new tab) - browser manages this
        // - Ctrl+W (close tab) - browser manages this
        // - Ctrl+Tab (switch tabs) - browser manages this
        // - Ctrl+R (refresh) - handled gracefully by resume system
        // - Ctrl+C/V/X in Monaco editor - allowed above
        // - Ctrl+S (save) - user might habitually press it
      }

      // Allow Alt+Tab (OS-level, can't prevent anyway)
      // Allow Cmd+Space (Spotlight on Mac)
      // Allow Win key (Start menu on Windows)
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, reportViolation]);

  // Control methods
  const pause = useCallback(() => {
    isActiveRef.current = false;
  }, []);

  const resume = useCallback(() => {
    isActiveRef.current = true;
  }, []);

  const reset = useCallback(() => {
    lastViolationTime.current = {} as any;
    isActiveRef.current = true;
  }, []);

  return {
    violationCount,
    pause,
    resume,
    reset,
    reportViolation,
  };
}
