/**
 * API CONTRACTS & TYPE DEFINITIONS
 * 
 * This file contains all the TypeScript interfaces and types used throughout
 * the assessment platform. These contracts define the expected data structures
 * for API communication.
 * 
 * When integrating with a real backend, ensure these contracts are maintained
 * or update them to match your backend's API specification.
 */

// ============================================
// AUTHENTICATION TYPES
// ============================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token?: string;
  user?: User;
  error?: string;
  errorCode?: LoginErrorCode;
}

export type LoginErrorCode = 
  | 'INVALID_CREDENTIALS' 
  | 'TEST_ALREADY_ATTEMPTED' 
  | 'ACCOUNT_LOCKED'
  | 'SERVER_ERROR';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'candidate' | 'admin';
}

// ============================================
// ROLE & QUESTION TYPES
// ============================================

export interface Role {
  id: string;
  name: string;
  description: string;
  duration: number; // in minutes
  sections: Section[];
}

export interface Section {
  id: string;
  name: string;
  duration: number; // in minutes
  questions: Question[];
}

export type QuestionType = 'MCQ_SINGLE' | 'MCQ_MULTIPLE' | 'CODING' | 'SQL';

export interface Question {
  id: string;
  type: QuestionType;
  sectionId: string;
  text: string;
  options?: Option[]; // For MCQ types
  codeTemplate?: string; // For CODING type
  sqlTemplate?: string; // For SQL type
  points: number;
  order: number;
}

export interface Option {
  id: string;
  text: string;
}

export interface GetQuestionsResponse {
  success: boolean;
  role?: Role;
  error?: string;
}

// ============================================
// TEST ATTEMPT TYPES
// ============================================

export interface TestAttempt {
  id: string;
  userId: string;
  roleId: string;
  startedAt: string;
  submittedAt?: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'TIMEOUT';
  answers: Record<string, Answer>; // questionId -> Answer
  violations: Violation[];
}

export interface Answer {
  questionId: string;
  // For MCQ types
  selectedOptions?: string[];
  // For CODING/SQL types
  code?: string;
  // Metadata
  answeredAt: string;
  markedForReview: boolean;
}

export interface AutoSaveRequest {
  attemptId: string;
  questionId: string;
  answer: Partial<Answer>;
  timeRemaining: number;
  sectionTimeRemaining: number;
}

export interface AutoSaveResponse {
  success: boolean;
  timestamp?: string;
  error?: string;
}

export interface ResumeState {
  attemptId: string;
  currentQuestionId: string;
  currentSectionId: string;
  answers: Record<string, Answer>;
  timeRemaining: number;
  sectionTimeRemaining: Record<string, number>;
  violations: Violation[];
  // CRITICAL for resume: need role to rebuild question tree and UI state
  role?: Role;
  // Redundant but useful for validation
  attemptIdRef?: string;
}

// ============================================
// PROCTORING & VIOLATION TYPES
// ============================================

export interface ProctoringStatus {
  cameraPermission: PermissionState;
  microphonePermission: PermissionState;
  screenRecordingPermission: PermissionState;
}

export type PermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface Violation {
  id: string;
  type: ViolationType;
  timestamp: string;
  details?: string;
}

export type ViolationType = 
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'COPY_PASTE'
  | 'RIGHT_CLICK'
  | 'KEYBOARD_SHORTCUT'
  | 'MULTIPLE_MONITORS'
  | 'CAMERA_OFF'
  | 'MICROPHONE_OFF';

export interface ViolationReportRequest {
  attemptId: string;
  violation: Omit<Violation, 'id'>;
}

export interface ViolationReportResponse {
  success: boolean;
  warningCount: number;
  maxWarnings: number;
  error?: string;
}

// ============================================
// SUBMISSION TYPES
// ============================================

export interface SubmitTestRequest {
  attemptId: string;
  answers: Record<string, Answer>;
  timeRemaining: number;
  // Extended payload for backend analytics and validation
  sectionBreakdown?: Record<string, {
    timeRemaining: number;
    questionsAnswered: number;
    totalQuestions: number;
  }>;
  violationSummary?: Record<string, number>;
  violations?: Violation[];
  totalViolations?: number;
  submittedAt?: string;
}

export interface SubmitTestResponse {
  success: boolean;
  message?: string;
  redirectUrl?: string;
  error?: string;
}

// ============================================
// TIMER TYPES
// ============================================

export interface TimerState {
  globalTimeRemaining: number; // in seconds
  sectionTimeRemaining: number; // in seconds
  isRunning: boolean;
  lastUpdated: number; // timestamp
}

export interface SectionTimer {
  sectionId: string;
  timeRemaining: number;
}

// ============================================
// NAVIGATION TYPES
// ============================================

export interface QuestionStatus {
  questionId: string;
  status: 'UNANSWERED' | 'ANSWERED' | 'MARKED_FOR_REVIEW' | 'ANSWERED_AND_MARKED';
  order: number;
}

export interface NavigationState {
  currentQuestionId: string;
  currentSectionId: string;
  questionStatuses: Record<string, QuestionStatus>; // questionId -> status
}

// ============================================
// UI STATE TYPES
// ============================================

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

export interface ModalState {
  isOpen: boolean;
  type?: 'CONFIRM_SUBMIT' | 'CONFIRM_ROLE' | 'TIMEOUT_WARNING' | 'VIOLATION_WARNING';
  data?: unknown;
}

// ============================================
// API ERROR TYPES
// ============================================

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

// ============================================
// MOCK API RESPONSE DELAYS (for simulation)
// ============================================

export const MOCK_API_DELAYS = {
  LOGIN: 800,
  GET_QUESTIONS: 600,
  AUTO_SAVE: 300,
  SUBMIT: 1000,
  REPORT_VIOLATION: 200,
} as const;
