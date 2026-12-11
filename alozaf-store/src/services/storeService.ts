/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  increment,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS, DEFAULT_STARTER_APPS } from '../data/defaultStoreData';
import { AppFormInput, AppItem, SiteSettings } from '../types/store';

const APPS_COLLECTION = 'apps';
const SETTINGS_DOC_REF = doc(db, 'settings', 'storeConfig');

// Client-side image compression for gallery uploads (max 256x256, WebP/JPEG quality ~0.8, < 200KB)
export async function compressImageFile(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Please choose an image smaller than 5 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) {
        reject(new Error('Invalid image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Could not load image for compression.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 256;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize canvas context.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Export as WebP or JPEG with 0.8 quality
        const compressedDataUrl = canvas.toDataURL('image/webp', 0.8);
        resolve(compressedDataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// Simple password hashing using Web Crypto subtle digest (SHA-256 with salt)
export async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(password + salt);
  const hashBuf = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuf));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateRandomSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Session Token helpers using sessionStorage
const TOKEN_STORAGE_KEY = 'alozaf_admin_token';
const USER_STORAGE_KEY = 'alozaf_admin_user';

export function getStoredSession(): { token: string | null; username: string | null } {
  try {
    return {
      token: sessionStorage.getItem(TOKEN_STORAGE_KEY),
      username: sessionStorage.getItem(USER_STORAGE_KEY),
    };
  } catch {
    return { token: null, username: null };
  }
}

export function setStoredSession(token: string, username: string) {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    sessionStorage.setItem(USER_STORAGE_KEY, username);
  } catch {}
}

export function clearStoredSession() {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
  } catch {}
}

// Initialize Firestore with default apps and settings if empty
export async function initializeFirestoreIfNeeded(): Promise<{ apps: AppItem[]; settings: SiteSettings }> {
  const settingsSnap = await getDoc(SETTINGS_DOC_REF);
  let settings: SiteSettings = DEFAULT_SITE_SETTINGS;
  let adminCredential = null;

  if (settingsSnap.exists()) {
    const data = settingsSnap.data();
    settings = { ...DEFAULT_SITE_SETTINGS, ...(data.settings || {}) };
    adminCredential = data.adminCredential || null;
  }

  if (!adminCredential) {
    const salt = generateRandomSalt();
    const passwordHash = await hashPassword('admin123', salt);
    adminCredential = {
      username: 'admin',
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(
      SETTINGS_DOC_REF,
      {
        settings,
        adminCredential,
      },
      { merge: true }
    );
  }

  const appsCol = collection(db, APPS_COLLECTION);
  const appsSnap = await getDocs(appsCol);
  let apps: AppItem[] = [];

  if (appsSnap.empty) {
    const batch = writeBatch(db);
    for (const appItem of DEFAULT_STARTER_APPS) {
      const docRef = doc(collection(db, APPS_COLLECTION), appItem.id);
      batch.set(docRef, appItem);
      apps.push(appItem);
    }
    await batch.commit();
  } else {
    appsSnap.forEach((d) => {
      const data = d.data() as AppItem;
      apps.push({
        id: d.id,
        name: data.name || 'Unnamed App',
        category: data.category === 'Games' ? 'Games' : 'Tools',
        installUrl: data.installUrl || '',
        iconUrl: data.iconUrl || '',
        description: data.description || '',
        badge: data.badge || '',
        version: data.version || '1.0.0',
        developer: data.developer || 'Independent',
        installCount: typeof data.installCount === 'number' ? data.installCount : 100,
      });
    });
  }

  return { apps, settings };
}

// Real-time subscriptions
export function subscribeToStore(
  onData: (data: { apps: AppItem[]; settings: SiteSettings }) => void,
  onError?: (err: Error) => void
) {
  let isInitial = true;
  let latestApps: AppItem[] = DEFAULT_STARTER_APPS;
  let latestSettings: SiteSettings = DEFAULT_SITE_SETTINGS;
  let initialized = false;

  // Ensure initialization first
  initializeFirestoreIfNeeded()
    .then((initial) => {
      latestApps = initial.apps;
      latestSettings = initial.settings;
      initialized = true;
      onData({ apps: latestApps, settings: latestSettings });
    })
    .catch((err) => {
      console.error('Initialization error:', err);
      if (onError) onError(err);
    });

  // Subscribe to settings
  const unsubSettings = onSnapshot(
    SETTINGS_DOC_REF,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        latestSettings = { ...DEFAULT_SITE_SETTINGS, ...(data.settings || {}) };
        if (initialized) {
          onData({ apps: latestApps, settings: latestSettings });
        }
      }
    },
    (err) => {
      console.error('Settings snapshot error:', err);
    }
  );

  // Subscribe to apps collection
  const appsCol = collection(db, APPS_COLLECTION);
  const unsubApps = onSnapshot(
    appsCol,
    (snapshot) => {
      const apps: AppItem[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as AppItem;
        apps.push({
          id: d.id,
          name: data.name || 'Unnamed App',
          category: data.category === 'Games' ? 'Games' : 'Tools',
          installUrl: data.installUrl || '',
          iconUrl: data.iconUrl || '',
          description: data.description || '',
          badge: data.badge || '',
          version: data.version || '1.0.0',
          developer: data.developer || 'Independent',
          installCount: typeof data.installCount === 'number' ? data.installCount : 100,
        });
      });

      latestApps = apps;
      if (initialized) {
        onData({ apps: latestApps, settings: latestSettings });
      }
    },
    (err) => {
      console.error('Apps snapshot error:', err);
      if (onError && isInitial) {
        isInitial = false;
        onError(err);
      }
    }
  );

  return () => {
    unsubSettings();
    unsubApps();
  };
}

