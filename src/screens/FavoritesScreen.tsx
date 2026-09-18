import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { ChargerCard } from "../components/ChargerCard";
import { useFavorites } from "../context/FavoritesContext";
import { RootStackParamList } from "../navigation/types";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function FavoritesScreen() {
  const navigation = useNavigation<Nav>();
  const { favorites } = useFavorites();

  return (
    <View style={styles.container}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingVertical: 8 }}
        renderItem={({ item }) => (
          <ChargerCard
            station={item}
            onPress={() => navigation.navigate("ChargerDetail", { station: item })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No favorites yet. Tap the ☆ on a charger's details to save it here.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  emptyText: { textAlign: "center", marginTop: 40, marginHorizontal: 32, color: "#6A6A6A" },
});
