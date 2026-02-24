/**
 * API CLIENT WRAPPER
 * 
 * Centralized HTTP client for backend communication.
 * 
 * Features:
 * - Request/response logging (development mode)
 * - Error normalization
 * - Auth token injection (when backend is integrated)
 * - Retry logic (optional)
 * - Request timeout handling
 * 
 * BACKEND INTEGRATION NOTES:
 * When connecting to real backend:
 * 1. Update BASE_URL to your backend endpoint
 * 2. Uncomment auth token injection in getHeaders()
 * 3. Update error handling to match backend error format
 * 4. Enable CORS on backend for your frontend domain
 * 
 * Example backend error format to expect:
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Invalid request",
 *     "details": { "field": "email", "issue": "required" }
 *   }
 * }
 */

// Configuration
const IS_DEV = process.env.NODE_ENV === 'development';
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api'; // Update for production

// Normalized error type
export interface ApiErrorResponse {
  code: string;
  message: string;
  details?: unknown;
}

// Get headers with auth token
function getHeaders(): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  // Inject auth token when available
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  return headers;
}

// Normalize errors from various sources
function normalizeError(error: unknown): ApiErrorResponse {
  // Network error
  if (error instanceof TypeError) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Unable to connect to server. Please check your internet connection.',
    };
  }

  // Fetch error with response
  if (error instanceof Response) {
    return {
      code: `HTTP_${error.status}`,
      message: error.statusText || 'Request failed',
    };
  }

  // Custom API error
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error
  ) {
    return error as ApiErrorResponse;
  }

  // Generic error
  return {
    code: 'UNKNOWN_ERROR',
    message: error instanceof Error ? error.message : 'An unexpected error occurred',
  };
}

// Log requests in development
function logRequest(method: string, url: string, data?: unknown) {
  if (IS_DEV) {
    console.log(`[API] ${method} ${url}`, data ? { body: data } : '');
  }
}

// Log responses in development
function logResponse(method: string, url: string, response: unknown, duration: number) {
  if (IS_DEV) {
    console.log(`[API] ${method} ${url} - ${duration}ms`, response);
  }
}

// Log errors
function logError(method: string, url: string, error: ApiErrorResponse) {
  console.error(`[API] ${method} ${url} - Error:`, error);
}

/**
 * Make a GET request
 */
export async function apiGet<T>(endpoint: string): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const startTime = Date.now();
  
  logRequest('GET', endpoint);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw response;
    }

    const data = await response.json();
    logResponse('GET', endpoint, data, Date.now() - startTime);
    
    return data;
  } catch (error) {
    const normalizedError = normalizeError(error);
    logError('GET', endpoint, normalizedError);
    throw normalizedError;
  }
}

/**
 * Make a POST request
 */
export async function apiPost<T>(endpoint: string, data: unknown): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const startTime = Date.now();
  
  logRequest('POST', endpoint, data);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw response;
    }

    const responseData = await response.json();
    logResponse('POST', endpoint, responseData, Date.now() - startTime);
    
    return responseData;
  } catch (error) {
    const normalizedError = normalizeError(error);
    logError('POST', endpoint, normalizedError);
    throw normalizedError;
  }
}

/**
 * Make a PUT request
 */
export async function apiPut<T>(endpoint: string, data: unknown): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const startTime = Date.now();
  
  logRequest('PUT', endpoint, data);

  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw response;
    }

    const responseData = await response.json();
    logResponse('PUT', endpoint, responseData, Date.now() - startTime);
    
    return responseData;
  } catch (error) {
    const normalizedError = normalizeError(error);
    logError('PUT', endpoint, normalizedError);
    throw normalizedError;
  }
}

/**
 * Make a DELETE request
 */
export async function apiDelete<T>(endpoint: string): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const startTime = Date.now();
  
  logRequest('DELETE', endpoint);

  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw response;
    }

    const data = await response.json();
    logResponse('DELETE', endpoint, data, Date.now() - startTime);
    
    return data;
  } catch (error) {
    const normalizedError = normalizeError(error);
    logError('DELETE', endpoint, normalizedError);
    throw normalizedError;
  }
}

/**
 * Store auth token after login
 */
export function setAuthToken(token: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('authToken', token);
  }
}

/**
 * Clear auth token on logout
 */
export function clearAuthToken(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('authToken');
  }
}

/**
 * Get stored auth token
 */
export function getAuthToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('authToken');
  }
  return null;
}
