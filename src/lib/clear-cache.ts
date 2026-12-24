/**
 * Utility functions to clear cache and storage data
 */

export const clearLocalStorage = (): void => {
  try {
    localStorage.clear();
  } catch (error) {
    console.error('Error clearing localStorage:', error);
  }
};

export const clearSessionStorage = (): void => {
  try {
    sessionStorage.clear();
  } catch (error) {
    console.error('Error clearing sessionStorage:', error);
  }
};

export const clearBrowserCaches = async (): Promise<void> => {
  try {
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));
    }
  } catch (error) {
    console.error('Error clearing browser caches:', error);
  }
};

export const clearIndexedDB = async (): Promise<void> => {
  try {
    if ('indexedDB' in window && typeof indexedDB.databases === 'function') {
      const databases = await indexedDB.databases();
      await Promise.all(
        databases.map((db) => {
          if (db.name) {
            return new Promise<boolean>((resolve, reject) => {
              const request = indexedDB.deleteDatabase(db.name as string);
              request.onsuccess = () => resolve(true);
              request.onerror = () => reject(request.error);
            });
          }
          return Promise.resolve(true);
        })
      );
    }
  } catch (error) {
    console.error('Error clearing IndexedDB:', error);
  }
};

export const clearCookies = (): void => {
  try {
    const cookies = document.cookie.split(';');
    cookies.forEach((cookie) => {
      const [name] = cookie.split('=');
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    });
  } catch (error) {
    console.error('Error clearing cookies:', error);
  }
};

export const clearAllData = async (): Promise<void> => {
  clearLocalStorage();
  clearSessionStorage();
  clearCookies();
  await clearBrowserCaches();
  await clearIndexedDB();
};

export const clearAuthData = (): void => {
  try {
    localStorage.removeItem('medicine-reminder-storage');
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

interface ClearCacheWindow extends Window {
  clearAllData?: () => Promise<void>;
  clearAuthData?: () => void;
  clearLocalStorage?: () => void;
  clearSessionStorage?: () => void;
  clearBrowserCaches?: () => Promise<void>;
  clearIndexedDB?: () => Promise<void>;
  clearCookies?: () => void;
}

if (typeof window !== 'undefined') {
  const win = window as ClearCacheWindow;
  win.clearAllData = clearAllData;
  win.clearAuthData = clearAuthData;
  win.clearLocalStorage = clearLocalStorage;
  win.clearSessionStorage = clearSessionStorage;
  win.clearBrowserCaches = clearBrowserCaches;
  win.clearIndexedDB = clearIndexedDB;
  win.clearCookies = clearCookies;
}
