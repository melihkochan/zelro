import type { StateStorage } from 'zustand/middleware';

export const WORKSPACE_STORAGE_KEY = 'zelro-workspace-v3';

const memoryStorageMap = new Map<string, string>();

function getWebLocalStorage(): Storage | null {
  try {
    if (
      typeof globalThis !== 'undefined' &&
      'localStorage' in globalThis &&
      globalThis.localStorage != null
    ) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createSafeWorkspaceStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      const webStorage = getWebLocalStorage();
      if (webStorage) {
        try {
          return webStorage.getItem(name);
        } catch {
          return memoryStorageMap.get(name) ?? null;
        }
      }
      return memoryStorageMap.get(name) ?? null;
    },
    setItem: (name: string, value: string): void => {
      const webStorage = getWebLocalStorage();
      if (webStorage) {
        try {
          webStorage.setItem(name, value);
          return;
        } catch {
          // Quota or private-browsing fallback
        }
      }
      memoryStorageMap.set(name, value);
    },
    removeItem: (name: string): void => {
      const webStorage = getWebLocalStorage();
      if (webStorage) {
        try {
          webStorage.removeItem(name);
        } catch {
          // Ignore storage removal errors
        }
      }
      memoryStorageMap.delete(name);
    },
  };
}

export function clearPersistedWorkspaceStorage(): void {
  const storage = createSafeWorkspaceStorage();
  storage.removeItem(WORKSPACE_STORAGE_KEY);
}
