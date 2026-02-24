/**
 * API SERVICE LAYER
 * 
 * This file contains all API calls used throughout the application.
 * All functions are async and return Promises to simulate real API behavior.
 * 
 * MOCK IMPLEMENTATION:
 * - Currently uses setTimeout to simulate network delays
 * - Stores data in memory and localStorage
 * - Returns mock data for development/testing
 * 
 * BACKEND INTEGRATION:
 * To integrate with a real backend:
 * 1. Replace the mock implementations with actual fetch/axios calls
 * 2. Maintain the same return types (Promise<ApiResponseType>)
 * 3. Update error handling to match your backend's error format
 * 4. Remove the MOCK_API_DELAYS and artificial delays
 * 
 * Example replacement:
 * ```typescript
 * export const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
 *   const response = await fetch('/api/auth/login', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(credentials),
 *   });
 *   return response.json();
 * };
 * ```
 */

import {
  LoginRequest,
  LoginResponse,
  GetQuestionsResponse,
  Role,
  AutoSaveRequest,
  AutoSaveResponse,
  SubmitTestRequest,
  SubmitTestResponse,
  ViolationReportRequest,
  ViolationReportResponse,
  ResumeState,
  User,
  MOCK_API_DELAYS,
} from '@/types';

// ============================================
// MOCK DATA STORE
// ============================================

const MOCK_USERS: Record<string, { password: string; user: User }> = {
  'candidate@example.com': {
    password: 'password123',
    user: {
      id: 'user-001',
      email: 'candidate@example.com',
      name: 'John Smith',
      role: 'candidate',
    },
  },
  'admin@example.com': {
    password: 'admin123',
    user: {
      id: 'user-002',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin',
    },
  },
};

