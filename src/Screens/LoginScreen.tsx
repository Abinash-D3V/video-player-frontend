import { useEffect, useState } from 'react';

import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getAuthToken,
  loginUser,
  registerUser,
} from '../Services/authApi';
import { getBackendBaseUrl } from '../Services/apiConfig';

type AuthMode = 'login' | 'register';

export default function LoginScreen({
  navigation,
}: any) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] =
    useState(true);

  useEffect(() => {
    async function loadSession() {
      const token = await getAuthToken();

      if (token) {
        navigation.replace('Home');
        return;
      }

      setIsCheckingSession(false);
    }

    loadSession();
  }, [navigation]);

  const handleSubmit = async () => {
    if (mode === 'register' && !name.trim()) {
      setError('Enter your name.');
      return;
    }

    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      if (mode === 'register') {
        await registerUser(name.trim(), email.trim(), password);
      } else {
        await loginUser(email.trim(), password);
      }

      navigation.replace('Home');
    } catch (authError) {
      const message =
        authError instanceof Error ? authError.message : null;

      setError(
        message ??
          `${mode === 'register' ? 'Account creation' : 'Login'} failed. Check your details and ${getBackendBaseUrl()}.`
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isCheckingSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <Ionicons
            name="film-outline"
            size={34}
            color="#ffffff"
          />
          <Text style={styles.loadingText}>
            Checking session...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.screen}
      >
        <View style={styles.header}>
          <View style={styles.logoBox}>
            <Ionicons
              name="play"
              size={28}
              color="#000000"
            />
          </View>
          <Text style={styles.title}>Midnight Cinema</Text>
          <Text style={styles.subtitle}>
            {mode === 'register'
              ? 'Create an account to sync your playlist'
              : 'Sign in to sync your online playlist'}
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.modeSwitch}>
            <Pressable
              style={[
                styles.modeButton,
                mode === 'login' && styles.modeButtonActive,
              ]}
              onPress={() => {
                setMode('login');
                setError(null);
              }}
            >
              <Text
                style={[
                  styles.modeText,
                  mode === 'login' && styles.modeTextActive,
                ]}
              >
                Sign in
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.modeButton,
                mode === 'register' && styles.modeButtonActive,
              ]}
              onPress={() => {
                setMode('register');
                setError(null);
              }}
            >
              <Text
                style={[
                  styles.modeText,
                  mode === 'register' && styles.modeTextActive,
                ]}
              >
                Create
              </Text>
            </Pressable>
          </View>

          {mode === 'register' ? (
            <View style={styles.inputBox}>
              <Ionicons
                name="person-outline"
                size={18}
                color="#999999"
              />
              <TextInput
                autoCapitalize="words"
                placeholder="Name"
                placeholderTextColor="#777777"
                style={styles.input}
                value={name}
                onChangeText={setName}
              />
            </View>
          ) : null}

          <View style={styles.inputBox}>
            <Ionicons
              name="mail-outline"
              size={18}
              color="#999999"
            />
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="Email"
              placeholderTextColor="#777777"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputBox}>
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color="#999999"
            />
            <TextInput
              placeholder="Password"
              placeholderTextColor="#777777"
              secureTextEntry
              style={styles.input}
              value={password}
              onChangeText={setPassword}
            />
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={17}
                color="#ffffff"
              />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            disabled={isLoading}
            style={[
              styles.loginButton,
              isLoading && styles.disabledButton,
            ]}
            onPress={handleSubmit}
          >
            <Text style={styles.loginText}>
              {isLoading
                ? mode === 'register'
                  ? 'Creating...'
                  : 'Signing in...'
                : mode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color="#000000"
            />
          </Pressable>

          <Text style={styles.endpointText}>
            {getBackendBaseUrl()}
            {mode === 'register'
              ? '/api/auth/signup'
              : '/api/auth/login'}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#000000',
    flex: 1,
  },

  screen: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },

  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },

  loadingText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 12,
  },

  header: {
    alignItems: 'center',
    marginBottom: 28,
  },

  logoBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    height: 58,
    justifyContent: 'center',
    marginBottom: 16,
    width: 58,
  },

  title: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '900',
  },

  subtitle: {
    color: '#888888',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },

  form: {
    gap: 12,
  },

  modeSwitch: {
    backgroundColor: '#101010',
    borderColor: '#262626',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    padding: 5,
  },

  modeButton: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    height: 40,
    justifyContent: 'center',
  },

  modeButtonActive: {
    backgroundColor: '#ffffff',
  },

  modeText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },

  modeTextActive: {
    color: '#000000',
  },

  inputBox: {
    alignItems: 'center',
    backgroundColor: '#101010',
    borderColor: '#262626',
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
  },

  input: {
    color: '#ffffff',
    flex: 1,
    fontSize: 14,
    height: 50,
  },

  errorBanner: {
    alignItems: 'center',
    backgroundColor: '#2b1515',
    borderColor: '#5a2929',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  errorText: {
    color: '#ffffff',
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },

  loginButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 8,
    height: 52,
    justifyContent: 'center',
    marginTop: 4,
  },

  disabledButton: {
    opacity: 0.65,
  },

  loginText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '900',
  },

  endpointText: {
    color: '#666666',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
});
