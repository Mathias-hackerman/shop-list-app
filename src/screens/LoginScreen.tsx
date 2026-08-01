import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Theme } from '../styles/theme';

type AuthMode = 'login' | 'signup';

const createStyles = (theme: Theme, insets: { top: number; right: number; bottom: number; left: number }) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    keyboardView: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingBottom: insets.bottom + 24,
    },
    container: {
      paddingHorizontal: 24,
      paddingTop: insets.top + 12,
      paddingBottom: 32,
    },
    header: {
      alignItems: 'center',
      marginBottom: 28,
    },
    iconContainer: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: theme.colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      ...theme.shadows.small,
    },
    title: {
      color: theme.colors.accent,
      textAlign: 'center',
      marginBottom: 4,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    tabContainer: {
      flexDirection: 'row',
      backgroundColor: theme.colors.border,
      borderRadius: 12,
      padding: 4,
      marginBottom: 20,
    },
    tab: {
      flex: 1,
      paddingVertical: 10,
      alignItems: 'center',
      borderRadius: 8,
    },
    tabActive: {
      backgroundColor: theme.colors.card,
      ...theme.shadows.small,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    tabTextActive: {
      color: theme.colors.text,
    },
    form: {
      backgroundColor: theme.colors.card,
      borderRadius: 20,
      padding: 24,
      ...theme.shadows.medium,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFEBEA',
      padding: 12,
      borderRadius: 10,
      marginBottom: 20,
    },
    errorText: {
      color: theme.colors.danger,
      marginLeft: 8,
      fontSize: 14,
      fontWeight: '500',
      flex: 1,
    },
    successContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#EAFCEB',
      padding: 12,
      borderRadius: 10,
      marginBottom: 20,
    },
    successText: {
      color: theme.colors.success,
      marginLeft: 8,
      fontSize: 14,
      fontWeight: '500',
      flex: 1,
    },
    inputGroup: {
      marginBottom: 18,
    },
    inputLabel: {
      fontSize: 11,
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
    button: {
      backgroundColor: theme.colors.accent,
      height: 52,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 6,
      ...theme.shadows.small,
    },
    buttonText: {
      color: theme.colors.white,
      fontSize: 16,
      fontWeight: '600',
    },
    footerButton: {
      marginTop: 24,
      alignItems: 'center',
    },
    footerText: {
      textAlign: 'center',
      color: theme.colors.textSecondary,
      fontSize: 14,
    },
    footerTextBold: {
      color: theme.colors.accent,
      fontWeight: '700',
    },
  });

