import type { UserRole } from '../types/auth';

export type ProductTierId =
  | 'personall_free'
  | 'personall_pro'
  | 'personall_trainer'
  | 'personall_gym'
  | 'personall_corporate';

export type EntitlementCategory =
  | 'free'
  | 'premium'
  | 'beta'
  | 'experimental'
  | 'administrator'
  | 'trainer';

export interface FeatureFlagConfig {
  key: string;
  label: string;
  category: EntitlementCategory;
  enabled: boolean;
  requiresServerVerificationInStageC: boolean;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlagConfig[] = [
  {
    key: 'workout_logging_offline',
    label: 'Offline Workout Logging & Timers',
    category: 'free',
    enabled: true,
    requiresServerVerificationInStageC: false,
  },
  {
    key: 'gym_navigator',
    label: 'Gym Navigator & Smart Replacements',
    category: 'beta',
    enabled: true,
    requiresServerVerificationInStageC: false,
  },
  {
    key: 'adaptive_deload_and_plateau',
    label: 'Adaptive Plateau & Deload Intelligence',
    category: 'premium',
    enabled: true,
    requiresServerVerificationInStageC: true,
  },
  {
    key: 'investor_showcase',
    label: 'Isolated Investor Showcase Mode',
    category: 'experimental',
    enabled: true,
    requiresServerVerificationInStageC: false,
  },
  {
    key: 'admin_panel',
    label: 'Internal Administration & Moderation',
    category: 'administrator',
    enabled: true,
    requiresServerVerificationInStageC: true,
  },
  {
    key: 'trainer_portal',
    label: 'Future Trainer Client Portal',
    category: 'trainer',
    enabled: false,
    requiresServerVerificationInStageC: true,
  },
];

export function isFeatureAccessible(
  flag: FeatureFlagConfig,
  role: UserRole,
  billingActive = false
): boolean {
  if (!flag.enabled) return false;
  if (flag.category === 'administrator') {
    return role === 'founder' || role === 'administrator';
  }
  if (flag.category === 'trainer') {
    return false;
  }
  if (flag.category === 'premium' && billingActive) {
    return false;
  }
  return true;
}
