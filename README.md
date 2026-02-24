# Assessment Platform

An enterprise-grade online assessment platform built with Next.js, React, TypeScript, and Tailwind CSS. This platform provides a comprehensive testing environment similar to Accenture/Google hiring assessments.

## Features

- **Authentication**: Secure login with email/password
- **Role Selection**: Multiple assessment roles (Python, JavaScript, React, Java, SQL)
- **Proctoring**: Camera and microphone permission verification
- **Test Interface**: Professional test-taking environment with:
  - Global and section timers
  - Question navigation palette
  - Multiple question types (MCQ Single, MCQ Multiple, Coding, SQL)
  - Monaco Editor for coding questions
  - Mark for review functionality
- **Auto-Save**: Automatic saving of answers to localStorage and backend
- **Resume Capability**: Seamless test resumption after page refresh
- **Anti-Cheat Measures**:
  - Tab switching detection
  - Window blur detection
  - Copy/paste prevention
  - Right-click prevention
  - Keyboard shortcut prevention
- **Timer System**: Global and section timers with warnings
- **Submission Flow**: Confirmation dialog with summary

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: Zustand
- **Data Fetching**: React Query / TanStack Query
- **Code Editor**: Monaco Editor
- **Animations**: Framer Motion

## Project Structure

```
my-app/
├── app/                      # Next.js App Router pages
│   ├── login/               # Login page
│   ├── role-selection/      # Role selection page
│   ├── proctoring/          # Proctoring permission page
│   ├── test/                # Main test interface
│   ├── completed/           # Test completion page
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Home/redirect page
│   └── globals.css          # Global styles
├── components/
│   ├── ui/                  # shadcn/ui components
│   └── test/                # Test-specific components
│       ├── TestHeader.tsx
│       ├── QuestionPalette.tsx
│       ├── QuestionContent.tsx
│       ├── RightPanel.tsx
│       ├── SubmitDialog.tsx
│       ├── ViolationWarning.tsx
│       └── TimeWarning.tsx
├── store/                   # Zustand stores
│   ├── authStore.ts
│   ├── testStore.ts
│   └── timerStore.ts
├── services/                # API services
│   └── api.ts
├── hooks/                   # Custom React hooks
│   ├── useTimer.ts
│   ├── useAutoSave.ts
│   ├── useAntiCheat.ts
│   └── useToast.ts
├── types/                   # TypeScript types
│   └── index.ts
├── lib/                     # Utility functions
│   └── utils.ts
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
└── postcss.config.mjs
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone or extract the project:
```bash
cd my-app
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Credentials

- **Email**: `candidate@example.com`
- **Password**: `password123`

## API Integration

### Current Implementation

The project uses **mock APIs** that simulate backend behavior with:
- Artificial network delays
- In-memory data storage
- localStorage persistence
- Realistic error responses

### Backend Integration Guide

To integrate with a real backend, follow these steps:

#### 1. Update API Service (`/services/api.ts`)

Replace mock implementations with actual API calls:

```typescript
// Example: Replace login mock
export const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  
  if (!response.ok) {
    throw new Error('Login failed');
  }
  
  return response.json();
};
```

#### 2. API Endpoints to Implement

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/login` | POST | Authenticate user |
| `/api/roles/:roleId/questions` | GET | Fetch questions for role |
| `/api/attempts/autosave` | POST | Auto-save answer |
| `/api/attempts/submit` | POST | Submit test |
| `/api/violations` | POST | Report violation |

#### 3. Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-api.com
NEXT_PUBLIC_ENABLE_PROCTORING=true
```

#### 4. TypeScript Interfaces

All TypeScript interfaces are defined in `/types/index.ts`. Ensure your backend responses match these contracts:

```typescript
// Key interfaces to maintain:
interface LoginResponse {
  success: boolean;
  token?: string;
  user?: User;
  error?: string;
  errorCode?: LoginErrorCode;
}

interface GetQuestionsResponse {
  success: boolean;
  role?: Role;
  error?: string;
}
```

#### 5. State Management

Zustand stores handle client-side state. No changes needed for backend integration unless you want to:
- Add server-side state synchronization
- Implement optimistic updates
- Add offline support

### API Contracts

Detailed API contracts are documented in `/types/index.ts`. Key contracts:

#### Authentication
```typescript
POST /auth/login
Request: { email: string, password: string }
Response: { success: boolean, token?: string, user?: User, error?: string }
```

#### Questions
```typescript
GET /roles/:roleId/questions
Response: { success: boolean, role?: Role, error?: string }
```

#### Auto-Save
```typescript
POST /attempts/autosave
Request: { attemptId, questionId, answer, timeRemaining, sectionTimeRemaining }
Response: { success: boolean, timestamp?: string, error?: string }
```

#### Submit
```typescript
POST /attempts/submit
Request: { attemptId, answers, timeRemaining }
Response: { success: boolean, message?: string, redirectUrl?: string }
```

## Customization

### Adding New Question Types

1. Update `QuestionType` in `/types/index.ts`:
```typescript
export type QuestionType = 'MCQ_SINGLE' | 'MCQ_MULTIPLE' | 'CODING' | 'SQL' | 'NEW_TYPE';
```

2. Add rendering logic in `/components/test/QuestionContent.tsx`

3. Update mock data in `/services/api.ts`

### Theming

The project uses Tailwind CSS with CSS variables for theming. Update colors in:
- `/app/globals.css` - CSS variables
- `/tailwind.config.ts` - Tailwind configuration

### Timer Configuration

Adjust timer settings in `/store/timerStore.ts`:
```typescript
globalWarningThreshold: 300, // 5 minutes
sectionWarningThreshold: 60, // 1 minute
```

## Anti-Cheat Configuration

Anti-cheat measures are configurable in `/hooks/useAntiCheat.ts`:

```typescript
const { violationCount } = useAntiCheat({
  enabled: true,                    // Enable/disable anti-cheat
  maxViolations: 5,                 // Max violations before auto-submit
  onViolation: handleViolation,     // Callback on violation
  onMaxViolationsReached: handleMaxViolationsReached,
});
```

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Performance Considerations

- Monaco Editor is dynamically imported to reduce initial bundle size
- Images and assets are optimized by Next.js
- State updates are batched for better performance
- localStorage operations are debounced

## Security Notes

- All API calls should use HTTPS in production
- Implement proper CORS policies
- Store sensitive tokens securely (httpOnly cookies recommended)
- Validate all user inputs on both client and server
- Implement rate limiting for API endpoints

## Development

### Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
npm run type-check # Run TypeScript checks
```

### Code Style

- ESLint configuration included
- Prettier recommended for formatting
- TypeScript strict mode enabled

## Deployment

### Vercel (Recommended)

```bash
npm i -g vercel
vercel
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues or questions:
1. Check the documentation in this README
2. Review the TypeScript interfaces in `/types/index.ts`
3. Examine the mock API implementations in `/services/api.ts`

## Roadmap

- [ ] Server-side rendering optimization
- [ ] Offline support with service workers
- [ ] Real-time collaboration features
- [ ] Advanced analytics dashboard
- [ ] Mobile app companion
- [ ] AI-powered proctoring
