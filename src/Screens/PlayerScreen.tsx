import { useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { useKeepAwake } from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';
import {
  useVideoPlayer,
  VideoView,
} from 'expo-video';
import { SafeAreaView } from 'react-native-safe-area-context';

const speedOptions = [0.5, 1, 1.25, 1.5, 2];
const fitOptions = ['contain', 'cover', 'fill'] as const;

export default function PlayerScreen({
  route,
  navigation,
}: any) {
  useKeepAwake();

  const { video } = route.params;
  const [controlsLocked, setControlsLocked] =
    useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [contentFit, setContentFit] =
    useState<(typeof fitOptions)[number]>('contain');
  const [showSettings, setShowSettings] = useState(false);

  const player = useVideoPlayer(
    video.videoUrl,
    (playerInstance) => {
      playerInstance.timeUpdateEventInterval = 1;
      playerInstance.keepScreenOnWhilePlaying = true;
      playerInstance.play();
    }
  );

  const { isPlaying } = useEvent(
    player,
    'playingChange',
    {
      isPlaying: player.playing,
    }
  );
  const { currentTime, bufferedPosition } = useEvent(
    player,
    'timeUpdate',
    {
      bufferedPosition: player.bufferedPosition,
      currentLiveTimestamp: null,
      currentOffsetFromLive: null,
      currentTime: player.currentTime,
    }
  );
  const { muted } = useEvent(player, 'mutedChange', {
    muted: player.muted,
  });
  const { playbackRate } = useEvent(
    player,
    'playbackRateChange',
    {
      playbackRate: player.playbackRate,
    }
  );

  const duration = Number.isFinite(player.duration)
    ? player.duration
    : 0;
  const progress =
    duration > 0
      ? Math.min(currentTime / duration, 1)
      : 0;
  const buffered =
    duration > 0
      ? Math.min(bufferedPosition / duration, 1)
      : 0;

  const togglePlayback = () => {
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  };

  const toggleMute = () => {
    player.muted = !player.muted;
  };

  const cycleFit = () => {
    const currentIndex = fitOptions.indexOf(contentFit);
    setContentFit(
      fitOptions[(currentIndex + 1) % fitOptions.length]
    );
  };

  const setSpeed = (speed: number) => {
    player.playbackRate = speed;
  };

  const toggleAutoRotate = async () => {
    const nextAutoRotate = !autoRotate;
    setAutoRotate(nextAutoRotate);

    if (nextAutoRotate) {
      await ScreenOrientation.unlockAsync();
    } else {
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP
      );
    }
  };

  const rotateLandscape = async () => {
    await ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE
    );
    setAutoRotate(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.videoShell}>
          <VideoView
            player={player}
            nativeControls={false}
            contentFit={contentFit}
            fullscreenOptions={{
              enable: true,
            }}
            allowsPictureInPicture
            style={styles.video}
          />

          <View style={styles.overlay}>
            {controlsLocked ? (
              <Pressable
                style={styles.lockedButton}
                onPress={() => setControlsLocked(false)}
              >
                <Ionicons
                  name="lock-closed"
                  size={24}
                  color="#ffffff"
                />
                <Text style={styles.lockedText}>
                  Controls locked
                </Text>
              </Pressable>
            ) : (
              <>
                <View style={styles.topBar}>
                  <IconButton
                    icon="chevron-back"
                    onPress={() => navigation.goBack()}
                  />
                  <View style={styles.titleBlock}>
                    <Text
                      style={styles.title}
                      numberOfLines={1}
                    >
                      {video.title}
                    </Text>
                    <Text
                      style={styles.meta}
                      numberOfLines={1}
                    >
                      {[video.folder, video.size]
                        .filter(Boolean)
                        .join(' - ')}
                    </Text>
                  </View>
                  <IconButton
                    icon="settings-outline"
                    onPress={() =>
                      setShowSettings(!showSettings)
                    }
                  />
                </View>

                <View style={styles.centerControls}>
                  <IconButton
                    icon="play-back"
                    size="large"
                    onPress={() => player.seekBy(-10)}
                  />
                  <IconButton
                    icon={isPlaying ? 'pause' : 'play'}
                    size="hero"
                    onPress={togglePlayback}
                  />
                  <IconButton
                    icon="play-forward"
                    size="large"
                    onPress={() => player.seekBy(10)}
                  />
                </View>

                <View style={styles.bottomControls}>
                  <View style={styles.timeRow}>
                    <Text style={styles.timeText}>
                      {formatTime(currentTime)}
                    </Text>
                    <Text style={styles.timeText}>
                      {formatTime(duration)}
                    </Text>
                  </View>

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.bufferedBar,
                        {
                          width: `${buffered * 100}%`,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${progress * 100}%`,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.toolRow}>
                    <IconButton
                      icon={
                        muted
                          ? 'volume-mute'
                          : 'volume-high'
                      }
                      onPress={toggleMute}
                    />
                    <ToolButton
                      label={`${playbackRate}x`}
                      onPress={() =>
                        setSpeed(
                          speedOptions[
                            (speedOptions.indexOf(
                              playbackRate
                            ) +
                              1) %
                              speedOptions.length
                          ] ?? 1
                        )
                      }
                    />
                    <ToolButton
                      label={contentFit}
                      onPress={cycleFit}
                    />
                    <IconButton
                      icon="phone-landscape-outline"
                      onPress={rotateLandscape}
                    />
                    <IconButton
                      icon={
                        autoRotate
                          ? 'sync-outline'
                          : 'phone-portrait-outline'
                      }
                      onPress={toggleAutoRotate}
                    />
                    <IconButton
                      icon="lock-open-outline"
                      onPress={() => setControlsLocked(true)}
                    />
                  </View>
                </View>

                {showSettings ? (
                  <View style={styles.settingsPanel}>
                    <Text style={styles.settingsTitle}>
                      Player settings
                    </Text>
                    <SettingRow label="Speed">
                      {speedOptions.map((speed) => (
                        <Chip
                          key={speed}
                          active={playbackRate === speed}
                          label={`${speed}x`}
                          onPress={() => setSpeed(speed)}
                        />
                      ))}
                    </SettingRow>
                    <SettingRow label="Screen fit">
                      {fitOptions.map((fit) => (
                        <Chip
                          key={fit}
                          active={contentFit === fit}
                          label={fit}
                          onPress={() => setContentFit(fit)}
                        />
                      ))}
                    </SettingRow>
                    <SettingRow label="Display">
                      <Chip
                        active={autoRotate}
                        label="Auto rotate"
                        onPress={toggleAutoRotate}
                      />
                      <Chip
                        active={controlsLocked}
                        label="Lock controls"
                        onPress={() => setControlsLocked(true)}
                      />
                    </SettingRow>
                  </View>
                ) : null}
              </>
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

function IconButton({
  icon,
  onPress,
  size = 'normal',
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  size?: 'normal' | 'large' | 'hero';
}) {
  const buttonStyle =
    size === 'hero'
      ? styles.heroButton
      : size === 'large'
        ? styles.largeButton
        : styles.iconButton;

  return (
    <Pressable
      style={buttonStyle}
      onPress={onPress}
    >
      <Ionicons
        name={icon}
        size={size === 'hero' ? 34 : size === 'large' ? 26 : 20}
        color={size === 'hero' ? '#000000' : '#ffffff'}
      />
    </Pressable>
  );
}

function ToolButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.toolButton}
      onPress={onPress}
    >
      <Text style={styles.toolText}>{label}</Text>
    </Pressable>
  );
}

function SettingRow({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.chipRow}>{children}</View>
    </View>
  );
}

function Chip({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[
        styles.chip,
        active && styles.chipActive,
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.chipText,
          active && styles.chipTextActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '00:00';
  }

  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#000000',
    flex: 1,
  },

  container: {
    backgroundColor: '#000000',
    flex: 1,
  },

  videoShell: {
    backgroundColor: '#000000',
    flex: 1,
  },

  video: {
    height: '100%',
    width: '100%',
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.18)',
    justifyContent: 'space-between',
    padding: 14,
  },

  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },

  titleBlock: {
    flex: 1,
  },

  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },

  meta: {
    color: '#b8b8b8',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },

  centerControls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 24,
    justifyContent: 'center',
  },

  bottomControls: {
    gap: 12,
  },

  iconButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(20,20,20,0.82)',
    borderColor: '#343434',
    borderRadius: 18,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },

  largeButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(20,20,20,0.86)',
    borderColor: '#444444',
    borderRadius: 26,
    borderWidth: 1,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },

  heroButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 36,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },

  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  timeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },

  progressTrack: {
    backgroundColor: '#333333',
    borderRadius: 999,
    height: 6,
    overflow: 'hidden',
  },

  bufferedBar: {
    backgroundColor: '#777777',
    height: '100%',
    position: 'absolute',
  },

  progressBar: {
    backgroundColor: '#ffffff',
    height: '100%',
    position: 'absolute',
  },

  toolRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  toolButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(20,20,20,0.86)',
    borderColor: '#343434',
    borderRadius: 18,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    minWidth: 62,
    paddingHorizontal: 10,
  },

  toolText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'capitalize',
  },

  settingsPanel: {
    backgroundColor: 'rgba(0,0,0,0.92)',
    borderColor: '#303030',
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
    padding: 14,
  },

  settingsTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
  },

  settingRow: {
    gap: 8,
  },

  settingLabel: {
    color: '#999999',
    fontSize: 12,
    fontWeight: '800',
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    borderColor: '#444444',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  chipActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },

  chipText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'capitalize',
  },

  chipTextActive: {
    color: '#000000',
  },

  lockedButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.78)',
    borderColor: '#333333',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginTop: 28,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },

  lockedText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
});
