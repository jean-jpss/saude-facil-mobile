import {
  AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible'
import { Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ProvedorPreferencias } from '@/contexto/Preferencias'
import { ProvedorSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'

void SplashScreen.preventAutoHideAsync()

export default function RaizDoApp() {
  const [fontesProntas, erroFontes] = useFonts({
    AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, Nunito_800ExtraBold, Nunito_900Black,
  })

  // Se as fontes falharem, o app abre mesmo assim com a fonte do sistema.
  useEffect(() => {
    if (fontesProntas || erroFontes) void SplashScreen.hideAsync()
  }, [fontesProntas, erroFontes])

  if (!fontesProntas && !erroFontes) return null

  return (
    <SafeAreaProvider>
      <ProvedorPreferencias>
        <ProvedorSessao>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cor.papel } }} />
        </ProvedorSessao>
      </ProvedorPreferencias>
    </SafeAreaProvider>
  )
}
