import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  UserCheck,
  Plus,
  Users,
  Award,
  Calendar,
  X,
  Shuffle,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { adminApi } from '../../api/adminApi';
import { CoachTraineeRelationshipDto } from '../../types/coach';
import { AdminUserDto } from '../../types/admin';

export const AdminRelationshipsView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [loading, setLoading] = useState(true);
  const [relationships, setRelationships] = useState<CoachTraineeRelationshipDto[]>([]);
  const [coaches, setCoaches] = useState<AdminUserDto[]>([]);
  const [trainees, setTrainees] = useState<AdminUserDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Ended'>('All');

  // Assign / Transfer modal
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCoachId, setSelectedCoachId] = useState<number | null>(null);
  const [selectedTraineeId, setSelectedTraineeId] = useState<number | null>(null);
  const [assignmentNotes, setAssignmentNotes] = useState('Administrative direct assignment');
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [relRes, cRes, tRes] = await Promise.allSettled([
        adminApi.getAllRelationships(),
        adminApi.getCoaches(),
        adminApi.getTrainees(),
      ]);

      if (relRes.status === 'fulfilled') setRelationships(relRes.value);
      if (cRes.status === 'fulfilled') {
        setCoaches(cRes.value);
        if (cRes.value.length > 0 && !selectedCoachId) {
          setSelectedCoachId(cRes.value[0].id);
        }
      }
      if (tRes.status === 'fulfilled') {
        setTrainees(tRes.value);
        if (tRes.value.length > 0 && !selectedTraineeId) {
          setSelectedTraineeId(tRes.value[0].id);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssignCoach = async () => {
    if (!selectedCoachId || !selectedTraineeId) {
      Alert.alert('Required', 'Please select both a Coach and a Trainee.');
      return;
    }
    setActionLoading(true);
    try {
      await adminApi.assignCoach({
        coachId: selectedCoachId,
        traineeId: selectedTraineeId,
        notes: assignmentNotes.trim() || undefined,
      });
      setModalVisible(false);
      Alert.alert('Success', 'Coach relationship assigned / transferred successfully.');
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to assign coach relationship.');
    } finally {
      setActionLoading(false);
    }
  };

  const isRelationshipActive = (st: any) => st === 0 || st === 'Active';

  const coachActiveCount: Record<number, number> = {};
  relationships.forEach((rel) => {
    if (isRelationshipActive(rel.status)) {
      coachActiveCount[rel.coachId] = (coachActiveCount[rel.coachId] || 0) + 1;
    }
  });

  const filteredRelationships = relationships.filter((rel) => {
    const active = isRelationshipActive(rel.status);
    if (statusFilter === 'Active') return active;
    if (statusFilter === 'Ended') return !active;
    return true;
  });

  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <View style={styles.titleRow}>
          <Text variant="h2" weight="bold">
            Coach-Trainee Roster
          </Text>
          <Text variant="caption" color={theme.colors.textMuted}>
            Supervise all platform coaching assignments and reassign athletes directly
          </Text>
        </View>

        {/* Status Filter Chips */}
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
          {(['All', 'Active', 'Ended'] as const).map((filter) => {
            const isSelected = statusFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                style={[
                  {
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                    borderWidth: 1,
                    backgroundColor: isSelected ? theme.colors.champagne : theme.colors.surfaceElevated,
                    borderColor: isSelected ? theme.colors.champagne : theme.colors.borderSubtle,
                  },
                ]}
                onPress={() => setStatusFilter(filter)}
              >
                <Text
                  variant="caption"
                  weight={isSelected ? 'bold' : 'regular'}
                  color={isSelected ? '#090B10' : theme.colors.textPrimary}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Button
          label="Assign / Transfer Coach"
          variant="primary"
          icon={<Shuffle size={16} color="#090B10" />}
          onPress={() => setModalVisible(true)}
          disabled={coaches.length === 0 || trainees.length === 0}
        />
      </Card>

      {/* Relationships list */}
      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
      ) : filteredRelationships.length === 0 ? (
        <Card style={styles.emptyCard}>
          <UserCheck size={36} color={theme.colors.textMuted} />
          <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
            No Relationships Found
          </Text>
          <Text variant="caption" color={theme.colors.textMuted}>
            {statusFilter !== 'All'
              ? `No relationships with status: ${statusFilter}`
              : 'Assign a trainee to a coach using the button above.'}
          </Text>
        </Card>
      ) : (
        filteredRelationships.map((rel) => {
          const active = isRelationshipActive(rel.status);
          return (
            <Card key={rel.id} style={styles.relationshipCard}>
              <View
                style={[
                  styles.cardHeader,
                  { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text variant="body" weight="bold">
                      {rel.traineeName} ↔ {rel.coachName}
                    </Text>
                  </View>
                  <Text variant="caption" color={theme.colors.champagne}>
                    Coach: {rel.coachEmail}
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Trainee: {rel.traineeEmail}
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Started: {new Date(rel.startedAtUtc).toLocaleDateString()}
                    {rel.endedAtUtc && ` • Ended: ${new Date(rel.endedAtUtc).toLocaleDateString()}`}
                  </Text>
                </View>
                <Badge
                  label={active ? 'Active' : 'Ended'}
                  variant={active ? 'success' : 'default'}
                  size="sm"
                />
              </View>
            </Card>
          );
        })
      )}

      {/* Assign / Transfer Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Assign / Transfer Coach
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              {/* Select Trainee */}
              <Text variant="caption" weight="semibold" style={{ marginBottom: 4 }}>
                Select Trainee *
              </Text>
              <View style={styles.selectorRow}>
                {trainees.map((tItem) => (
                  <TouchableOpacity
                    key={tItem.id}
                    style={[
                      styles.selectorOption,
                      selectedTraineeId === tItem.id && {
                        borderColor: theme.colors.champagne,
                        backgroundColor: '#1E232E',
                      },
                    ]}
                    onPress={() => setSelectedTraineeId(tItem.id)}
                  >
                    <Text
                      variant="caption"
                      weight={selectedTraineeId === tItem.id ? 'bold' : 'regular'}
                      color={selectedTraineeId === tItem.id ? theme.colors.champagne : theme.colors.textPrimary}
                    >
                      {tItem.fullName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Select Coach */}
              <Text variant="caption" weight="semibold" style={{ marginBottom: 4, marginTop: 10 }}>
                Select Coach *
              </Text>
              <View style={styles.selectorRow}>
                {coaches.map((cItem) => (
                  <TouchableOpacity
                    key={cItem.id}
                    style={[
                      styles.selectorOption,
                      selectedCoachId === cItem.id && {
                        borderColor: theme.colors.champagne,
                        backgroundColor: '#1E232E',
                      },
                    ]}
                    onPress={() => setSelectedCoachId(cItem.id)}
                  >
                    <Text
                      variant="caption"
                      weight={selectedCoachId === cItem.id ? 'bold' : 'regular'}
                      color={selectedCoachId === cItem.id ? theme.colors.champagne : theme.colors.textPrimary}
                    >
                      {cItem.fullName} ({coachActiveCount[cItem.id] || 0} active athletes)
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Assignment Notes / Audit Justification"
                value={assignmentNotes}
                onChangeText={setAssignmentNotes}
                placeholder="Direct assignment or administrative reassignment"
                containerStyle={{ marginTop: 12 }}
                multiline
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setModalVisible(false)}
                />
                <Button
                  label="Assign Coach"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleAssignCoach}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerCard: {
    marginBottom: 4,
    gap: 10,
  },
  titleRow: {
    marginBottom: 4,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relationshipCard: {
    padding: 12,
  },
  cardHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  selectorOption: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#343B46',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
});
