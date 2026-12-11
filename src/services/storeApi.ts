/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppFormInput, AppItem, SiteSettings } from '../types/store';
import {
  compressImageFile,
  checkAdminConfigured,
  setupInitialAdminFirestore,
  loginAdminFirestore,
  updateAdminCredentialsFirestore,
  createAppFirestore,
  updateAppFirestore,
  deleteAppFirestore,
  saveSiteSettingsFirestore,
  resetSiteSettingsFirestore,
  recordInstallFirestore,
  getStoredSession,
  initializeFirestoreIfNeeded,
} from './storeService';

export interface AdminStatusResponse {
  isConfigured: boolean;
  envOverrideActive: boolean;
  authenticated: boolean;
  username: string | null;
}

export interface StoreSnapshotResponse {
  apps: AppItem[];
  settings: SiteSettings;
}

export async function fetchStoreData(): Promise<StoreSnapshotResponse> {
  return await initializeFirestoreIfNeeded();
}

export async function recordInstall(appId: string): Promise<{ success: boolean; apps: AppItem[] }> {
  await recordInstallFirestore(appId);
  const snapshot = await initializeFirestoreIfNeeded();
  return { success: true, apps: snapshot.apps };
}

export async function fetchAdminStatus(token: string | null): Promise<AdminStatusResponse> {
  const session = getStoredSession();
  const configured = await checkAdminConfigured();
  const isAuthenticated = Boolean(token && session.token && token === session.token);

  return {
    isConfigured: configured.isConfigured,
    envOverrideActive: false,
    authenticated: isAuthenticated,
    username: isAuthenticated ? session.username : null,
  };
}

export async function setupInitialAdmin(
  username: string,
  password: string
): Promise<{ token: string; username: string }> {
  return await setupInitialAdminFirestore(username, password);
}

export async function loginAdmin(
  username: string,
  password: string
): Promise<{ token: string; username: string }> {
  return await loginAdminFirestore(username, password);
}

export async function updateAdminCredentials(
  token: string,
  currentPassword: string,
  newUsername: string,
  newPassword: string
): Promise<{ token: string; username: string }> {
  const session = getStoredSession();
  if (!token || !session.token || token !== session.token) {
    throw new Error('Session expired. Please sign in again.');
  }
  return await updateAdminCredentialsFirestore(currentPassword, newUsername, newPassword);
}

export async function uploadImageFromFile(_token: string, file: File): Promise<string> {
  return await compressImageFile(file);
}

export async function createApp(
  token: string,
  input: AppFormInput
): Promise<{ app: AppItem; apps: AppItem[] }> {
  const session = getStoredSession();
  if (!token || !session.token || token !== session.token) {
    throw new Error('Session expired. Please sign in again.');
  }
  await createAppFirestore(input);
  const snapshot = await initializeFirestoreIfNeeded();
  // Find newly created or return first
  const app = snapshot.apps[0] || ({ id: 'new', ...input, installCount: 150 } as AppItem);
  return { app, apps: snapshot.apps };
}

export async function updateApp(
  token: string,
  appId: string,
  input: AppFormInput
): Promise<{ app: AppItem; apps: AppItem[] }> {
  const session = getStoredSession();
  if (!token || !session.token || token !== session.token) {
    throw new Error('Session expired. Please sign in again.');
  }
  await updateAppFirestore(appId, input);
  const snapshot = await initializeFirestoreIfNeeded();
  const app = snapshot.apps.find((a) => a.id === appId) || ({ id: appId, ...input, installCount: 100 } as AppItem);
  return { app, apps: snapshot.apps };
}

export async function deleteApp(token: string, appId: string): Promise<{ apps: AppItem[] }> {
  const session = getStoredSession();
  if (!token || !session.token || token !== session.token) {
    throw new Error('Session expired. Please sign in again.');
  }
  await deleteAppFirestore(appId);
  const snapshot = await initializeFirestoreIfNeeded();
  return { apps: snapshot.apps };
}

export async function saveSiteSettings(
  token: string,
  settings: SiteSettings
): Promise<{ settings: SiteSettings }> {
  const session = getStoredSession();
  if (!token || !session.token || token !== session.token) {
    throw new Error('Session expired. Please sign in again.');
  }
  await saveSiteSettingsFirestore(settings);
  return { settings };
}

export async function resetSiteSettings(token: string): Promise<{ settings: SiteSettings }> {
  const session = getStoredSession();
  if (!token || !session.token || token !== session.token) {
    throw new Error('Session expired. Please sign in again.');
  }
  const settings = await resetSiteSettingsFirestore();
  return { settings };
}
