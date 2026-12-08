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
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  ChevronDown,
  ChevronUp,
  X,
  User,
  Award,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { adminApi } from '../../api/adminApi';
import { ComplaintDto, ComplaintStatus } from '../../types/complaint';

export const AdminComplaintsView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<ComplaintDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>('All');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Status update modal
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintDto | null>(null);
  const [newStatus, setNewStatus] = useState<ComplaintStatus>('UnderReview');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const filter = statusFilter === 'All' ? undefined : statusFilter;
      const data = await adminApi.getAllComplaints(filter);
      setComplaints(data);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [statusFilter]);

  const handleOpenStatusModal = (complaint: ComplaintDto) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status === 'Submitted' ? 'UnderReview' : complaint.status);
    setResolutionNotes(complaint.adminResolution || '');
    setModalVisible(true);
  };

  const handleUpdateStatus = async () => {
    if (!selectedComplaint) return;
    setActionLoading(true);
    try {
      await adminApi.updateComplaintStatus(selectedComplaint.id, {
        newStatus,
        resolutionNotes: resolutionNotes.trim() || undefined,
      });
      setModalVisible(false);
      Alert.alert('Status Updated', `Complaint #${selectedComplaint.id} marked as ${newStatus}.`);
      loadComplaints();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update complaint status.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: ComplaintStatus) => {
    switch (status) {
      case 'Submitted':
        return <Badge label="Submitted" variant="warning" size="sm" />;
      case 'UnderReview':
        return <Badge label="Under Review" variant="champagne" size="sm" />;
      case 'Resolved':
        return <Badge label="Resolved" variant="success" size="sm" />;
      case 'Rejected':
        return <Badge label="Rejected" variant="error" size="sm" />;
      default:
        return <Badge label={status} variant="default" size="sm" />;
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <View style={styles.titleRow}>
          <Text variant="h2" weight="bold">
            Complaints Oversight
          </Text>
          <Text variant="caption" color={theme.colors.textMuted}>
            Arbitrate disputes between trainees and coaches with complete audit trails
          </Text>
        </View>

        {/* Status Filter Chips */}
        <ScrollView horizontal nestedScrollEnabled={true} showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
          {(['All', 'Submitted', 'UnderReview', 'Resolved', 'Rejected'] as const).map((filter) => {
            const isSelected = statusFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterChip,
                  {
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
        </ScrollView>
      </Card>

      {/* Complaints list */}
      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
      ) : complaints.length === 0 ? (
        <Card style={styles.emptyCard}>
          <ShieldAlert size={36} color={theme.colors.textMuted} />
          <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
            No Complaints Found
          </Text>
          <Text variant="caption" color={theme.colors.textMuted}>
            No dispute logs match the selected status filter.
          </Text>
        </Card>
      ) : (
        complaints.map((c) => {
          const isExpanded = expandedId === c.id;
          return (
            <Card key={c.id} style={styles.complaintCard}>
              <TouchableOpacity
                onPress={() => setExpandedId(isExpanded ? null : c.id)}
                activeOpacity={0.7}
                style={styles.cardHeader}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Text variant="body" weight="bold">
                      #{c.id} {c.subject}
                    </Text>
                    {getStatusBadge(c.status)}
                  </View>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    From: {c.traineeName} ({c.traineeEmail})
                  </Text>
                  <Text variant="caption" color={theme.colors.champagne}>
                    Against Coach: {c.coachName} ({c.coachEmail})
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Filed: {new Date(c.createdAtUtc).toLocaleDateString()}
                  </Text>
                </View>
                {isExpanded ? (
                  <ChevronUp size={20} color={theme.colors.champagne} />
                ) : (
                  <ChevronDown size={20} color={theme.colors.textMuted} />
                )}
              </TouchableOpacity>

              {/* Description preview */}
              <View style={styles.descriptionBox}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Description:
                </Text>
                <Text variant="bodySm" color={theme.colors.textPrimary}>
                  {c.description}
                </Text>
              </View>

              {/* Expanded details */}
              {isExpanded && (
                <View style={styles.expandedContent}>
                  {c.adminResolution && (
                    <View style={styles.resolutionBox}>
                      <Text variant="caption" weight="bold" color={theme.colors.semantic.success}>
                        Admin Resolution ({c.resolvedByAdminName || 'Admin'}):
                      </Text>
                      <Text variant="bodySm" color={theme.colors.textPrimary}>
                        {c.adminResolution}
                      </Text>
                    </View>
                  )}

                  {/* Audit Trail */}
                  {c.auditEntries && c.auditEntries.length > 0 && (
                    <View style={styles.auditSection}>
                      <Text variant="caption" weight="bold" color={theme.colors.champagne}>
                        Audit Trail History ({c.auditEntries.length})
                      </Text>
                      {c.auditEntries.map((audit) => (
                        <View key={audit.id} style={styles.auditRow}>
                          <Text variant="caption" color={theme.colors.textPrimary}>
                            {new Date(audit.timestampUtc).toLocaleDateString()} • {audit.actorName} ({audit.actorRole}) → {audit.newStatus}
                          </Text>
                          {audit.resolutionNotes && (
                            <Text variant="caption" color={theme.colors.textMuted}>
                              Notes: {audit.resolutionNotes}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Action button */}
                  <Button
                    label="Update Status / Add Resolution"
                    variant="primary"
                    size="sm"
                    onPress={() => handleOpenStatusModal(c)}
                    style={{ marginTop: 10 }}
                  />
                </View>
              )}
            </Card>
          );
        })
      )}

      {/* Update Status Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Update Complaint #{selectedComplaint?.id}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Text variant="caption" weight="semibold" style={{ marginBottom: 6 }}>
                Set Status *
              </Text>
              <View style={styles.statusChipsRow}>
                {(['UnderReview', 'Resolved', 'Rejected'] as ComplaintStatus[]).map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[
                      styles.statusChip,
                      newStatus === st && {
                        backgroundColor: theme.colors.champagne,
                        borderColor: theme.colors.champagne,
                      },
                    ]}
                    onPress={() => setNewStatus(st)}
                  >
                    <Text
                      variant="caption"
                      weight={newStatus === st ? 'bold' : 'regular'}
                      color={newStatus === st ? '#090B10' : theme.colors.textPrimary}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Resolution Notes / Arbitration Decision *"
                value={resolutionNotes}
                onChangeText={setResolutionNotes}
                placeholder="Detail resolution terms, warnings issued, or policy rationale"
                multiline
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setModalVisible(false)}
                />
                <Button
                  label="Apply Status"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleUpdateStatus}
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
  chipsScroll: {
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  complaintCard: {
    padding: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  descriptionBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#171B23',
    gap: 2,
  },
  expandedContent: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#28303E',
    gap: 10,
  },
  resolutionBox: {
    backgroundColor: '#1E2522',
    padding: 10,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#4ADE80',
    gap: 4,
  },
  auditSection: {
    gap: 6,
  },
  auditRow: {
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#242B38',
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
  statusChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#343B46',
    alignItems: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
});
