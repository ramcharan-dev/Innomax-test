/**
 * AUTHENTICATION STORE
 * 
 * Manages user authentication state using Zustand.
 * Features:
 * - Login/logout functionality
 * - Token persistence in memory
 * - User data management
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/types';
import * as api from '@/services/api';

interface AuthState {
  // State
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  errorCode: string | null;

  // Actions
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      errorCode: null,

      // Login action
      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null, errorCode: null });

        try {
          const response = await api.login({ email, password });

          if (response.success && response.token && response.user) {
            set({
              user: response.user,
              token: response.token,
              isAuthenticated: true,
              isLoading: false,
              error: null,
              errorCode: null,
            });
            return true;
          } else {
            set({
              isLoading: false,
              error: response.error || 'Login failed',
              errorCode: response.errorCode || 'UNKNOWN_ERROR',
            });
            return false;
          }
        } catch (error) {
          set({
            isLoading: false,
            error: 'An unexpected error occurred',
            errorCode: 'SERVER_ERROR',
          });
          return false;
        }
      },

      // Logout action
      logout: () => {
        // Clear all test-related state
        api.clearTestState();
        
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
          errorCode: null,
        });
      },

      // Clear error
      clearError: () => {
        set({ error: null, errorCode: null });
      },

      // Set user (for session restoration)
      setUser: (user: User) => {
        set({ user });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token, 
        isAuthenticated: state.isAuthenticated 
      }),
    }
  )
);
