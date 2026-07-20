import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, StatusBar } from 'react-native';
import { supabase } from './src/lib/supabase';
import { theme } from './src/styles/theme';
import LoginScreen from './src/screens/LoginScreen';
import ListsScreen from './src/screens/ListsScreen';
import ItemsScreen from './src/screens/ItemsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import { Session } from '@supabase/supabase-js';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [navigation, setNavigation] = useState<{
    screen: 'lists' | 'items' | 'profile';
    selectedListId: string | null;
    selectedListName: string | null;
  }>({
    screen: 'lists',
    selectedListId: null,
    selectedListName: null,
  });

  useEffect(() => {
    // Resolve initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthResolved(true);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthResolved(true);
      // Reset navigation state if logged out
      if (!session) {
        setNavigation({
          screen: 'lists',
          selectedListId: null,
          selectedListName: null,
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleSelectList = (listId: string, listName: string) => {
    setNavigation({
      screen: 'items',
      selectedListId: listId,
      selectedListName: listName,
    });
  };

  const handleBackToLists = () => {
    setNavigation({
      screen: 'lists',
      selectedListId: null,
      selectedListName: null,
    });
  };

  const handleGoToProfile = () => {
    setNavigation({
      screen: 'profile',
      selectedListId: null,
      selectedListName: null,
    });
  };

  // While resolving auth state, show a clean loader
  if (!authResolved) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={theme.colors.tint} />
      </View>
    );
  }

  // If not logged in, render Login screen
  if (!session) {
    return <LoginScreen />;
  }

  const renderScreen = () => {
    switch (navigation.screen) {
      case 'lists':
        return (
          <ListsScreen
            currentUserId={session.user.id}
            onSelectList={handleSelectList}
            onLogout={handleLogout}
            onGoToProfile={handleGoToProfile}
          />
        );
      case 'items':
        return (
          <ItemsScreen
            listId={navigation.selectedListId!}
            listName={navigation.selectedListName!}
            onBack={handleBackToLists}
          />
        );
      case 'profile':
        return (
          <ProfileScreen
            currentUserId={session.user.id}
            onBack={handleBackToLists}
            onLogout={handleLogout}
          />
        );
      default:
        return null;
    }
  };

  // Render application screens based on custom state-navigation
  return (
    <View style={styles.appContainer}>
      {renderScreen()}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
});
