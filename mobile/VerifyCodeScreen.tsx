import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { ScrollView, Text, TextInput } from "react-native";
import { Button, styles } from "../components/ui";
import { supabase } from "../lib/supabase";
import type { AuthStackParamList } from "../navigation/types";

export default function VerifyCodeScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, "VerifyCode">) {
  const { email } = route.params;
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function verify() {
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.verifyOtp({
      email,
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    if (err) return setError(err.message);
  }

  async function resend() {
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.signInWithOtp({ email });
    setBusy(false);
    if (err) return setError(err.message);
    setWait(60);
  }

  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>
      <Text style={styles.title}>Код из письма</Text>
      <Text style={styles.text}>Мы отправили код на {email}</Text>
      <TextInput
        style={styles.input}
        placeholder="123456"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={8}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={busy ? "Проверяем..." : "Войти"} onPress={verify} disabled={busy || code.trim().length < 6} />
      <Button
        title={wait > 0 ? `Отправить ещё (${wait})` : "Отправить код ещё раз"}
        onPress={resend}
        disabled={busy || wait > 0}
        secondary
      />
      <Button title="Изменить email" onPress={() => navigation.goBack()} secondary />
    </ScrollView>
  );
}