// Record install count increment in Firestore
export async function recordInstallFirestore(appId: string): Promise<void> {
  const docRef = doc(db, APPS_COLLECTION, appId);
  await updateDoc(docRef, {
    installCount: increment(1),
  });
}

// Admin status & Auth
export async function checkAdminConfigured(): Promise<{ isConfigured: boolean }> {
  const snap = await getDoc(SETTINGS_DOC_REF);
  if (!snap.exists()) return { isConfigured: false };
  const data = snap.data();
  return { isConfigured: Boolean(data.adminCredential) };
}

export async function setupInitialAdminFirestore(
  username: string,
  password: string
): Promise<{ token: string; username: string }> {
  const salt = generateRandomSalt();
  const passwordHash = await hashPassword(password, salt);
  const adminCredential = {
    username: username.trim(),
    salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };

  await setDoc(
    SETTINGS_DOC_REF,
    {
      adminCredential,
    },
    { merge: true }
  );

  const token = crypto.randomUUID();
  setStoredSession(token, adminCredential.username);
  return { token, username: adminCredential.username };
}

export async function loginAdminFirestore(
  username: string,
  password: string
): Promise<{ token: string; username: string }> {
  const snap = await getDoc(SETTINGS_DOC_REF);
  if (!snap.exists()) {
    throw new Error('Admin credentials not initialized.');
  }
  const data = snap.data();
  const cred = data.adminCredential;
  if (!cred || !cred.username || !cred.salt || !cred.passwordHash) {
    throw new Error('Admin credentials not found.');
  }

  if (cred.username !== username.trim()) {
    throw new Error('Invalid username or password.');
  }

  const hash = await hashPassword(password, cred.salt);
  if (hash !== cred.passwordHash) {
    throw new Error('Invalid username or password.');
  }

  const token = crypto.randomUUID();
  setStoredSession(token, cred.username);
  return { token, username: cred.username };
}

export async function updateAdminCredentialsFirestore(
  currentPassword: string,
  newUsername: string,
  newPassword: string
): Promise<{ token: string; username: string }> {
  const snap = await getDoc(SETTINGS_DOC_REF);
  if (!snap.exists()) {
    throw new Error('Admin credentials not initialized.');
  }
  const data = snap.data();
  const cred = data.adminCredential;
  if (!cred) {
    throw new Error('Admin credentials not found.');
  }

  const currentHash = await hashPassword(currentPassword, cred.salt);
  if (currentHash !== cred.passwordHash) {
    throw new Error('Current password is incorrect.');
  }

  const salt = generateRandomSalt();
  const passwordHash = await hashPassword(newPassword, salt);
  const updatedCred = {
    username: newUsername.trim(),
    salt,
    passwordHash,
    updatedAt: new Date().toISOString(),
  };

  await setDoc(
    SETTINGS_DOC_REF,
    {
      adminCredential: updatedCred,
    },
    { merge: true }
  );

  const token = crypto.randomUUID();
  setStoredSession(token, updatedCred.username);
  return { token, username: updatedCred.username };
}

// App CRUD operations in Firestore
export async function createAppFirestore(input: AppFormInput): Promise<void> {
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const id = `${slug || 'app'}-${crypto.randomUUID().slice(0, 6)}`;
  const docRef = doc(db, APPS_COLLECTION, id);
  const newItem: AppItem = {
    id,
    name: input.name.trim(),
    category: input.category,
    installUrl: input.installUrl.trim(),
    iconUrl: input.iconUrl.trim(),
    description: input.description.trim(),
    badge: input.badge,
    version: input.version.trim() || '1.0.0',
    developer: input.developer.trim() || 'Independent',
    installCount: 150,
  };
  await setDoc(docRef, newItem);
}

export async function updateAppFirestore(appId: string, input: AppFormInput): Promise<void> {
  const docRef = doc(db, APPS_COLLECTION, appId);
  const docSnap = await getDoc(docRef);
  const existing = docSnap.exists() ? (docSnap.data() as AppItem) : { installCount: 100 };

  const updated: Partial<AppItem> = {
    name: input.name.trim(),
    category: input.category,
    installUrl: input.installUrl.trim(),
    iconUrl: input.iconUrl.trim(),
    description: input.description.trim(),
    badge: input.badge,
    version: input.version.trim() || '1.0.0',
    developer: input.developer.trim() || 'Independent',
    installCount: typeof existing.installCount === 'number' ? existing.installCount : 100,
  };
  await updateDoc(docRef, updated);
}

export async function deleteAppFirestore(appId: string): Promise<void> {
  const docRef = doc(db, APPS_COLLECTION, appId);
  await deleteDoc(docRef);
}

// Settings update in Firestore
export async function saveSiteSettingsFirestore(nextSettings: SiteSettings): Promise<void> {
  await setDoc(
    SETTINGS_DOC_REF,
    {
      settings: nextSettings,
    },
    { merge: true }
  );
}

export async function resetSiteSettingsFirestore(): Promise<SiteSettings> {
  await setDoc(
    SETTINGS_DOC_REF,
    {
      settings: DEFAULT_SITE_SETTINGS,
    },
    { merge: true }
  );
  return DEFAULT_SITE_SETTINGS;
}
