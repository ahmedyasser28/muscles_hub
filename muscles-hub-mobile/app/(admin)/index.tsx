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
import { BottomNavigationBar, adminTabs } from '../../src/navigation';
import { AdminDashboardView } from '../../src/features/admin/AdminDashboardView';
import { AdminUsersView } from '../../src/features/admin/AdminUsersView';
import { AdminComplaintsView } from '../../src/features/admin/AdminComplaintsView';
import { AdminRelationshipsView } from '../../src/features/admin/AdminRelationshipsView';
import { AdminSettingsView } from '../../src/features/admin/AdminSettingsView';

export default function AdminHomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('admin_home');

  const getSubtitle = () => {
    switch (activeTab) {
      case 'admin_home':
        return t('navigation.dashboard');
      case 'admin_users':
        return t('navigation.users');
      case 'admin_complaints':
        return t('navigation.complaints');
      case 'admin_relationships':
        return t('navigation.relationships');
      case 'admin_settings':
        return t('navigation.settings');
      default:
        return 'System Administration';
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
          {activeTab === 'admin_home' && (
            <AdminDashboardView onNavigateTab={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === 'admin_users' && <AdminUsersView />}
          {activeTab === 'admin_complaints' && <AdminComplaintsView />}
          {activeTab === 'admin_relationships' && <AdminRelationshipsView />}
          {activeTab === 'admin_settings' && <AdminSettingsView />}
        </View>
      </ScreenContainer>

      {/* Admin Bottom Navigation */}
      <BottomNavigationBar
        tabs={adminTabs}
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
