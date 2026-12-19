# Auth UI Components

This directory contains all authentication-related UI components for the JustzRoyale platform.

## Components

### 1. LoginForm
Email/password login form with "remember me" option.

**Props:**
- `onSuccess?: () => void` - Called after successful login
- `onSwitchToRegister?: () => void` - Called when user clicks "Kayıt ol"
- `onSwitchToReset?: () => void` - Called when user clicks "Şifremi unuttum"

**Features:**
- Email validation
- Password input
- Remember me checkbox
- Error handling
- Loading state
- Smooth animations

**Requirements:** 1.1, 1.5, 1.8, 1.9

---

### 2. RegisterForm
User registration form with email, username, and password.

**Props:**
- `onSuccess?: () => void` - Called after successful registration
- `onSwitchToLogin?: () => void` - Called when user clicks "Giriş yap"

**Features:**
- Email validation
- Username validation (3-20 chars, no banned words)
- Password validation (min 8 chars, 1 uppercase, 1 number)
- Password strength indicator (weak/medium/strong)
- Confirm password field
- Show/hide password toggle
- Error handling
- Loading state
- Smooth animations

**Requirements:** 1.1, 1.4, 1.7, 3.1

---

### 3. GoogleAuthButton
Google OAuth authentication button.

**Props:**
- `onSuccess?: () => void` - Called after successful authentication
- `mode?: 'signin' | 'signup'` - Button text mode (default: 'signin')

**Features:**
- Google OAuth integration
- Loading state
- Error handling
- Official Google branding
- Smooth animations

**Requirements:** 1.2

---

### 4. VerifyEmailForm
6-digit email verification code input.

**Props:**
- `email: string` - Email address to display
- `onSuccess?: () => void` - Called after successful verification
- `onResendCode?: () => void` - Called when user requests code resend

**Features:**
- 6 separate digit inputs
- Auto-focus next input
- Auto-submit when complete
- Paste support (6-digit codes)
- Backspace navigation
- Resend code with 60s cooldown
- Error handling
- Loading state
- Smooth animations

**Requirements:** 1.3

---

### 5. PasswordResetForm
Multi-step password reset flow.

**Props:**
- `onSuccess?: () => void` - Called after successful password reset
- `onCancel?: () => void` - Called when user cancels

**Features:**
- Step 1: Request reset code (email input)
- Step 2: Verify code and set new password
- 6-digit verification code input
- Password validation
- Password strength indicator
- Confirm password field
- Show/hide password toggle
- Error handling
- Loading state
- Smooth animations

**Requirements:** 1.3, 1.4

---

### 6. AuthPage (Example)
Complete authentication flow component that combines all auth components.

**Props:**
- `onAuthSuccess?: () => void` - Called after successful authentication

**Features:**
- View switching (login/register/verify/reset)
- Smooth transitions between views
- Google OAuth integration
- Complete authentication flow

---

## Usage Examples

### Basic Login
```tsx
import { LoginForm } from '@/components/auth';

function LoginPage() {
  return (
    <LoginForm
      onSuccess={() => navigate('/dashboard')}
      onSwitchToRegister={() => navigate('/register')}
      onSwitchToReset={() => navigate('/reset-password')}
    />
  );
}
```

### Basic Registration
```tsx
import { RegisterForm } from '@/components/auth';

function RegisterPage() {
  return (
    <RegisterForm
      onSuccess={() => navigate('/verify-email')}
      onSwitchToLogin={() => navigate('/login')}
    />
  );
}
```

### Complete Auth Flow
```tsx
import { AuthPage } from '@/components/auth/AuthPage';

function Auth() {
  return <AuthPage onAuthSuccess={() => navigate('/dashboard')} />;
}
```

### Google OAuth Only
```tsx
import { GoogleAuthButton } from '@/components/auth';

function QuickAuth() {
  return (
    <div>
      <h2>Hızlı Giriş</h2>
      <GoogleAuthButton
        onSuccess={() => navigate('/dashboard')}
        mode="signin"
      />
    </div>
  );
}
```

---

## Styling

All components use:
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **Dark theme** with gold accents (#C9A84C)
- **Responsive design** (mobile-first)

### Color Scheme
- Background: `bg-gray-800`, `bg-gray-900`
- Text: `text-white`, `text-gray-300`, `text-gray-400`
- Primary: `text-gold` (#C9A84C)
- Borders: `border-gray-600`, `border-gray-700`
- Inputs: `bg-gray-700`
- Errors: `bg-red-900/50`, `border-red-700`, `text-red-200`

---

## Validation

All components use client-side validation from `@/lib/validators`:
- `validateEmail()` - Email format validation
- `validatePassword()` - Password requirements (min 8 chars, 1 uppercase, 1 number)
- `validateUsername()` - Username requirements (3-20 chars, no banned words)
- `getPasswordStrength()` - Password strength indicator (weak/medium/strong)

Server-side validation is also performed by Convex mutations.

---

## Dependencies

- `react` - UI framework
- `framer-motion` - Animations
- `@convex-dev/auth/react` - Convex Auth integration
- `convex/react` - Convex React client
- `@/components/ui/Button` - Shared Button component
- `@/lib/validators` - Validation utilities

---

## Notes

- All forms include proper error handling and loading states
- Password fields have show/hide toggle for better UX
- Email verification code supports paste for convenience
- Password reset is a multi-step flow for security
- All components are fully typed with TypeScript
- All components are accessible (proper labels, ARIA attributes)
- All animations are smooth and performant

---

## Testing

To test these components:

1. **Login Flow:**
   - Valid credentials → Success
   - Invalid credentials → Error message
   - Remember me → Extended session

2. **Registration Flow:**
   - Valid data → Success + Email verification
   - Weak password → Strength indicator shows "Zayıf"
   - Banned username → Error message
   - Mismatched passwords → Error message

3. **Email Verification:**
   - Valid 6-digit code → Success
   - Invalid code → Error message
   - Paste 6-digit code → Auto-submit
   - Resend code → 60s cooldown

4. **Password Reset:**
   - Request code → Email sent
   - Valid code + new password → Success
   - Invalid code → Error message

5. **Google OAuth:**
   - Click button → Google auth flow
   - Success → Redirect to dashboard
   - Cancel → Return to form
