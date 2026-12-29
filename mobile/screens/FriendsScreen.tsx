import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { ScrollView, Text } from "react-native";
import { Button, styles } from "../components/ui";
import { supabase } from "../lib/supabase";
import type { AppStackParamList } from "../navigation/types";

export default function FriendsScreen({
  navigation,
}: NativeStackScreenProps<AppStackParamList, "Friends">) {
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Друзья</Text>
      <Text style={styles.text}>Вы вошли как {email}</Text>
      <Button title="Сообщения" onPress={() => navigation.navigate("Chats")} />
      <Button title="Профиль" onPress={() => navigation.navigate("Profile")} secondary />
    </ScrollView>
  );
}
