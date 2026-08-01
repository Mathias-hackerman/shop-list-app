import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShoppingList, Profile } from '../types';
import type { Theme } from '../styles/theme';

interface ListsScreenProps {
  currentUserId: string;
  onSelectList: (listId: string, listName: string) => void;
  onLogout: () => void;
  onGoToProfile: () => void;
}

interface UnifiedList extends ShoppingList {
  owner_name: string;
  is_shared: boolean;
}

const createStyles = (theme: Theme, insets: { top: number; right: number; bottom: number; left: number }) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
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
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
    },
    headerTitle: {
      color: theme.colors.accent,
    },
    headerButtons: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerButton: {
      marginLeft: 18,
      padding: 4,
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    listContainer: {
      padding: 16,
    },
    cardContainer: {
      flexDirection: 'row',
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      marginBottom: 12,
      alignItems: 'center',
      ...theme.shadows.small,
    },
    cardMain: {
      flex: 1,
      flexDirection: 'row',
      padding: 16,
      alignItems: 'center',
    },
    cardIconWrapper: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 16,
    },
    cardTextContainer: {
      flex: 1,
    },
    cardTitle: {
      color: theme.colors.text,
      marginBottom: 2,
    },
    cardSubtitle: {
      color: theme.colors.textSecondary,
    },
    cardActions: {
      flexDirection: 'row',
      paddingRight: 12,
    },
    actionButton: {
      padding: 8,
      marginLeft: 4,
    },
    emptyTitle: {
      color: theme.colors.text,
      marginBottom: 4,
    },
    emptySubtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginBottom: 24,
    },
    emptyButton: {
      backgroundColor: theme.colors.accent,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 12,
    },
    emptyButtonText: {
      color: theme.colors.white,
      fontWeight: '600',
      fontSize: 15,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: 'flex-end',
    },
    modalContainer: {
      backgroundColor: theme.colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: 40,
      maxHeight: '80%',
      ...theme.shadows.medium,
    },
    shareModalContainer: {
      height: '65%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    modalTitle: {
      color: theme.colors.accent,
    },
    modalSubtitle: {
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    modalInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      height: 50,
      paddingHorizontal: 16,
      fontSize: 16,
      color: theme.colors.text,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    modalButton: {
      backgroundColor: theme.colors.accent,
      height: 50,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalButtonText: {
      color: theme.colors.white,
      fontSize: 16,
      fontWeight: '600',
    },
    searchWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 40,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: theme.colors.text,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.textSecondary,
      marginBottom: 10,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    userList: {
      flex: 1,
    },
    userItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
    },
    userName: {
      flex: 1,
      marginLeft: 12,
      fontSize: 16,
      color: theme.colors.text,
    },
    userActionButton: {
      padding: 4,
    },
    infoText: {
      textAlign: 'center',
      color: theme.colors.textSecondary,
      fontSize: 14,
      marginVertical: 20,
      fontStyle: 'italic',
    },
  });

