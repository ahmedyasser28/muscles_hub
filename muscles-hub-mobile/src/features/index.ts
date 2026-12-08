/**
 * Business features directory.
 */
export const FEATURES_VERSION = '1.0.0-full';

// Trainee features
export * from './trainee/DashboardView';
export * from './trainee/WorkoutsView';
export * from './trainee/NutritionView';
export * from './trainee/ProgressView';
export * from './trainee/ProfileView';

// Coach features
export * from './coach/CoachDashboardView';
export * from './coach/CoachTraineesView';
export * from './coach/CoachPlansView';
export * from './coach/CoachRequestsView';
export * from './coach/CoachProfileView';

// Admin features
export * from './admin/AdminDashboardView';
export * from './admin/AdminUsersView';
export * from './admin/AdminComplaintsView';
export * from './admin/AdminRelationshipsView';
export * from './admin/AdminSettingsView';
