import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  Globe,
  LogOut,
  Server,
  Info,
  CheckCircle2,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { Text, Card, Badge, Button } from '../../components/common';
import { apiConfigManager } from '../../api/config';

export const AdminSettingsView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user, logout } = useAuth();
  const { currentLanguage, toggleLanguage, isRTL } = useLanguage();


  return (
    <View style={styles.container}>
      {/* Admin Card */}
      <Card elevated highlighted style={styles.card}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={styles.avatar}>
            <ShieldCheck color={theme.colors.champagne} size={32} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 14 }}>
            <Badge label="System Administrator" variant="error" size="sm" />
            <Text variant="h2" weight="bold" style={{ marginTop: 4 }}>
              {user?.fullName || 'Administrator'}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {user?.email}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row', marginTop: 14 },
          ]}
        >
          <Badge label="Profile Exemption: Active" variant="success" size="sm" />
          <Badge label="Role: Admin" variant="champagne" size="sm" />
        </View>
      </Card>

      {/* Preferences Card */}
      <Card style={styles.card}>
        <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
          System Preferences
        </Text>

        <TouchableOpacity
          style={[
            styles.settingRow,
            {
              borderColor: theme.colors.borderSubtle,
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
          onPress={toggleLanguage}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Globe size={18} color={theme.colors.champagne} />
            <Text variant="body" weight="semibold">
              App Language
            </Text>
          </View>
          <Badge
            label={currentLanguage === 'en' ? 'English (EN)' : 'العربية (AR)'}
            variant="champagne"
            size="sm"
          />
        </TouchableOpacity>
      </Card>

      {/* Backend Diagnostics Card */}
      <Card style={styles.card}>
        <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
          Backend Diagnostics
        </Text>

        <View style={styles.diagnosticRow}>
          <Server size={16} color={theme.colors.champagne} />
          <View style={{ flex: 1, marginHorizontal: 10 }}>
            <Text variant="caption" color={theme.colors.textMuted}>
              API Endpoint
            </Text>
            <Text variant="bodySm" weight="semibold">
              {apiConfigManager.getBaseUrl()}
            </Text>
          </View>
          <Badge label="Live" variant="success" size="sm" />
        </View>

        <View style={[styles.diagnosticRow, { marginTop: 10 }]}>
          <Info size={16} color={theme.colors.champagne} />
          <View style={{ flex: 1, marginHorizontal: 10 }}>
            <Text variant="caption" color={theme.colors.textMuted}>
              Mobile Client Version
            </Text>
            <Text variant="bodySm" weight="semibold">
              Muscles Hub Mobile v1.0.0 (Expo SDK 58)
            </Text>
          </View>
        </View>
      </Card>

      {/* Logout */}
      <Button
        label={t('common.logout')}
        variant="secondary"
        icon={<LogOut size={18} color={theme.colors.champagne} />}
        onPress={logout}
        style={{ marginTop: 8 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  card: {
    padding: 14,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1E232E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    gap: 8,
  },
  settingRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diagnosticRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
