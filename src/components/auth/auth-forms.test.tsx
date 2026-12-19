/**
 * Auth UI Component Tests
 * Mock sisteme göre güncellenmiş — Convex bağlantısı yok
 */

import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RegisterForm from './RegisterForm';
import PasswordResetForm from './PasswordResetForm';
import VerifyEmailForm from './VerifyEmailForm';

// authStore mock
const mockRegister = vi.fn();
const mockLogin = vi.fn();

vi.mock('../../stores/authStore', () => ({
  useAuthStore: () => ({
    register: mockRegister,
    login: mockLogin,
    user: null,
    isAuthenticated: false,
  }),
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
    button: ({ children, onClick, disabled, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
      <button {...props} onClick={onClick} disabled={disabled}>{children}</button>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function renderWithRouter(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

// ─── RegisterForm ─────────────────────────────────────────────────────────────
describe('RegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Form Rendering', () => {
    it('renders all required fields', () => {
      renderWithRouter(<RegisterForm />);
      expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/kullanıcı adı/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^şifre$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/şifre tekrar/i)).toBeInTheDocument();
    });

    it('renders consent checkboxes', () => {
      renderWithRouter(<RegisterForm />);
      expect(screen.getByLabelText(/18 yaşında veya daha büyük/i)).toBeInTheDocument();
    });

    it('submit button is disabled when consents not checked', () => {
      renderWithRouter(<RegisterForm />);
      const btn = screen.getByRole('button', { name: /kayıt ol/i });
      expect(btn).toBeDisabled();
    });
  });

  describe('Form Validation', () => {
    function checkConsents() {
      fireEvent.click(screen.getByLabelText(/18 yaşında veya daha büyük/i));
      // "okudum" içeren label
      const labels = screen.getAllByRole('checkbox');
      labels.forEach((cb) => { if (!(cb as HTMLInputElement).checked) fireEvent.click(cb); });
    }

    function fillAndSubmit({
      email = 'test@example.com',
      username = 'testuser',
      password = 'Password123',
      confirm = 'Password123',
    } = {}) {
      checkConsents();
      fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: email } });
      fireEvent.change(screen.getByLabelText(/kullanıcı adı/i), { target: { value: username } });
      fireEvent.change(screen.getByLabelText(/^şifre$/i), { target: { value: password } });
      fireEvent.change(screen.getByLabelText(/şifre tekrar/i), { target: { value: confirm } });
      const form = screen.getByRole('button', { name: /kayıt ol/i }).closest('form')!;
      fireEvent.submit(form);
    }

    it('shows error for invalid email', async () => {
      renderWithRouter(<RegisterForm />);
      fillAndSubmit({ email: 'invalid-email' });
      await waitFor(() => {
        expect(screen.getByText(/geçersiz email/i)).toBeInTheDocument();
      });
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it('shows error for short username', async () => {
      renderWithRouter(<RegisterForm />);
      fillAndSubmit({ username: 'ab' });
      await waitFor(() => {
        expect(screen.getByText(/kullanıcı adı en az 3 karakter/i)).toBeInTheDocument();
      });
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it('shows error for banned username', async () => {
      renderWithRouter(<RegisterForm />);
      fillAndSubmit({ username: 'admin' });
      await waitFor(() => {
        expect(screen.getByText(/bu kullanıcı adı kullanılamaz/i)).toBeInTheDocument();
      });
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it('shows error for weak password (no uppercase)', async () => {
      renderWithRouter(<RegisterForm />);
      fillAndSubmit({ password: 'password123', confirm: 'password123' });
      await waitFor(() => {
        expect(screen.getByText(/şifre en az 1 büyük harf/i)).toBeInTheDocument();
      });
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it('shows error when passwords do not match', async () => {
      renderWithRouter(<RegisterForm />);
      fillAndSubmit({ password: 'Password123', confirm: 'Password456' });
      await waitFor(() => {
        expect(screen.getByText(/şifreler eşleşmiyor/i)).toBeInTheDocument();
      });
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  describe('Successful Registration', () => {
    it('calls register with correct data on valid submission', async () => {
      mockRegister.mockResolvedValue({ success: true, userId: 'demo-user-001' });
      const onSuccess = vi.fn();

      renderWithRouter(<RegisterForm onSuccess={onSuccess} />);

      // check all consents
      screen.getAllByRole('checkbox').forEach((cb) => fireEvent.click(cb));

      fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'newuser@example.com' } });
      fireEvent.change(screen.getByLabelText(/kullanıcı adı/i), { target: { value: 'newuser' } });
      fireEvent.change(screen.getByLabelText(/^şifre$/i), { target: { value: 'Password123' } });
      fireEvent.change(screen.getByLabelText(/şifre tekrar/i), { target: { value: 'Password123' } });

      fireEvent.submit(screen.getByRole('button', { name: /kayıt ol/i }).closest('form')!);

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith(
          'newuser@example.com',
          'newuser',
          'Password123',
          expect.objectContaining({ consentAge: true, consentTerms: true, consentVirtual: true })
        );
      });

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith('demo-user-001', 'newuser@example.com');
      });
    });

    it('shows error when register returns failure', async () => {
      mockRegister.mockResolvedValue({ success: false, error: 'Bu e-posta zaten kayıtlı' });
      renderWithRouter(<RegisterForm />);

      screen.getAllByRole('checkbox').forEach((cb) => fireEvent.click(cb));

      fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'taken@example.com' } });
      fireEvent.change(screen.getByLabelText(/kullanıcı adı/i), { target: { value: 'takenuser' } });
      fireEvent.change(screen.getByLabelText(/^şifre$/i), { target: { value: 'Password123' } });
      fireEvent.change(screen.getByLabelText(/şifre tekrar/i), { target: { value: 'Password123' } });

      fireEvent.submit(screen.getByRole('button', { name: /kayıt ol/i }).closest('form')!);

      await waitFor(() => {
        expect(screen.getByText(/bu e-posta zaten kayıtlı/i)).toBeInTheDocument();
      });
    });
  });
});

// ─── VerifyEmailForm ──────────────────────────────────────────────────────────
describe('VerifyEmailForm', () => {
  it('renders email address in the form', () => {
    render(<VerifyEmailForm email="test@example.com" onSuccess={vi.fn()} />);
    expect(screen.getByText(/test@example.com/)).toBeInTheDocument();
  });

  it('renders code input field', () => {
    render(<VerifyEmailForm email="test@example.com" onSuccess={vi.fn()} />);
    // placeholder is "123456"
    expect(screen.getByPlaceholderText('123456')).toBeInTheDocument();
  });

  it('submits with 6-digit code and calls onSuccess', async () => {
    const onSuccess = vi.fn();
    render(<VerifyEmailForm email="test@example.com" onSuccess={onSuccess} />);

    const input = screen.getByPlaceholderText('123456');
    fireEvent.change(input, { target: { value: '123456' } });

    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled();
    }, { timeout: 2000 });
  });

  it('shows error for code shorter than 6 digits', async () => {
    render(<VerifyEmailForm email="test@example.com" onSuccess={vi.fn()} />);

    const input = screen.getByPlaceholderText('123456');
    fireEvent.change(input, { target: { value: '123' } });

    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/6 haneli kodu girin/i)).toBeInTheDocument();
    }, { timeout: 2000 });
  });
});

// ─── PasswordResetForm ────────────────────────────────────────────────────────
describe('PasswordResetForm', () => {
  it('renders email input', () => {
    render(<PasswordResetForm />);
    // label is "E-posta Adresi"
    expect(screen.getByText(/e-posta adresi/i)).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<PasswordResetForm />);
    // button text: "Şifre Sıfırlama Linki Gönder"
    expect(screen.getByRole('button', { name: /şifre sıfırlama linki gönder/i })).toBeInTheDocument();
  });

  it('shows success state after email submission', async () => {
    render(<PasswordResetForm />);

    const emailInput = screen.getByPlaceholderText(/ornek@email.com/i);
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.submit(emailInput.closest('form')!);

    await waitFor(() => {
      // after 1s delay: "E-posta Gönderildi" heading appears
      expect(screen.getByText(/e-posta gönderildi/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });
});