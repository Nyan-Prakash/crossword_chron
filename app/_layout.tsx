/**
 * Root layout — initialises device ID and sets up global providers.
 * expo-router entry point.
 *
 * PRD §3.1, §11.1
 */
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useDeviceStore } from '@/stores/device.store';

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

  useEffect(() => {
    void initialise();
  }, [initialise]);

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
