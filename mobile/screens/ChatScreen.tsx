import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Text, View } from "react-native";
import { styles } from "../components/ui";
import type { AppStackParamList } from "../navigation/types";

export default function ChatScreen({ route }: NativeStackScreenProps<AppStackParamList, "Chat">) {
  return (
    <View style={[styles.screen, styles.content]}>
      <Text style={styles.text}>Чат с {route.params.id}</Text>
    </View>
  );
}
