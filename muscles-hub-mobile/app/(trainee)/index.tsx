import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/theme';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useAuth } from '../../src/context/AuthContext';
import {
  ScreenContainer,
  Header,
  Button,
} from '../../src/components/common';
import { BottomNavigationBar, traineeTabs } from '../../src/navigation';
import { DashboardView } from '../../src/features/trainee/DashboardView';
import { WorkoutsView } from '../../src/features/trainee/WorkoutsView';
import { NutritionView } from '../../src/features/trainee/NutritionView';
import { ProgressView } from '../../src/features/trainee/ProgressView';
import { ProfileView } from '../../src/features/trainee/ProfileView';

export default function TraineeHomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('trainee_home');

  const getSubtitle = () => {
    switch (activeTab) {
      case 'trainee_home':
        return t('navigation.home');
      case 'trainee_workouts':
        return t('navigation.workouts');
      case 'trainee_nutrition':
        return t('navigation.nutrition');
      case 'trainee_progress':
        return t('navigation.progress');
      case 'trainee_profile':
        return t('navigation.profile');
      default:
        return 'Trainee Portal';
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer
        scrollable={false}
        header={
          <Header
            title={t('common.appName')}
            subtitle={getSubtitle()}
            showLanguageToggle={true}
            rightAction={
              <Button
                label={t('common.logout')}
                variant="ghost"
                size="sm"
                onPress={logout}
              />
            }
          />
        }
      >
        <View style={styles.content}>
          {activeTab === 'trainee_home' && (
            <DashboardView onNavigateTab={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === 'trainee_workouts' && <WorkoutsView />}
          {activeTab === 'trainee_nutrition' && <NutritionView />}
          {activeTab === 'trainee_progress' && <ProgressView />}
          {activeTab === 'trainee_profile' && <ProfileView />}
        </View>
      </ScreenContainer>

      {/* Trainee Bottom Navigation */}
      <BottomNavigationBar
        tabs={traineeTabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
