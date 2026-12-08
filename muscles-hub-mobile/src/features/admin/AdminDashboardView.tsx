import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  Users,
  Award,
  AlertTriangle,
  UserCheck,
  ChevronRight,
  TrendingUp,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Badge, Button } from '../../components/common';
import { adminApi } from '../../api/adminApi';
import { AdminUserDto } from '../../types/admin';
import { ComplaintDto } from '../../types/complaint';
import { CoachTraineeRelationshipDto } from '../../types/coach';

interface AdminDashboardViewProps {
  onNavigateTab: (tabKey: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  onNavigateTab,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [trainees, setTrainees] = useState<AdminUserDto[]>([]);
  const [coaches, setCoaches] = useState<AdminUserDto[]>([]);
  const [complaints, setComplaints] = useState<ComplaintDto[]>([]);
  const [relationships, setRelationships] = useState<CoachTraineeRelationshipDto[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [traineesRes, coachesRes, complaintsRes, relRes] = await Promise.allSettled([
        adminApi.getTrainees(),
        adminApi.getCoaches(),
        adminApi.getAllComplaints(),
        adminApi.getAllRelationships(),
      ]);

      if (traineesRes.status === 'fulfilled') setTrainees(traineesRes.value);
      if (coachesRes.status === 'fulfilled') setCoaches(coachesRes.value);
      if (complaintsRes.status === 'fulfilled') setComplaints(complaintsRes.value);
      if (relRes.status === 'fulfilled') setRelationships(relRes.value);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pendingComplaints = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'UnderReview'
  );
  const activeRelationships = relationships.filter(
    (r) => r.status === 0 || (r.status as unknown as string) === 'Active'
  );

  return (
    <View style={styles.container}>
      {/* Admin Overview Header */}
      <Card elevated highlighted style={styles.card}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Badge label="System Administration" variant="error" size="sm" />
            <Text variant="h2" weight="bold" style={{ marginTop: 4 }}>
              {user?.fullName || 'Administrator'}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {user?.email} • Full System Oversight
            </Text>
          </View>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: theme.colors.surfaceElevated },
            ]}
          >
            <ShieldCheck color={theme.colors.semantic.error} size={28} />
          </View>
        </View>
      </Card>

      {/* Metrics Grid */}
      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 20 }} />
      ) : (
        <View style={styles.grid}>
          {/* Trainees Count */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('admin_users')}
            activeOpacity={0.7}
          >
            <Users color={theme.colors.champagne} size={22} />
            <Text variant="h1" weight="bold" color={theme.colors.textPrimary}>
              {trainees.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Trainees
            </Text>
          </TouchableOpacity>

          {/* Coaches Count */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('admin_users')}
            activeOpacity={0.7}
          >
            <Award color={theme.colors.champagne} size={22} />
            <Text variant="h1" weight="bold" color={theme.colors.textPrimary}>
              {coaches.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Coaches
            </Text>
          </TouchableOpacity>

          {/* Pending Complaints */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor:
                  pendingComplaints.length > 0
                    ? theme.colors.semantic.error
                    : theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('admin_complaints')}
            activeOpacity={0.7}
          >
            <AlertTriangle
              color={
                pendingComplaints.length > 0
                  ? theme.colors.semantic.error
                  : theme.colors.champagne
              }
              size={22}
            />
            <Text
              variant="h1"
              weight="bold"
              color={
                pendingComplaints.length > 0
                  ? theme.colors.semantic.error
                  : theme.colors.textPrimary
              }
            >
              {pendingComplaints.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Open Complaints
            </Text>
          </TouchableOpacity>

          {/* Active Relationships */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('admin_relationships')}
            activeOpacity={0.7}
          >
            <UserCheck color={theme.colors.champagne} size={22} />
            <Text variant="h1" weight="bold" color={theme.colors.textPrimary}>
              {activeRelationships.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Active Roster
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Quick Actions */}
      <Card style={styles.card}>
        <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
          Administration Actions
        </Text>
        <View style={styles.actionList}>
          <Button
            label="User Moderation & Coach Promotion"
            variant="primary"
            icon={<Users size={18} color="#090B10" />}
            onPress={() => onNavigateTab('admin_users')}
          />
          <Button
            label={`Review Trainee Complaints (${pendingComplaints.length})`}
            variant="secondary"
            icon={<AlertTriangle size={18} color={theme.colors.champagne} />}
            onPress={() => onNavigateTab('admin_complaints')}
          />
          <Button
            label="Coach Roster & Direct Assignment"
            variant="outline"
            icon={<UserCheck size={18} color={theme.colors.textPrimary} />}
            onPress={() => onNavigateTab('admin_relationships')}
          />
        </View>
      </Card>

      {/* Recent Open Complaints Alert */}
      {pendingComplaints.length > 0 && (
        <Card style={styles.card} highlighted>
          <View
            style={[
              styles.headerRow,
              { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Badge label="Dispute Pending" variant="error" size="sm" />
              <Text variant="body" weight="bold" style={{ marginTop: 4 }}>
                {pendingComplaints[0].subject}
              </Text>
              <Text variant="caption" color={theme.colors.textMuted}>
                From: {pendingComplaints[0].traineeName} • Against Coach: {pendingComplaints[0].coachName}
              </Text>
            </View>
            <Button
              label="Review"
              size="sm"
              variant="primary"
              onPress={() => onNavigateTab('admin_complaints')}
            />
          </View>
        </Card>
      )}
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
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionList: {
    gap: 10,
  },
});
