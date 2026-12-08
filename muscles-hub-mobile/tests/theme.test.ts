import { colors, spacing, radii, typography } from '../src/theme/tokens';

describe('Theme Foundation — Metallic Night Design Tokens', () => {
  it('defines the correct Metallic Night palette tokens', () => {
    expect(colors.background).toBe('#090B10'); // Obsidian background
    expect(colors.surfaceMain).toBe('#171B23'); // Gunmetal surfaces
    expect(colors.surfaceElevated).toBe('#222833'); // Elevated surfaces
    expect(colors.borderSubtle).toBe('#343B46'); // Steel borders
    expect(colors.textPrimary).toBe('#E5E9EF'); // Primary text
    expect(colors.textMuted).toBe('#929BA8'); // Muted text
    expect(colors.textSilver).toBe('#AEB7C2'); // Metallic silver accent
    expect(colors.champagne).toBe('#D6A85F'); // Champagne highlight
  });

  it('defines semantic colors for success, warning, error, info', () => {
    expect(colors.semantic.success).toBe('#22C55E');
    expect(colors.semantic.warning).toBe('#F59E0B');
    expect(colors.semantic.error).toBe('#EF4444');
    expect(colors.semantic.info).toBe('#38BDF8');
  });

  it('defines consistent spacing scale', () => {
    expect(spacing.none).toBe(0);
    expect(spacing.xs).toBe(4);
    expect(spacing.sm).toBe(8);
    expect(spacing.md).toBe(12);
    expect(spacing.lg).toBe(16);
    expect(spacing.xl).toBe(20);
    expect(spacing.xxl).toBe(24);
  });

  it('defines consistent corner radii', () => {
    expect(radii.none).toBe(0);
    expect(radii.sm).toBe(6);
    expect(radii.md).toBe(10);
    expect(radii.lg).toBe(16);
    expect(radii.full).toBe(9999);
  });

  it('defines typography scale and weights', () => {
    expect(typography.fontSizes.xs).toBe(12);
    expect(typography.fontSizes.sm).toBe(14);
    expect(typography.fontSizes.md).toBe(16);
    expect(typography.fontSizes.lg).toBe(18);
    expect(typography.fontSizes.xl).toBe(20);
    expect(typography.fontSizes.display).toBe(36);
  });
});
