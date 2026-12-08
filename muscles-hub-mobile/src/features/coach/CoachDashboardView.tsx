import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Users,
  UserCheck,
  Dumbbell,
  ArrowRight,
  Award,
  ChevronRight,
  PlusCircle,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Badge, Button } from '../../components/common';
import { coachApi } from '../../api/coachApi';
import { workoutApi } from '../../api/workoutApi';
import { CoachTraineeRelationshipDto, AssignmentRequestDto } from '../../types/coach';
import { CoachingPlanResponseDto } from '../../types/workout';

interface CoachDashboardViewProps {
  onNavigateTab: (tabKey: string) => void;
}

export const CoachDashboardView: React.FC<CoachDashboardViewProps> = ({
  onNavigateTab,
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [trainees, setTrainees] = useState<CoachTraineeRelationshipDto[]>([]);
  const [requests, setRequests] = useState<AssignmentRequestDto[]>([]);
  const [plans, setPlans] = useState<CoachingPlanResponseDto[]>([]);

  const coachId = user?.userId ? Number(user.userId) : 0;

  const loadDashboardData = async () => {
    if (!coachId) return;
    setLoading(true);
    try {
      const [traineesRes, requestsRes, plansRes] = await Promise.allSettled([
        coachApi.getCoachTrainees(coachId),
        coachApi.getCoachRequests(coachId),
        workoutApi.getPlans(),
      ]);

      if (traineesRes.status === 'fulfilled') setTrainees(traineesRes.value);
      if (requestsRes.status === 'fulfilled') setRequests(requestsRes.value);
      if (plansRes.status === 'fulfilled') setPlans(plansRes.value);
    } catch {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [coachId]);

  const pendingRequests = requests.filter(
    (r) => r.status === 0 || (r.status as unknown as string) === 'Pending'
  );

  return (
    <View style={styles.container}>
      {/* Welcome Card */}
      <Card elevated highlighted style={styles.card}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={styles.welcomeText}>
            <Badge label="Coach Portal" variant="champagne" size="sm" />
            <Text variant="h2" weight="bold" style={styles.nameText}>
              {user?.fullName || 'Coach'}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {user?.email}
            </Text>
          </View>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: theme.colors.champagneSubtle },
            ]}
          >
            <Award color={theme.colors.champagne} size={28} />
          </View>
        </View>
      </Card>

      {/* Metrics Row */}
      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 20 }} />
      ) : (
        <View
          style={[
            styles.metricsRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          {/* Active Athletes Metric */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('coach_trainees')}
            activeOpacity={0.7}
          >
            <View style={styles.metricIconBox}>
              <Users color={theme.colors.champagne} size={20} />
            </View>
            <Text variant="h1" weight="bold" color={theme.colors.textPrimary}>
              {trainees.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Active Athletes
            </Text>
          </TouchableOpacity>

          {/* Pending Requests Metric */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor:
                  pendingRequests.length > 0
                    ? theme.colors.semantic.warning
                    : theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('coach_requests')}
            activeOpacity={0.7}
          >
            <View style={styles.metricIconBox}>
              <UserCheck
                color={
                  pendingRequests.length > 0
                    ? theme.colors.semantic.warning
                    : theme.colors.champagne
                }
                size={20}
              />
            </View>
            <Text
              variant="h1"
              weight="bold"
              color={
                pendingRequests.length > 0
                  ? theme.colors.semantic.warning
                  : theme.colors.textPrimary
              }
            >
              {pendingRequests.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Pending Requests
            </Text>
          </TouchableOpacity>

          {/* Coaching Plans Metric */}
          <TouchableOpacity
            style={[
              styles.metricCard,
              {
                backgroundColor: theme.colors.surfaceMain,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
            onPress={() => onNavigateTab('coach_plans')}
            activeOpacity={0.7}
          >
            <View style={styles.metricIconBox}>
              <Dumbbell color={theme.colors.champagne} size={20} />
            </View>
            <Text variant="h1" weight="bold" color={theme.colors.textPrimary}>
              {plans.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Coaching Plans
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Quick Actions Card */}
      <Card style={styles.card}>
        <Text variant="h3" weight="bold" style={styles.sectionTitle}>
          Quick Actions
        </Text>
        <View style={styles.quickActionsList}>
          <Button
            label="Manage Athletes & Prescriptions"
            variant="primary"
            icon={<Users size={18} color="#090B10" />}
            onPress={() => onNavigateTab('coach_trainees')}
            style={styles.actionButton}
          />
          <Button
            label="Workout Plans & Exercises"
            variant="secondary"
            icon={<Dumbbell size={18} color={theme.colors.champagne} />}
            onPress={() => onNavigateTab('coach_plans')}
            style={styles.actionButton}
          />
          <Button
            label={`Review Assignment Requests (${pendingRequests.length})`}
            variant="outline"
            icon={<UserCheck size={18} color={theme.colors.textPrimary} />}
            onPress={() => onNavigateTab('coach_requests')}
            style={styles.actionButton}
          />
        </View>
      </Card>

      {/* Pending Requests Alert */}
      {pendingRequests.length > 0 && (
        <Card style={styles.card} highlighted>
          <View
            style={[
              styles.headerRow,
              { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Badge label="Action Required" variant="warning" size="sm" />
              <Text variant="h3" weight="bold" style={{ marginTop: 4 }}>
                {pendingRequests.length} Pending Assignment Request{pendingRequests.length > 1 ? 's' : ''}
              </Text>
              <Text variant="bodySm" color={theme.colors.textMuted}>
                Athletes are waiting for your coaching acceptance.
              </Text>
            </View>
            <Button
              label="Review"
              size="sm"
              variant="primary"
              onPress={() => onNavigateTab('coach_requests')}
            />
          </View>
        </Card>
      )}

      {/* Assigned Athletes Preview */}
      <Card style={styles.card}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <Text variant="h3" weight="bold">
            Active Athletes ({trainees.length})
          </Text>
          <TouchableOpacity onPress={() => onNavigateTab('coach_trainees')}>
            <Text variant="caption" weight="semibold" color={theme.colors.champagne}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        {trainees.length === 0 ? (
          <Text variant="bodySm" color={theme.colors.textMuted} style={{ marginTop: 8 }}>
            No athletes assigned yet. Accept incoming requests to start coaching.
          </Text>
        ) : (
          <View style={{ marginTop: 12 }}>
            {trainees.slice(0, 3).map((tItem) => (
              <TouchableOpacity
                key={tItem.id}
                style={[
                  styles.traineeRow,
                  {
                    borderColor: theme.colors.borderSubtle,
                    flexDirection: theme.isRTL ? 'row-reverse' : 'row',
                  },
                ]}
                onPress={() => onNavigateTab('coach_trainees')}
              >
                <View style={styles.traineeAvatar}>
                  <Text variant="body" weight="bold" color={theme.colors.champagne}>
                    {tItem.traineeName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <Text variant="body" weight="semibold">
                    {tItem.traineeName}
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    {tItem.traineeEmail}
                  </Text>
                </View>
                <Badge label="Active" variant="success" size="sm" />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  card: {
    marginBottom: 4,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    flex: 1,
    gap: 4,
  },
  nameText: {
    marginTop: 4,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    justifyContent: 'space-between',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  metricIconBox: {
    marginBottom: 4,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  quickActionsList: {
    gap: 10,
  },
  actionButton: {
    width: '100%',
  },
  traineeRow: {
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  traineeAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1E232E',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
