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
  Users,
  Award,
  Trash2,
  ArrowUpCircle,
  Search,
  CheckCircle,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { adminApi } from '../../api/adminApi';
import { AdminUserDto } from '../../types/admin';

export const AdminUsersView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [activeTab, setActiveTab] = useState<'trainees' | 'coaches'>('trainees');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [trainees, setTrainees] = useState<AdminUserDto[]>([]);
  const [coaches, setCoaches] = useState<AdminUserDto[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const [tRes, cRes] = await Promise.allSettled([
        adminApi.getTrainees(),
        adminApi.getCoaches(),
      ]);
      if (tRes.status === 'fulfilled') setTrainees(tRes.value);
      if (cRes.status === 'fulfilled') setCoaches(cRes.value);
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Promote Trainee to Coach
  const handlePromote = (trainee: AdminUserDto) => {
    Alert.alert(
      'Confirm Coach Promotion',
      `Are you sure you want to promote ${trainee.fullName} (${trainee.email}) to Coach? They will be granted coaching privileges and will need to complete a Coach Profile.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Promote to Coach',
          style: 'default',
          onPress: async () => {
            setActionLoading(true);
            try {
              await adminApi.promoteTraineeToCoach(trainee.id);
              Alert.alert('Promoted', `${trainee.fullName} is now a Coach.`);
              loadUsers();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to promote user.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Delete User Account
  const handleDelete = (user: AdminUserDto, roleName: string) => {
    Alert.alert(
      'Confirm Deletion',
      `Are you sure you want to delete ${roleName} account: ${user.fullName} (${user.email})? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await adminApi.deleteAccount(user.id);
              Alert.alert('Deleted', `${roleName} account deleted.`);
              loadUsers();
            } catch (err: any) {
              Alert.alert('Cannot Delete Account', err?.response?.data?.message || 'Deletion failed. Check related records.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const currentList = activeTab === 'trainees' ? trainees : coaches;
  const filteredList = currentList.filter(
    (u) =>
      u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <View style={styles.titleRow}>
          <Text variant="h2" weight="bold">
            User Management
          </Text>
          <Text variant="caption" color={theme.colors.textMuted}>
            Search, promote trainees, and administer platform accounts
          </Text>
        </View>

        {/* Tab switch */}
        <View
          style={[
            styles.tabSwitch,
            {
              backgroundColor: theme.colors.surfaceElevated,
              flexDirection: theme.isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'trainees' && { backgroundColor: theme.colors.champagne },
            ]}
            onPress={() => setActiveTab('trainees')}
          >
            <Text
              variant="bodySm"
              weight="bold"
              color={activeTab === 'trainees' ? '#090B10' : theme.colors.textMuted}
            >
              Trainees ({trainees.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'coaches' && { backgroundColor: theme.colors.champagne },
            ]}
            onPress={() => setActiveTab('coaches')}
          >
            <Text
              variant="bodySm"
              weight="bold"
              color={activeTab === 'coaches' ? '#090B10' : theme.colors.textMuted}
            >
              Coaches ({coaches.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <Input
          placeholder={`Search ${activeTab} by name or email...`}
          value={searchQuery}
          onChangeText={setSearchQuery}
          containerStyle={{ marginTop: 10 }}
        />
      </Card>

      {/* User list */}
      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
      ) : filteredList.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Users size={36} color={theme.colors.textMuted} />
          <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
            No {activeTab} Found
          </Text>
          <Text variant="caption" color={theme.colors.textMuted}>
            {searchQuery ? 'Try clearing your search query.' : `No registered ${activeTab} in the database.`}
          </Text>
        </Card>
      ) : (
        filteredList.map((item) => (
          <Card key={item.id} style={styles.userCard}>
            <View
              style={[
                styles.userRow,
                { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <View style={styles.avatar}>
                <Text variant="body" weight="bold" color={theme.colors.champagne}>
                  {item.fullName.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text variant="body" weight="bold">
                    {item.fullName}
                  </Text>
                  <Badge
                    label={activeTab === 'trainees' ? 'Trainee' : 'Coach'}
                    variant={activeTab === 'trainees' ? 'default' : 'champagne'}
                    size="sm"
                  />
                </View>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {item.email}
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  User ID: #{item.id}
                </Text>
              </View>

              {/* Action buttons */}
              <View style={styles.actionCol}>
                {activeTab === 'trainees' && (
                  <Button
                    label="Make Coach"
                    size="sm"
                    variant="primary"
                    icon={<ArrowUpCircle size={14} color="#090B10" />}
                    loading={actionLoading}
                    onPress={() => handlePromote(item)}
                    style={{ marginBottom: 4 }}
                  />
                )}
                <Button
                  label="Delete"
                  size="sm"
                  variant="outline"
                  icon={<Trash2 size={14} color={theme.colors.semantic.error} />}
                  loading={actionLoading}
                  onPress={() => handleDelete(item, activeTab === 'trainees' ? 'Trainee' : 'Coach')}
                />
              </View>
            </View>
          </Card>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerCard: {
    marginBottom: 4,
    gap: 8,
  },
  titleRow: {
    marginBottom: 4,
  },
  tabSwitch: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 3,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userCard: {
    padding: 12,
  },
  userRow: {
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E232E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCol: {
    alignItems: 'flex-end',
  },
});
