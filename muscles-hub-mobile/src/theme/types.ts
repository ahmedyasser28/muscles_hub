import { colors, spacing, radii, typography, shadows } from './tokens';

export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Radii = typeof radii;
export type Typography = typeof typography;
export type Shadows = typeof shadows;

export interface Theme {
  colors: Colors;
  spacing: Spacing;
  radii: Radii;
  typography: Typography;
  shadows: Shadows;
  isRTL: boolean;
  reducedMotion: boolean;
}
