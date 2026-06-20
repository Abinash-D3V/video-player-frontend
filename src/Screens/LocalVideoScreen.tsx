import {
  View,
  Button,
  Text,
} from 'react-native';

import * as DocumentPicker from 'expo-document-picker';

export default function LocalVideoScreen() {
  const pickVideo = async () => {
    const result =
      await DocumentPicker.getDocumentAsync({
        type: 'video/*',
      });

    console.log(result);
  };

  return (
    <View>
      <Button
        title="Choose Video"
        onPress={pickVideo}
      />

      <Text>
        Select a video from device
      </Text>
    </View>
  );
}