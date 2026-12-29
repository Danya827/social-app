import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, styles } from "../components/ui";
import type { AuthStackParamList } from "../navigation/types";

export default function WelcomeScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, "Welcome">) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Соцсеть</Text>
        <Text style={styles.text}>
          Друзья и переписка в одном приложении. Войдите по email — на почту
          придёт код.
        </Text>
        <Button title="Войти по email" onPress={() => navigation.navigate("Login")} />
      </View>
    </SafeAreaView>
  );
}
