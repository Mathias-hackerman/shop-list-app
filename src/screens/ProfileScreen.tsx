import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Theme } from '../styles/theme';

interface ProfileScreenProps {
  currentUserId: string;
  onBack: () => void;
  onLogout: () => void;
}

const createStyles = (theme: Theme, insets: { top: number; right: number; bottom: number; left: number }) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    keyboardView: {
      flex: 1,
    },
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      paddingTop: insets.top + 8,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
    },
    backButton: {
      padding: 4,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: theme.colors.accent,
    },
    rightPlaceholder: {
      width: 34,
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      flex: 1,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: insets.bottom + 20,
      justifyContent: 'space-between',
    },
    profileCard: {
      borderRadius: 20,
      padding: 20,
      backgroundColor: theme.colors.card,
    },
    avatarContainer: {
      alignItems: 'center',
      marginBottom: 16,
    },
    infoGroup: {
      marginBottom: 16,
      borderBottomWidth: 1,
      paddingBottom: 8,
      borderColor: theme.colors.border,
    },
    infoLabel: {
      fontSize: 10,
      fontWeight: '700',
      marginBottom: 4,
      letterSpacing: 1.2,
      color: theme.colors.textSecondary,
    },
    infoValue: {
      fontSize: 15,
      color: theme.colors.text,
    },
    inputGroup: {
      marginBottom: 18,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: '700',
      marginBottom: 8,
      letterSpacing: 1.2,
      color: theme.colors.textSecondary,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderWidth: 1,
      backgroundColor: theme.colors.inputBackground,
      borderColor: theme.colors.border,
    },
    inputIcon: {
      marginRight: 10,
    },
    input: {
      flex: 1,
      fontSize: 16,
      color: theme.colors.text,
    },
    saveButton: {
      height: 48,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 6,
      backgroundColor: theme.colors.accent,
    },
    saveButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.white,
    },
    preferenceCard: {
      borderRadius: 20,
      padding: 18,
      backgroundColor: theme.colors.card,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    switchLabelContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    switchIcon: {
      marginRight: 12,
    },
    switchTextContainer: {
      flex: 1,
    },
    switchTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
    },
    switchSubtitle: {
      fontSize: 13,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.colors.danger,
      backgroundColor: theme.colors.card,
    },
    logoutText: {
      marginLeft: 8,
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.danger,
    },
  });

export default function ProfileScreen({ currentUserId, onBack, onLogout }: ProfileScreenProps) {
  const { theme, isDarkMode, toggleDarkMode } = useTheme();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();
  const styles = React.useMemo(() => createStyles(theme, insets), [theme, insets]);

  useEffect(() => {
    fetchProfile();
  }, [currentUserId]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      // Get auth user details (email and creation date)
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;

      if (user) {
        setEmail(user.email || '');
        if (user.created_at) {
          const date = new Date(user.created_at);
          setCreatedAt(date.toLocaleDateString('pt-BR'));
        }
      }

      // Get profile details from profiles table
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', currentUserId)
        .single();

      if (profileError) {
        console.warn('Perfil não encontrado no banco:', profileError.message);
      }

      if (profile) {
        setDisplayName(profile.display_name || '');
      }
    } catch (error: any) {
      Alert.alert('Erro ao carregar perfil', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      Alert.alert('Validação', 'O nome de exibição não pode ficar vazio.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: trimmedName,
          updated_at: new Date().toISOString(),
        })
        .eq('id', currentUserId);

      if (error) throw error;

      Alert.alert('Sucesso', 'Perfil atualizado com sucesso!');
    } catch (error: any) {
      Alert.alert('Erro ao salvar perfil', error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.card }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
          {/* Header */}
          <View
            style={[
              styles.header,
              { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
            ]}
          >
            <TouchableOpacity style={styles.backButton} onPress={onBack}>
              <Ionicons name="chevron-back" size={26} color={theme.colors.accent} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, theme.typography.headline, { color: theme.colors.accent }]}>
              Meu Perfil
            </Text>
            <View style={styles.rightPlaceholder} />
          </View>

          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.colors.tint} />
            </View>
          ) : (
            <View style={styles.content}>
              {/* Profile Card */}
              <View style={[styles.profileCard, { backgroundColor: theme.colors.card }]}>
                <View style={styles.avatarContainer}>
                  <Ionicons name="person-circle" size={80} color={theme.colors.tint} />
                </View>

                {/* Email Field (Read-only) */}
                <View style={[styles.infoGroup, { borderColor: theme.colors.border }]}>
                  <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                    E-MAIL DA CONTA
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.colors.text }]}>{email}</Text>
                </View>

                {/* Account Created (Read-only) */}
                <View style={[styles.infoGroup, { borderColor: theme.colors.border }]}>
                  <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                    MEMBRO DESDE
                  </Text>
                  <Text style={[styles.infoValue, { color: theme.colors.text }]}>{createdAt}</Text>
                </View>

                {/* Display Name Input (Editable) */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>
                    NOME DE EXIBIÇÃO
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: theme.colors.inputBackground,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="create-outline"
                      size={20}
                      color={theme.colors.placeholder}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[styles.input, { color: theme.colors.text }]}
                      placeholder="Seu nome para compartilhamento"
                      placeholderTextColor={theme.colors.placeholder}
                      value={displayName}
                      onChangeText={setDisplayName}
                      maxLength={40}
                    />
                  </View>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    {
                      backgroundColor: theme.isDark ? '#2C2C2E' : theme.colors.accent,
                      borderWidth: theme.isDark ? 1 : 0,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  onPress={handleSaveProfile}
                  disabled={saving || !displayName.trim()}
                  activeOpacity={0.8}
                >
                  {saving ? (
                    <ActivityIndicator color={theme.colors.white} />
                  ) : (
                    <Text style={[styles.saveButtonText, { color: '#FFFFFF' }]}>
                      Salvar Alterações
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Preferences Section: Dark Mode Toggle */}
              <View style={[styles.preferenceCard, { backgroundColor: theme.colors.card }]}>
                <View style={styles.switchRow}>
                  <View style={styles.switchLabelContainer}>
                    <Ionicons
                      name={isDarkMode ? 'moon' : 'sunny-outline'}
                      size={22}
                      color={isDarkMode ? '#FFD60A' : theme.colors.tint}
                      style={styles.switchIcon}
                    />
                    <View style={styles.switchTextContainer}>
                      <Text style={[styles.switchTitle, { color: theme.colors.text }]}>
                        Modo Escuro
                      </Text>
                      <Text style={[styles.switchSubtitle, { color: theme.colors.textSecondary }]}>
                        {isDarkMode ? 'Interface escura ativa' : 'Interface clara ativa'}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={isDarkMode}
                    onValueChange={toggleDarkMode}
                    trackColor={{ false: '#D1D1D6', true: '#34C759' }}
                    thumbColor={Platform.OS === 'android' ? (isDarkMode ? '#FFFFFF' : '#F4F3F4') : undefined}
                  />
                </View>
              </View>

              {/* Log out section */}
              <TouchableOpacity
                style={[
                  styles.logoutButton,
                  { backgroundColor: theme.colors.card, borderColor: theme.colors.danger },
                ]}
                onPress={onLogout}
                activeOpacity={0.7}
              >
                <Ionicons name="log-out-outline" size={20} color={theme.colors.danger} />
                <Text style={styles.logoutText}>Sair da Conta</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


