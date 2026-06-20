import axios from 'axios';

import { getAuthToken } from './authApi';
import { API_URL, getBackendBaseUrl } from './apiConfig';

export { getBackendBaseUrl };

export type VideoSource = {
  description?: string;
  duration?: string;
  folder?: string;
  id: string;
  size?: string;
  title: string;
  type?: 'file' | 'drive';
  videoUrl?: string;
};

type BackendVideo = Partial<{
  _id: string;
  category: string;
  description: string;
  driveFileId: string;
  duration: number | string;
  fileSize: number | string;
  folder: string;
  id: number | string;
  name: string;
  path: string;
  size: number | string;
  title: string;
  url: string;
  videoUrl: string;
}>;

const videosClient = axios.create({
  baseURL: API_URL,
  headers: {
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 30000,
});

export async function getOnlineVideos() {
  const token = await getAuthToken();
  const requestConfig = {
    headers: {
      'ngrok-skip-browser-warning': 'true',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };
  const response = await videosClient
    .get('/api/videos', requestConfig)
    .catch(() => videosClient.get('/videos', requestConfig));
  const data = Array.isArray(response.data)
    ? response.data
    : response.data?.videos;

  if (!Array.isArray(data)) {
    throw new Error('Videos response did not include a videos list.');
  }

  const videos = data
    .map((v: BackendVideo) => normalizeVideo(v, token))
    .filter((video): video is VideoSource => Boolean(video));

  return videos;
}

export type SyncResult = {
  totalInDrive: number;
  added: number;
  removed: number;
  totalInDb: number;
};

/**
 * Tells the backend to scan the Google Drive folder and sync all
 * new / removed videos into the database. Returns sync stats.
 */
export async function syncDriveVideos(): Promise<SyncResult> {
  const token = await getAuthToken();

  if (!token) {
    throw new Error('Not logged in. Please logout and login again.');
  }

  try {
    const response = await videosClient.post(
      '/api/videos/sync',
      {},
      {
        headers: {
          'ngrok-skip-browser-warning': 'true',
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return {
      totalInDrive: response.data.totalInDrive ?? 0,
      added: response.data.added ?? 0,
      removed: response.data.removed ?? 0,
      totalInDb: response.data.totalInDb ?? 0,
    };
  } catch (error: any) {
    const status = error?.response?.status;
    const serverMsg = error?.response?.data?.message;
    throw new Error(
      serverMsg ?? `Sync failed (${status ?? 'network error'}): ${error.message}`
    );
  }
}



function normalizeVideo(video: BackendVideo, token?: string | null): VideoSource | null {
  const videoUrl =
    video.videoUrl ??
    video.url ??
    buildStreamUrl(video.driveFileId, token);
  const title = video.title ?? video.name;
  const id = video.id ?? video._id ?? video.driveFileId ?? videoUrl;

  if (!title || !id) {
    return null;
  }

  return {
    description: video.description,
    duration: formatDuration(video.duration),
    folder:
      video.folder ??
      video.path ??
      video.category ??
      'Google Drive',
    id: String(id),
    size: formatSize(video.size ?? video.fileSize),
    title,
    type: 'drive' as const,
    videoUrl,
  };
}

/**
 * Builds a stream URL that goes through the backend proxy.
 * The token is passed as a query param so expo-video can authenticate.
 */
function buildStreamUrl(fileId?: string, token?: string | null) {
  if (!fileId || fileId === 'YOUR_GOOGLE_DRIVE_FILE_ID') {
    return undefined;
  }

  const base = `${API_URL}/api/videos/stream/${fileId}`;
  return token ? `${base}?token=${token}` : base;
}

function formatDuration(duration?: number | string) {
  if (duration === undefined || duration === '') {
    return undefined;
  }

  if (typeof duration === 'string') {
    return duration;
  }

  const totalSeconds = Math.floor(duration);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatSize(size?: number | string) {
  if (size === undefined || size === '') {
    return undefined;
  }

  if (typeof size === 'string') {
    return size;
  }

  if (size < 1024 * 1024) {
    return `${Math.round(size / 1024)} KB`;
  }

  return `${Math.round(size / (1024 * 1024))} MB`;
}
