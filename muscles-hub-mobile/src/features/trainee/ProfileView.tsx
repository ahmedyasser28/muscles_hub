import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User,
  Globe,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Button, Badge } from '../../components/common';
import { profileApi } from '../../api/profileApi';
import { coachApi } from '../../api/coachApi';
import { complaintApi } from '../../api/complaintApi';
import { TraineeProfileDto, UpdateTraineeProfileDto } from '../../types/profile';
import { CoachDirectoryDto } from '../../types/coach';

export const ProfileView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL, currentLanguage, toggleLanguage } = useLanguage();
  const { user, logout, refreshProfileStatus } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.userId || 0;

  // Modals state
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showCoachDirectoryModal, setShowCoachDirectoryModal] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [showRelationshipHistoryModal, setShowRelationshipHistoryModal] = useState(false);

  // Edit profile state
  const [dob, setDob] = useState('');
  const [height, setHeight] = useState('');
  const [sex, setSex] = useState('');
  const [timezone, setTimezone] = useState('');

  // Coach request state
  const [selectedCoachForRequest, setSelectedCoachForRequest] = useState<CoachDirectoryDto | null>(
    null
  );
  const [requestNotes, setRequestNotes] = useState('');

  // Complaint form state
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintDescription, setComplaintDescription] = useState('');

  // 1. Fetch Profile
  const { data: profile } = useQuery<TraineeProfileDto>({
    queryKey: ['traineeProfile', userId],
    queryFn: () => profileApi.getMyProfile<TraineeProfileDto>(),
    enabled: !!userId,
  });

  // 2. Fetch Active Coach
  const { data: activeCoachRel } = useQuery({
    queryKey: ['activeCoach', userId],
    queryFn: () => coachApi.getActiveCoach(userId),
    enabled: !!userId,
  });

  // 3. Fetch Pending Coach Request
  const { data: pendingRequest } = useQuery({
    queryKey: ['pendingCoachRequest', userId],
    queryFn: () => coachApi.getMyPendingRequest(),
    enabled: !!userId,
  });

  // 4. Fetch Available Coaches
  const { data: coaches = [] } = useQuery({
    queryKey: ['availableCoaches'],
    queryFn: () => coachApi.getCoaches(),
    enabled: showCoachDirectoryModal,
  });

  // 5. Fetch Complaints
  const { data: complaints = [] } = useQuery({
    queryKey: ['traineeComplaints', userId],
    queryFn: () => complaintApi.getTraineeComplaints(userId),
    enabled: !!userId,
  });

  // 6. Fetch Coach Relationship History
  const { data: relationshipHistory = [] } = useQuery({
    queryKey: ['relationshipHistory', userId],
    queryFn: () => coachApi.getRelationshipHistory(userId),
    enabled: !!userId && showRelationshipHistoryModal,
  });

  // Save Profile Mutation
  const saveProfileMutation = useMutation({
    mutationFn: (dto: UpdateTraineeProfileDto) => profileApi.saveTraineeProfile(userId, dto),
    onSuccess: (updated) => {
      setShowEditProfileModal(false);
      queryClient.setQueryData(['traineeProfile', userId], updated);
      refreshProfileStatus();
      Alert.alert('Success', 'Profile updated successfully!');
    },
    onError: (err: Error) => {
      Alert.alert('Update Failed', err.message || 'Could not update profile');
    },
  });

  // Submit Coach Request Mutation
  const submitRequestMutation = useMutation({
    mutationFn: ({ coachId, notes }: { coachId: number; notes?: string }) =>
      coachApi.submitRequest({ coachId, notes }),
    onSuccess: () => {
      setSelectedCoachForRequest(null);
      setShowCoachDirectoryModal(false);
      setRequestNotes('');
      queryClient.invalidateQueries({ queryKey: ['pendingCoachRequest'] });
      Alert.alert('Request Submitted', t('coach.requestSent'));
    },
    onError: (err: Error) => {
      Alert.alert('Request Failed', err.message || 'Could not submit coach request');
    },
  });

  // Cancel Request Mutation
  const cancelRequestMutation = useMutation({
    mutationFn: (requestId: number) => coachApi.cancelRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingCoachRequest'] });
      Alert.alert('Cancelled', 'Coaching request cancelled.');
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not cancel request');
    },
  });

  // Submit Complaint Mutation
  const submitComplaintMutation = useMutation({
    mutationFn: ({ coachId, subject, description }: { coachId: number; subject: string; description: string }) =>
      complaintApi.submitComplaint({ coachId, subject, description }),
    onSuccess: () => {
      setShowComplaintModal(false);
      setComplaintSubject('');
      setComplaintDescription('');
      queryClient.invalidateQueries({ queryKey: ['traineeComplaints'] });
      Alert.alert('Submitted', t('coach.complaintSubmitted'));
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not submit complaint');
    },
  });

  const openEditProfile = () => {
    if (profile) {
      setDob(profile.dateOfBirth || '');
      setHeight(profile.heightCm ? String(profile.heightCm) : '');
      setSex(profile.sexCategory || '');
      setTimezone(profile.timeZoneId || '');
    }
    setShowEditProfileModal(true);
  };

  const handleSaveProfile = () => {
    const heightNum = parseFloat(height);
    if (!dob || isNaN(heightNum) || heightNum <= 0) {
      Alert.alert('Validation Error', 'Please enter valid date of birth (YYYY-MM-DD) and positive height');
      return;
    }

    saveProfileMutation.mutate({
      dateOfBirth: dob.trim(),
      heightCm: heightNum,
      sexCategory: sex.trim() || undefined,
      timeZoneId: timezone.trim() || undefined,
    });
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
      bounces={true}
      alwaysBounceVertical={true}
    >
      {/* 1. Identity & Profile Overview Card */}
      <Card elevated highlighted style={styles.profileCard}>
        <View style={[styles.profileHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.avatarCircle, { backgroundColor: theme.colors.surfaceElevated }]}>
            <User color={theme.colors.champagne} size={30} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text variant="h2" weight="bold">
              {user?.fullName}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {user?.email}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
              <Badge label="Trainee" variant="champagne" size="sm" />
              <Badge label="Profile Complete" variant="success" size="sm" />
            </View>
          </View>
        </View>

        {/* Profile Attributes */}
        <View style={styles.attributesContainer}>
          <View style={[styles.attributeRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('onboarding.dobLabel')}
            </Text>
            <Text variant="bodySm" weight="semibold">
              {profile?.dateOfBirth ? profile.dateOfBirth : '--'}
            </Text>
          </View>

          <View style={[styles.attributeRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('onboarding.heightLabel')}
            </Text>
            <Text variant="bodySm" weight="semibold">
              {profile?.heightCm ? `${profile.heightCm} cm` : '--'}
            </Text>
          </View>

          <View style={[styles.attributeRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('onboarding.sexLabel')}
            </Text>
            <Text variant="bodySm" weight="semibold">
              {profile?.sexCategory || 'Not specified'}
            </Text>
          </View>

          <View style={[styles.attributeRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('onboarding.timeZoneLabel')}
            </Text>
            <Text variant="bodySm" weight="semibold">
              {profile?.timeZoneId || 'UTC'}
            </Text>
          </View>
        </View>

        <Button
          label="Edit Profile Details"
          size="sm"
          variant="outline"
          onPress={openEditProfile}
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* 2. Active Coach & Coach Requests */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('coach.assignedCoach')}
      </Text>

      {activeCoachRel ? (
        <Card elevated style={styles.coachCard}>
          <View style={[styles.coachHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={{ flex: 1 }}>
              <Badge label="ACTIVE COACH" variant="success" size="sm" />
              <Text variant="h3" weight="bold" style={{ marginTop: 4 }}>
                {activeCoachRel.coachName}
              </Text>
              <Text variant="caption" color={theme.colors.textMuted}>
                {activeCoachRel.coachEmail}
              </Text>
              <Text variant="caption" color={theme.colors.champagne} style={{ marginTop: 4 }}>
                Assigned since: {new Date(activeCoachRel.startedAtUtc).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={[styles.profileHeaderRow, { gap: 8, marginTop: 12, flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <Button
              label={t('coach.complaintsTitle')}
              size="sm"
              variant="outline"
              onPress={() => setShowComplaintModal(true)}
              style={{ flex: 1 }}
            />
            <Button
              label="Coach History"
              size="sm"
              variant="secondary"
              onPress={() => setShowRelationshipHistoryModal(true)}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : (
        <Card style={styles.coachCard}>
          <Text variant="bodySm" color={theme.colors.textMuted}>
            {t('trainee.noActiveCoach')}
          </Text>

          {/* Pending Request Banner */}
          {pendingRequest ? (
            <View style={[styles.pendingBanner, { backgroundColor: theme.colors.surfaceElevated }]}>
              <View style={{ flex: 1 }}>
                <Badge label="PENDING REQUEST" variant="champagne" size="sm" />
                <Text variant="bodySm" weight="bold" style={{ marginTop: 4 }}>
                  Coach #{pendingRequest.coachId}
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Submitted: {new Date(pendingRequest.createdAtUtc).toLocaleDateString()}
                </Text>
              </View>

              <Button
                label={t('coach.cancelRequest')}
                size="sm"
                variant="ghost"
                loading={cancelRequestMutation.isPending}
                onPress={() => cancelRequestMutation.mutate(pendingRequest.id)}
              />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Button
                label={t('coach.browseCoaches')}
                size="md"
                variant="primary"
                onPress={() => setShowCoachDirectoryModal(true)}
                style={{ flex: 1 }}
              />
              <Button
                label="History"
                size="md"
                variant="secondary"
                onPress={() => setShowRelationshipHistoryModal(true)}
                style={{ flex: 1 }}
              />
            </View>
          )}
        </Card>
      )}

      {/* 3. Complaints History */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('coach.complaintsHistory')} ({complaints.length})
      </Text>

      {complaints.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text variant="bodySm" color={theme.colors.textMuted} align="center">
            {t('coach.noComplaints')}
          </Text>
        </Card>
      ) : (
        complaints.map((c) => (
          <Card key={c.id} elevated style={styles.complaintItemCard}>
            <View style={[styles.complaintRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <Text variant="bodySm" weight="bold">
                  {c.subject}
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Against Coach: {c.coachName} • {new Date(c.createdAtUtc).toLocaleDateString()}
                </Text>
                <Text variant="caption" color={theme.colors.textPrimary} style={{ marginTop: 4 }}>
                  "{c.description}"
                </Text>
                {c.adminResolution ? (
                  <View style={[styles.resolutionBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.champagne} weight="semibold">
                      Admin Resolution: {c.adminResolution}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Badge
                label={c.status}
                variant={
                  c.status === 'Resolved'
                    ? 'success'
                    : c.status === 'Rejected'
                    ? 'error'
                    : 'champagne'
                }
                size="sm"
              />
            </View>
          </Card>
        ))
      )}

      {/* 4. App Preferences & Language Switcher */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        Preferences
      </Text>
      <Card style={styles.settingsCard}>
        <TouchableOpacity
          onPress={toggleLanguage}
          style={[styles.settingRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
        >
          <Globe color={theme.colors.champagne} size={20} />
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text variant="bodySm" weight="semibold">
              Language / اللغة
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {currentLanguage === 'ar' ? 'العربية (Arabic - RTL)' : 'English (LTR)'}
            </Text>
          </View>
          <Badge label={currentLanguage.toUpperCase()} variant="default" size="sm" />
        </TouchableOpacity>
      </Card>

      {/* 5. Logout */}
      <Button
        label={t('common.logout')}
        size="lg"
        variant="secondary"
        onPress={logout}
        style={{ marginTop: 20 }}
      />

      {/* MODAL: EDIT PROFILE */}
      <Modal visible={showEditProfileModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card elevated highlighted style={styles.modalCard}>
            <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
              Edit Trainee Profile
            </Text>

            <TextInput
              placeholder="Date of Birth (YYYY-MM-DD)"
              placeholderTextColor={theme.colors.textMuted}
              value={dob}
              onChangeText={setDob}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <TextInput
              placeholder="Height (cm)"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="numeric"
              value={height}
              onChangeText={setHeight}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <TextInput
              placeholder="Sex Category (Male / Female / Other)"
              placeholderTextColor={theme.colors.textMuted}
              value={sex}
              onChangeText={setSex}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <TextInput
              placeholder="Timezone (e.g. UTC, Africa/Cairo)"
              placeholderTextColor={theme.colors.textMuted}
              value={timezone}
              onChangeText={setTimezone}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <View style={[styles.modalActionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Button
                label={t('common.cancel')}
                variant="ghost"
                size="md"
                onPress={() => setShowEditProfileModal(false)}
              />
              <Button
                label={saveProfileMutation.isPending ? t('common.loading') : t('common.save')}
                variant="primary"
                size="md"
                loading={saveProfileMutation.isPending}
                onPress={handleSaveProfile}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* MODAL: BROWSE COACHES */}
      <Modal visible={showCoachDirectoryModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card elevated highlighted style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={[styles.modalHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text variant="h3" weight="bold">
                {t('coach.browseCoaches')}
              </Text>
              <TouchableOpacity onPress={() => setShowCoachDirectoryModal(false)}>
                <Text variant="caption" color={theme.colors.champagne} weight="bold">
                  {t('common.close')}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled={true} contentContainerStyle={{ gap: 10, paddingVertical: 10 }}>
              {coaches.map((c) => (
                <Card key={c.id} style={{ backgroundColor: theme.colors.surfaceElevated }}>
                  <Text variant="body" weight="bold">
                    {c.fullName}
                  </Text>
                  {c.specialty ? (
                    <Text variant="caption" color={theme.colors.champagne}>
                      Specialty: {c.specialty}
                    </Text>
                  ) : null}
                  {c.bio ? (
                    <Text variant="caption" color={theme.colors.textPrimary} numberOfLines={3} style={{ marginTop: 4 }}>
                      {c.bio}
                    </Text>
                  ) : null}

                  <Button
                    label={t('coach.sendRequest')}
                    size="sm"
                    variant="primary"
                    onPress={() => setSelectedCoachForRequest(c)}
                    style={{ marginTop: 8 }}
                  />
                </Card>
              ))}
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* MODAL: SEND COACH REQUEST DIALOG */}
      <Modal visible={selectedCoachForRequest !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card elevated highlighted style={styles.modalCard}>
            <Text variant="h3" weight="bold">
              Request {selectedCoachForRequest?.fullName}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted} style={{ marginBottom: 12 }}>
              {t('coach.requestNotes')}
            </Text>

            <TextInput
              placeholder={t('coach.requestNotesPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              value={requestNotes}
              onChangeText={setRequestNotes}
              multiline
              style={[
                styles.modalInput,
                {
                  minHeight: 80,
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <View style={[styles.modalActionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Button
                label={t('common.cancel')}
                variant="ghost"
                size="md"
                onPress={() => setSelectedCoachForRequest(null)}
              />
              <Button
                label={submitRequestMutation.isPending ? t('common.loading') : t('common.submit')}
                variant="primary"
                size="md"
                loading={submitRequestMutation.isPending}
                onPress={() => {
                  if (selectedCoachForRequest) {
                    submitRequestMutation.mutate({
                      coachId: selectedCoachForRequest.id,
                      notes: requestNotes.trim() || undefined,
                    });
                  }
                }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* MODAL: SUBMIT COMPLAINT */}
      <Modal visible={showComplaintModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card elevated highlighted style={styles.modalCard}>
            <Text variant="h3" weight="bold">
              {t('coach.complaintsTitle')}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted} style={{ marginBottom: 12 }}>
              Submit an administrative grievance regarding coach {activeCoachRel?.coachName}.
            </Text>

            <TextInput
              placeholder={t('coach.complaintSubjectPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              value={complaintSubject}
              onChangeText={setComplaintSubject}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <TextInput
              placeholder={t('coach.complaintDescriptionPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              value={complaintDescription}
              onChangeText={setComplaintDescription}
              multiline
              style={[
                styles.modalInput,
                {
                  minHeight: 100,
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <View style={[styles.modalActionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Button
                label={t('common.cancel')}
                variant="ghost"
                size="md"
                onPress={() => setShowComplaintModal(false)}
              />
              <Button
                label={submitComplaintMutation.isPending ? t('common.loading') : t('common.submit')}
                variant="primary"
                size="md"
                loading={submitComplaintMutation.isPending}
                disabled={!complaintSubject.trim() || !complaintDescription.trim()}
                onPress={() => {
                  if (activeCoachRel) {
                    submitComplaintMutation.mutate({
                      coachId: activeCoachRel.coachId,
                      subject: complaintSubject.trim(),
                      description: complaintDescription.trim(),
                    });
                  }
                }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Relationship History Modal */}
      <Modal visible={showRelationshipHistoryModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { maxHeight: '80%' }]} elevated>
            <View style={[styles.modalHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text variant="h3" weight="bold">
                Coaching Relationship History
              </Text>
              <Button
                label="✕"
                variant="ghost"
                size="sm"
                onPress={() => setShowRelationshipHistoryModal(false)}
              />
            </View>

            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              {relationshipHistory.length === 0 ? (
                <View style={{ paddingVertical: 20 }}>
                  <Text variant="bodySm" color={theme.colors.textMuted} align="center">
                    No prior coaching relationship history found.
                  </Text>
                </View>
              ) : (
                relationshipHistory.map((rel) => {
                  const isActive = rel.status === 0 || (rel.status as unknown as string) === 'Active';
                  return (
                    <View
                      key={rel.id}
                      style={[
                        styles.complaintItemCard,
                        {
                          backgroundColor: theme.colors.surfaceElevated,
                          padding: 12,
                          borderRadius: 8,
                          marginBottom: 10,
                        },
                      ]}
                    >
                      <View style={[styles.complaintRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={{ flex: 1 }}>
                          <Text variant="bodySm" weight="bold">
                            {rel.coachName}
                          </Text>
                          <Text variant="caption" color={theme.colors.textMuted}>
                            {rel.coachEmail}
                          </Text>
                          <Text variant="caption" color={theme.colors.champagne} style={{ marginTop: 4 }}>
                            Started: {new Date(rel.startedAtUtc).toLocaleDateString()}
                            {rel.endedAtUtc && ` • Ended: ${new Date(rel.endedAtUtc).toLocaleDateString()}`}
                          </Text>
                          {rel.terminationReason && (
                            <Text variant="caption" color={theme.colors.textMuted} style={{ marginTop: 2 }}>
                              Reason: {rel.terminationReason}
                            </Text>
                          )}
                        </View>
                        <Badge
                          label={isActive ? 'Active' : 'Ended'}
                          variant={isActive ? 'success' : 'default'}
                          size="sm"
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={{ marginTop: 12 }}>
              <Button
                label={t('common.close')}
                variant="outline"
                size="md"
                onPress={() => setShowRelationshipHistoryModal(false)}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  profileCard: {
    marginBottom: 16,
  },
  profileHeaderRow: {
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attributesContainer: {
    borderTopWidth: 1,
    borderTopColor: '#343B46',
    paddingTop: 12,
    gap: 8,
  },
  attributeRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    marginTop: 14,
    marginBottom: 10,
  },
  coachCard: {
    marginBottom: 12,
  },
  coachHeaderRow: {
    alignItems: 'center',
  },
  pendingBanner: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyCard: {
    paddingVertical: 24,
  },
  complaintItemCard: {
    marginBottom: 10,
  },
  complaintRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resolutionBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
  },
  settingsCard: {
    marginBottom: 10,
  },
  settingRow: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 11, 16, 0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    padding: 18,
  },
  modalHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  modalActionsRow: {
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
});
