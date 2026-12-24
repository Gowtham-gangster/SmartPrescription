import { describe, it, expect } from 'vitest';
import { designSystem } from './design-system';

describe('Design System Configuration', () => {
  it('defines calm teal primary colors for dark and light themes', () => {
    expect(designSystem.colors.primary.dark).toBe('#2DD4BF');
    expect(designSystem.colors.primary.light).toBe('#0F766E');
  });

  it('defines exact dark and light surface/text tokens', () => {
    expect(designSystem.colors.dark.background).toBe('#0B1215');
    expect(designSystem.colors.dark.surface).toBe('#131C21');
    expect(designSystem.colors.dark.text).toBe('#F1F5F7');
    expect(designSystem.colors.dark.muted).toBe('#9AAAB3');

    expect(designSystem.colors.light.background).toBe('#F6F9F9');
    expect(designSystem.colors.light.surface).toBe('#FFFFFF');
    expect(designSystem.colors.light.text).toBe('#0F1D23');
    expect(designSystem.colors.light.muted).toBe('#53666F');
  });

  it('defines status colors', () => {
    expect(designSystem.colors.success).toBe('#22C55E');
    expect(designSystem.colors.warning).toBe('#F59E0B');
    expect(designSystem.colors.error).toBe('#EF4444');
  });

  it('defines typography, 8px spacing, and radius tokens', () => {
    expect(designSystem.typography.fontSize.base).toBe('1rem');
    expect(designSystem.typography.fontSize.pageTitle).toBe('1.75rem');
    expect(designSystem.spacing.unit).toBe('8px');
    expect(designSystem.borderRadius.control).toBe('10px');
    expect(designSystem.borderRadius.card).toBe('16px');
  });

  it('keeps purposeful short motion durations (150–250ms)', () => {
    expect(designSystem.animations.duration.fast).toBe('150ms');
    expect(designSystem.animations.duration.normal).toBe('200ms');
    expect(designSystem.animations.duration.slow).toBe('250ms');
  });
});
