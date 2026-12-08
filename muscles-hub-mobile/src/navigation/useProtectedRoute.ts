import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export function useProtectedRoute() {
  const { user, isAuthenticated, isLoading, isProfileComplete } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboardingGroup = segments[0] === 'onboarding';
    const inAdminGroup = segments[0] === '(admin)';
    const inCoachGroup = segments[0] === '(coach)';
    const inTraineeGroup = segments[0] === '(trainee)';

    // 1. Unauthenticated users
    if (!isAuthenticated) {
      if (!inAuthGroup) {
        router.replace('/(auth)/login' as any);
      }
      return;
    }

    const role = (user?.role || '').toLowerCase();

    // 2. Authenticated but profile incomplete
    if (!isProfileComplete && role !== 'admin') {
      if (role === 'coach') {
        const currentPath = segments.join('/');
        if (currentPath !== 'onboarding/coach-profile') {
          router.replace('/onboarding/coach-profile' as any);
        }
      } else {
        // Trainee or default
        const currentPath = segments.join('/');
        if (currentPath !== 'onboarding/trainee-profile') {
          router.replace('/onboarding/trainee-profile' as any);
        }
      }
      return;
    }

    // 3. Authenticated and profile complete (or Admin)
    // If still in auth or onboarding, redirect to role area
    if (inAuthGroup || inOnboardingGroup) {
      if (role === 'admin') {
        router.replace('/(admin)' as any);
      } else if (role === 'coach') {
        router.replace('/(coach)' as any);
      } else {
        router.replace('/(trainee)' as any);
      }
      return;
    }

    // 4. Role-based zone protection
    if (inAdminGroup && role !== 'admin') {
      if (role === 'coach') {
        router.replace('/(coach)' as any);
      } else {
        router.replace('/(trainee)' as any);
      }
      return;
    }

    if (inCoachGroup && role !== 'coach' && role !== 'admin') {
      router.replace('/(trainee)' as any);
      return;
    }

    if (inTraineeGroup && role === 'admin') {
      router.replace('/(admin)' as any);
      return;
    }
  }, [isAuthenticated, isLoading, isProfileComplete, user?.role, segments, router]);
}
