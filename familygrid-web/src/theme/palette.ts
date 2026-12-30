export const colors = {
  // Brand Palette
  navy: '#16213E',
  teal: '#0F766E',
  mint: '#5EEAD4',
  cream: '#FFF8ED',
  coral: '#F97360',

  // High-contrast semantic helpers
  white: '#FFFFFF',
  textPrimary: '#16213E',
  textSecondary: '#334155',
  textMuted: '#475569',
  textOnDark: '#FFF8ED',
  placeholder: '#64748B',
  border: '#CBD5E1',
  borderStrong: '#0F766E',
  softMintBg: '#CCFBF1',
  softCoralBg: '#FFE4E0',
  softNavyBg: '#E2E8F0',
} as const;

export const fonts = {
  family: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;
