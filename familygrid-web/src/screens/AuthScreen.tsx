import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native-web';
import {
  AuthResponse,
  forgotPassword,
  login,
  resetPassword,
  signup,
} from '../services/authApi';
import { colors, radii, spacing } from '../theme/palette';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

const EyeIcon: React.FC<{ open: boolean }> = ({ open }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke={colors.teal}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {open ? (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    )}
  </svg>
);

interface AuthScreenProps {
  apiBaseUrl: string;
  initialMode?: AuthMode;
  onBackToWelcome?: () => void;
  onAuthenticated: (auth: AuthResponse) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  apiBaseUrl,
  initialMode = 'login',
  onBackToWelcome,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);

    if (mode === 'login') {
      const emailOk = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim());
      if (!emailOk) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Full name must be at least 2 characters.');
        return;
      }
      const emailOk = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim());
      if (!emailOk) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        setError('Password must be at least 8 characters and include both letters and numbers.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
    }

    if (mode === 'forgot') {
      const emailOk = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim());
      if (!emailOk) {
        setError('Please enter a valid email address.');
        return;
      }
    }

    if (mode === 'reset') {
      if (resetToken.trim().length < 16) {
        setError('Please enter a valid reset token.');
        return;
      }
      if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
        setError('New password must be at least 8 characters and include both letters and numbers.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setError('New Password and Confirm New Password do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const result = await login(apiBaseUrl, { email: email.trim(), password });
        setSuccess(result.message);
        onAuthenticated(result);
      } else if (mode === 'signup') {
        const result = await signup(apiBaseUrl, {
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        });
        setSuccess(result.message);
        onAuthenticated(result);
      } else if (mode === 'forgot') {
        const result = await forgotPassword(apiBaseUrl, email.trim());
        setSuccess(
          result.devResetToken
            ? `${result.message} Dev reset token: ${result.devResetToken}`
            : result.message
        );
        if (result.devResetToken) {
          setResetToken(result.devResetToken);
        }
      } else {
        const result = await resetPassword(apiBaseUrl, {
          token: resetToken.trim(),
          newPassword,
        });
        setSuccess(result.message);
        setPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setResetToken('');
        setMode('login');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the authentication server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoLetter}>F</Text>
          </View>
          <View>
            <Text style={styles.brand}>FamilyGrid</Text>
            <Text style={styles.subtitle}>Secure JWT Account Access</Text>
          </View>
        </View>

        <View style={styles.modeTabs}>
          {(
            [
              { key: 'login', label: 'Login' },
              { key: 'signup', label: 'Sign Up' },
              { key: 'forgot', label: 'Forgot' },
              { key: 'reset', label: 'Reset' },
            ] as { key: AuthMode; label: string }[]
          ).map((item) => {
            const active = mode === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => switchMode(item.key)}
                style={[styles.modeTab, active && styles.modeTabActive]}
              >
                <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {success && (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{success}</Text>
          </View>
        )}

        {mode === 'signup' && (
          <>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Alex Rivera"
              placeholderTextColor={colors.placeholder}
              value={fullName}
              onChangeText={setFullName}
            />
          </>
        )}

        {mode !== 'reset' && (
          <>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="alex@familygrid.local"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </>
        )}

        {(mode === 'login' || mode === 'signup') && (
          <>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="At least 8 characters (letters + numbers)"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeButton}
              >
                <EyeIcon open={showPassword} />
              </Pressable>
            </View>
            {mode === 'login' && (
              <Pressable
                onPress={() => switchMode('forgot')}
                style={styles.forgotLinkWrap}
              >
                <Text style={styles.forgotLinkText}>Forgot Password?</Text>
              </Pressable>
            )}
          </>
        )}

        {mode === 'signup' && (
          <>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Re-enter your password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                onPress={() => setShowConfirmPassword((prev) => !prev)}
                style={styles.eyeButton}
              >
                <EyeIcon open={showConfirmPassword} />
              </Pressable>
            </View>
          </>
        )}

        {mode === 'reset' && (
          <>
            <Text style={styles.label}>Reset Token</Text>
            <TextInput
              style={styles.input}
              placeholder="Paste your password reset token"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              value={resetToken}
              onChangeText={setResetToken}
            />
            <Text style={styles.label}>New Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="At least 8 characters (letters + numbers)"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showNewPassword ? 'Hide new password' : 'Show new password'}
                onPress={() => setShowNewPassword((prev) => !prev)}
                style={styles.eyeButton}
              >
                <EyeIcon open={showNewPassword} />
              </Pressable>
            </View>
            <Text style={styles.label}>Confirm New Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Re-enter your new password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showConfirmNewPassword}
                value={confirmNewPassword}
                onChangeText={setConfirmNewPassword}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showConfirmNewPassword ? 'Hide confirm new password' : 'Show confirm new password'}
                onPress={() => setShowConfirmNewPassword((prev) => !prev)}
                style={styles.eyeButton}
              >
                <EyeIcon open={showConfirmNewPassword} />
              </Pressable>
            </View>
          </>
        )}

        <Pressable
          style={[styles.submitButton, loading && styles.submitDisabled]}
          disabled={loading}
          onPress={handleSubmit}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.submitText}>
              {mode === 'login'
                ? 'Login'
                : mode === 'signup'
                  ? 'Create Account'
                  : mode === 'forgot'
                    ? 'Request Reset Link'
                    : 'Reset Password'}
            </Text>
          )}
        </Pressable>

        {mode === 'login' && (
          <View style={styles.bottomSwitchRow}>
            <Text style={styles.bottomSwitchHint}>Don’t have an account?</Text>
            <Pressable onPress={() => switchMode('signup')}>
              <Text style={styles.bottomSwitchLink}>Sign Up</Text>
            </Pressable>
          </View>
        )}

        {mode === 'forgot' && (
          <View style={styles.bottomSwitchRow}>
            <Pressable onPress={() => switchMode('reset')}>
              <Text style={styles.bottomSwitchLink}>Have a reset token? Reset Password</Text>
            </Pressable>
          </View>
        )}

        {(mode === 'forgot' || mode === 'reset') && (
          <View style={styles.bottomSwitchRow}>
            <Pressable onPress={() => switchMode('login')}>
              <Text style={styles.bottomSwitchLink}>← Back to Login</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.apiNote}>Connected backend: {apiBaseUrl}</Text>
        {onBackToWelcome && (
          <Pressable onPress={onBackToWelcome} style={{ marginTop: 8, alignSelf: 'center' }}>
            <Text style={{ color: colors.teal, fontSize: 13, fontWeight: '500' }}>
              ← Back to Welcome
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.xxl,
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 5,
    borderTopColor: colors.navy,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: { color: colors.navy, fontSize: 20, fontWeight: '600' },
  brand: { color: colors.navy, fontSize: 22, fontWeight: '600' },
  subtitle: { color: colors.teal, fontSize: 13, fontWeight: '500' },
  modeTabs: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
  },
  modeTab: {
    flex: 1,
    minWidth: 74,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  modeTabText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  modeTabTextActive: { color: colors.mint, fontWeight: '600' },
  label: { color: colors.navy, fontSize: 13, fontWeight: '500', marginTop: 4 },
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
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.teal,
    borderRadius: radii.sm,
    backgroundColor: colors.cream,
    paddingRight: spacing.xs,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.navy,
  },
  eyeButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotLinkWrap: {
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  forgotLinkText: {
    color: colors.teal,
    fontSize: 13,
    fontWeight: '500',
  },
  bottomSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  bottomSwitchHint: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '400',
  },
  bottomSwitchLink: {
    color: colors.teal,
    fontSize: 13,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: colors.teal,
    paddingVertical: 12,
    borderRadius: radii.sm,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  submitDisabled: { opacity: 0.7 },
  submitText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  successBanner: {
    backgroundColor: colors.softMintBg,
    borderWidth: 1.5,
    borderColor: colors.teal,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  successText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  apiNote: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
