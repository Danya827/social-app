import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { ScrollView, Text, TextInput } from "react-native";
import { Button, styles } from "../components/ui";
import { supabase } from "../lib/supabase";
import type { AuthStackParamList } from "../navigation/types";

export default function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, "Login">) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode() {
    setBusy(true);
    setError("");
    const clean = email.trim().toLowerCase();
    const { error: err } = await supabase.auth.signInWithOtp({ email: clean });
    setBusy(false);
    if (err) return setError(err.message);
    navigation.navigate("VerifyCode", { email: clean });
  }

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.title}>Вход по email</Text>
      <Text style={styles.text}>Введите email — пришлём код для входа.</Text>
      <TextInput
        style={styles.input}
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={busy ? "Отправляем..." : "Получить код"} onPress={sendCode} disabled={busy || !email.trim()} />
    </ScrollView>
  );
}
