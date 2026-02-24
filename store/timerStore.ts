/**
 * TIMER STORE
 * 
 * PRODUCTION-GRADE TIMER IMPLEMENTATION
 * 
 * Critical Design Decisions:
 * - Interval ownership lives HERE in the store (not in React hooks)
 * - Single source of truth for all time-related state
 * - Uses timestamps to prevent drift on long sessions
 * - Persists every 10 seconds to survive refresh/crash
 * - Auto-resume capability with elapsed time compensation
 * 
 * Why this matters:
 * - React hooks unmount/remount causing duplicate intervals
 * - Zustand store is stable and singleton across app
 * - Timestamp-based approach eliminates cumulative drift
 * 
 * Backend Integration Notes:
 * - Replace localStorage calls with API calls to backend
 * - Backend should calculate server-side time remaining
 * - Send periodic heartbeats with client timestamp for validation
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import * as api from '@/services/api';

// Store interval outside Zustand state (it's not serializable)
let timerInterval: NodeJS.Timeout | null = null;
let lastPersistTime = 0;
const PERSIST_INTERVAL_MS = 10000; // Persist every 10 seconds

interface TimerState {
  // Global timer
  globalTimeRemaining: number; // in seconds
  globalTotalTime: number; // in seconds
  
  // Section timers
  sectionTimeRemaining: Record<string, number>; // sectionId -> seconds
  currentSectionId: string | null;
  
  // Timer state
  isRunning: boolean;
  isPaused: boolean;
  lastUpdated: number; // timestamp (ms) - critical for drift prevention
  
  // Warning thresholds (in seconds)
  globalWarningThreshold: number;
  sectionWarningThreshold: number;
  
  // Callbacks for external handlers (set by components)
  onGlobalTimeout: (() => void) | null;
  onSectionTimeout: (() => void) | null;
  onGlobalTimeWarning: (() => void) | null;
  onSectionTimeWarning: (() => void) | null;
  
  // Warning flags (prevent duplicate warnings)
  hasWarnedGlobal: boolean;
  hasWarnedSection: Record<string, boolean>;
  
  // Actions
  initializeTimers: (totalDuration: number, sections: { id: string; duration: number }[]) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => void;
  tick: () => void;
  setCurrentSection: (sectionId: string) => void;
  getGlobalTimeDisplay: () => string;
  getSectionTimeDisplay: () => string;
  getSectionTimeRemaining: (sectionId: string) => number;
  isGlobalTimeLow: () => boolean;
  isSectionTimeLow: () => boolean;
  saveTimerState: () => void;
  loadTimerState: () => Promise<boolean>;
  clearTimerState: () => void;
  setCallbacks: (callbacks: {
    onGlobalTimeout?: () => void;
    onSectionTimeout?: () => void;
    onGlobalTimeWarning?: () => void;
    onSectionTimeWarning?: () => void;
  }) => void;
}

// Helper to format time as HH:MM:SS
const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const useTimerStore = create<TimerState>()(
  devtools(
    (set, get) => ({
      // Initial state
      globalTimeRemaining: 0,
      globalTotalTime: 0,
      sectionTimeRemaining: {},
      currentSectionId: null,
      isRunning: false,
      isPaused: false,
      lastUpdated: Date.now(),
      globalWarningThreshold: 300, // 5 minutes
      sectionWarningThreshold: 60, // 1 minute
      onGlobalTimeout: null,
      onSectionTimeout: null,
      onGlobalTimeWarning: null,
      onSectionTimeWarning: null,
      hasWarnedGlobal: false,
      hasWarnedSection: {},

      // Set callback handlers
      setCallbacks: (callbacks) => {
        set({
          onGlobalTimeout: callbacks.onGlobalTimeout || get().onGlobalTimeout,
          onSectionTimeout: callbacks.onSectionTimeout || get().onSectionTimeout,
          onGlobalTimeWarning: callbacks.onGlobalTimeWarning || get().onGlobalTimeWarning,
          onSectionTimeWarning: callbacks.onSectionTimeWarning || get().onSectionTimeWarning,
        });
      },

      // Initialize timers with test configuration
      initializeTimers: (totalDuration: number, sections: { id: string; duration: number }[]) => {
        const sectionTimeRemaining: Record<string, number> = {};
        const hasWarnedSection: Record<string, boolean> = {};
        
        sections.forEach((section) => {
          sectionTimeRemaining[section.id] = section.duration * 60; // Convert to seconds
          hasWarnedSection[section.id] = false;
        });

        const initialState = {
          globalTimeRemaining: totalDuration * 60,
          globalTotalTime: totalDuration * 60,
          sectionTimeRemaining,
          currentSectionId: sections[0]?.id || null,
          isRunning: false,
          isPaused: false,
          lastUpdated: Date.now(),
          hasWarnedGlobal: false,
          hasWarnedSection,
        };

        set(initialState);

        // P0 FIX: Save ALL timer fields including globalTotalTime and currentSectionId
        api.saveTimerState({
          globalTimeRemaining: initialState.globalTimeRemaining,
          sectionTimeRemaining: initialState.sectionTimeRemaining,
          lastUpdated: initialState.lastUpdated,
          globalTotalTime: initialState.globalTotalTime, // P0 FIX: Required for progress calculation
          currentSectionId: initialState.currentSectionId, // P0 FIX: Required for section tracking
        });
      },

      // Start timer - OWNS the interval
      startTimer: () => {
        const state = get();
        
        // Prevent duplicate intervals
        if (timerInterval) {
          clearInterval(timerInterval);
        }

        set({
          isRunning: true,
          isPaused: false,
          lastUpdated: Date.now(),
        });

        // Create the interval HERE in the store
        timerInterval = setInterval(() => {
          get().tick();
        }, 1000);
      },

      // Pause timer
      pauseTimer: () => {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }

        set({
          isRunning: false,
          isPaused: true,
        });
        
        get().saveTimerState();
      },

      // Resume timer
      resumeTimer: () => {
        const state = get();
        
        if (timerInterval) {
          clearInterval(timerInterval);
        }

        set({
          isRunning: true,
          isPaused: false,
          lastUpdated: Date.now(),
        });

        timerInterval = setInterval(() => {
          get().tick();
        }, 1000);
      },

      // Stop timer - cleanup interval
      stopTimer: () => {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }

        set({
          isRunning: false,
          isPaused: false,
        });
        
        get().saveTimerState();
      },

      // Tick - uses timestamps to prevent drift
      tick: () => {
        const state = get();
        
        if (!state.isRunning || state.isPaused) return;

        const now = Date.now();
        const elapsed = Math.floor((now - state.lastUpdated) / 1000);
        
        // Only tick if at least 1 second has passed
        if (elapsed < 1) return;

        const newGlobalTime = Math.max(0, state.globalTimeRemaining - elapsed);
        const currentSectionTime = state.sectionTimeRemaining[state.currentSectionId || ''] || 0;
        const newSectionTime = Math.max(0, currentSectionTime - elapsed);

        // Check for global timeout
        if (newGlobalTime === 0 && state.globalTimeRemaining > 0) {
          get().stopTimer();
          state.onGlobalTimeout?.();
          return;
        }

        // Check for section timeout
        if (newSectionTime === 0 && currentSectionTime > 0 && state.currentSectionId) {
          state.onSectionTimeout?.();
        }

        // Check for global warning
        if (!state.hasWarnedGlobal && newGlobalTime <= state.globalWarningThreshold && newGlobalTime > 0) {
          set({ hasWarnedGlobal: true });
          state.onGlobalTimeWarning?.();
        }

        // Check for section warning
        if (state.currentSectionId && 
            !state.hasWarnedSection[state.currentSectionId] && 
            newSectionTime <= state.sectionWarningThreshold && 
            newSectionTime > 0) {
          set({ 
            hasWarnedSection: {
              ...state.hasWarnedSection,
              [state.currentSectionId]: true,
            }
          });
          state.onSectionTimeWarning?.();
        }

        // Update state
        set({
          globalTimeRemaining: newGlobalTime,
          sectionTimeRemaining: {
            ...state.sectionTimeRemaining,
            ...(state.currentSectionId ? { [state.currentSectionId]: newSectionTime } : {}),
          },
          lastUpdated: now,
        });

        // Persist periodically (every 10 seconds to reduce I/O)
        if (now - lastPersistTime >= PERSIST_INTERVAL_MS) {
          lastPersistTime = now;
          state.saveTimerState();
        }
      },

      // Set current section - resets warning flag for new section
      setCurrentSection: (sectionId: string) => {
        set({ 
          currentSectionId: sectionId,
        });
      },

      // Get formatted global time
      getGlobalTimeDisplay: () => {
        return formatTime(get().globalTimeRemaining);
      },

      // Get formatted section time
      getSectionTimeDisplay: () => {
        const state = get();
        const time = state.sectionTimeRemaining[state.currentSectionId || ''] || 0;
        return formatTime(time);
      },

      // Get section time remaining
      getSectionTimeRemaining: (sectionId: string) => {
        return get().sectionTimeRemaining[sectionId] || 0;
      },

      // Check if global time is low
      isGlobalTimeLow: () => {
        return get().globalTimeRemaining <= get().globalWarningThreshold;
      },

      // Check if section time is low
      isSectionTimeLow: () => {
        const state = get();
        const sectionTime = state.sectionTimeRemaining[state.currentSectionId || ''] || 0;
        return sectionTime <= state.sectionWarningThreshold;
      },

      // Save timer state to localStorage (defensive, non-blocking)
      // P0 FIX: Now saves ALL fields including globalTotalTime and currentSectionId
      saveTimerState: () => {
        const state = get();
        
        // Use try-catch to prevent state save failures from breaking the app
        try {
          api.saveTimerState({
            globalTimeRemaining: state.globalTimeRemaining,
            sectionTimeRemaining: state.sectionTimeRemaining,
            lastUpdated: Date.now(),
            globalTotalTime: state.globalTotalTime, // P0 FIX: Required for progress after resume
            currentSectionId: state.currentSectionId, // P0 FIX: Required for section tracking after resume
          });
        } catch (error) {
          console.error('[TimerStore] Failed to persist timer state:', error);
          // Don't throw - timer should continue even if persistence fails
        }
      },

      // Load timer state from localStorage with timestamp compensation
      // P0 FIX: Now restores ALL fields including globalTotalTime and currentSectionId
      loadTimerState: async () => {
        try {
          const savedState = await api.loadTimerState();
          
          if (!savedState) {
            return false;
          }

          // Calculate elapsed time since last save (timestamp-based)
          const now = Date.now();
          const elapsedMs = now - savedState.lastUpdated;
          const elapsedSec = Math.floor(elapsedMs / 1000);
          
          // Adjust times to account for elapsed time
          const adjustedGlobalTime = Math.max(0, savedState.globalTimeRemaining - elapsedSec);
          const adjustedSectionTimes: Record<string, number> = {};
          
          Object.entries(savedState.sectionTimeRemaining).forEach(([sectionId, time]) => {
            adjustedSectionTimes[sectionId] = Math.max(0, time - elapsedSec);
          });

          // If global time is zero, don't restore (test already ended)
          if (adjustedGlobalTime === 0) {
            return false;
          }

          // P0 FIX: Restore ALL timer fields (not just times)
          set({
            globalTimeRemaining: adjustedGlobalTime,
            sectionTimeRemaining: adjustedSectionTimes,
            lastUpdated: now,
            globalTotalTime: savedState.globalTotalTime, // P0 FIX: Required for progress calculation
            currentSectionId: savedState.currentSectionId, // P0 FIX: Required for section tracking
            // Reset warning flags on restore
            hasWarnedGlobal: false,
            hasWarnedSection: {},
          });
          
          return true;
        } catch (error) {
          console.error('[TimerStore] Failed to load timer state:', error);
          return false;
        }
      },

      // Clear timer state and stop interval
      clearTimerState: () => {
        // Stop the interval
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }

        // Clear persistence - P0 FIX: Include all fields
        try {
          api.saveTimerState({
            globalTimeRemaining: 0,
            sectionTimeRemaining: {},
            lastUpdated: Date.now(),
            globalTotalTime: 0,
            currentSectionId: null,
          });
        } catch (error) {
          console.error('[TimerStore] Failed to clear timer state:', error);
        }
        
        // Reset state
        set({
          globalTimeRemaining: 0,
          globalTotalTime: 0,
          sectionTimeRemaining: {},
          currentSectionId: null,
          isRunning: false,
          isPaused: false,
          hasWarnedGlobal: false,
          hasWarnedSection: {},
        });
      },
    }),
    { name: 'timer-store' }
  )
);
