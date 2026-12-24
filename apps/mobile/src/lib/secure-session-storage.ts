/**
 * Sicherer Speicher für die Supabase-Session (nach Supabase-Doku „LargeSecureStore“)
 * und für die Codes, die es auch ohne Netz geben soll (`features/vouchers/offline-codes.ts`).
 *
 * Der Keychain/Keystore (expo-secure-store) fasst nur ca. 2 KB, eine Session ist größer.
 * Deshalb: Der Inhalt wird mit AES-256 verschlüsselt in AsyncStorage abgelegt,
 * der Schlüssel dazu liegt im SecureStore. Namen dürfen nur Buchstaben, Ziffern, „.“, „-“
 * und „_“ enthalten (Vorgabe von SecureStore).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import aesjs from 'aes-js';
import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export class SecureSessionStorage {
  private async encrypt(key: string, value: string): Promise<string> {
    const encryptionKey = getRandomBytes(256 / 8);
    const cipher = new aesjs.ModeOfOperation.ctr(encryptionKey, new aesjs.Counter(1));
    const encrypted = cipher.encrypt(aesjs.utils.utf8.toBytes(value));
    await SecureStore.setItemAsync(key, aesjs.utils.hex.fromBytes(encryptionKey));
    return aesjs.utils.hex.fromBytes(encrypted);
  }

  private async decrypt(key: string, value: string): Promise<string | null> {
    const keyHex = await SecureStore.getItemAsync(key);
    if (!keyHex) return null;
    const cipher = new aesjs.ModeOfOperation.ctr(
      aesjs.utils.hex.toBytes(keyHex),
      new aesjs.Counter(1),
    );
    return aesjs.utils.utf8.fromBytes(cipher.decrypt(aesjs.utils.hex.toBytes(value)));
  }

  async getItem(key: string): Promise<string | null> {
    const encrypted = await AsyncStorage.getItem(key);
    if (!encrypted) return null;
    return this.decrypt(key, encrypted);
  }

  async setItem(key: string, value: string): Promise<void> {
    const encrypted = await this.encrypt(key, value);
    await AsyncStorage.setItem(key, encrypted);
  }

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(key);
  }
}

/** Der eine Speicher der App. */
export const secureStorage = new SecureSessionStorage();
