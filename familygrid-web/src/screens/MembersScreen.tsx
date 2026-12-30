import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native-web';
import {
  createMember,
  deleteMember,
  getMembers,
  updateMember,
} from '../services/api';
import { FamilyMember } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface MembersScreenProps {
  apiBaseUrl: string;
  token: string;
  userId: string;
}

const RELATIONSHIP_OPTIONS = [
  'self',
  'spouse',
  'partner',
  'child',
  'parent',
  'sibling',
  'grandparent',
  'other',
  'member',
];

export const MembersScreen: React.FC<MembersScreenProps> = ({
  apiBaseUrl,
  token,
  userId,
}) => {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [source, setSource] = useState<string>('unknown');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('member');
  const [gender, setGender] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setRelationship('member');
    setGender('');
    setBirthDate('');
    setEmail('');
  };

  const loadMembers = useCallback(async () => {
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
  }, [apiBaseUrl, token]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const startEdit = (member: FamilyMember) => {
    setEditingId(member.id);
    setFullName(member.fullName);
    setRelationship(member.relationship || 'member');
    setGender(member.gender || '');
    setBirthDate(member.birthDate || '');
    setEmail(member.email || '');
    setError(null);
    setSuccess(null);
    setConfirmDeleteId(null);
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    const cleanRel = relationship.trim().toLowerCase() || 'member';
    if (!RELATIONSHIP_OPTIONS.includes(cleanRel)) {
      setError(`Relationship must be one of: ${RELATIONSHIP_OPTIONS.join(', ')}.`);
      return;
    }
    if (birthDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate.trim())) {
      setError('Birth date must be formatted as YYYY-MM-DD.');
      return;
    }
    if (
      email.trim() &&
      !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim())
    ) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        fullName: fullName.trim(),
        relationship: cleanRel,
        gender: gender.trim() || undefined,
        birthDate: birthDate.trim() || undefined,
        email: email.trim() || undefined,
      };

      if (editingId) {
        const updated = await updateMember(apiBaseUrl, editingId, payload, token);
        setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setSuccess(`Updated ${updated.fullName}.`);
      } else {
        const created = await createMember(
          apiBaseUrl,
          { userId, ...payload },
          token
        );
        setMembers((prev) => [...prev, created]);
        setSuccess(`Added ${created.fullName} to PostgreSQL.`);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (member: FamilyMember) => {
    setDeletingId(member.id);
    setError(null);
    setSuccess(null);
    try {
      await deleteMember(apiBaseUrl, member.id, token);
      // Immediately remove the deleted member from UI state
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      if (editingId === member.id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setSuccess(`Deleted ${member.fullName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete member');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Family Members</Text>
          <Text style={styles.subtitle}>
            Add, view, edit, and delete people in your FamilyGrid circle.
          </Text>
        </View>
        <View style={styles.sourcePill}>
          <Text style={styles.sourcePillText}>Source: {source.toUpperCase()}</Text>
        </View>
      </View>

      {/* Add / Edit Form */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Member' : '+ Add Member'}
        </Text>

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
            <Text style={styles.fieldLabel}>Full Name *</Text>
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
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Gender (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. female, male, non-binary"
              placeholderTextColor={colors.placeholder}
              value={gender}
              onChangeText={setGender}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Birth Date (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.placeholder}
              value={birthDate}
              onChangeText={setBirthDate}
            />
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.button, saving && styles.disabledBtn]}
            disabled={saving}
            onPress={handleSave}
          >
            <Text style={styles.buttonText}>
              {saving ? 'Saving...' : editingId ? 'Update Member' : 'Save Member'}
            </Text>
          </Pressable>
          {editingId && (
            <Pressable style={styles.secondaryButton} onPress={resetForm}>
              <Text style={styles.secondaryButtonText}>Cancel Edit</Text>
            </Pressable>
          )}
          <Pressable style={styles.secondaryButton} onPress={loadMembers}>
            <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
          </Pressable>
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}

      {!loading && members.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No family members yet</Text>
          <Text style={styles.emptyText}>
            Add a member above to store them in PostgreSQL.
          </Text>
        </View>
      )}

      <View style={styles.listGrid}>
        {members.map((member) => {
          const isConfirming = confirmDeleteId === member.id;
          const isDeleting = deletingId === member.id;
          return (
            <View key={member.id} style={styles.memberCard}>
              <View style={styles.memberTopRow}>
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
                    {member.gender ? ` • ${member.gender}` : ''}
                    {member.birthDate ? ` • Born ${member.birthDate}` : ''}
                  </Text>
                </View>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>{member.relationship}</Text>
                </View>
              </View>

              <View style={styles.memberActions}>
                <Pressable
                  style={styles.editButton}
                  onPress={() => startEdit(member)}
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>

                {!isConfirming ? (
                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => setConfirmDeleteId(member.id)}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                ) : (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmPrompt}>
                      Delete {member.fullName}?
                    </Text>
                    <Pressable
                      style={[styles.confirmYesBtn, isDeleting && styles.disabledBtn]}
                      disabled={isDeleting}
                      onPress={() => handleConfirmDelete(member)}
                    >
                      <Text style={styles.confirmYesText}>
                        {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.confirmCancelBtn}
                      disabled={isDeleting}
                      onPress={() => setConfirmDeleteId(null)}
                    >
                      <Text style={styles.confirmCancelText}>Cancel</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </View>
          );
        })}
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
  disabledBtn: { opacity: 0.65 },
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
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.navy,
    gap: spacing.sm,
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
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
  memberActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.cream,
  },
  editButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.teal,
    backgroundColor: colors.softMintBg,
  },
  editText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  deleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.softCoralBg,
  },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  confirmPrompt: { color: colors.navy, fontSize: 12, fontWeight: '600' },
  confirmYesBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.coral,
  },
  confirmYesText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
  confirmCancelBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  confirmCancelText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
});