const MOCK_ROLES: Record<string, Role> = {
  'python': {
    id: 'role-python',
    name: 'Python',
    description: 'Python Developer Assessment',
    duration: 60,
    sections: [
      {
        id: 'section-1',
        name: 'Python Fundamentals',
        duration: 20,
        questions: [
          {
            id: 'q-1-1',
            type: 'MCQ_SINGLE',
            sectionId: 'section-1',
            text: 'What is the output of print(type([]) is list)?',
            options: [
              { id: 'opt-1', text: 'True' },
              { id: 'opt-2', text: 'False' },
              { id: 'opt-3', text: 'None' },
              { id: 'opt-4', text: 'Error' },
            ],
            points: 5,
            order: 1,
          },
          {
            id: 'q-1-2',
            type: 'MCQ_MULTIPLE',
            sectionId: 'section-1',
            text: 'Which of the following are valid Python data types?',
            options: [
              { id: 'opt-1', text: 'List' },
              { id: 'opt-2', text: 'Tuple' },
              { id: 'opt-3', text: 'Dictionary' },
              { id: 'opt-4', text: 'Array' },
            ],
            points: 10,
            order: 2,
          },
          {
            id: 'q-1-3',
            type: 'CODING',
            sectionId: 'section-1',
            text: 'Write a function to reverse a string without using built-in reverse methods.',
            codeTemplate: 'def reverse_string(s):\n    # Your code here\n    pass\n\n# Test\nprint(reverse_string("hello"))',
            points: 15,
            order: 3,
          },
        ],
      },
      {
        id: 'section-2',
        name: 'Data Structures',
        duration: 20,
        questions: [
          {
            id: 'q-2-1',
            type: 'MCQ_SINGLE',
            sectionId: 'section-2',
            text: 'What is the time complexity of accessing an element in a Python dictionary?',
            options: [
              { id: 'opt-1', text: 'O(1)' },
              { id: 'opt-2', text: 'O(n)' },
              { id: 'opt-3', text: 'O(log n)' },
              { id: 'opt-4', text: 'O(n^2)' },
            ],
            points: 5,
            order: 1,
          },
          {
            id: 'q-2-2',
            type: 'CODING',
            sectionId: 'section-2',
            text: 'Implement a function to find the first non-repeating character in a string.',
            codeTemplate: 'def first_non_repeating(s):\n    # Your code here\n    pass\n\n# Test\nprint(first_non_repeating("swiss"))',
            points: 20,
            order: 2,
          },
        ],
      },
      {
        id: 'section-3',
        name: 'SQL',
        duration: 20,
        questions: [
          {
            id: 'q-3-1',
            type: 'SQL',
            sectionId: 'section-3',
            text: 'Write a query to find the second highest salary from the employees table.',
            sqlTemplate: '-- Write your SQL query here\nSELECT ',
            points: 15,
            order: 1,
          },
          {
            id: 'q-3-2',
            type: 'MCQ_SINGLE',
            sectionId: 'section-3',
            text: 'Which SQL clause is used to filter grouped data?',
            options: [
              { id: 'opt-1', text: 'WHERE' },
              { id: 'opt-2', text: 'HAVING' },
              { id: 'opt-3', text: 'GROUP BY' },
              { id: 'opt-4', text: 'FILTER' },
            ],
            points: 5,
            order: 2,
          },
        ],
      },
    ],
  },
  'javascript': {
    id: 'role-javascript',
    name: 'JavaScript',
    description: 'JavaScript Developer Assessment',
    duration: 60,
    sections: [
      {
        id: 'section-1',
        name: 'JS Fundamentals',
        duration: 30,
        questions: [
          {
            id: 'q-1-1',
            type: 'MCQ_SINGLE',
            sectionId: 'section-1',
            text: 'What is the output of console.log(typeof null)?',
            options: [
              { id: 'opt-1', text: '"null"' },
              { id: 'opt-2', text: '"object"' },
              { id: 'opt-3', text: '"undefined"' },
              { id: 'opt-4', text: '"number"' },
            ],
            points: 5,
            order: 1,
          },
          {
            id: 'q-1-2',
            type: 'CODING',
            sectionId: 'section-1',
            text: 'Implement a debounce function.',
            codeTemplate: 'function debounce(func, wait) {\n    // Your code here\n}\n\n// Test\nconst debouncedLog = debounce(console.log, 300);',
            points: 20,
            order: 2,
          },
        ],
      },
      {
        id: 'section-2',
        name: 'Async Programming',
        duration: 30,
        questions: [
          {
            id: 'q-2-1',
            type: 'MCQ_MULTIPLE',
            sectionId: 'section-2',
            text: 'Which of the following are valid ways to handle async operations in JS?',
            options: [
              { id: 'opt-1', text: 'Callbacks' },
              { id: 'opt-2', text: 'Promises' },
              { id: 'opt-3', text: 'Async/Await' },
              { id: 'opt-4', text: 'Threads' },
            ],
            points: 10,
            order: 1,
          },
          {
            id: 'q-2-2',
            type: 'CODING',
            sectionId: 'section-2',
            text: 'Write a function that fetches data from an API and handles errors.',
            codeTemplate: 'async function fetchData(url) {\n    // Your code here\n}\n\n// Test\nfetchData("https://api.example.com/data");',
            points: 15,
            order: 2,
          },
        ],
      },
    ],
  },
  'react': {
    id: 'role-react',
    name: 'React',
    description: 'React Developer Assessment',
    duration: 60,
    sections: [
      {
        id: 'section-1',
        name: 'React Basics',
        duration: 30,
        questions: [
          {
            id: 'q-1-1',
            type: 'MCQ_SINGLE',
            sectionId: 'section-1',
            text: 'What hook is used to perform side effects in functional components?',
            options: [
              { id: 'opt-1', text: 'useState' },
              { id: 'opt-2', text: 'useEffect' },
              { id: 'opt-3', text: 'useContext' },
              { id: 'opt-4', text: 'useReducer' },
            ],
            points: 5,
            order: 1,
          },
          {
            id: 'q-1-2',
            type: 'CODING',
            sectionId: 'section-1',
            text: 'Create a custom hook that manages a counter with increment, decrement, and reset functions.',
            codeTemplate: 'import { useState } from "react";\n\nfunction useCounter(initialValue = 0) {\n    // Your code here\n}\n\n// Usage\nconst { count, increment, decrement, reset } = useCounter(0);',
            points: 20,
            order: 2,
          },
        ],
      },
      {
        id: 'section-2',
        name: 'State Management',
        duration: 30,
        questions: [
          {
            id: 'q-2-1',
            type: 'MCQ_MULTIPLE',
            sectionId: 'section-2',
            text: 'Which of the following can be used for state management in React?',
            options: [
              { id: 'opt-1', text: 'Redux' },
              { id: 'opt-2', text: 'Context API' },
              { id: 'opt-3', text: 'Zustand' },
              { id: 'opt-4', text: 'All of the above' },
            ],
            points: 10,
            order: 1,
          },
          {
            id: 'q-2-2',
            type: 'CODING',
            sectionId: 'section-2',
            text: 'Implement a simple todo list component with add and delete functionality.',
            codeTemplate: 'import React, { useState } from "react";\n\nfunction TodoList() {\n    // Your code here\n    return <div>{/* Render todos */}</div>;\n}',
            points: 25,
            order: 2,
          },
        ],
      },
    ],
  },
  'java': {
    id: 'role-java',
    name: 'Java',
    description: 'Java Developer Assessment',
    duration: 60,
    sections: [
      {
        id: 'section-1',
        name: 'Java Core',
        duration: 30,
        questions: [
          {
            id: 'q-1-1',
            type: 'MCQ_SINGLE',
            sectionId: 'section-1',
            text: 'What is the default value of a boolean variable in Java?',
            options: [
              { id: 'opt-1', text: 'true' },
              { id: 'opt-2', text: 'false' },
              { id: 'opt-3', text: 'null' },
              { id: 'opt-4', text: '0' },
            ],
            points: 5,
            order: 1,
          },
          {
            id: 'q-1-2',
            type: 'CODING',
            sectionId: 'section-1',
            text: 'Write a method to check if a string is a palindrome.',
            codeTemplate: 'public class Solution {\n    public static boolean isPalindrome(String s) {\n        // Your code here\n    }\n    \n    public static void main(String[] args) {\n        System.out.println(isPalindrome("racecar"));\n    }\n}',
            points: 15,
            order: 2,
          },
        ],
      },
      {
        id: 'section-2',
        name: 'OOP Concepts',
        duration: 30,
        questions: [
          {
            id: 'q-2-1',
            type: 'MCQ_MULTIPLE',
            sectionId: 'section-2',
            text: 'Which of the following are pillars of OOP?',
            options: [
              { id: 'opt-1', text: 'Encapsulation' },
              { id: 'opt-2', text: 'Inheritance' },
              { id: 'opt-3', text: 'Polymorphism' },
              { id: 'opt-4', text: 'Compilation' },
            ],
            points: 10,
            order: 1,
          },
          {
            id: 'q-2-2',
            type: 'CODING',
            sectionId: 'section-2',
            text: 'Create a simple class hierarchy for a Bank Account system.',
            codeTemplate: '// Base class\nabstract class BankAccount {\n    // Your code here\n}\n\n// Derived class\nclass SavingsAccount extends BankAccount {\n    // Your code here\n}',
            points: 20,
            order: 2,
          },
        ],
      },
    ],
  },
  'sql': {
    id: 'role-sql',
    name: 'SQL',
    description: 'SQL Developer Assessment',
    duration: 45,
    sections: [
      {
        id: 'section-1',
        name: 'SQL Basics',
        duration: 20,
        questions: [
          {
            id: 'q-1-1',
            type: 'MCQ_SINGLE',
            sectionId: 'section-1',
            text: 'Which SQL statement is used to retrieve data?',
            options: [
              { id: 'opt-1', text: 'GET' },
              { id: 'opt-2', text: 'SELECT' },
              { id: 'opt-3', text: 'EXTRACT' },
              { id: 'opt-4', text: 'OPEN' },
            ],
            points: 5,
            order: 1,
          },
          {
            id: 'q-1-2',
            type: 'SQL',
            sectionId: 'section-1',
            text: 'Write a query to find all employees who joined in the last 30 days.',
            sqlTemplate: '-- Assume table: employees(id, name, join_date)\nSELECT ',
            points: 15,
            order: 2,
          },
        ],
      },
      {
        id: 'section-2',
        name: 'Advanced SQL',
        duration: 25,
        questions: [
          {
            id: 'q-2-1',
            type: 'MCQ_MULTIPLE',
            sectionId: 'section-2',
            text: 'Which of the following are types of SQL JOINs?',
            options: [
              { id: 'opt-1', text: 'INNER JOIN' },
              { id: 'opt-2', text: 'LEFT JOIN' },
              { id: 'opt-3', text: 'RIGHT JOIN' },
              { id: 'opt-4', text: 'MERGE JOIN' },
            ],
            points: 10,
            order: 1,
          },
          {
            id: 'q-2-2',
            type: 'SQL',
            sectionId: 'section-2',
            text: 'Write a query to find the top 3 departments by average salary.',
            sqlTemplate: '-- Tables: employees(id, name, salary, dept_id), departments(id, name)\nSELECT ',
            points: 20,
            order: 2,
          },
        ],
      },
    ],
  },
};

