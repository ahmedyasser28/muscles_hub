export const colors = {
  // Brand Palette: Metallic Night
  background: '#090B10', // Obsidian background
  surfaceMain: '#171B23', // Gunmetal surfaces
  surfaceElevated: '#222833', // Elevated surfaces
  borderSubtle: '#343B46', // Steel borders
  
  // Text Tokens
  textPrimary: '#E5E9EF', // High-contrast primary text
  textMuted: '#929BA8', // Secondary muted text
  textSilver: '#AEB7C2', // Metallic silver accent text
  
  // Champagne Accent
  champagne: '#D6A85F', // Primary luxury highlight
  champagneHover: '#C4954B', // Interactive pressed/hover state
  champagneSubtle: 'rgba(214, 168, 95, 0.12)',
  
  // Semantic Tokens
  semantic: {
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#38BDF8',
    successBackground: 'rgba(34, 197, 94, 0.12)',
    warningBackground: 'rgba(245, 158, 11, 0.12)',
    errorBackground: 'rgba(239, 68, 68, 0.12)',
    infoBackground: 'rgba(56, 189, 248, 0.12)',
  },

  // Overlays & Accents
  overlay: 'rgba(9, 11, 16, 0.75)',
  cardHighlight: 'rgba(255, 255, 255, 0.03)',
  divider: '#222833',
} as const;

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  massive: 48,
} as const;

export const radii = {
  none: 0,
  xs: 4,
  sm: 6,
  md: 10,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const typography = {
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    display: 36,
  },
  lineHeights: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 26,
    xl: 28,
    xxl: 32,
    xxxl: 38,
    display: 44,
  },
  fontWeights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  } as const,
} as const;

export const shadows = {
  none: {
    elevation: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  card: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  elevated: {
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
  },
  modal: {
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
  },
} as const;
