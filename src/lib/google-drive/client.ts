import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const TOKEN_KEY = '@allbooks/drive_token';

const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
};

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: string;
}

export async function getDriveToken(): Promise<string | null> {
  const stored = await AsyncStorage.getItem(TOKEN_KEY);
  if (!stored) return null;
  const { accessToken, expiresAt, refreshToken } = JSON.parse(stored);
  if (Date.now() < expiresAt - 60_000) return accessToken;
  return refreshDriveToken(refreshToken);
}

export async function saveDriveToken(token: AuthSession.TokenResponse): Promise<void> {
  await AsyncStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
      expiresAt: Date.now() + (token.expiresIn ?? 3600) * 1000,
    })
  );
}

async function refreshDriveToken(refreshToken: string): Promise<string | null> {
  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }).toString(),
    });
    const data = await res.json();
    if (data.access_token) {
      await AsyncStorage.setItem(
        TOKEN_KEY,
        JSON.stringify({
          accessToken: data.access_token,
          refreshToken,
          expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
        })
      );
      return data.access_token;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function listEpubsInFolder(folderId: string): Promise<DriveFile[]> {
  const token = await getDriveToken();
  if (!token) throw new Error('Not authenticated with Google Drive');

  const query = `'${folderId}' in parents and mimeType='application/epub+zip' and trashed=false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,modifiedTime,size)&pageSize=100`;

  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Drive API error: ${res.status}`);
  const data = await res.json();
  return data.files ?? [];
}

export async function downloadDriveFile(fileId: string, destPath: string): Promise<string> {
  const token = await getDriveToken();
  if (!token) throw new Error('Not authenticated with Google Drive');

  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const result = await FileSystem.downloadAsync(downloadUrl, destPath, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return result.uri;
}

export async function createDriveFolder(name: string): Promise<string> {
  const token = await getDriveToken();
  if (!token) throw new Error('Not authenticated with Google Drive');

  const res = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const data = await res.json();
  return data.id;
}

export function useGoogleAuth() {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'allbooks' });
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      scopes: [DRIVE_SCOPE, 'profile', 'email'],
      redirectUri,
    },
    discovery
  );
  return { request, response, promptAsync };
}
