import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useNetworkState } from 'expo-network';
import { SafeAreaView } from 'react-native-safe-area-context';

import VideoCard from '../Components/VideoCard';
import { logoutUser } from '../Services/authApi';
import {
  getBackendBaseUrl,
  getOnlineVideos,
  syncDriveVideos,
  type VideoSource,
} from '../Services/videosApi';

type LibraryVideo = VideoSource & {
  folder?: string;
  id: string;
  title: string;
  videoUrl?: string;
  size?: string;
  duration?: string;
  type?: 'file' | 'drive';
};

type HomeTab = 'offline' | 'online';

export default function HomeScreen({
  navigation,
}: any) {
  const networkState = useNetworkState();
  const [activeTab, setActiveTab] =
    useState<HomeTab>('offline');
  const [query, setQuery] = useState('');
  const [deviceVideos, setDeviceVideos] = useState<
    LibraryVideo[]
  >([]);
  const [onlineVideos, setOnlineVideos] = useState<
    VideoSource[]
  >([]);
  const [isLoadingVideos, setIsLoadingVideos] =
    useState(false);
  const [isLoadingOnlineVideos, setIsLoadingOnlineVideos] =
    useState(false);
  const [onlineError, setOnlineError] = useState<
    string | null
  >(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const isOffline = networkState.isConnected === false;
  const visibleTab = isOffline ? 'offline' : activeTab;

  const loadDeviceVideos = useCallback(async () => {
    setIsLoadingVideos(true);

    const result = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: true,
      type: 'video/*',
    });

    if (result.canceled) {
      setIsLoadingVideos(false);
      return;
    }

    setDeviceVideos(
      result.assets.map((asset, index) => ({
        folder: 'Device Videos',
        id: asset.uri ?? `device-${index}`,
        title: asset.name,
        videoUrl: asset.uri,
        size: formatFileSize(asset.size),
        type: 'file',
      }))
    );
    setIsLoadingVideos(false);
  }, []);

  const loadOnlineVideos = useCallback(async () => {
    setIsLoadingOnlineVideos(true);
    setOnlineError(null);

    try {
      setOnlineVideos(await getOnlineVideos());
    } catch (error) {
      setOnlineVideos([]);
      const message =
        error instanceof Error
          ? error.message
          : 'Could not load videos';
      setOnlineError(message);
    } finally {
      setIsLoadingOnlineVideos(false);
    }
  }, []);

  const syncFromDrive = useCallback(async () => {
    setIsSyncing(true);
    setOnlineError(null);

    try {
      const result = await syncDriveVideos();

      Alert.alert(
        'Drive Sync Complete',
        `Found ${result.totalInDrive} videos in Drive.\n` +
          `Added: ${result.added} new\n` +
          `Removed: ${result.removed} deleted\n` +
          `Total in library: ${result.totalInDb}`
      );

      // Refresh the video list after sync
      setOnlineVideos(await getOnlineVideos());
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Sync failed';
      Alert.alert('Sync Failed', message);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logoutUser();
            navigation.replace('Login');
          },
        },
      ]
    );
  }, [navigation]);

  // Auto-sync from Drive when going online
  useEffect(() => {
    if (!isOffline) {
      syncFromDrive();
    }
  }, [isOffline, syncFromDrive]);

  const activeVideos =
    visibleTab === 'online' ? onlineVideos : deviceVideos;

  const filteredVideos = useMemo(
    () =>
      activeVideos.filter((video) =>
        `${video.folder ?? ''} ${video.title}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      ),
    [activeVideos, query]
  );

  const openVideo = (video: LibraryVideo) => {
    if (!video.videoUrl) {
      Alert.alert(
        'Video link missing',
        'This video does not include a playable URL or Google Drive file ID yet.'
      );
      return;
    }

    navigation.navigate('Player', {
      video,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.brand}>
              Midnight Cinema
            </Text>
            <Text style={styles.subtitle}>
              {isOffline
                ? 'Offline mode: device videos only'
                : 'Stream your Google Drive videos'}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.statusPill}>
              <Ionicons
                name={
                  isOffline
                    ? 'cloud-offline-outline'
                    : 'wifi-outline'
                }
                size={14}
                color="#ffffff"
              />
              <Text style={styles.statusText}>
                {isOffline ? 'Offline' : 'Online'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <Ionicons
                name="log-out-outline"
                size={18}
                color="#ff4d4d"
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons
            name="search"
            size={18}
            color="#999999"
          />
          <TextInput
            placeholder={
              visibleTab === 'online'
                ? 'Search Drive videos...'
                : 'Search device videos...'
            }
            placeholderTextColor="#777777"
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {visibleTab === 'online'
                ? 'Google Drive'
                : 'Device Videos'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {visibleTab === 'online'
                ? isSyncing
                  ? 'Syncing with Google Drive...'
                  : `${onlineVideos.length} videos synced`
                : `${deviceVideos.length} videos selected`}
            </Text>
          </View>

          {visibleTab === 'offline' ? (
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={loadDeviceVideos}
              activeOpacity={0.8}
            >
              <Ionicons
                name="folder-open-outline"
                size={17}
                color="#000000"
              />
              <Text style={styles.refreshText}>
                Browse
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.onlineButtons}>
              <TouchableOpacity
                style={[
                  styles.syncDriveButton,
                  isSyncing && styles.disabled,
                ]}
                onPress={syncFromDrive}
                activeOpacity={0.8}
                disabled={isSyncing}
              >
                <Ionicons
                  name="cloud-download-outline"
                  size={17}
                  color="#ffffff"
                />
                <Text style={styles.syncDriveText}>
                  {isSyncing ? 'Syncing...' : 'Sync'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={loadOnlineVideos}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="refresh"
                  size={17}
                  color="#000000"
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {visibleTab === 'online' && onlineError ? (
          <View style={styles.errorBanner}>
            <Ionicons
              name="alert-circle-outline"
              size={17}
              color="#ffffff"
            />
            <Text style={styles.errorText}>
              {onlineError}
            </Text>
          </View>
        ) : null}

        <FlatList
          data={filteredVideos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <VideoCard
              folder={item.folder}
              title={item.title}
              size={item.size ?? item.description}
              duration={item.duration}
              type={item.type}
              onPress={() => openVideo(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              isLoading={isLoadingVideos}
              isLoadingOnline={isLoadingOnlineVideos || isSyncing}
              tab={visibleTab}
              onRetry={
                visibleTab === 'online'
                  ? syncFromDrive
                  : loadDeviceVideos
              }
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />

        <View style={styles.tabBar}>
          <TabButton
            active={visibleTab === 'offline'}
            icon="phone-portrait-outline"
            label="Device"
            onPress={() => setActiveTab('offline')}
          />
          <TabButton
            active={visibleTab === 'online'}
            disabled={isOffline}
            icon="logo-google"
            label="Drive"
            onPress={() => setActiveTab('online')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function EmptyState({
  isLoading,
  isLoadingOnline,
  onRetry,
  tab,
}: {
  isLoading: boolean;
  isLoadingOnline: boolean;
  onRetry: () => void;
  tab: HomeTab;
}) {
  const loading = tab === 'online' ? isLoadingOnline : isLoading;

  return (
    <View style={styles.emptyState}>
      <Ionicons
        name={
          loading
            ? 'cloud-download-outline'
            : tab === 'online'
              ? 'cloud-offline-outline'
              : 'film-outline'
        }
        size={38}
        color="#555555"
      />
      <Text style={styles.emptyTitle}>
        {loading
          ? tab === 'offline'
            ? 'Opening file picker...'
            : 'Syncing with Google Drive...'
          : 'No videos found'}
      </Text>
      <Text style={styles.emptyCopy}>
        {tab === 'online'
          ? 'Upload videos to your Google Drive folder and tap Sync.'
          : 'Tap Browse to pick videos from your device.'}
      </Text>
      {!loading ? (
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={onRetry}
          activeOpacity={0.8}
        >
          <Text style={styles.emptyButtonText}>
            {tab === 'online' ? 'Sync from Drive' : 'Browse Files'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function TabButton({
  active,
  disabled,
  icon,
  label,
  onPress,
}: {
  active: boolean;
  disabled?: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={disabled}
      style={[
        styles.tabItem,
        active && styles.tabItemActive,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
    >
      <Ionicons
        name={icon}
        size={22}
        color={active ? '#000000' : '#ffffff'}
      />
      <Text
        style={[
          styles.tabText,
          active && styles.tabTextActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function formatFileSize(size?: number) {
  if (!size || !Number.isFinite(size)) {
    return undefined;
  }

  if (size < 1024 * 1024) {
    return `${Math.round(size / 1024)} KB`;
  }

  return `${Math.round(size / (1024 * 1024))} MB`;
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#000000',
    flex: 1,
  },

  screen: {
    backgroundColor: '#000000',
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
  },

  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },

  headerLeft: {
    flex: 1,
  },

  headerRight: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  brand: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },

  subtitle: {
    color: '#888888',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },

  statusPill: {
    alignItems: 'center',
    backgroundColor: '#111111',
    borderColor: '#282828',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },

  statusText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },

  logoutButton: {
    alignItems: 'center',
    backgroundColor: '#1a0a0a',
    borderColor: '#3d1515',
    borderRadius: 999,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },

  searchBox: {
    alignItems: 'center',
    backgroundColor: '#101010',
    borderColor: '#262626',
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
    paddingHorizontal: 12,
  },

  searchInput: {
    color: '#ffffff',
    flex: 1,
    fontSize: 14,
    height: 48,
  },

  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },

  sectionSubtitle: {
    color: '#888888',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },

  refreshButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  refreshText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '900',
  },

  onlineButtons: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },

  syncDriveButton: {
    alignItems: 'center',
    backgroundColor: '#1a73e8',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  syncDriveText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },

  listContent: {
    paddingBottom: 104,
  },

  errorBanner: {
    alignItems: 'center',
    backgroundColor: '#2b1515',
    borderColor: '#5a2929',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  errorText: {
    color: '#ffffff',
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },

  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 70,
  },

  emptyTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 12,
  },

  emptyCopy: {
    color: '#888888',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },

  emptyButton: {
    backgroundColor: '#ffffff',
    borderRadius: 999,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },

  emptyButtonText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: '900',
  },

  tabBar: {
    alignItems: 'center',
    backgroundColor: '#050505',
    borderColor: '#242424',
    borderRadius: 18,
    borderWidth: 1,
    bottom: 12,
    flexDirection: 'row',
    gap: 8,
    height: 62,
    left: 12,
    padding: 6,
    position: 'absolute',
    right: 12,
  },

  tabItem: {
    alignItems: 'center',
    borderRadius: 13,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    height: '100%',
    justifyContent: 'center',
  },

  tabItemActive: {
    backgroundColor: '#ffffff',
  },

  tabText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },

  tabTextActive: {
    color: '#000000',
  },

  disabled: {
    opacity: 0.4,
  },
});
