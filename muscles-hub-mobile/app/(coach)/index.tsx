import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/theme';
import { useAuth } from '../../src/context/AuthContext';
import {
  ScreenContainer,
  Header,
  Button,
} from '../../src/components/common';
import { BottomNavigationBar, coachTabs } from '../../src/navigation';
import { CoachDashboardView } from '../../src/features/coach/CoachDashboardView';
import { CoachTraineesView } from '../../src/features/coach/CoachTraineesView';
import { CoachPlansView } from '../../src/features/coach/CoachPlansView';
import { CoachRequestsView } from '../../src/features/coach/CoachRequestsView';
import { CoachProfileView } from '../../src/features/coach/CoachProfileView';

export default function CoachHomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('coach_home');

  const getSubtitle = () => {
    switch (activeTab) {
      case 'coach_home':
        return t('navigation.home');
      case 'coach_trainees':
        return t('navigation.trainees');
      case 'coach_plans':
        return t('navigation.plans');
      case 'coach_requests':
        return t('navigation.requests');
      case 'coach_profile':
        return t('navigation.profile');
      default:
        return 'Coach Portal';
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer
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
          {activeTab === 'coach_home' && (
            <CoachDashboardView onNavigateTab={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === 'coach_trainees' && <CoachTraineesView />}
          {activeTab === 'coach_plans' && <CoachPlansView />}
          {activeTab === 'coach_requests' && <CoachRequestsView />}
          {activeTab === 'coach_profile' && <CoachProfileView />}
        </View>
      </ScreenContainer>

      {/* Coach Bottom Navigation */}
      <BottomNavigationBar
        tabs={coachTabs}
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
    paddingBottom: 100,
  },
});
