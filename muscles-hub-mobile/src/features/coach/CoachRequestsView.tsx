import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  UserCheck,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { coachApi } from '../../api/coachApi';
import { AssignmentRequestDto } from '../../types/coach';

export const CoachRequestsView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();
  const coachId = user?.userId ? Number(user.userId) : 0;

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<AssignmentRequestDto[]>([]);
  const [actionLoading, setActionLoading] = useState(false);

  // Reject Modal state
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectingRequest, setRejectingRequest] = useState<AssignmentRequestDto | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Current roster is at coaching capacity.');

  const loadRequests = async () => {
    if (!coachId) return;
    setLoading(true);
    try {
      const data = await coachApi.getCoachRequests(coachId);
      setRequests(data);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [coachId]);

  const handleAccept = async (request: AssignmentRequestDto) => {
    setActionLoading(true);
    try {
      await coachApi.acceptRequest(coachId, request.id);
      Alert.alert('Accepted', `Athlete ${request.traineeName} is now assigned to your roster.`);
      loadRequests();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to accept request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenReject = (request: AssignmentRequestDto) => {
    setRejectingRequest(request);
    setRejectionReason('Current roster is at coaching capacity.');
    setRejectModalVisible(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectingRequest) return;
    if (!rejectionReason.trim()) {
      Alert.alert('Required', 'Please enter a rejection reason.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.rejectRequest(coachId, rejectingRequest.id, rejectionReason.trim());
      setRejectModalVisible(false);
      setRejectingRequest(null);
      Alert.alert('Rejected', 'Assignment request rejected.');
      loadRequests();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to reject request.');
    } finally {
      setActionLoading(false);
    }
  };

  const isPending = (status: any) => status === 0 || status === 'Pending';
  const isAccepted = (status: any) => status === 1 || status === 'Accepted';
  const isRejected = (status: any) => status === 2 || status === 'Rejected';

  const pendingList = requests.filter((r) => isPending(r.status));
  const resolvedList = requests.filter((r) => !isPending(r.status));

  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text variant="h2" weight="bold">
              Assignment Requests
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Review athlete coaching applications and manage acceptance
            </Text>
          </View>
          <Badge
            label={`${pendingList.length} Pending`}
            variant={pendingList.length > 0 ? 'warning' : 'default'}
            size="sm"
          />
        </View>
      </Card>

      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
      ) : (
        <>
          {/* Pending Section */}
          <View style={styles.section}>
            <Text variant="h3" weight="bold" color={theme.colors.champagne}>
              Pending Requests ({pendingList.length})
            </Text>

            {pendingList.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Clock size={32} color={theme.colors.textMuted} />
                <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
                  No Pending Requests
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  All athlete applications have been processed.
                </Text>
              </Card>
            ) : (
              pendingList.map((req) => (
                <Card key={req.id} style={styles.requestCard} elevated>
                  <View
                    style={[
                      styles.requestHeader,
                      { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <View style={styles.avatar}>
                      <Text variant="body" weight="bold" color={theme.colors.champagne}>
                        {req.traineeName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1, marginHorizontal: 12 }}>
                      <Text variant="body" weight="bold">
                        {req.traineeName}
                      </Text>
                      <Text variant="caption" color={theme.colors.textMuted}>
                        {req.traineeEmail}
                      </Text>
                      <Text variant="caption" color={theme.colors.textMuted}>
                        Applied: {new Date(req.createdAtUtc).toLocaleDateString()}
                      </Text>
                    </View>
                    <Badge label="Pending" variant="warning" size="sm" />
                  </View>

                  {req.notes && (
                    <View style={styles.notesBox}>
                      <MessageSquare size={14} color={theme.colors.textMuted} />
                      <Text variant="caption" color={theme.colors.textPrimary} style={{ flex: 1 }}>
                        "{req.notes}"
                      </Text>
                    </View>
                  )}

                  {/* Accept / Reject actions */}
                  <View
                    style={[
                      styles.actionRow,
                      { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <Button
                      label="Reject"
                      variant="outline"
                      size="sm"
                      icon={<X size={14} color={theme.colors.semantic.error} />}
                      onPress={() => handleOpenReject(req)}
                      disabled={actionLoading}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Accept Athlete"
                      variant="primary"
                      size="sm"
                      icon={<Check size={14} color="#090B10" />}
                      onPress={() => handleAccept(req)}
                      loading={actionLoading}
                      style={{ flex: 1.5 }}
                    />
                  </View>
                </Card>
              ))
            )}
          </View>

          {/* History Section */}
          {resolvedList.length > 0 && (
            <View style={styles.section}>
              <Text variant="h3" weight="bold">
                Application History ({resolvedList.length})
              </Text>

              {resolvedList.map((req) => (
                <Card key={req.id} style={styles.historyCard}>
                  <View
                    style={[
                      styles.requestHeader,
                      { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text variant="body" weight="semibold">
                        {req.traineeName}
                      </Text>
                      <Text variant="caption" color={theme.colors.textMuted}>
                        {req.traineeEmail} • {new Date(req.createdAtUtc).toLocaleDateString()}
                      </Text>
                      {req.rejectionReason && (
                        <Text variant="caption" color={theme.colors.semantic.error} style={{ marginTop: 2 }}>
                          Reason: {req.rejectionReason}
                        </Text>
                      )}
                    </View>
                    <Badge
                      label={isAccepted(req.status) ? 'Accepted' : 'Rejected'}
                      variant={isAccepted(req.status) ? 'success' : 'error'}
                      size="sm"
                    />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      )}

      {/* Reject Dialog Modal */}
      <Modal visible={rejectModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Reject Application
              </Text>
              <TouchableOpacity onPress={() => setRejectModalVisible(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text variant="bodySm" color={theme.colors.textMuted} style={{ marginBottom: 12 }}>
              Please provide a respectful explanation to {rejectingRequest?.traineeName}.
            </Text>

            <Input
              label="Rejection Reason *"
              value={rejectionReason}
              onChangeText={setRejectionReason}
              placeholder="e.g. Schedule capacity reached, differing training specialty"
              multiline
            />

            <View style={styles.modalActions}>
              <Button
                label="Cancel"
                variant="ghost"
                onPress={() => setRejectModalVisible(false)}
              />
              <Button
                label="Confirm Rejection"
                variant="secondary"
                loading={actionLoading}
                onPress={handleConfirmReject}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  headerCard: {
    marginBottom: 4,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  section: {
    gap: 10,
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestCard: {
    padding: 14,
    gap: 12,
  },
  requestHeader: {
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E232E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#171B23',
    padding: 10,
    borderRadius: 8,
    alignItems: 'flex-start',
  },
  actionRow: {
    gap: 10,
  },
  historyCard: {
    padding: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
});
