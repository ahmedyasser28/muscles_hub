import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Edit2,
  Check,
  X,
  Globe,
  LogOut,
  Mail,
  User,
  FileText,
  Briefcase,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { coachApi } from '../../api/coachApi';
import { CoachProfileResponseDto } from '../../types/profile';

export const CoachProfileView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user, logout } = useAuth();
  const { currentLanguage, toggleLanguage, isRTL } = useLanguage();
  const coachId = user?.userId ? Number(user.userId) : 0;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<CoachProfileResponseDto | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit fields
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [bio, setBio] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [specialties, setSpecialties] = useState('');

  const loadProfile = async () => {
    if (!coachId) return;
    setLoading(true);
    try {
      const data = await coachApi.getCoachProfile(coachId);
      setProfile(data);
      setProfessionalTitle(data.professionalTitle || '');
      setBio(data.bio || '');
      setQualifications(data.qualifications || '');
      setSpecialties(data.specialties || '');
    } catch {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [coachId]);

  const handleSave = async () => {
    if (!coachId) return;
    setSaving(true);
    try {
      const updated = await coachApi.updateCoachProfile(coachId, {
        professionalTitle: professionalTitle.trim() || undefined,
        bio: bio.trim() || undefined,
        qualifications: qualifications.trim() || undefined,
        specialties: specialties.trim() || undefined,
      });
      setProfile(updated);
      setIsEditing(false);
      Alert.alert('Success', 'Coach profile updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setProfessionalTitle(profile.professionalTitle || '');
      setBio(profile.bio || '');
      setQualifications(profile.qualifications || '');
      setSpecialties(profile.specialties || '');
    }
    setIsEditing(false);
  };


  return (
    <View style={styles.container}>
      {/* Profile Overview Card */}
      <Card elevated highlighted style={styles.card}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={styles.avatar}>
            <Award color={theme.colors.champagne} size={32} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 14 }}>
            <Badge label="Certified Coach" variant="champagne" size="sm" />
            <Text variant="h2" weight="bold" style={{ marginTop: 4 }}>
              {user?.fullName || 'Coach User'}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {user?.email}
            </Text>
          </View>
        </View>
      </Card>

      {/* Professional Details Card */}
      <Card style={styles.card}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: isRTL ? 'row-reverse' : 'row', marginBottom: 12 },
          ]}
        >
          <Text variant="h3" weight="bold">
            Professional Credentials
          </Text>
          {!isEditing ? (
            <Button
              label="Edit"
              size="sm"
              variant="outline"
              icon={<Edit2 size={14} color={theme.colors.champagne} />}
              onPress={() => setIsEditing(true)}
            />
          ) : (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Button
                label="Cancel"
                size="sm"
                variant="ghost"
                onPress={handleCancel}
              />
              <Button
                label="Save"
                size="sm"
                variant="primary"
                loading={saving}
                onPress={handleSave}
              />
            </View>
          )}
        </View>

        {loading ? (
          <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 20 }} />
        ) : isEditing ? (
          <View style={styles.editForm}>
            <Input
              label="Professional Title"
              value={professionalTitle}
              onChangeText={setProfessionalTitle}
              placeholder="e.g. Senior Strength & Conditioning Specialist"
            />
            <Input
              label="Specialties"
              value={specialties}
              onChangeText={setSpecialties}
              placeholder="e.g. Hypertrophy, Powerlifting, Contest Prep"
            />
            <Input
              label="Qualifications & Certifications"
              value={qualifications}
              onChangeText={setQualifications}
              placeholder="e.g. CSCS, NASM-CPT, Precision Nutrition L1"
              multiline
            />
            <Input
              label="Professional Bio"
              value={bio}
              onChangeText={setBio}
              placeholder="Detail your coaching philosophy and track record"
              multiline
            />
          </View>
        ) : (
          <View style={styles.infoList}>
            <View style={styles.infoRow}>
              <Briefcase size={16} color={theme.colors.champagne} style={styles.infoIcon} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Professional Title
                </Text>
                <Text variant="body" weight="semibold">
                  {profile?.professionalTitle || 'Head Performance Coach'}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Award size={16} color={theme.colors.champagne} style={styles.infoIcon} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Specialties
                </Text>
                <Text variant="body" weight="semibold">
                  {profile?.specialties || 'Strength Training, Muscle Building'}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <FileText size={16} color={theme.colors.champagne} style={styles.infoIcon} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Qualifications
                </Text>
                <Text variant="body" weight="semibold">
                  {profile?.qualifications || 'Certified Strength & Conditioning Specialist'}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <User size={16} color={theme.colors.champagne} style={styles.infoIcon} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Bio & Coaching Philosophy
                </Text>
                <Text variant="bodySm" color={theme.colors.textPrimary}>
                  {profile?.bio || 'Dedicated to helping athletes achieve peak physical condition with evidence-based programming.'}
                </Text>
              </View>
            </View>
          </View>
        )}
      </Card>

      {/* App & System Preferences */}
      <Card style={styles.card}>
        <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
          Preferences
        </Text>

        <TouchableOpacity
          style={[
            styles.preferenceRow,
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

      {/* Logout Button */}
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
  editForm: {
    gap: 8,
  },
  infoList: {
    gap: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoIcon: {
    marginTop: 2,
  },
  preferenceRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
