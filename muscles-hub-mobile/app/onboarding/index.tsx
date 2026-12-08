import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme';

export default function OnboardingIndex() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const theme = useTheme();

  useEffect(() => {
    if (isLoading) return;
    const role = (user?.role || '').toLowerCase();
    if (role === 'coach') {
      router.replace('/onboarding/coach-profile' as any);
    } else {
      router.replace('/onboarding/trainee-profile' as any);
    }
  }, [user, isLoading, router]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ActivityIndicator size="large" color={theme.colors.champagne} />
    </View>
  );
}
