// In this Expo Router version, importing Tabs from "expo-router" is
// deprecated; "expo-router/js-tabs" is the same component's new home.
import { Tabs } from "expo-router/js-tabs";
import { StyleSheet, Text } from "react-native";

const AMBER = "#FCBA28";
const MUTED = "#8A8A8A";

type TabIconProps = {
  emoji: string;
  focused: boolean;
};

// Emoji keep their own colors (they can't be tinted), so the inactive
// ones are dimmed instead. The labels use the amber / muted tint.
function TabIcon({ emoji, focused }: TabIconProps) {
  return (
    <Text style={[styles.icon, !focused && styles.iconInactive]}>{emoji}</Text>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: AMBER,
        tabBarInactiveTintColor: MUTED,
        tabBarStyle: styles.tabBar,
        headerStyle: styles.header,
        headerTintColor: "#F5F5F5",
        headerShadowVisible: false,
        sceneStyle: styles.scene,
      }}
    >
      {/* name matches the file name: index.tsx, streaks.tsx, settings.tsx */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Equipment",
          tabBarIcon: ({ focused }) => <TabIcon emoji="🧰" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="streaks"
        options={{
          title: "Maintenance History",
          tabBarIcon: ({ focused }) => <TabIcon emoji="🔧" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: "#121212",
    borderTopColor: "#2C2C2C",
  },
  header: {
    backgroundColor: "#121212",
  },
  scene: {
    backgroundColor: "#121212",
  },
  icon: {
    fontSize: 22,
  },
  iconInactive: {
    opacity: 0.45,
  },
});
