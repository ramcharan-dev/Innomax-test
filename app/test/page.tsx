"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { TestHeader } from "@/components/test/TestHeader";
import { QuestionPalette } from "@/components/test/QuestionPalette";
import { QuestionContent } from "@/components/test/QuestionContent";
import { RightPanel } from "@/components/test/RightPanel";
import { SubmitDialog } from "@/components/test/SubmitDialog";
import { ViolationWarning } from "@/components/test/ViolationWarning";
import { TimeWarning } from "@/components/test/TimeWarning";
import { useAuthStore } from "@/store/authStore";
import { useTestStore } from "@/store/testStore";
import { useTimerStore } from "@/store/timerStore";
import { useTimer } from "@/hooks/useTimer";
import { useAutoSave } from "@/hooks/useAutoSave";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { ViolationType } from "@/types";

export default function TestPage() {
  const router = useRouter();
  
  // PERFORMANCE: Use selectors to only subscribe to what we need
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  
  const role = useTestStore((state) => state.role);
  const currentQuestion = useTestStore((state) => state.currentQuestion);
  const currentSection = useTestStore((state) => state.currentSection);
  const submitTest = useTestStore((state) => state.submitTest);
  
  const setTimerSection = useTimerStore((state) => state.setCurrentSection);
  const initializeTimers = useTimerStore((state) => state.initializeTimers);
  const loadTimerState = useTimerStore((state) => state.loadTimerState);
  const startTimerStore = useTimerStore((state) => state.startTimer);
  const pauseTimerStore = useTimerStore((state) => state.pauseTimer);
  
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [showViolationWarning, setShowViolationWarning] = useState(false);
  const [showTimeWarning, setShowTimeWarning] = useState(false);
  const [violationMessage, setViolationMessage] = useState("");
  const [timeWarningType, setTimeWarningType] = useState<"global" | "section">("global");
  const [restoreComplete, setRestoreComplete] = useState(false);

  const { triggerAutoSave } = useAutoSave();

  // Timer callbacks
  const handleGlobalTimeout = useCallback(() => {
    submitTest();
    router.push("/completed?reason=timeout");
  }, [submitTest, router]);

  const handleSectionTimeout = useCallback(() => {
    // Auto-move to next section or submit
    const sections = role?.sections || [];
    const currentIndex = sections.findIndex((s) => s.id === currentSection?.id);
    
    if (currentIndex < sections.length - 1) {
      // Move to next section
      const nextSection = sections[currentIndex + 1];
      useTestStore.getState().setCurrentSection(nextSection.id);
      setTimerSection(nextSection.id);
    } else {
      // Last section - show submit dialog
      setShowSubmitDialog(true);
    }
  }, [role?.sections, currentSection?.id, setTimerSection]);

  const handleGlobalTimeWarning = useCallback(() => {
    setTimeWarningType("global");
    setShowTimeWarning(true);
  }, []);

  const handleSectionTimeWarning = useCallback(() => {
    setTimeWarningType("section");
    setShowTimeWarning(true);
  }, []);

  // Initialize timer
  const timer = useTimer(
    handleGlobalTimeout,
    handleSectionTimeout,
    handleGlobalTimeWarning,
    handleSectionTimeWarning
  );

  // Anti-cheat
  const handleViolation = useCallback((type: ViolationType, count: number) => {
    const messages: Record<ViolationType, string> = {
      TAB_SWITCH: "You switched to another tab. This is a violation.",
      WINDOW_BLUR: "You clicked outside the test window. This is a violation.",
      COPY_PASTE: "Copy/paste is not allowed during the test.",
      RIGHT_CLICK: "Right-click is disabled during the test.",
      KEYBOARD_SHORTCUT: "Keyboard shortcuts are disabled during the test.",
      MULTIPLE_MONITORS: "Multiple monitors detected.",
      CAMERA_OFF: "Camera was turned off.",
      MICROPHONE_OFF: "Microphone was turned off.",
    };

    setViolationMessage(
      `${messages[type]} Warning ${count}/5. Further violations may result in test termination.`
    );
    setShowViolationWarning(true);
  }, []);

  const handleMaxViolations = useCallback(() => {
    submitTest();
    router.push("/completed?reason=violation");
  }, [submitTest, router]);

  const { violationCount } = useAntiCheat({
    enabled: true,
    onViolation: handleViolation,
    maxViolations: 5,
    onMaxViolationsReached: handleMaxViolations,
  });

  const initializedRef = useRef(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  // Redirect if no role selected
  useEffect(() => {
    if (restoreComplete && isAuthenticated && !role) {
      router.push("/role-selection");
    }
  }, [isAuthenticated, role, router, restoreComplete]);

  // Initialize test and timer (only once)
  useEffect(() => {
    if (!isAuthenticated || initializedRef.current) {
      return;
    }

    initializedRef.current = true;

    const restore = async () => {
      try {
        // Load saved test state (may hydrate role)
        await useTestStore.getState().loadSavedState();

        const restoredRole = useTestStore.getState().role;
        const restoredSectionId = useTestStore.getState().currentSection?.id;

        // Try to restore timer, otherwise initialize fresh
        const loaded = await loadTimerState();
        if (!loaded && restoredRole) {
          initializeTimers(
            restoredRole.duration,
            restoredRole.sections.map((s) => ({ id: s.id, duration: s.duration }))
          );

          // Ensure section timer aligns with restored section
          if (restoredSectionId) {
            setTimerSection(restoredSectionId);
          }
        }

        // Start the timer only if we have a role
        if (restoredRole) {
          startTimerStore();
        }
      } finally {
        setRestoreComplete(true);
      }
    };

    restore();

    // Cleanup: pause timer on unmount
    return () => {
      pauseTimerStore();
    };
  }, [isAuthenticated, loadTimerState, initializeTimers, pauseTimerStore, startTimerStore, setTimerSection]);

  // Handle submit
  const handleSubmit = async () => {
    const success = await submitTest();
    if (success) {
      router.push("/completed");
    }
  };

  if (!isAuthenticated || !role || !currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <TestHeader
        candidateName={user?.name || "Candidate"}
        globalTimeDisplay={timer.globalTimeDisplay}
        isGlobalTimeLow={timer.isGlobalTimeLow}
        progress={timer.progress}
        violationCount={violationCount}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Question Palette */}
        <QuestionPalette
          sections={role.sections}
          currentQuestionId={currentQuestion.id}
          onQuestionSelect={(questionId) => {
            useTestStore.getState().setCurrentQuestion(questionId);
            triggerAutoSave();
          }}
        />

        {/* Center - Question Content */}
        <div className="flex-1 overflow-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <QuestionContent
                question={currentQuestion}
                onAnswer={(answer) => {
                  useTestStore.getState().answerQuestion(currentQuestion.id, answer);
                  triggerAutoSave();
                }}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Panel */}
        <RightPanel
          sectionName={currentSection?.name || ""}
          sectionTimeDisplay={timer.sectionTimeDisplay}
          isSectionTimeLow={timer.isSectionTimeLow}
          isMarkedForReview={
            useTestStore.getState().answers[currentQuestion.id]?.markedForReview || false
          }
          onMarkForReview={() => {
            useTestStore.getState().toggleMarkForReview(currentQuestion.id);
            triggerAutoSave();
          }}
          onSubmit={() => setShowSubmitDialog(true)}
        />
      </div>

      {/* Dialogs */}
      <SubmitDialog
        open={showSubmitDialog}
        onOpenChange={setShowSubmitDialog}
        onConfirm={handleSubmit}
        answeredCount={Object.keys(useTestStore.getState().answers).length}
        totalCount={useTestStore.getState().getAllQuestions().length}
        markedForReviewCount={Object.values(useTestStore.getState().answers).filter(
          (a) => a.markedForReview
        ).length}
      />

      <ViolationWarning
        open={showViolationWarning}
        onOpenChange={setShowViolationWarning}
        message={violationMessage}
      />

      <TimeWarning
        open={showTimeWarning}
        onOpenChange={setShowTimeWarning}
        type={timeWarningType}
        timeRemaining={
          timeWarningType === "global"
            ? timer.globalTimeDisplay
            : timer.sectionTimeDisplay
        }
      />
    </div>
  );
}
