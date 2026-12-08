import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/theme';

export default function IndexScreen() {
  const { user, isAuthenticated, isLoading, isProfileComplete } = useAuth();
  const router = useRouter();
  const theme = useTheme();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace('/(auth)/login' as any);
      return;
    }

    const role = (user?.role || '').toLowerCase();
    if (!isProfileComplete && role !== 'admin') {
      if (role === 'coach') {
        router.replace('/onboarding/coach-profile' as any);
      } else {
        router.replace('/onboarding/trainee-profile' as any);
      }
      return;
    }

    if (role === 'admin') {
      router.replace('/(admin)' as any);
    } else if (role === 'coach') {
      router.replace('/(coach)' as any);
    } else {
      router.replace('/(trainee)' as any);
    }
  }, [isAuthenticated, isLoading, isProfileComplete, user?.role, router]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ActivityIndicator size="large" color={theme.colors.champagne} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
