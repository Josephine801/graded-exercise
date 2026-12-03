import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";

type Artwork = {
  id: number;
  title: string;
  artist: string;
  imageUrl: string;
};

export default function HomeScreen() {
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArtwork();
  }, []);

  async function loadArtwork() {
    try {
      const randomSkip = Math.floor(Math.random() * 100);
      const response = await fetch(
        `https://openaccess-api.clevelandart.org/api/artworks/?has_image=1&limit=1&skip=${randomSkip}`
      );

      const json = await response.json();
      const item = json.data[0];

      setArtwork({
        id: item.id,
        title: item.title,
        artist: item.creators?.[0]?.description || "Unknown artist",
        imageUrl: item.images.web.url,
      });
    } catch (error) {
      Alert.alert("Error", "Artwork could not be load.");
    } finally {
      setLoading(false);
    }
  }


  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!artwork) {
    return (
      <View style={styles.center}>
        <Text>Kein Bild gefunden</Text>
      </View>
    );
  }


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{artwork.title}</Text>
        <Text style={styles.artist}>{artwork.artist}</Text>
      </View>

      <Image
        source={{ uri: artwork.imageUrl }}
        style={styles.image}
        resizeMode="contain"
      />

      <Pressable style={styles.button} onPress={loadArtwork} > 
        <Text style={styles.buttonText}> Next Painting </Text> 
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#d0ab91",
  },

  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    alignItems: "center",
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },

  artist: {
    fontSize: 16,
    color: "#3f3f3f",
    marginTop: 4,
    textAlign: "center",
  },

  image: {
    flex: 1,
    width: "100%",
    marginVertical: 10,
  },

  button: {
    margin: 20,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: "#a86d21",
    alignItems: "center",
  },

  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
