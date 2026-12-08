import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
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
  const isSaved = artwork ? savedArtworks.some(item => item.id === artwork.id) : false;
  console.log("isSaved:", isSaved);
  console.log("savedArtworks:", savedArtworks.length);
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

  async function unsaveArtwork() {
    if (!artwork) return;
    const updatedArtworks = savedArtworks.filter( item => item.id !== artwork.id);
    setSavedArtworks(updatedArtworks);
    await AsyncStorage.setItem("savedArtworks", JSON.stringify(updatedArtworks));
    Alert.alert("Removed", "Artwork removed from saved artworks.");
  }

  async function loadArtwork() {
    console.log("loadArtwork gestartet");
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
    if (!searchText.trim()) {
      return;
    }
    try { 
      setSearchResults([]);
      const response = await fetch( `https://openaccess-api.clevelandart.org/api/artworks/?q=${searchText}` ); 
      const json = await response.json(); 
      const results: Artwork[] = json.data.filter((item: any) => item.images?.web?.url).map((item: any) => ({ 
        id: item.id, 
        title: item.title, 
        artist: item.creators?.[0]?.description ?? "Unknown Artist", 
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

      <Pressable style={styles.button} onPress={isSaved ? unsaveArtwork: saveArtwork}>
        <Text style={styles.buttonText}>{isSaved ? "Unsave" : "Save"}</Text>
      </Pressable>
    </View> 
    </> ); 
  } 
  else if (activeTab === "saved") { 
    content = (
      <View style={styles.savedScreen}>
        <View style={styles.savedHeader}>
         <Text style={styles.savedHeaderTitle}>Saved Artworks</Text>
        </View>
    
        <ScrollView contentContainerStyle={styles.savedScrollContainer}>
          {savedArtworks.map(item => (
            <Pressable key={item.id} style={styles.savedCard} onPress={() => { setArtwork(item); setActiveTab("home"); }} > 
              <Image source={{ uri: item.imageUrl, }} style={styles.savedImage} /> 
              <View style={styles.savedInfo}>
                <Text style={styles.savedTitle}> {item.title} </Text> 
                <Text style={styles.savedArtist}>{item.artist}</Text>
              </View>
            </Pressable> ))} 
        </ScrollView>  
      </View>);
  } 
  else if (activeTab === "search") { 
    content = ( 
    <View style={styles.searchContainer}> 
      <View style={styles.searchBarContainer}>
        <TextInput value={searchText} style={styles.searchInput} onChangeText={setSearchText} placeholder="Search artwork..." /> 
        <Pressable onPress={searchArtworks} > 
          <Text style={styles.searchButtonText}> Search </Text> 
        </Pressable>
      </View> 
      <Text style={styles.searchInfo}>
        Search for any artwork from the Cleveland Museum of Art.
      </Text>
      <ScrollView contentContainerStyle={{paddingBottom: 120, }}>
      {searchResults.map(item => ( 
        <Pressable key={item.id} style={styles.resultCard} onPress={() => { 
          setArtwork({ id: item.id, title: item.title, artist: item.artist, imageUrl: item.imageUrl, }); setActiveTab( "home" ); }} > 
          <Image source={{uri: item.imageUrl}}style={styles.savedImage}/>
          <View style={styles.resultInfo}>
            <Text style={styles.resultTitle}> {item.title} </Text> 
            <Text style={styles.resultArtist}>{item.artist}</Text>
          </View>
        </Pressable> 
      ))} 
      </ScrollView>
    </View> ); 
  }
  
  return (
    <View style={styles.container}>
      
      {activeTab === "home" && (
      <View style={styles.header}>
        <Text style={styles.title}>{artwork.title}</Text>
        <Text style={styles.artist}>{artwork.artist}</Text>
      </View>
      )}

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
    width: 120,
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

  savedScrollContainer: {
    paddingBottom: 120,
    paddingHorizontal: 15,
    paddingTop: 20,
  },

  savedImage: { 
    width: 100, 
    height: 100, 
    borderRadius: 8, 
    marginBottom: 8, 
  },

  savedCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#f3cdaa",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d8c3b1",
  },

  savedInfo: {
    flex: 1,
    marginLeft: 12,
  },

  savedTitle: {
    fontSize: 16,
    fontWeight: "700",
  },

  savedArtist: {
    marginTop: 4,
    color: "#666",
  },

  savedScreen: {
    flex: 1,
  },

  savedHeader: {
    paddingTop: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#d8c3b1",
    backgroundColor: "#d0ab91",
  },

  savedHeaderTitle: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "700",
    color: "#3f3f3f",
  },

  searchContainer: {
    flex: 1,
     paddingHorizontal: 15,
     paddingTop: 50,
  },

  searchBarContainer: {
    flexDirection: "row",
    margin: 15,
    padding: 10,
    backgroundColor: "#f5e8dc",
    borderRadius: 12,
    alignItems: "center",
  },

  searchInput: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 45,
  },

  searchButton: {
    marginLeft: 10,
    backgroundColor: "#a86d21",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },

  searchButtonText: {
    color: "white",
    fontWeight: "600",
  },

  searchInfo: {
    textAlign: "center",
    marginTop: 20,
    marginBottom: 20,
    fontSize: 16,
    color: "#444",
  },

  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 15,
    marginVertical: 8,
    backgroundColor: "#f5e8dc",
    borderRadius: 12,
    padding: 10,
  },

  resultInfo: {
    flex: 1,
    marginLeft: 12,
  },

  resultTitle: {
    fontWeight: "700",
  },

  resultArtist: {
    color: "#666",
  },
});