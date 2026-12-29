import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Button, styles } from "../components/ui";
import { supabase } from "../lib/supabase";

export default function ProfileScreen() {
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ""));
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
  }

  return (
    <View style={[styles.screen, styles.content]}>
      <Text style={styles.title}>Профиль</Text>
      <Text style={styles.text}>{email}</Text>
      <Button title="Выйти" onPress={signOut} secondary />
    </View>
  );
}
