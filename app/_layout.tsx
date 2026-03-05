/**
 * Root layout — initialises device ID, loads fonts, holds splash screen,
 * checks onboarding state, sets up global providers, and wires up push
 * notification deep-link handler.
 *
 * PRD §3.1, §11.1, §12
 */
import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDeviceStore } from '@/stores/device.store';
import { handleNotificationTap } from '@/lib/notifications';

// Prevent the splash screen from auto-hiding before we are ready.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 60 * 1000,
    },
  },
});

export default function RootLayout() {
  const initialise = useDeviceStore((s) => s.initialise);
  const isInitialised = useDeviceStore((s) => s.isInitialised);

  const [fontsLoaded, fontError] = useFonts({
    'PlayfairDisplay-Regular': require('../assets/fonts/PlayfairDisplay-Regular.ttf'),
    'PlayfairDisplay-Bold': require('../assets/fonts/PlayfairDisplay-Bold.ttf'),
  });

  // Step 1: Load device ID on mount
  useEffect(() => {
    void initialise();
  }, [initialise]);

  // Step 2: Once device is ready AND fonts are done, check onboarding and hide splash
  useEffect(() => {
    if (!isInitialised || (!fontsLoaded && !fontError)) return;

    const run = async () => {
      const onboardingComplete = await AsyncStorage.getItem('onboarding_complete');
      await SplashScreen.hideAsync();
      if (onboardingComplete) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding/welcome');
      }
    };

    void run();
  }, [isInitialised, fontsLoaded, fontError]);

  // Step 3: Wire up notification tap deep-links (PRD §12.2)
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(
      handleNotificationTap
    );
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="puzzle/[date]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="share-card/[date]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="onboarding/welcome" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
