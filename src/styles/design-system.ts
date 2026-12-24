/**
 * SmartPrescription Design System Tokens
 * Calm, trustworthy health app palette — WCAG 2.1 AA compliant.
 */

export const designSystem = {
  colors: {
    primary: {
      dark: '#2DD4BF',
      light: '#0F766E',
    },
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
    dark: {
      background: '#0B1215',
      surface: '#131C21',
      text: '#F1F5F7',
      muted: '#9AAAB3',
    },
    light: {
      background: '#F6F9F9',
      surface: '#FFFFFF',
      text: '#0F1D23',
      muted: '#53666F',
    },
  },

  typography: {
    fontFamily: {
      sans: 'Inter, system-ui, sans-serif',
      mono: 'JetBrains Mono, monospace',
    },
    fontSize: {
      xs: '0.75rem',     // 12px
      sm: '0.875rem',    // 14px
      base: '1rem',      // 16px body minimum
      lg: '1.125rem',    // 18px elderly body minimum
      xl: '1.25rem',     // 20px section heading
      pageTitle: '1.75rem', // 28px page title
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeight: {
      tight: 1.25,
      normal: 1.5,
      relaxed: 1.65,
    },
  },

  spacing: {
    unit: '8px',
    sm: '0.5rem',   // 8px
    md: '1rem',     // 16px
    lg: '1.5rem',   // 24px
    xl: '2rem',     // 32px
  },

  borderRadius: {
    control: '10px',
    card: '16px',
    full: '9999px',
  },

  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },

  animations: {
    duration: {
      fast: '150ms',
      normal: '200ms',
      slow: '250ms',
    },
    easing: {
      easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    },
  },
} as const;

export type DesignSystem = typeof designSystem;
