import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native-web';
import { createMember, deleteMember, getMembers } from '../services/api';
import { FamilyMember } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface MembersScreenProps {
  apiBaseUrl: string;
  token: string;
  userId: string;
}

export const MembersScreen: React.FC<MembersScreenProps> = ({
  apiBaseUrl,
  token,
  userId,
}) => {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [source, setSource] = useState<string>('unknown');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('member');
  const [email, setEmail] = useState('');

  const loadMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMembers(apiBaseUrl, token);
      setMembers(data.members);
      setSource(data.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, [apiBaseUrl, token]);

  const handleAdd = async () => {
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      await createMember(
        apiBaseUrl,
        {
          userId,
          fullName: fullName.trim(),
          relationship: relationship.trim().toLowerCase() || 'member',
          email: email.trim() || undefined,
        },
        token
      );
      setFullName('');
      setRelationship('member');
      setEmail('');
      setSuccess('Member saved to PostgreSQL.');
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteMember(apiBaseUrl, id, token);
      setSuccess('Member removed.');
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete member');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Family Members</Text>
          <Text style={styles.subtitle}>View, add, and manage people in your FamilyGrid circle.</Text>
        </View>
        <View style={styles.sourcePill}>
          <Text style={styles.sourcePillText}>Source: {source.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>+ Add Member</Text>
        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.bannerText}>{error}</Text>
          </View>
        )}
        {success && (
          <View style={styles.successBanner}>
            <Text style={styles.bannerText}>{success}</Text>
          </View>
        )}

        <View style={styles.formGrid}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Jordan Rivera"
              placeholderTextColor={colors.placeholder}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Relationship</Text>
            <TextInput
              style={styles.input}
              placeholder="self, spouse, child, parent..."
              placeholderTextColor={colors.placeholder}
              value={relationship}
              onChangeText={setRelationship}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="jordan@familygrid.local"
              placeholderTextColor={colors.placeholder}
              value={email}
              onChangeText={setEmail}
            />
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable style={styles.button} onPress={handleAdd}>
            <Text style={styles.buttonText}>Save Member</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={loadMembers}>
            <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
          </Pressable>
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}

      {!loading && members.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No family members yet</Text>
          <Text style={styles.emptyText}>Add a member above to store them in PostgreSQL.</Text>
        </View>
      )}

      <View style={styles.listGrid}>
        {members.map((member) => (
          <View key={member.id} style={styles.memberCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {member.fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>{member.fullName}</Text>
              <Text style={styles.memberMeta}>
                {member.relationship}
                {member.email ? ` • ${member.email}` : ''}
              </Text>
            </View>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{member.relationship}</Text>
            </View>
            <Pressable
              style={styles.deleteButton}
              onPress={() => handleDelete(member.id)}
            >
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  title: { fontSize: 26, fontWeight: '600', color: colors.navy },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  sourcePill: {
    backgroundColor: colors.mint,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  sourcePillText: { fontSize: 12, fontWeight: '600', color: colors.navy },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.teal,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.navy },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flex: 1, minWidth: 200, gap: 4 },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: colors.navy },
  input: {
    borderWidth: 1.5,
    borderColor: colors.teal,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.navy,
    backgroundColor: colors.cream,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  button: {
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  secondaryButton: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 14 },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  successBanner: {
    backgroundColor: colors.softMintBg,
    borderWidth: 1.5,
    borderColor: colors.teal,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  bannerText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyTitle: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  emptyText: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  listGrid: { gap: spacing.sm },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.navy,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.mint, fontSize: 17, fontWeight: '600' },
  memberInfo: { flex: 1, minWidth: 180 },
  memberName: { fontSize: 16, fontWeight: '500', color: colors.navy },
  memberMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  roleBadge: {
    backgroundColor: colors.coral,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  roleBadgeText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
  deleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.softCoralBg,
  },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
});
