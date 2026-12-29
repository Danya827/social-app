import { Text, View } from "react-native";
import { styles } from "../components/ui";

export default function ChatsScreen() {
  return (
    <View style={[styles.screen, styles.content]}>
      <Text style={styles.text}>Список диалогов</Text>
    </View>
  );
}