// Track attempted tests (in-memory)
const attemptedTests = new Set<string>();

// ============================================
// AUTHENTICATION API
// ============================================

/**
 * POST /auth/login
 * Authenticates a user with email and password
 */
export const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const userData = MOCK_USERS[credentials.email];
      
      if (!userData || userData.password !== credentials.password) {
        resolve({
          success: false,
          error: 'Invalid email or password',
          errorCode: 'INVALID_CREDENTIALS',
        });
        return;
      }

      // Check if test already attempted
      if (attemptedTests.has(userData.user.id)) {
        resolve({
          success: false,
          error: 'You have already attempted this test',
          errorCode: 'TEST_ALREADY_ATTEMPTED',
        });
        return;
      }

      // Generate mock token
      const token = `mock-token-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      resolve({
        success: true,
        token,
        user: userData.user,
      });
    }, MOCK_API_DELAYS.LOGIN);
  });
};

// ============================================
// ROLE & QUESTIONS API
// ============================================

/**
 * GET /roles/:roleId/questions
 * Fetches questions for a specific role
 */
export const getRoleQuestions = async (roleId: string): Promise<GetQuestionsResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const role = MOCK_ROLES[roleId];
      
      if (!role) {
        resolve({
          success: false,
          error: 'Role not found',
        });
        return;
      }

      resolve({
        success: true,
        role,
      });
    }, MOCK_API_DELAYS.GET_QUESTIONS);
  });
};

/**
 * Get all available roles
 */
export const getAvailableRoles = async (): Promise<{ id: string; name: string; description: string }[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        Object.values(MOCK_ROLES).map((role) => ({
          id: role.id,
          name: role.name,
          description: role.description,
        }))
      );
    }, 300);
  });
};

// ============================================
// TEST ATTEMPT API
// ============================================

/**
 * POST /attempts/autosave
 * Auto-saves the current answer and timer state
 */
export const autoSave = async (data: AutoSaveRequest): Promise<AutoSaveResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Store in localStorage for persistence
      try {
        const savedState = localStorage.getItem('testState');
        const state: Partial<ResumeState> = savedState ? JSON.parse(savedState) : {};
        
        state.attemptId = data.attemptId;
        state.answers = {
          ...state.answers,
          [data.questionId]: {
            questionId: data.questionId,
            ...data.answer,
            answeredAt: new Date().toISOString(),
            markedForReview: data.answer.markedForReview ?? false,
          },
        };
        state.timeRemaining = data.timeRemaining;
        
        localStorage.setItem('testState', JSON.stringify(state));
        
        resolve({
          success: true,
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        resolve({
          success: false,
          error: 'Failed to save state',
        });
      }
    }, MOCK_API_DELAYS.AUTO_SAVE);
  });
};

/**
 * POST /attempts/submit
 * Submits the test attempt
 * 
 * PRODUCTION NOTE: Backend should:
 * - Validate attemptId belongs to authenticated user
 * - Check test hasn't expired
 * - Calculate score (if auto-grading)
 * - Store violation summary for review
 * - Mark attempt as SUBMITTED (prevent re-submission)
 * - Send confirmation email
 * - Return score/results (if immediate grading)
 */
export const submitTest = async (data: SubmitTestRequest): Promise<SubmitTestResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        // Validate submission
        if (!data.attemptId) {
          resolve({
            success: false,
            error: 'Invalid attempt ID',
          });
          return;
        }

        // Check if already submitted
        if (attemptedTests.has(data.attemptId)) {
          resolve({
            success: false,
            error: 'Test already submitted',
          });
          return;
        }

        // Mark test as attempted (in production, this would be in the database)
        attemptedTests.add(data.attemptId);
        
        // Log submission details (in production, this would be saved to database)
        console.info('[API] Test submitted:', {
          attemptId: data.attemptId,
          answersCount: Object.keys(data.answers).length,
          timeRemaining: data.timeRemaining,
          violations: data.totalViolations,
          submittedAt: data.submittedAt,
        });

        if (data.sectionBreakdown) {
          console.info('[API] Section breakdown:', data.sectionBreakdown);
        }

        if (data.violationSummary) {
          console.info('[API] Violation summary:', data.violationSummary);
        }
        
        // Clear local storage (test is now submitted)
        localStorage.removeItem('testState');
        localStorage.removeItem('timerState');
        
        resolve({
          success: true,
          message: 'Test submitted successfully',
          redirectUrl: '/completed',
        });
      } catch (error) {
        console.error('[API] Submit error:', error);
        resolve({
          success: false,
          error: 'Failed to submit test',
        });
      }
    }, MOCK_API_DELAYS.SUBMIT);
  });
};

// ============================================
// PROCTORING API
// ============================================

/**
 * POST /violations
 * Reports a proctoring violation
 */
export const reportViolation = async (data: ViolationReportRequest): Promise<ViolationReportResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Store violation in localStorage
      try {
        const savedState = localStorage.getItem('testState');
        const state: Partial<ResumeState> = savedState ? JSON.parse(savedState) : {};
        
        const violations = state.violations || [];
        violations.push({
          ...data.violation,
          id: `violation-${Date.now()}`,
        });
        
        state.violations = violations;
        localStorage.setItem('testState', JSON.stringify(state));
        
        resolve({
          success: true,
          warningCount: violations.length,
          maxWarnings: 5,
        });
      } catch (error) {
        resolve({
          success: false,
          warningCount: 0,
          maxWarnings: 5,
          error: 'Failed to report violation',
        });
      }
    }, MOCK_API_DELAYS.REPORT_VIOLATION);
  });
};

// ============================================
// STATE MANAGEMENT API
// ============================================

/**
 * Save complete test state to localStorage
 * PRODUCTION NOTE: Replace with POST /api/test/save when backend is ready
 * Backend should store: attemptId, userId, roleId, answers, timestamps, violations
 */
export const saveTestState = async (state: ResumeState): Promise<void> => {
  try {
    // Defensive localStorage write (quota can be exceeded)
    const serialized = JSON.stringify(state);
    localStorage.setItem('testState', serialized);
  } catch (error) {
    console.error('[API] Failed to save test state:', error);
    // Could send to backend as fallback here
  }
};

/**
 * Load test state from localStorage
 * PRODUCTION NOTE: Replace with GET /api/test/resume when backend is ready
 * Backend should validate attemptId, check if test is still active, return full state
 */
export const loadTestState = async (): Promise<ResumeState | null> => {
  try {
    const saved = localStorage.getItem('testState');
    if (!saved) return null;
    
    const parsed = JSON.parse(saved);
    
    // Validate structure before returning
    if (!parsed.attemptId) {
      console.warn('[API] Saved state missing attemptId, discarding');
      return null;
    }
    
    return parsed;
  } catch (error) {
    console.error('[API] Failed to load test state:', error);
    return null;
  }
};

/**
 * Clear all test-related localStorage
 */
export const clearTestState = async (): Promise<void> => {
  localStorage.removeItem('testState');
  localStorage.removeItem('timerState');
};

// ============================================
// TIMER API
// ============================================

/**
 * Save timer state to localStorage
 * P0 FIX: Added globalTotalTime and currentSectionId - REQUIRED for correct resume
 */
export const saveTimerState = async (state: {
  globalTimeRemaining: number;
  sectionTimeRemaining: Record<string, number>;
  lastUpdated: number;
  globalTotalTime: number; // P0 FIX: Needed for progress calculation after resume
  currentSectionId: string | null; // P0 FIX: Needed to restore correct section
}): Promise<void> => {
  localStorage.setItem('timerState', JSON.stringify(state));
};

/**
 * Load timer state from localStorage
 * P0 FIX: Added globalTotalTime and currentSectionId to return type
 */
export const loadTimerState = async (): Promise<{
  globalTimeRemaining: number;
  sectionTimeRemaining: Record<string, number>;
  lastUpdated: number;
  globalTotalTime: number; // P0 FIX: Must restore this for progress bar
  currentSectionId: string | null; // P0 FIX: Must restore this for section tracking
} | null> => {
  try {
    const saved = localStorage.getItem('timerState');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};
