import { Platform } from 'react-native';

export const theme = {
  colors: {
    background: '#F2F2F7', // iOS default light gray background
    card: '#FFFFFF', // Clean white card background
    text: '#1C1C1E', // Dark grey/black for primary text
    textSecondary: '#8E8E93', // Medium grey for secondary text/details
    accent: '#000000', // Solid black for principal headers
    border: '#E5E5EA', // Light gray divider/border
    danger: '#FF3B30', // System red for delete actions
    success: '#34C759', // System green for checked items
    inputBackground: '#E9E9EB', // iOS-style grey input background
    placeholder: '#AEAEB2', // iOS secondary placeholder color
    tint: '#2C2C2E', // Monochromatic charcoal/dark grey tint
    white: '#FFFFFF',
    overlay: 'rgba(0, 0, 0, 0.4)', // backdrop opacity
  },
  typography: {
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'sans-serif',
    }),
    title1: {
      fontSize: 34,
      fontWeight: '700' as const,
      letterSpacing: 0.37,
      lineHeight: 41,
    },
    title2: {
      fontSize: 22,
      fontWeight: '700' as const,
      letterSpacing: 0.35,
      lineHeight: 28,
    },
    headline: {
      fontSize: 17,
      fontWeight: '600' as const,
      letterSpacing: -0.41,
      lineHeight: 22,
    },
    body: {
      fontSize: 17,
      fontWeight: '400' as const,
      letterSpacing: -0.41,
      lineHeight: 22,
    },
    subhead: {
      fontSize: 15,
      fontWeight: '400' as const,
      letterSpacing: -0.24,
      lineHeight: 20,
    },
    footnote: {
      fontSize: 13,
      fontWeight: '400' as const,
      letterSpacing: -0.08,
      lineHeight: 18,
    },
  },
  shadows: {
    small: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    medium: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 3,
    },
  },
};
