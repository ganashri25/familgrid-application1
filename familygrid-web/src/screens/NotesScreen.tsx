import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native-web';
import { createNote, deleteNote, getNotes } from '../services/api';
import { NoteItem } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface NotesScreenProps {
  apiBaseUrl: string;
  token: string;
  userId: string;
}

export const NotesScreen: React.FC<NotesScreenProps> = ({ apiBaseUrl, token, userId }) => {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setNotes(await getNotes(apiBaseUrl, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [apiBaseUrl, token]);

  const handleAdd = async () => {
    if (!content.trim()) {
      setError('Note content is required.');
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      await createNote(
        apiBaseUrl,
        { userId, title: title.trim() || undefined, content: content.trim() },
        token
      );
      setTitle('');
      setContent('');
      setSuccess('Note saved to PostgreSQL.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note');
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteNote(apiBaseUrl, id, token);
      setSuccess('Note deleted.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete note');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notes</Text>
      <Text style={styles.subtitle}>Fit reminders and shopping notes stored in PostgreSQL.</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>+ Add Note</Text>
        {error && <View style={styles.errorBanner}><Text style={styles.bannerText}>{error}</Text></View>}
        {success && <View style={styles.successBanner}><Text style={styles.bannerText}>{success}</Text></View>}

        <Text style={styles.label}>Title (optional)</Text>
        <TextInput style={styles.input} placeholder="e.g. Nike running fit tip" placeholderTextColor={colors.placeholder} value={title} onChangeText={setTitle} />
        <Text style={styles.label}>Content</Text>
        <TextInput style={styles.input} placeholder="Write your note..." placeholderTextColor={colors.placeholder} value={content} onChangeText={setContent} />

        <View style={styles.actionRow}>
          <Pressable style={styles.button} onPress={handleAdd}><Text style={styles.buttonText}>Save Note</Text></Pressable>
          <Pressable style={styles.secondaryButton} onPress={load}><Text style={styles.secondaryButtonText}>↻ Refresh</Text></Pressable>
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {!loading && notes.length === 0 && (
        <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No notes saved yet</Text></View>
      )}

      {notes.map((n) => (
        <View key={n.id} style={styles.itemCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{n.title || 'Family Note'}</Text>
            <Text style={styles.itemMeta}>{n.content}</Text>
          </View>
          <Pressable style={styles.deleteButton} onPress={() => handleDelete(n.id)}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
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
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 6, flexWrap: 'wrap' },
  button: { backgroundColor: colors.teal, paddingHorizontal: spacing.xl, paddingVertical: 10, borderRadius: radii.sm },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  secondaryButton: { backgroundColor: colors.cream, borderWidth: 1.5, borderColor: colors.navy, paddingHorizontal: spacing.lg, paddingVertical: 10, borderRadius: radii.sm },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 14 },
  errorBanner: { backgroundColor: colors.softCoralBg, borderWidth: 1.5, borderColor: colors.coral, borderRadius: radii.sm, padding: spacing.md },
  successBanner: { backgroundColor: colors.softMintBg, borderWidth: 1.5, borderColor: colors.teal, borderRadius: radii.sm, padding: spacing.md },
  bannerText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  emptyCard: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.xl, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
  emptyTitle: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  itemCard: {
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
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  itemMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  deleteButton: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.coral, backgroundColor: colors.softCoralBg },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
});