export default function ListsScreen({
  currentUserId,
  onSelectList,
  onLogout,
  onGoToProfile,
}: ListsScreenProps) {
  const { theme, isDarkMode } = useTheme();
  const [lists, setLists] = useState<UnifiedList[]>([]);
  const [loading, setLoading] = useState(true);

  // New list form
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [newListName, setNewListName] = useState('');

  const [createLoading, setCreateLoading] = useState(false);

  // Share modal
  const [isShareModalVisible, setIsShareModalVisible] = useState(false);
  const [selectedListToShare, setSelectedListToShare] = useState<UnifiedList | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [activeShares, setActiveShares] = useState<any[]>([]);
  const insets = useSafeAreaInsets();
  const styles = React.useMemo(() => createStyles(theme, insets), [theme, insets]);

  useEffect(() => {
    fetchLists(currentUserId);
  }, [currentUserId]);

  const fetchLists = async (userId: string) => {
    setLoading(true);
    try {
      // 1. Fetch owned lists with owner display name
      const { data: ownedData, error: ownedError } = await supabase
        .from('shopping_lists')
        .select('*, profiles!owner_id(display_name)')
        .eq('owner_id', userId);

      if (ownedError) throw ownedError;

      // 2. Fetch shared lists
      const { data: sharedData, error: sharedError } = await supabase
        .from('list_shares')
        .select('list_id, shopping_lists(*, profiles!owner_id(display_name))')
        .eq('user_id', userId);

      if (sharedError) throw sharedError;

      // Map owned lists
      const ownedMapped: UnifiedList[] = (ownedData || []).map((list: any) => {
        const profileData = Array.isArray(list.profiles) ? list.profiles[0] : list.profiles;
        return {
          id: list.id,
          name: list.name,
          owner_id: list.owner_id,
          created_at: list.created_at,
          updated_at: list.updated_at,
          owner_name: profileData?.display_name || 'Eu',
          is_shared: false,
        };
      });

      // Map shared lists
      const sharedMapped: UnifiedList[] = (sharedData || [])
        .filter((item: any) => item.shopping_lists !== null)
        .map((item: any) => {
          const list = item.shopping_lists;
          const profileData = Array.isArray(list.profiles) ? list.profiles[0] : list.profiles;
          return {
            id: list.id,
            name: list.name,
            owner_id: list.owner_id,
            created_at: list.created_at,
            updated_at: list.updated_at,
            owner_name: profileData?.display_name || 'Outro',
            is_shared: true,
          };
        });

      // Merge and sort by creation date descending
      const merged = [...ownedMapped, ...sharedMapped].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      setLists(merged);
    } catch (error: any) {
      Alert.alert('Erro ao carregar listas', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateList = async () => {
    if (!newListName.trim() || !currentUserId) return;

    setCreateLoading(true);
    try {
      const { data, error } = await supabase
        .from('shopping_lists')
        .insert([{ name: newListName.trim(), owner_id: currentUserId }])
        .select('*, profiles!owner_id(display_name)');

      if (error) throw error;

      setIsCreateModalVisible(false);
      setNewListName('');
      fetchLists(currentUserId);
    } catch (error: any) {
      Alert.alert('Erro ao criar lista', error.message);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteList = (list: UnifiedList) => {
    const isOwner = list.owner_id === currentUserId;
    const actionText = isOwner ? 'excluir esta lista' : 'remover esta lista compartilhada';

    Alert.alert(
      isOwner ? 'Excluir Lista' : 'Sair da Lista',
      `Tem certeza que deseja ${actionText}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: isOwner ? 'Excluir' : 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              if (isOwner) {
                // Delete shopping items first (or DB cascade, but let's delete manually to be safe)
                await supabase.from('shopping_items').delete().eq('list_id', list.id);
                // Delete shares
                await supabase.from('list_shares').delete().eq('list_id', list.id);
                // Delete list
                const { error } = await supabase.from('shopping_lists').delete().eq('id', list.id);
                if (error) throw error;
              } else {
                // Just remove the sharing entry for this user
                const { error } = await supabase
                  .from('list_shares')
                  .delete()
                  .eq('list_id', list.id)
                  .eq('user_id', currentUserId);
                if (error) throw error;
              }

              if (currentUserId) {
                fetchLists(currentUserId);
              }
            } catch (error: any) {
              Alert.alert('Erro ao excluir', error.message);
            }
          },
        },
      ]
    );
  };

  // Share Actions
  const handleOpenShare = async (list: UnifiedList) => {
    setSelectedListToShare(list);
    setIsShareModalVisible(true);
    setSearchQuery('');
    setProfiles([]);
    fetchActiveShares(list.id);
  };

  const fetchActiveShares = async (listId: string) => {
    try {
      const { data, error } = await supabase
        .from('list_shares')
        .select('user_id, profiles!user_id(display_name)')
        .eq('list_id', listId);

      if (error) throw error;
      setActiveShares(data || []);
    } catch (err) {
      console.warn('Erro ao carregar compartilhamentos:', err);
    }
  };

  const handleSearchUsers = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length === 0) {
      setProfiles([]);
      return;
    }

    setSearchLoading(true);
    try {
      // Find profiles matching search query, excluding own profile and already shared profiles
      const excludedIds = [currentUserId, ...activeShares.map(s => s.user_id)].filter(Boolean);
      console.log('Search Debug - currentUserId:', currentUserId);
      console.log('Search Debug - activeShares IDs:', activeShares.map(s => s.user_id));
      console.log('Search Debug - excludedIds:', excludedIds);
      console.log('Search Debug - Querying display_name with:', query);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('display_name', `%${query}%`)
        .limit(10);

      if (error) throw error;
      console.log('Search Debug - Profiles from Supabase:', data);

      // Filter out excluded IDs locally to be safe
      const filtered = (data || []).filter(p => !excludedIds.includes(p.id));
      console.log('Search Debug - Filtered Profiles:', filtered);
      setProfiles(filtered);
    } catch (err: any) {
      console.warn('Erro ao buscar usuários:', err);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleShareWithUser = async (targetUser: Profile) => {
    if (!selectedListToShare) return;

    try {
      const { error } = await supabase.from('list_shares').insert([
        {
          list_id: selectedListToShare.id,
          user_id: targetUser.id,
        },
      ]);

      if (error) throw error;

      Alert.alert('Sucesso', `Lista compartilhada com ${targetUser.display_name}!`);
      setProfiles(prev => prev.filter(p => p.id !== targetUser.id));
      fetchActiveShares(selectedListToShare.id);
    } catch (err: any) {
      Alert.alert('Erro ao compartilhar', err.message);
    }
  };

  const handleRevokeShare = async (targetUserId: string, targetName: string) => {
    if (!selectedListToShare) return;

    Alert.alert(
      'Revogar Acesso',
      `Deseja remover o acesso de ${targetName} a esta lista?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('list_shares')
                .delete()
                .eq('list_id', selectedListToShare.id)
                .eq('user_id', targetUserId);

              if (error) throw error;
              fetchActiveShares(selectedListToShare.id);
            } catch (err: any) {
              Alert.alert('Erro ao revogar acesso', err.message);
            }
          },
        },
      ]
    );
  };

  const renderListItem = ({ item }: { item: UnifiedList }) => {
    const isOwner = item.owner_id === currentUserId;

    return (
      <View style={styles.cardContainer}>
        <TouchableOpacity
          style={styles.cardMain}
          onPress={() => onSelectList(item.id, item.name)}
          activeOpacity={0.7}
        >
          <View style={styles.cardIconWrapper}>
            <Ionicons name="list" size={24} color={theme.colors.accent} />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={[styles.cardTitle, theme.typography.headline]}>{item.name}</Text>
            <Text style={[styles.cardSubtitle, theme.typography.footnote]}>
              {isOwner ? 'Criada por você' : `Compartilhada por: ${item.owner_name}`}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.cardActions}>
          {isOwner && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleOpenShare(item)}
              activeOpacity={0.6}
            >
              <Ionicons name="share-outline" size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteList(item)}
            activeOpacity={0.6}
          >
            <Ionicons
              name={isOwner ? 'trash-outline' : 'exit-outline'}
              size={22}
              color={theme.colors.danger}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, theme.typography.title2]}>Minhas Listas</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => setIsCreateModalVisible(true)}
              activeOpacity={0.6}
            >
              <Ionicons name="add" size={26} color={theme.colors.accent} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={onGoToProfile}
              activeOpacity={0.6}
            >
              <Ionicons name="person-outline" size={24} color={theme.colors.accent} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton} onPress={onLogout} activeOpacity={0.6}>
              <Ionicons name="log-out-outline" size={24} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.tint} />
          </View>
        ) : lists.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons
              name="basket-outline"
              size={64}
              color={theme.colors.placeholder}
              style={{ marginBottom: 16 }}
            />
            <Text style={[styles.emptyTitle, theme.typography.headline]}>Nenhuma lista ainda</Text>
            <Text style={[styles.emptySubtitle, theme.typography.subhead]}>
              Crie uma lista de compras para começar.
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => setIsCreateModalVisible(true)}
            >
              <Text style={styles.emptyButtonText}>Criar Nova Lista</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={lists}
            renderItem={renderListItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Modal: Create List */}
        <Modal
          visible={isCreateModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setIsCreateModalVisible(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, theme.typography.headline]}>Nova Lista</Text>
                <TouchableOpacity onPress={() => setIsCreateModalVisible(false)}>
                  <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.modalInput}
                placeholder="Ex: Feira de Domingo, Mercado Mensal..."
                placeholderTextColor={theme.colors.placeholder}
                value={newListName}
                onChangeText={setNewListName}
                autoFocus
                maxLength={40}
              />

              <TouchableOpacity
                style={styles.modalButton}
                onPress={handleCreateList}
                disabled={createLoading || !newListName.trim()}
              >
                {createLoading ? (
                  <ActivityIndicator color={theme.colors.white} />
                ) : (
                  <Text style={styles.modalButtonText}>Criar Lista</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Modal: Share List */}
        <Modal
          visible={isShareModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setIsShareModalVisible(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalContainer, styles.shareModalContainer]}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={[styles.modalTitle, theme.typography.headline]}>Compartilhar</Text>
                  <Text style={[styles.modalSubtitle, theme.typography.footnote]}>
                    "{selectedListToShare?.name}"
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setIsShareModalVisible(false)}>
                  <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Search Bar */}
              <View style={styles.searchWrapper}>
                <Ionicons name="search" size={18} color={theme.colors.placeholder} style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar usuário por nome..."
                  placeholderTextColor={theme.colors.placeholder}
                  value={searchQuery}
                  onChangeText={handleSearchUsers}
                />
              </View>

              {/* Search results or current sharing users */}
              <Text style={styles.sectionLabel}>
                {searchQuery.trim().length > 0 ? 'Resultados da busca' : 'Pessoas com acesso'}
              </Text>

              {searchQuery.trim().length > 0 ? (
                // Search Results
                searchLoading ? (
                  <ActivityIndicator size="small" color={theme.colors.tint} style={{ margin: 20 }} />
                ) : profiles.length === 0 ? (
                  <Text style={styles.infoText}>Nenhum usuário encontrado com esse nome.</Text>
                ) : (
                  <FlatList
                    data={profiles}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                      <View style={styles.userItem}>
                        <Ionicons name="person-circle-outline" size={24} color={theme.colors.textSecondary} />
                        <Text style={styles.userName}>{item.display_name || 'Sem nome'}</Text>
                        <TouchableOpacity
                          style={styles.userActionButton}
                          onPress={() => handleShareWithUser(item)}
                        >
                          <Ionicons name="add-circle" size={24} color={theme.colors.accent} />
                        </TouchableOpacity>
                      </View>
                    )}
                    style={styles.userList}
                    keyboardShouldPersistTaps="handled"
                  />
                )
              ) : (
                // Current Shared users
                activeShares.length === 0 ? (
                  <Text style={styles.infoText}>Esta lista ainda não é compartilhada com ninguém.</Text>
                ) : (
                  <FlatList
                    data={activeShares}
                    keyExtractor={item => item.user_id}
                    renderItem={({ item }) => (
                      <View style={styles.userItem}>
                        <Ionicons name="person-circle-outline" size={24} color={theme.colors.textSecondary} />
                        <Text style={styles.userName}>{item.profiles?.display_name || 'Carregando...'}</Text>
                        <TouchableOpacity
                          style={styles.userActionButton}
                          onPress={() => handleRevokeShare(item.user_id, item.profiles?.display_name || '')}
                        >
                          <Ionicons name="remove-circle-outline" size={22} color={theme.colors.danger} />
                        </TouchableOpacity>
                      </View>
                    )}
                    style={styles.userList}
                    keyboardShouldPersistTaps="handled"
                  />
                )
              )}
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

