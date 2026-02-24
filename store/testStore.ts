/**
 * TEST STORE
 * 
 * Manages test-related state using Zustand.
 * Features:
 * - Role and question management
 * - Answer tracking
 * - Question navigation
 * - Mark for review functionality
 * - Auto-save coordination
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  Role,
  Section,
  Question,
  Answer,
  QuestionStatus,
  Violation,
} from '@/types';
import { useTimerStore } from '@/store/timerStore';
import * as api from '@/services/api';

interface TestState {
  // Test metadata
  attemptId: string | null;
  role: Role | null;
  currentSection: Section | null;
  currentQuestion: Question | null;

  // Answers and navigation
  answers: Record<string, Answer>; // questionId -> Answer
  questionStatuses: Record<string, QuestionStatus>; // questionId -> status

  // Proctoring
  violations: Violation[];
  warningCount: number;

  // UI state
  isLoading: boolean;
  error: string | null;
  isSubmitted: boolean;

  // Actions
  initializeTest: (role: Role) => void;
  setCurrentQuestion: (questionId: string) => void;
  setCurrentSection: (sectionId: string) => void;
  answerQuestion: (questionId: string, answerData: Partial<Answer>) => void;
  toggleMarkForReview: (questionId: string) => void;
  addViolation: (violation: Omit<Violation, 'id'>) => void;
  submitTest: () => Promise<boolean>;
  loadSavedState: () => Promise<void>;
  clearTest: () => void;
  getQuestionStatus: (questionId: string) => QuestionStatus['status'];
  getAllQuestions: () => Question[];
  getQuestionsBySection: (sectionId: string) => Question[];
}

export const useTestStore = create<TestState>()(
  devtools(
    (set, get) => ({
      // Initial state
      attemptId: null,
      role: null,
      currentSection: null,
      currentQuestion: null,
      answers: {},
      questionStatuses: {},
      violations: [],
      warningCount: 0,
      isLoading: false,
      error: null,
      isSubmitted: false,

      // Initialize test with role data
      initializeTest: (role: Role) => {
        const attemptId = `attempt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Build question status map
        const questionStatuses: Record<string, QuestionStatus> = {};
        let order = 0;
        
        role.sections.forEach((section) => {
          section.questions.forEach((question) => {
            questionStatuses[question.id] = {
              questionId: question.id,
              status: 'UNANSWERED',
              order: order++,
            };
          });
        });

        set({
          attemptId,
          role,
          currentSection: role.sections[0],
          currentQuestion: role.sections[0]?.questions[0] || null,
          answers: {},
          questionStatuses,
          violations: [],
          warningCount: 0,
          isLoading: false,
          error: null,
          isSubmitted: false,
        });

        // Save initial state with role info (needed for resume)
        api.saveTestState({
          attemptId,
          currentQuestionId: role.sections[0]?.questions[0]?.id || '',
          currentSectionId: role.sections[0]?.id || '',
          answers: {},
          timeRemaining: role.duration * 60,
          sectionTimeRemaining: role.sections.reduce((acc, section) => {
            acc[section.id] = section.duration * 60;
            return acc;
          }, {} as Record<string, number>),
          violations: [],
          // CRITICAL for resume: store role info so we can rebuild question tree
          role,
          attemptIdRef: attemptId,
        });
      },

      // Set current question
      setCurrentQuestion: (questionId: string) => {
        const state = get();
        const question = state.getAllQuestions().find((q) => q.id === questionId);
        
        if (question) {
          const section = state.role?.sections.find((s) => s.id === question.sectionId);
          set({
            currentQuestion: question,
            currentSection: section || state.currentSection,
          });
        }
      },

      // Set current section
      setCurrentSection: (sectionId: string) => {
        const state = get();
        const section = state.role?.sections.find((s) => s.id === sectionId);
        
        if (section) {
          set({
            currentSection: section,
            currentQuestion: section.questions[0] || state.currentQuestion,
          });
        }
      },

      // Answer a question
      answerQuestion: (questionId: string, answerData: Partial<Answer>) => {
        const state = get();
        const existingAnswer = state.answers[questionId];
        
        const newAnswer: Answer = {
          questionId,
          selectedOptions: answerData.selectedOptions,
          code: answerData.code,
          answeredAt: new Date().toISOString(),
          markedForReview: existingAnswer?.markedForReview || false,
          ...answerData,
        };

        // Determine new status
        const hasAnswer = 
          (newAnswer.selectedOptions && newAnswer.selectedOptions.length > 0) ||
          (newAnswer.code && newAnswer.code.trim().length > 0);
        
        const currentStatus = state.questionStatuses[questionId]?.status;
        let newStatus: QuestionStatus['status'];
        
        if (hasAnswer && currentStatus === 'MARKED_FOR_REVIEW') {
          newStatus = 'ANSWERED_AND_MARKED';
        } else if (hasAnswer) {
          newStatus = 'ANSWERED';
        } else if (currentStatus === 'MARKED_FOR_REVIEW' || currentStatus === 'ANSWERED_AND_MARKED') {
          newStatus = 'MARKED_FOR_REVIEW';
        } else {
          newStatus = 'UNANSWERED';
        }

        set({
          answers: {
            ...state.answers,
            [questionId]: newAnswer,
          },
          questionStatuses: {
            ...state.questionStatuses,
            [questionId]: {
              ...state.questionStatuses[questionId],
              status: newStatus,
            },
          },
        });
      },

      // Toggle mark for review
      toggleMarkForReview: (questionId: string) => {
        const state = get();
        const currentStatus = state.questionStatuses[questionId]?.status;
        const answer = state.answers[questionId];
        const hasAnswer = 
          (answer?.selectedOptions && answer.selectedOptions.length > 0) ||
          (answer?.code && answer.code.trim().length > 0);

        let newStatus: QuestionStatus['status'];
        
        if (currentStatus === 'MARKED_FOR_REVIEW') {
          newStatus = hasAnswer ? 'ANSWERED' : 'UNANSWERED';
        } else if (currentStatus === 'ANSWERED_AND_MARKED') {
          newStatus = 'ANSWERED';
        } else if (currentStatus === 'ANSWERED') {
          newStatus = 'ANSWERED_AND_MARKED';
        } else {
          newStatus = 'MARKED_FOR_REVIEW';
        }

        set({
          questionStatuses: {
            ...state.questionStatuses,
            [questionId]: {
              ...state.questionStatuses[questionId],
              status: newStatus,
            },
          },
          answers: {
            ...state.answers,
            [questionId]: {
              ...answer,
              questionId,
              markedForReview: newStatus === 'MARKED_FOR_REVIEW' || newStatus === 'ANSWERED_AND_MARKED',
              answeredAt: answer?.answeredAt || new Date().toISOString(),
            },
          },
        });
      },

      // Add violation
      addViolation: (violation: Omit<Violation, 'id'>) => {
        const state = get();
        const newViolation: Violation = {
          ...violation,
          id: `violation-${Date.now()}`,
        };

        set({
          violations: [...state.violations, newViolation],
          warningCount: state.warningCount + 1,
        });

        // Report to API
        if (state.attemptId) {
          api.reportViolation({
            attemptId: state.attemptId,
            violation,
          });
        }
      },

      // Submit test
      // CRITICAL: This is the final submission - must be idempotent and accurate
      submitTest: async () => {
        const state = get();
        
        // Guard: Already submitted
        if (state.isSubmitted) {
          console.warn('[TestStore] Test already submitted, ignoring duplicate submission');
          return true;
        }

        // Guard: No active attempt
        if (!state.attemptId) {
          set({ error: 'No active test attempt' });
          return false;
        }

        // Lock submission immediately to prevent duplicates
        set({ isLoading: true, error: null, isSubmitted: true });

        try {
          // Get latest timer state for accurate submission
          const timerState = useTimerStore.getState();
          
          // Build section breakdown for backend analytics
          const sectionBreakdown: Record<string, {
            timeRemaining: number;
            questionsAnswered: number;
            totalQuestions: number;
          }> = {};

          if (state.role) {
            state.role.sections.forEach((section) => {
              const sectionQuestions = section.questions;
              const answeredInSection = sectionQuestions.filter(q => 
                state.answers[q.id] && (
                  (state.answers[q.id].selectedOptions?.length ?? 0) > 0 ||
                  (state.answers[q.id].code?.trim().length ?? 0) > 0
                )
              ).length;

              sectionBreakdown[section.id] = {
                timeRemaining: timerState.sectionTimeRemaining[section.id] || 0,
                questionsAnswered: answeredInSection,
                totalQuestions: sectionQuestions.length,
              };
            });
          }

          // Build violation summary
          const violationSummary: Record<string, number> = {};
          state.violations.forEach(v => {
            violationSummary[v.type] = (violationSummary[v.type] || 0) + 1;
          });

          // Submit with comprehensive payload
          const response = await api.submitTest({
            attemptId: state.attemptId,
            answers: state.answers,
            timeRemaining: timerState.globalTimeRemaining,
            // Extended payload for backend
            sectionBreakdown,
            violationSummary,
            violations: state.violations,
            totalViolations: state.violations.length,
            submittedAt: new Date().toISOString(),
          } as any); // Type will be fixed when SubmitTestRequest is updated

          if (response.success) {
            // Stop timer on successful submission
            timerState.stopTimer();
            
            // Clear persisted state
            await api.clearTestState();
            
            set({
              isLoading: false,
            });
            
            console.info('[TestStore] Test submitted successfully', {
              attemptId: state.attemptId,
              answeredCount: Object.keys(state.answers).length,
              violationCount: state.violations.length,
            });
            
            return true;
          } else {
            // Unlock on failure so user can retry
            set({
              error: response.error || 'Failed to submit test',
              isLoading: false,
              isSubmitted: false,
            });
            return false;
          }
        } catch (error) {
          // Unlock on error so user can retry
          set({
            error: 'An unexpected error occurred during submission',
            isLoading: false,
            isSubmitted: false,
          });
          console.error('[TestStore] Submission error:', error);
          return false;
        }
      },

      // Load saved state from localStorage
      // CRITICAL: Rebuilds questionStatuses from saved answers for accurate palette UI
      loadSavedState: async () => {
        try {
          const savedState = await api.loadTestState();
          
          if (!savedState) {
            return;
          }

          const state = get();
          const restoredRole = savedState.role || state.role;

          // Can't restore without role data (use saved role if available)
          if (!restoredRole) {
            console.warn('[TestStore] Cannot restore state without role');
            return;
          }

          // Restore answers
          const restoredAnswers = savedState.answers || {};

          // Build base question status map from restored role
          const rebuiltStatuses: Record<string, QuestionStatus> = {};
          let order = 0;
          restoredRole.sections.forEach((section) => {
            section.questions.forEach((question) => {
              rebuiltStatuses[question.id] = {
                questionId: question.id,
                status: 'UNANSWERED',
                order: order++,
              };
            });
          });

          // Overlay statuses from saved answers (and marked-for-review flags)
          Object.entries(restoredAnswers).forEach(([questionId, answer]) => {
            const hasAnswer = 
              (answer.selectedOptions && answer.selectedOptions.length > 0) ||
              (answer.code && answer.code.trim().length > 0);
            
            if (rebuiltStatuses[questionId]) {
              if (answer.markedForReview && hasAnswer) {
                rebuiltStatuses[questionId].status = 'ANSWERED_AND_MARKED';
              } else if (hasAnswer) {
                rebuiltStatuses[questionId].status = 'ANSWERED';
              } else if (answer.markedForReview) {
                rebuiltStatuses[questionId].status = 'MARKED_FOR_REVIEW';
              }
            }
          });
          
          // Restore violations
          const restoredViolations = savedState.violations || [];

          // Restore current question and section using restored role
          let restoredSection: Section | null = null;
          let restoredQuestion: Question | null = null;

          if (savedState.currentSectionId) {
            restoredSection =
              restoredRole.sections.find((s) => s.id === savedState.currentSectionId) || null;
          }

          if (savedState.currentQuestionId) {
            const question = restoredRole.sections
              .flatMap((section) => section.questions)
              .find((q) => q.id === savedState.currentQuestionId);
            if (question) {
              restoredQuestion = question;
              restoredSection =
                restoredRole.sections.find((s) => s.id === question.sectionId) || restoredSection;
            }
          }

          // Fallbacks if saved IDs are missing
          if (!restoredSection) {
            restoredSection = restoredRole.sections[0] || null;
          }
          if (!restoredQuestion && restoredSection) {
            restoredQuestion = restoredSection.questions[0] || null;
          }

          // Apply restored state atomically (including role + attemptId)
          set({
            attemptId: savedState.attemptId || savedState.attemptIdRef || null,
            role: restoredRole,
            answers: restoredAnswers,
            questionStatuses: rebuiltStatuses,
            violations: restoredViolations,
            warningCount: restoredViolations.length,
            currentQuestion: restoredQuestion,
            currentSection: restoredSection,
          });

          console.info('[TestStore] State restored successfully', {
            attemptId: savedState.attemptId,
            answersCount: Object.keys(restoredAnswers).length,
            violationsCount: restoredViolations.length,
            currentQuestionId: restoredQuestion?.id,
          });
        } catch (error) {
          console.error('[TestStore] Failed to load saved state:', error);
          // Don't throw - allow test to continue with fresh state
        }
      },

      // Clear test state
      clearTest: () => {
        api.clearTestState();
        
        set({
          attemptId: null,
          role: null,
          currentSection: null,
          currentQuestion: null,
          answers: {},
          questionStatuses: {},
          violations: [],
          warningCount: 0,
          isLoading: false,
          error: null,
          isSubmitted: false,
        });
      },

      // Get question status
      getQuestionStatus: (questionId: string) => {
        return get().questionStatuses[questionId]?.status || 'UNANSWERED';
      },

      // Get all questions
      getAllQuestions: () => {
        const state = get();
        if (!state.role) return [];
        
        return state.role.sections.flatMap((section) => section.questions);
      },

      // Get questions by section
      getQuestionsBySection: (sectionId: string) => {
        const state = get();
        const section = state.role?.sections.find((s) => s.id === sectionId);
        return section?.questions || [];
      },
    }),
    { name: 'test-store' }
  )
);
