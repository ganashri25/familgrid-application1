import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native-web';
import { createMember, getMembers } from '../services/api';
import { FamilyMember } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface MembersScreenProps {
  apiBaseUrl: string;
}

export const MembersScreen: React.FC<MembersScreenProps> = ({ apiBaseUrl }) => {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [source, setSource] = useState<string>('unknown');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Member');
  const [email, setEmail] = useState('');

  const loadMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMembers(apiBaseUrl);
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
  }, [apiBaseUrl]);

  const handleAdd = async () => {
    if (!fullName.trim()) return;
    setError(null);
    try {
      await createMember(apiBaseUrl, {
        fullName: fullName.trim(),
        role: role.trim() || 'Member',
        email: email.trim() || undefined,
      });
      setFullName('');
      setRole('Member');
      setEmail('');
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Family Members</Text>
          <Text style={styles.subtitle}>View and add people in your FamilyGrid circle.</Text>
        </View>
        <View style={styles.sourcePill}>
          <Text style={styles.sourcePillText}>Source: {source.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>+ Add Member</Text>
        <Text style={styles.helper}>Saving new members requires PostgreSQL to be connected.</Text>

        <Text style={styles.fieldLabel}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Jordan Rivera"
          placeholderTextColor={colors.placeholder}
          value={fullName}
          onChangeText={setFullName}
        />

        <Text style={styles.fieldLabel}>Role</Text>
        <TextInput
          style={styles.input}
          placeholder="Parent, Child, Guardian..."
          placeholderTextColor={colors.placeholder}
          value={role}
          onChangeText={setRole}
        />

        <Text style={styles.fieldLabel}>Email (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="jordan@familygrid.local"
          placeholderTextColor={colors.placeholder}
          value={email}
          onChangeText={setEmail}
        />

        <Pressable style={styles.button} onPress={handleAdd}>
          <Text style={styles.buttonText}>Save Member</Text>
        </Pressable>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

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
              {member.role}
              {member.email ? ` • ${member.email}` : ''}
            </Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{member.role}</Text>
          </View>
        </View>
      ))}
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
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.teal,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.navy },
  helper: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.xs },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: colors.navy, marginTop: 4 },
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
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.xl,
    paddingVertical: 11,
    borderRadius: radii.sm,
    marginTop: spacing.sm,
  },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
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
  memberInfo: { flex: 1 },
  memberName: { fontSize: 16, fontWeight: '500', color: colors.navy },
  memberMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  roleBadge: {
    backgroundColor: colors.coral,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  roleBadgeText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
});
