import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { useNetworkState } from 'expo-network';
import { SafeAreaView } from 'react-native-safe-area-context';

import VideoCard from '../Components/VideoCard';
import { googleDriveVideos } from '../Data/videos';

type LibraryVideo = {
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
  const [permissionStatus, setPermissionStatus] =
    useState<'loading' | 'granted' | 'denied'>('loading');
  const [isLoadingVideos, setIsLoadingVideos] =
    useState(false);

  const isOffline = networkState.isConnected === false;
  const visibleTab = isOffline ? 'offline' : activeTab;

  const loadDeviceVideos = useCallback(async () => {
    setIsLoadingVideos(true);

    const permission =
      await MediaLibrary.requestPermissionsAsync(false, [
        'video',
      ]);

    if (permission.status !== 'granted') {
      setPermissionStatus('denied');
      setIsLoadingVideos(false);
      return;
    }

    setPermissionStatus('granted');

    const page = await MediaLibrary.getAssetsAsync({
      first: 100,
      mediaType: 'video',
      sortBy: [['creationTime', false]],
    });

    setDeviceVideos(
      page.assets.map((asset) => ({
        folder: asset.albumId
          ? `Device album ${asset.albumId}`
          : 'Device video folder',
        id: asset.id,
        title: asset.filename,
        videoUrl: asset.uri,
        duration: formatDuration(asset.duration),
        size: `${asset.width}x${asset.height}`,
        type: 'file',
      }))
    );
    setIsLoadingVideos(false);
  }, []);

  useEffect(() => {
    loadDeviceVideos();
  }, [loadDeviceVideos]);

  const onlineVideos = useMemo(
    () =>
      googleDriveVideos.map((video) => ({
        ...video,
        type: 'drive' as const,
      })),
    []
  );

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
          <View>
            <Text style={styles.brand}>
              Midnight Cinema
            </Text>
            <Text style={styles.subtitle}>
              {isOffline
                ? 'Offline mode: device videos only'
                : 'Device library and online playlist'}
            </Text>
          </View>

          <View style={styles.statusPill}>
            <Ionicons
              name={
                isOffline
                  ? 'cloud-offline-outline'
                  : 'wifi-outline'
              }
              size={16}
              color="#ffffff"
            />
            <Text style={styles.statusText}>
              {isOffline ? 'Offline' : 'Online'}
            </Text>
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
                ? 'Search online playlist...'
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
                ? 'Online Playlist'
                : 'Offline Library'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {visibleTab === 'online'
                ? 'Videos from your online movie list'
                : 'Videos found on this device'}
            </Text>
          </View>

          {visibleTab === 'offline' ? (
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={loadDeviceVideos}
              activeOpacity={0.8}
            >
              <Ionicons
                name="refresh"
                size={17}
                color="#000000"
              />
              <Text style={styles.refreshText}>
                Scan
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <FlatList
          data={filteredVideos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <VideoCard
              folder={item.folder}
              title={item.title}
              size={item.size}
              duration={item.duration}
              type={item.type}
              onPress={() => openVideo(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              isLoading={isLoadingVideos}
              permissionStatus={permissionStatus}
              tab={visibleTab}
              onRetry={loadDeviceVideos}
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />

        <View style={styles.tabBar}>
          <TabButton
            active={visibleTab === 'offline'}
            icon="phone-portrait-outline"
            label="Offline"
            onPress={() => setActiveTab('offline')}
          />
          <TabButton
            active={visibleTab === 'online'}
            disabled={isOffline}
            icon="cloud-outline"
            label="Online"
            onPress={() => setActiveTab('online')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function EmptyState({
  isLoading,
  onRetry,
  permissionStatus,
  tab,
}: {
  isLoading: boolean;
  onRetry: () => void;
  permissionStatus: 'loading' | 'granted' | 'denied';
  tab: HomeTab;
}) {
  const isDenied = tab === 'offline' && permissionStatus === 'denied';

  return (
    <View style={styles.emptyState}>
      <Ionicons
        name={
          isDenied
            ? 'lock-closed-outline'
            : 'videocam-off-outline'
        }
        size={38}
        color="#555555"
      />
      <Text style={styles.emptyTitle}>
        {isLoading
          ? 'Scanning videos...'
          : isDenied
            ? 'Permission needed'
            : 'No videos found'}
      </Text>
      <Text style={styles.emptyCopy}>
        {isDenied
          ? 'Allow video access so the offline library can show device folders and files.'
          : tab === 'online'
            ? 'Add online video links in src/Data/videos.ts.'
            : 'No device videos were found yet.'}
      </Text>
      {tab === 'offline' ? (
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={onRetry}
          activeOpacity={0.8}
        >
          <Text style={styles.emptyButtonText}>
            Try again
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

function formatDuration(seconds?: number) {
  if (!seconds || !Number.isFinite(seconds)) {
    return '00:00';
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(
      2,
      '0'
    )}:${String(remainingSeconds).padStart(2, '0')}`;
  }

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`;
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

  listContent: {
    paddingBottom: 104,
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
