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
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`jumo-enter w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto bg-[#202429] border border-[#343A40] rounded-t-xl sm:rounded-lg`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 bg-[#202429] border-b border-[#343A40]">
          <h3 className="text-base font-semibold text-[#F5F5F5]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 inline-flex items-center justify-center rounded-md text-[#A5ABB0] hover:text-[#F5F5F5] hover:bg-[#101214] cursor-pointer"
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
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
            <p className="text-sm text-[#A5ABB0] mb-5">
              L’interface a rencontré un incident inattendu. Vous pouvez recharger la page pour reprendre.
            </p>
            <Button onClick={() => window.location.reload()}>Recharger la page</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
