import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native-web';
import {
  createNote,
  deleteNote,
  getMembers,
  getNotes,
  updateNote,
} from '../services/api';
import { FamilyMember, NoteItem } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface NotesScreenProps {
  apiBaseUrl: string;
  token: string;
  userId: string;
}

export const NotesScreen: React.FC<NotesScreenProps> = ({
  apiBaseUrl,
  token,
  userId,
}) => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [filterMemberId, setFilterMemberId] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [memberId, setMemberId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, nList] = await Promise.all([
        getMembers(apiBaseUrl, token),
        getNotes(apiBaseUrl, token),
      ]);
      setMembers(mRes.members);
      setNotes(nList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const memberName = (id?: string | null) =>
    id ? members.find((m) => m.id === id)?.fullName || '' : '';

  const resetForm = () => {
    setEditingId(null);
    setMemberId('');
    setTitle('');
    setContent('');
  };

  const startEdit = (note: NoteItem) => {
    setEditingId(note.id);
    setMemberId(note.familyMemberId || '');
    setTitle(note.title || '');
    setContent(note.content);
    setConfirmDeleteId(null);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    if (!content.trim()) {
      setError('Note content is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        familyMemberId: memberId || undefined,
        title: title.trim() || undefined,
        content: content.trim(),
      };
      if (editingId) {
        await updateNote(apiBaseUrl, editingId, payload, token);
        setSuccess('Note updated in PostgreSQL.');
      } else {
        await createNote(apiBaseUrl, { userId, ...payload }, token);
        setSuccess('Note saved to PostgreSQL.');
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteNote(apiBaseUrl, id, token);
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
      setSuccess('Note deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete note');
    }
  };

  const visibleNotes =
    filterMemberId === 'all'
      ? notes
      : notes.filter((n) => n.familyMemberId === filterMemberId);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Notes</Text>
          <Text style={styles.subtitle}>
            Fit reminders and shopping notes for each family member, saved in PostgreSQL.
          </Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={loadAll}>
          <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Note' : '+ Add Note'}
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

        <Text style={styles.label}>Family Member (optional)</Text>
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setMemberId('')}
            style={[styles.chip, memberId === '' && styles.chipActive]}
          >
            <Text style={[styles.chipText, memberId === '' && styles.chipTextActive]}>
              General
            </Text>
          </Pressable>
          {members.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setMemberId(m.id)}
              style={[styles.chip, memberId === m.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, memberId === m.id && styles.chipTextActive]}>
                {m.fullName}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Title (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Nike running fit tip"
          placeholderTextColor={colors.placeholder}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Content *</Text>
        <TextInput
          style={[styles.input, { minHeight: 72 }]}
          multiline
          placeholder="Write your note..."
          placeholderTextColor={colors.placeholder}
          value={content}
          onChangeText={setContent}
        />

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.button, saving && styles.disabledBtn]}
            disabled={saving}
            onPress={handleSave}
          >
            <Text style={styles.buttonText}>
              {saving ? 'Saving...' : editingId ? 'Update Note' : 'Save Note'}
            </Text>
          </Pressable>
          {editingId && (
            <Pressable style={styles.secondaryButton} onPress={resetForm}>
              <Text style={styles.secondaryButtonText}>Cancel Edit</Text>
            </Pressable>
          )}
        </View>
      </View>

      {members.length > 0 && (
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setFilterMemberId('all')}
            style={[styles.chip, filterMemberId === 'all' && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                filterMemberId === 'all' && styles.chipTextActive,
              ]}
            >
              All Notes
            </Text>
          </Pressable>
          {members.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setFilterMemberId(m.id)}
              style={[styles.chip, filterMemberId === m.id && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  filterMemberId === m.id && styles.chipTextActive,
                ]}
              >
                {m.fullName}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {!loading && visibleNotes.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No notes saved yet</Text>
        </View>
      )}

      {visibleNotes.map((n) => {
        const confirming = confirmDeleteId === n.id;
        const mName = memberName(n.familyMemberId);
        return (
          <View key={n.id} style={styles.itemCard}>
            <View style={{ flex: 1, minWidth: 200, gap: 3 }}>
              <Text style={styles.itemTitle}>{n.title || 'Family Note'}</Text>
              {mName ? (
                <Text style={styles.memberTag}>{mName}</Text>
              ) : (
                <Text style={styles.memberTag}>General</Text>
              )}
              <Text style={styles.itemMeta}>{n.content}</Text>
            </View>
            {!confirming ? (
              <View style={styles.actionRow}>
                <Pressable style={styles.secondaryButton} onPress={() => startEdit(n)}>
                  <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => setConfirmDeleteId(n.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <Pressable
                  style={styles.confirmYesBtn}
                  onPress={() => handleDelete(n.id)}
                >
                  <Text style={styles.confirmYesText}>Confirm Delete</Text>
                </Pressable>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => setConfirmDeleteId(null)}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  title: { fontSize: 26, fontWeight: '600', color: colors.navy },
  subtitle: { fontSize: 14, color: colors.textSecondary },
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
  label: { fontSize: 13, fontWeight: '500', color: colors.navy, marginTop: 4 },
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
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
  },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 12, fontWeight: '500', color: colors.navy },
  chipTextActive: { color: colors.mint, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', alignItems: 'center' },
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
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
  },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 13 },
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
  itemCard: {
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
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  memberTag: { fontSize: 12, fontWeight: '600', color: colors.teal },
  itemMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  deleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.softCoralBg,
  },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  confirmYesBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.coral,
  },
  confirmYesText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
});
