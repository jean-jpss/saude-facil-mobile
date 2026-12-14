// Guarda dados pequenos no aparelho. A sessão (token) vai para o armazenamento
// seguro do sistema (Keychain no iPhone, Keystore no Android). Na versão web
// ele não existe, então usa o AsyncStorage, que lá é o localStorage do navegador.

import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const seguro = Platform.OS !== 'web'

export async function lerSeguro(chave: string): Promise<string | null> {
  try {
    return seguro ? await SecureStore.getItemAsync(chave) : await AsyncStorage.getItem(chave)
  } catch {
    return null
  }
}

export async function gravarSeguro(chave: string, valor: string | null) {
  try {
    if (valor === null) {
      if (seguro) await SecureStore.deleteItemAsync(chave)
      else await AsyncStorage.removeItem(chave)
    } else if (seguro) await SecureStore.setItemAsync(chave, valor)
    else await AsyncStorage.setItem(chave, valor)
  } catch {
    // Sem armazenamento a sessão segue só em memória.
  }
}

export async function lerComum(chave: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(chave)
  } catch {
    return null
  }
}

export async function gravarComum(chave: string, valor: string) {
  try {
    await AsyncStorage.setItem(chave, valor)
  } catch {
    // a escolha vale até fechar o app
  }
}
