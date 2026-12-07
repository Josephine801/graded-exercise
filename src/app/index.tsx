import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";


type Artwork = {
  id: number;
  title: string;
  artist: string;
  imageUrl: string;
};

export default function HomeScreen() {
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedArtworks, setSavedArtworks] = useState <Artwork[]> ([]);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults]= useState<Artwork[]>([]);
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState("home");
  console.log( "Bottom Inset:", insets.bottom );
  
  useEffect(() => {
    loadArtwork();
    loadSavedArtworks();
  }, []);

  async function saveArtwork() { 
    if (!artwork) return; 
    const alreadySaved = savedArtworks.some( item => item.id === artwork.id ); 
    if (alreadySaved) { Alert.alert( "Info", "Artwork already saved." ); 
    return; 
    } 
    const updatedArtworks = [ ...savedArtworks, artwork, ];
    setSavedArtworks(updatedArtworks);
    await AsyncStorage.setItem( "savedArtworks", JSON.stringify( updatedArtworks ) );
    Alert.alert( "Saved", "Artwork saved successfully." ); 
  }

  async function loadArtwork() {
    try {
      const randomSkip = Math.floor(Math.random() * 100);
      const response = await fetch(`https://openaccess-api.clevelandart.org/api/artworks/?has_image=1&limit=1&skip=${randomSkip}`);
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
  
  async function loadSavedArtworks() { 
    try { 
      const data = await AsyncStorage.getItem( "savedArtworks" ); 
      if (data) { 
        setSavedArtworks( JSON.parse(data) ); 
      } 
    } 
    catch (error) { console.log(error); } 
  }

  async function searchArtworks() { 
    try { 
      const response = await fetch( `https://openaccess-api.clevelandart.org/api/artworks/?q=${searchText}` ); 
      const json = await response.json(); 
      const results = json.data.map((item: any) => ({ 
        id: item.id, 
        title: item.title, 
        artist: item.creators?.[0] ?.description ?? "Unknown Artist", 
        imageUrl: item.images?.web?.url ?? "" })); 
      setSearchResults(results); 
    } 
    catch (error) { console.log(error); } 
  }

  let content; 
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

  if (activeTab === "home") { 
    content = ( <> 
    <Image source={{ uri: artwork.imageUrl, }} style={styles.image} resizeMode="contain" /> 
    <View style={styles.buttonRow}> 
      <Pressable style={styles.button} onPress={loadArtwork}>
        <Text style={styles.buttonText}> Next Painting </Text>
      </Pressable>

      <Pressable style={styles.button} onPress={saveArtwork}>
        <Text style={styles.buttonText}> Save </Text>
      </Pressable> </View> 
    </> ); 
  } 
  else if (activeTab === "saved") { 
    content = ( 
    <View style={styles.savedContainer}> {savedArtworks.map(item => ( 
      <Pressable key={item.id} onPress={() => { setArtwork(item); setActiveTab("home"); }} > 
      <Image source={{ uri: item.imageUrl, }} style={styles.savedImage} /> 
      <Text> {item.title} </Text> 
      </Pressable> ))} 
    </View> ); 
  } 
  else if (activeTab === "search") { 
    content = ( 
    <View> 
      <TextInput value={searchText} onChangeText={setSearchText} placeholder="Search artwork..." /> 
      <Pressable onPress={searchArtworks} > 
        <Text> Search </Text> 
      </Pressable> 
      {searchResults.map(item => ( 
        <Pressable key={item.id} onPress={() => { 
          setArtwork({ id: item.id, title: item.title, artist: item.artist, imageUrl: item.imageUrl, }); setActiveTab( "home" ); }} > 
          <Image source={{uri: item.imageUrl}}style={styles.savedImage}/>
          <Text> {item.title} </Text> 
          <Text>{item.artist}</Text>
        </Pressable> 
      ))} 
    </View> ); 
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{artwork.title}</Text>
        <Text style={styles.artist}>{artwork.artist}</Text>
      </View>

      {content}

      <View style={[styles.bottomBar, {paddingBottom: insets.bottom, height: 60 + insets.bottom,},]}> 
        <Pressable onPress={() => setActiveTab("home")} > 
          <Text style={[ styles.navText, activeTab === "home" && styles.activeNavText ]}>Home</Text> 
        </Pressable> 
        <Pressable onPress={() => setActiveTab("search")} > 
          <Text style={[ styles.navText, activeTab === "search" && styles.activeNavText ]}>Search</Text> 
        </Pressable> 
        <Pressable onPress={() => setActiveTab("saved")} > 
          <Text style={[ styles.navText, activeTab === "saved" && styles.activeNavText ]}>Saved</Text> 
        </Pressable> 
      </View>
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
  
  buttonRow: { 
    flexDirection: "row", 
    justifyContent: "space-evenly", 
    marginBottom: 20,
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

    bottomBar: { 
    flexDirection: "row", 
    justifyContent: "space-around", 
    alignItems: "center", 
    height: 60,
    paddingBottom: 20,
    borderTopWidth: 1, 
    borderTopColor: "#ccc", 
    backgroundColor: "#d0ab91",
    },

    navText: { 
      color: "#3f3f3f",
      fontSize: 16, 
    }, 
    
    activeNavText: { 
      color: "#a86d21", 
      fontWeight: "700", 
    },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  savedContainer: { 
    flex: 1, 
    padding: 16, 
  },

  savedImage: { 
    width: 100, 
    height: 100, 
    borderRadius: 8, 
    marginBottom: 8, 
  },
});