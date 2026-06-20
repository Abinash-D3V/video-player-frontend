import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

export default function VideoCard({
  title,
  size,
  duration,
  folder,
  type = 'file',
  onPress,
}: {
  title: string;
  size?: string;
  duration?: string;
  folder?: string;
  type?: 'file' | 'folder' | 'drive';
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
    >
      <View style={styles.iconBox}>
        <Ionicons
          name={getIconName(type)}
          size={24}
          color="#ffffff"
        />
      </View>

      <View style={styles.content}>
        {folder ? (
          <Text
            style={styles.folder}
            numberOfLines={1}
          >
            {folder}
          </Text>
        ) : null}

        <Text
          style={styles.title}
          numberOfLines={1}
        >
          {title}
        </Text>

        <Text style={styles.meta}>
          {[size, duration].filter(Boolean).join(' - ')}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={18}
        color="#777777"
      />
    </Pressable>
  );
}

function getIconName(type: 'file' | 'folder' | 'drive') {
  if (type === 'folder') {
    return 'folder-outline';
  }

  if (type === 'drive') {
    return 'cloud-outline';
  }

  return 'film-outline';
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: '#111111',
    borderColor: '#262626',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    minHeight: 72,
    padding: 12,
  },

  iconBox: {
    alignItems: 'center',
    backgroundColor: '#000000',
    borderColor: '#333333',
    borderRadius: 9,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },

  content: {
    flex: 1,
  },

  folder: {
    color: '#777777',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 3,
  },

  title: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },

  meta: {
    color: '#aaaaaa',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
});
