import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { styles } from "./components/ui";
import { supabase } from "./lib/supabase";
import type { AppStackParamList, AuthStackParamList } from "./navigation/types";
import ChatScreen from "./screens/ChatScreen";
import ChatsScreen from "./screens/ChatsScreen";
import FriendsScreen from "./screens/FriendsScreen";
import LoginScreen from "./screens/LoginScreen";
import ProfileScreen from "./screens/ProfileScreen";
import VerifyCodeScreen from "./screens/VerifyCodeScreen";
import WelcomeScreen from "./screens/WelcomeScreen";

const Auth = createNativeStackNavigator<AuthStackParamList>();
const Main = createNativeStackNavigator<AppStackParamList>();

function AuthStack() {
  return (
    <Auth.Navigator>
      <Auth.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
      <Auth.Screen name="Login" component={LoginScreen} options={{ title: "Вход" }} />
      <Auth.Screen name="VerifyCode" component={VerifyCodeScreen} options={{ title: "Код из письма" }} />
    </Auth.Navigator>
  );
}

function AppStack() {
  return (
    <Main.Navigator initialRouteName="Friends">
      <Main.Screen name="Friends" component={FriendsScreen} options={{ title: "Друзья" }} />
      <Main.Screen name="Chats" component={ChatsScreen} options={{ title: "Сообщения" }} />
      <Main.Screen name="Chat" component={ChatScreen} options={{ title: "Чат" }} />
      <Main.Screen name="Profile" component={ProfileScreen} options={{ title: "Профиль" }} />
    </Main.Navigator>
  );
}

export default function App() {
  // undefined: сессия ещё проверяется
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>{session ? <AppStack /> : <AuthStack />}</NavigationContainer>
    </SafeAreaProvider>
  );
}
