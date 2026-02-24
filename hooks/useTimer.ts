"use client";

import { useEffect } from 'react';
import { useTimerStore } from '@/store/timerStore';

/**
 * useTimer Hook
 * 
 * SIMPLIFIED HOOK - Timer logic now lives in the store
 * 
 * This hook is now just a thin connector that:
 * 1. Subscribes to timer state from the store
 * 2. Registers callback handlers with the store
 * 3. Returns computed values for UI consumption
 * 
 * WHY THIS CHANGE:
 * - Interval ownership in React hooks caused duplicate intervals on remount
 * - Store-owned intervals are singleton and stable
 * - Callbacks registered once, preventing stale closure bugs
 * - No more infinite loops from hook dependencies
 */
export function useTimer(
  onGlobalTimeout?: () => void,
  onSectionTimeout?: () => void,
  onGlobalTimeWarning?: () => void,
  onSectionTimeWarning?: () => void
) {
  const {
    globalTimeRemaining,
    globalTotalTime,
    sectionTimeRemaining,
    currentSectionId,
    isRunning,
    isPaused,
    getGlobalTimeDisplay,
    getSectionTimeDisplay,
    isGlobalTimeLow,
    isSectionTimeLow,
    startTimer,
    stopTimer,
    pauseTimer,
    resumeTimer,
    setCallbacks,
  } = useTimerStore();

  // Register callbacks with the store (only once on mount)
  useEffect(() => {
    setCallbacks({
      onGlobalTimeout,
      onSectionTimeout,
      onGlobalTimeWarning,
      onSectionTimeWarning,
    });
  }, [onGlobalTimeout, onSectionTimeout, onGlobalTimeWarning, onSectionTimeWarning, setCallbacks]);

  return {
    // Time values
    globalTimeRemaining,
    globalTotalTime,
    sectionTimeRemaining: currentSectionId
      ? sectionTimeRemaining[currentSectionId] || 0
      : 0,
    
    // Formatted displays
    globalTimeDisplay: getGlobalTimeDisplay(),
    sectionTimeDisplay: getSectionTimeDisplay(),
    
    // State flags
    isRunning,
    isPaused,
    isGlobalTimeLow: isGlobalTimeLow(),
    isSectionTimeLow: isSectionTimeLow(),
    
    // Progress calculation
    progress: globalTotalTime > 0
      ? Math.round(((globalTotalTime - globalTimeRemaining) / globalTotalTime) * 100)
      : 0,
    
    // Control functions (already stable from Zustand)
    startTimer,
    stopTimer,
    pauseTimer,
    resumeTimer,
  };
}