export default function LoginScreen() {
  const { theme, isDarkMode } = useTheme();
  const [mode, setMode] = useState<AuthMode>('login');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const styles = React.useMemo(() => createStyles(theme, insets), [theme, insets]);

  const resetMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    resetMessages();
  };

  const validateSignUp = (): boolean => {
    if (!displayName.trim()) {
      setErrorMessage('Por favor, informe seu nome de exibição.');
      return false;
    }
    if (displayName.trim().length < 2) {
      setErrorMessage('O nome de exibição deve ter pelo menos 2 caracteres.');
      return false;
    }
    if (!email.trim()) {
      setErrorMessage('Por favor, informe seu e-mail.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMessage('Por favor, insira um e-mail válido.');
      return false;
    }
    if (!password) {
      setErrorMessage('Por favor, crie uma senha.');
      return false;
    }
    if (password.length < 6) {
      setErrorMessage('A senha deve conter no mínimo 6 caracteres.');
      return false;
    }
    if (password !== confirmPassword) {
      setErrorMessage('As senhas digitadas não coincidem.');
      return false;
    }
    return true;
  };

  const validateLogin = (): boolean => {
    if (!email.trim() || !password) {
      setErrorMessage('Por favor, preencha o e-mail e a senha.');
      return false;
    }
    return true;
  };

  const handleAuth = async () => {
    resetMessages();

    if (mode === 'login') {
      if (!validateLogin()) return;

      setLoading(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

        if (error) {
          setErrorMessage(translateError(error.message));
        }
      } catch (err: any) {
        setErrorMessage('Ocorreu um erro ao fazer login. Tente novamente.');
      } finally {
        setLoading(false);
      }
    } else {
      if (!validateSignUp()) return;

      setLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password,
          options: {
            data: {
              display_name: displayName.trim(),
            },
          },
        });

        if (error) {
          setErrorMessage(translateError(error.message));
        } else if (data.session) {
          // User immediately signed in
          setSuccessMessage('Conta criada com sucesso!');
        } else {
          setSuccessMessage('Cadastro realizado! Por favor, faça login para continuar.');
          setMode('login');
        }
      } catch (err: any) {
        setErrorMessage('Ocorreu um erro ao criar a conta. Tente novamente.');
      } finally {
        setLoading(false);
      }
    }
  };

  const translateError = (msg: string) => {
    if (msg.includes('Invalid login credentials')) {
      return 'E-mail ou senha incorretos.';
    }
    if (msg.includes('Email not confirmed')) {
      return 'E-mail não confirmado. Por favor, verifique sua caixa de entrada.';
    }
    if (msg.includes('User already registered') || msg.includes('already exists')) {
      return 'Este e-mail já está cadastrado. Faça login ou use outro e-mail.';
    }
    if (msg.includes('Password should be at least')) {
      return 'A senha deve ter no mínimo 6 caracteres.';
    }
    return msg;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            {/* Logo / Header */}
            <View style={styles.header}>
              <View style={styles.iconContainer}>
                <Ionicons name="cart" size={40} color={theme.colors.accent} />
              </View>
              <Text style={[styles.title, theme.typography.title1]}>Lista de Compras</Text>
              <Text style={[styles.subtitle, theme.typography.subhead]}>
                {mode === 'login'
                  ? 'Gerencie suas listas com facilidade'
                  : 'Crie sua conta e comece agora'}
              </Text>
            </View>

            {/* Mode Switcher Tabs */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, mode === 'login' && styles.tabActive]}
                onPress={() => switchMode('login')}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                  Entrar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, mode === 'signup' && styles.tabActive]}
                onPress={() => switchMode('signup')}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
                  Criar Conta
                </Text>
              </TouchableOpacity>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {errorMessage && (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle" size={20} color={theme.colors.danger} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              )}

              {successMessage && (
                <View style={styles.successContainer}>
                  <Ionicons name="checkmark-circle" size={20} color={theme.colors.success} />
                  <Text style={styles.successText}>{successMessage}</Text>
                </View>
              )}

              {/* Display Name Field (SignUp mode only) */}
              {mode === 'signup' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>NOME DE EXIBIÇÃO</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="person-outline"
                      size={20}
                      color={theme.colors.placeholder}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Seu nome"
                      placeholderTextColor={theme.colors.placeholder}
                      value={displayName}
                      onChangeText={setDisplayName}
                      autoCapitalize="words"
                      autoCorrect={false}
                    />
                  </View>
                </View>
              )}

              {/* Email Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>E-MAIL</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={theme.colors.placeholder}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="exemplo@email.com"
                    placeholderTextColor={theme.colors.placeholder}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                  />
                </View>
              </View>

              {/* Password Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>SENHA</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={theme.colors.placeholder}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder={mode === 'login' ? 'Sua senha secreta' : 'Mínimo de 6 caracteres'}
                    placeholderTextColor={theme.colors.placeholder}
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry
                  />
                </View>
              </View>

              {/* Confirm Password Field (SignUp mode only) */}
              {mode === 'signup' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>CONFIRMAR SENHA</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={20}
                      color={theme.colors.placeholder}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Repita sua senha"
                      placeholderTextColor={theme.colors.placeholder}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      secureTextEntry
                    />
                  </View>
                </View>
              )}

              {/* Submit Button */}
              <TouchableOpacity
                style={styles.button}
                onPress={handleAuth}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color={theme.colors.white} />
                ) : (
                  <Text style={styles.buttonText}>
                    {mode === 'login' ? 'Entrar' : 'Cadastrar'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Footer / Alternative switch */}
            <TouchableOpacity
              style={styles.footerButton}
              onPress={() => switchMode(mode === 'login' ? 'signup' : 'login')}
            >
              <Text style={styles.footerText}>
                {mode === 'login'
                  ? 'Não possui uma conta? '
                  : 'Já possui uma conta? '}
                <Text style={styles.footerTextBold}>
                  {mode === 'login' ? 'Cadastre-se' : 'Faça login'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


