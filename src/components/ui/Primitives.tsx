import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CloseIcon, PackageIcon } from '../../icons/JumoIcons.tsx';

// ---------- Button ----------
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'light';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled,
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8FF3D] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer rounded-md';

  const sizes: Record<string, string> = {
    sm: 'h-10 px-4 text-xs tracking-wide',
    md: 'h-12 px-5 text-sm',
    lg: 'h-14 px-7 text-sm tracking-wide',
  };

  const variants: Record<string, string> = {
    primary: 'bg-[#C8FF3D] text-[#101214] hover:bg-[#d4ff63] active:scale-[0.99]',
    secondary: 'bg-[#202429] text-[#F5F5F5] border border-[#343A40] hover:border-[#A5ABB0]',
    light: 'bg-[#101214] text-[#F5F5F5] hover:bg-[#202429]',
    ghost: 'bg-transparent text-[#F5F5F5] hover:bg-[#202429]',
    danger: 'bg-[#E35D5B]/15 text-[#E35D5B] border border-[#E35D5B]/40 hover:bg-[#E35D5B] hover:text-white',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
};

// ---------- Form Controls ----------
interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  id?: string;
  className?: string;
}

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement> & FieldProps> = ({
  label,
  error,
  hint,
  id,
  className = '',
  ...rest
}) => {
  const fieldId = id || React.useId();
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-xs font-medium text-[#A5ABB0]">
          {label}
        </label>
      )}
      <input
        id={fieldId}
        className={`h-12 w-full rounded-md bg-[#101214] border ${
          error ? 'border-[#E35D5B]' : 'border-[#343A40] focus:border-[#C8FF3D]'
        } px-3.5 text-sm text-[#F5F5F5] placeholder:text-[#6E767E] outline-none transition-colors ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-[#E35D5B]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#A5ABB0]">{hint}</p>}
    </div>
  );
};

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & FieldProps> = ({
  label,
  error,
  id,
  className = '',
  children,
  ...rest
}) => {
  const fieldId = id || React.useId();
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-xs font-medium text-[#A5ABB0]">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        className={`h-12 w-full rounded-md bg-[#101214] border ${
          error ? 'border-[#E35D5B]' : 'border-[#343A40] focus:border-[#C8FF3D]'
        } px-3.5 text-sm text-[#F5F5F5] outline-none transition-colors ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs text-[#E35D5B]">{error}</p>}
    </div>
  );
};

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps> = ({
  label,
  error,
  id,
  className = '',
  ...rest
}) => {
  const fieldId = id || React.useId();
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-xs font-medium text-[#A5ABB0]">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        className={`min-h-28 w-full rounded-md bg-[#101214] border ${
          error ? 'border-[#E35D5B]' : 'border-[#343A40] focus:border-[#C8FF3D]'
        } px-3.5 py-3 text-sm text-[#F5F5F5] placeholder:text-[#6E767E] outline-none transition-colors ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-[#E35D5B]">{error}</p>}
    </div>
  );
};

// ---------- Image With Fallback ----------
interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: 'lazy' | 'eager';
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#202429] text-[#A5ABB0] select-none ${containerClassName || className}`}
        role="img"
        aria-label={alt}
      >
        <PackageIcon size={28} className="mb-2 opacity-60" />
        <span className="text-xs text-center px-3 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

// ---------- Modal ----------
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  maxWidthClass = 'max-w-2xl',
  children,
}) => {
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef(onClose);
  const titleId = React.useId();

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusable = dialog
      ? Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      : [];
    document.body.style.overflow = 'hidden';
    focusable[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`jumo-enter max-h-[92vh] w-full overflow-y-auto rounded-t-xl border border-[#343A40] bg-[#202429] sm:rounded-lg ${maxWidthClass}`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#343A40] bg-[#202429] px-5 py-4">
          <h3 id={titleId} className="text-base font-semibold text-[#F5F5F5]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#A5ABB0] hover:bg-[#101214] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-[#C8FF3D] cursor-pointer"
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
};

// ---------- Skeleton ----------
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse bg-[#202429] rounded-md ${className}`} aria-hidden="true" />
);

// ---------- Toast ----------
interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastContextValue {
  push: (message: string, tone?: ToastItem['tone']) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-[92vw] sm:max-w-sm pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`jumo-enter pointer-events-auto px-4 py-3 rounded-md border text-sm font-medium flex items-center justify-between gap-3 ${
              t.tone === 'success'
                ? 'bg-[#101214] border-[#38B879] text-[#F5F5F5]'
                : t.tone === 'error'
                  ? 'bg-[#101214] border-[#E35D5B] text-[#F5F5F5]'
                  : 'bg-[#202429] border-[#343A40] text-[#F5F5F5]'
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Fermer la notification"
              className="text-[#A5ABB0] hover:text-[#F5F5F5] cursor-pointer"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

// ---------- Error Boundary ----------
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#101214] text-[#F5F5F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#202429] border border-[#343A40] rounded-lg p-6 text-center">
            <h1 className="text-xl font-bold mb-2">Une erreur est survenue</h1>
            <p className="text-sm text-[#A5ABB0] mb-3">
              L’interface a rencontré un incident inattendu. Le détail technique ci-dessous aidera à corriger le problème.
            </p>
            <pre className="mb-5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border border-[#E35D5B]/30 bg-black/30 p-3 text-left text-xs text-[#F5B7B5]">{this.state.message || 'Erreur non précisée'}</pre>
            <Button onClick={() => window.location.reload()}>Recharger la page</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
