import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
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
import { ShoppingItem } from '../types';
import type { Theme } from '../styles/theme';

interface ItemsScreenProps {
  listId: string;
  listName: string;
  onBack: () => void;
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
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
    },
    backButton: {
      padding: 4,
      marginRight: 8,
    },
    headerTextContainer: {
      flex: 1,
      alignItems: 'center',
    },
    headerTitle: {
      color: theme.colors.accent,
      textAlign: 'center',
    },
    headerSubtitle: {
      color: theme.colors.textSecondary,
      marginTop: 2,
      textAlign: 'center',
    },
    rightPlaceholder: {
      width: 38,
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    listContent: {
      paddingVertical: 16,
      paddingBottom: insets.bottom + 16,
    },
    itemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.card,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
    },
    checkButton: {
      padding: 4,
      marginRight: 12,
    },
    itemText: {
      flex: 1,
      color: theme.colors.text,
    },
    itemTextCompleted: {
      textDecorationLine: 'line-through',
      color: theme.colors.textSecondary,
    },
    deleteButton: {
      padding: 4,
      marginLeft: 8,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: insets.bottom + 12,
      backgroundColor: theme.colors.card,
      borderTopWidth: 1,
      borderColor: theme.colors.border,
    },
    input: {
      flex: 1,
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    addButton: {
      marginLeft: 10,
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.accent,
    },
    addButtonDisabled: {
      opacity: 0.5,
    },
    emptyTitle: {
      color: theme.colors.text,
      marginBottom: 4,
    },
    emptySubtitle: {
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginTop: 4,
    },
  });

export default function ItemsScreen({ listId, listName, onBack }: ItemsScreenProps) {
  const { theme, isDarkMode } = useTheme();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState('');

  const [adding, setAdding] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();
  const styles = React.useMemo(() => createStyles(theme, insets), [theme, insets]);

  useEffect(() => {
    fetchItems();
  }, [listId]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('shopping_items')
        .select('*')
        .eq('list_id', listId);

      if (error) throw error;

      // Local sort: incomplete items first, then complete items, sorted by position/date
      const sorted = (data || []).sort((a, b) => {
        const aCompleted = !!a.completed_at;
        const bCompleted = !!b.completed_at;
        if (aCompleted && !bCompleted) return 1;
        if (!aCompleted && bCompleted) return -1;
        
        // Secondary sort by position or creation date
        return a.position - b.position || new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      });

      setItems(sorted);
    } catch (error: any) {
      Alert.alert('Erro ao carregar itens', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = async () => {
    const trimmed = newItemName.trim();
    if (!trimmed) return;

    setAdding(true);
    try {
      // Find maximum position to insert at the end
      const maxPosition = items.reduce((max, item) => Math.max(max, item.position), 0);

      const { data, error } = await supabase
        .from('shopping_items')
        .insert([
          {
            list_id: listId,
            name: trimmed,
            position: maxPosition + 1,
          },
        ])
        .select();

      if (error) throw error;

      setNewItemName('');
      fetchItems();
      // Keep input focused for rapid adding
      inputRef.current?.focus();
    } catch (error: any) {
      Alert.alert('Erro ao adicionar item', error.message);
    } finally {
      setAdding(false);
    }
  };

  const handleToggleComplete = async (item: ShoppingItem) => {
    const completedAt = item.completed_at ? null : new Date().toISOString();
    
    // Optimistic UI update
    setItems(prev =>
      prev
        .map(i => (i.id === item.id ? { ...i, completed_at: completedAt } : i))
        .sort((a, b) => {
          const aCompleted = !!a.completed_at;
          const bCompleted = !!b.completed_at;
          if (aCompleted && !bCompleted) return 1;
          if (!aCompleted && bCompleted) return -1;
          return a.position - b.position || new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        })
    );

    try {
      const { error } = await supabase
        .from('shopping_items')
        .update({
          completed_at: completedAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.id);

      if (error) {
        throw error;
      }
    } catch (error: any) {
      // Revert if error
      Alert.alert('Erro ao atualizar item', error.message);
      fetchItems();
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    // Optimistic update
    setItems(prev => prev.filter(i => i.id !== itemId));

    try {
      const { error } = await supabase.from('shopping_items').delete().eq('id', itemId);
      if (error) throw error;
    } catch (error: any) {
      Alert.alert('Erro ao excluir item', error.message);
      fetchItems();
    }
  };

  const completedCount = items.filter(i => !!i.completed_at).length;
  const totalCount = items.length;

  const renderShoppingItem = ({ item }: { item: ShoppingItem }) => {
    const isCompleted = !!item.completed_at;

    return (
      <View style={styles.itemRow}>
        <TouchableOpacity
          style={styles.checkButton}
          onPress={() => handleToggleComplete(item)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
            size={26}
            color={isCompleted ? theme.colors.success : theme.colors.textSecondary}
          />
        </TouchableOpacity>

        <Text
          style={[
            styles.itemText,
            theme.typography.body,
            isCompleted && styles.itemTextCompleted,
          ]}
          numberOfLines={2}
        >
          {item.name}
        </Text>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteItem(item.id)}
          activeOpacity={0.6}
        >
          <Ionicons name="trash-outline" size={20} color={theme.colors.danger} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack}>
              <Ionicons name="chevron-back" size={26} color={theme.colors.accent} />
            </TouchableOpacity>
            
            <View style={styles.headerTextContainer}>
              <Text style={[styles.headerTitle, theme.typography.headline]} numberOfLines={1}>
                {listName}
              </Text>
              <Text style={[styles.headerSubtitle, theme.typography.footnote]}>
                {totalCount === 0
                  ? 'Nenhum item'
                  : `${completedCount} de ${totalCount} concluído${
                      totalCount > 1 ? 's' : ''
                    }`}
              </Text>
            </View>
            
            <View style={styles.rightPlaceholder} />
          </View>

          {/* List Content */}
          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.colors.tint} />
            </View>
          ) : items.length === 0 ? (
            <View style={styles.centerContainer}>
              <Ionicons
                name="clipboard-outline"
                size={54}
                color={theme.colors.placeholder}
                style={{ marginBottom: 16 }}
              />
              <Text style={[styles.emptyTitle, theme.typography.headline]}>
                Sua lista está vazia
              </Text>
              <Text style={[styles.emptySubtitle, theme.typography.subhead]}>
                Escreva no campo abaixo para adicionar itens.
              </Text>
            </View>
          ) : (
            <FlatList
              data={items}
              renderItem={renderShoppingItem}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            />
          )}

          {/* Input Panel */}
          <View style={styles.inputContainer}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Adicionar item..."
              placeholderTextColor={theme.colors.placeholder}
              value={newItemName}
              onChangeText={setNewItemName}
              onSubmitEditing={handleAddItem}
              returnKeyType="done"
              maxLength={100}
            />
            <TouchableOpacity
              style={[
                styles.addButton,
                !newItemName.trim() && styles.addButtonDisabled,
              ]}
              onPress={handleAddItem}
              disabled={adding || !newItemName.trim()}
              activeOpacity={0.7}
            >
              {adding ? (
                <ActivityIndicator size="small" color={theme.colors.white} />
              ) : (
                <Ionicons name="arrow-up" size={20} color={theme.colors.white} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

