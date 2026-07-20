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
} from 'react-native';
import { supabase } from '../lib/supabase';
import { theme } from '../styles/theme';
import { Ionicons } from '@expo/vector-icons';

interface ProfileScreenProps {
  currentUserId: string;
  onBack: () => void;
  onLogout: () => void;
}

export default function ProfileScreen({ currentUserId, onBack, onLogout }: ProfileScreenProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
        // If profile doesn't exist, we can fallback, but trigger should have created it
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
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack}>
              <Ionicons name="chevron-back" size={26} color={theme.colors.accent} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, theme.typography.headline]}>Meu Perfil</Text>
            <View style={styles.rightPlaceholder} />
          </View>

          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.colors.tint} />
            </View>
          ) : (
            <View style={styles.content}>
              {/* Profile Card */}
              <View style={styles.profileCard}>
                <View style={styles.avatarContainer}>
                  <Ionicons name="person-circle" size={80} color={theme.colors.tint} />
                </View>

                {/* Email Field (Read-only) */}
                <View style={styles.infoGroup}>
                  <Text style={styles.infoLabel}>E-MAIL DA CONTA</Text>
                  <Text style={styles.infoValue}>{email}</Text>
                </View>

                {/* Account Created (Read-only) */}
                <View style={styles.infoGroup}>
                  <Text style={styles.infoLabel}>MEMBRO DESDE</Text>
                  <Text style={styles.infoValue}>{createdAt}</Text>
                </View>

                {/* Display Name Input (Editable) */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>NOME DE EXIBIÇÃO</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="create-outline"
                      size={20}
                      color={theme.colors.placeholder}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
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
                  style={styles.saveButton}
                  onPress={handleSaveProfile}
                  disabled={saving || !displayName.trim()}
                  activeOpacity={0.8}
                >
                  {saving ? (
                    <ActivityIndicator color={theme.colors.white} />
                  ) : (
                    <Text style={styles.saveButtonText}>Salvar Alterações</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Log out section */}
              <TouchableOpacity style={styles.logoutButton} onPress={onLogout} activeOpacity={0.7}>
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.white,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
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
    padding: 20,
    justifyContent: 'space-between',
  },
  profileCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 20,
    padding: 24,
    ...theme.shadows.medium,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  infoGroup: {
    marginBottom: 20,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    paddingBottom: 10,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginBottom: 6,
    letterSpacing: 1.2,
  },
  infoValue: {
    fontSize: 16,
    color: theme.colors.text,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginBottom: 8,
    letterSpacing: 1.2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    height: '100%',
  },
  saveButton: {
    backgroundColor: theme.colors.accent,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.small,
  },
  saveButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: theme.colors.white,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.danger,
    marginBottom: 10,
  },
  logoutText: {
    color: theme.colors.danger,
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
});
