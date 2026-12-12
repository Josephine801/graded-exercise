import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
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
  const [fullscreenVisible,setFullscreenVisible] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [dataSaver, setDataSaver] = useState(false);
  console.log("isSaved:", isSaved);
  console.log("savedArtworks:", savedArtworks.length);
  console.log( "Bottom Inset:", insets.bottom );
  
  useEffect(() => {
    loadLastArtwork();
    loadSavedArtworks();
    loadLastState();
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

      const newArtwork = {
        id: item.id, 
        title: item.title, 
        artist: item.creators?.[0]?.description || "Unknown artist", 
        imageUrl: item.images.web.url,
      };
      setArtwork(newArtwork);
      setActiveTab("saved");
      await saveLastArtwork(newArtwork);
    } 
    catch (error) {
      Alert.alert( "Connection problem", "Unable to load artwork. You can still access your saved artworks.");
    } 
    finally { setLoading(false); }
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
      await saveLastSearch(searchText);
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
    catch (error) { 
      console.log(error); 
      Alert.alert( "Connection problem", "Search is currently unavailable.");
    } 
  }

  async function deleteArtwork(id: number) {
    const updated = savedArtworks.filter( item => item.id !== id );
    setSavedArtworks(updated);
    await AsyncStorage.setItem( "savedArtworks", JSON.stringify(updated));
  }

  async function saveLastArtwork( artwork: Artwork) {
    await AsyncStorage.setItem("lastArtwork", JSON.stringify(artwork));
  }

  async function loadLastArtwork() {
    const data = await AsyncStorage.getItem("lastArtwork");
    if (data) {
      setArtwork(JSON.parse(data));
    }
  }

  async function saveLastTab( tab: string ) {
    await AsyncStorage.setItem( "lastTab", tab );
  }

  async function saveLastSearch( text: string ) {
    await AsyncStorage.setItem( "lastSearch", text );
  }

  async function loadLastState() {
    const tab = await AsyncStorage.getItem( "lastTab" );
    const search = await AsyncStorage.getItem( "lastSearch" );
    if (tab) setActiveTab(tab);
    if (search) setSearchText(search);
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
    <Image source={{ uri: artwork.imageUrl, }} style={styles.image} resizeMode="contain" accessible={true}  accessibilityLabel={`${artwork.title} by ${artwork.artist}`}/> 
    <View style={styles.buttonRow}> 
      <Pressable style={[styles.button, highContrast && {backgroundColor: "#000000"}]} onPress={loadArtwork} accessible={true} accessibilityLabel="Load another artwork">
        <Text style={styles.buttonText}> Next Painting </Text>
      </Pressable>

      <Pressable style={[styles.button, highContrast && {backgroundColor: "#000000"}]} onPress={isSaved ? unsaveArtwork: saveArtwork} accessible={true} accessibilityLabel={isSaved ? "Remove artwork from favorites" : "Save artwork to favorites"}>
        <Text style={styles.buttonText}>{isSaved ? "Unsave" : "Save"}</Text>
      </Pressable>
      <Pressable onPress={() => setFullscreenVisible(true)}>
        <Image source={{ uri: artwork.imageUrl, }} style={styles.image} resizeMode="contain"/>
      </Pressable>
    </View> 
    </> ); 
  } 
  else if (activeTab === "saved") { 
    content = (
      <View style={styles.savedScreen}>
        <View style={styles.savedHeader}>
          <Text style={styles.savedHeaderTitle}>Saved Artworks</Text>
          <Text style={styles.savedCount}>{savedArtworks.length}saved artworks</Text>
          <Pressable style={styles.contrastButton} onPress={() => setHighContrast(!highContrast)}>
            <Text style={styles.contrastButtonText}> High Contrast </Text>
          </Pressable>
        </View>

        <Pressable style={styles.dataSaverButton} onPress={() => setDataSaver(!dataSaver)}>
          <Text style={styles.dataSaverButtonText}>
           {dataSaver ? "Data Saver On" : "Data Saver Off"}
          </Text>
        </Pressable>
        <Text style={styles.searchInfo}>
          Search for any artwork from the Cleveland Museum of Art.
        </Text>

        <ScrollView contentContainerStyle={styles.savedScrollContainer}>
          {savedArtworks.map(item => (
            <Pressable key={item.id} style={styles.savedCard} accessible={true} accessibilityLabel={`${item.title} by ${item.artist}`} onPress={() => { setArtwork(item); setActiveTab("home"); saveLastTab("home"); }} > 
              {dataSaver ? (
                <View style={styles.placeholderImage}>
                  <Text> Image hidden </Text>
                </View>
              ) : ( <Image source={{uri: item.imageUrl}} style={styles.savedImage}/>)}
              <View style={styles.savedInfo}>
                <Text style={styles.savedTitle}> {item.title} </Text> 
                <Text style={styles.savedArtist}>{item.artist}</Text>
              </View>
              <Pressable style={styles.removeButton} onPress={() => deleteArtwork(item.id)}>
                <Text style={styles.removeButtonText}> Remove </Text>
              </Pressable>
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
        <Pressable key={item.id} style={styles.resultCard} accessible={true} accessibilityLabel={`${item.title} by ${item.artist}`} onPress={() => { 
          setArtwork({ id: item.id, title: item.title, artist: item.artist, imageUrl: item.imageUrl, }); setActiveTab( "home" ); saveLastTab("home"); }} > 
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
    <View style={[styles.container, highContrast && { backgroundColor: "#ffffff"}]}>
      {activeTab === "home" && (
      <View style={styles.header}>
        <Text style={[styles.title, highContrast && {color: "#000000"}]}>{artwork.title}</Text>
        <Text style={[styles.artist, highContrast && {color: "#000000"}]}>{artwork.artist}</Text>
      </View>
      )}

      {content}

      <Modal visible={fullscreenVisible} transparent={false}>
        <Pressable style={styles.fullscreenContainer} onPress={() => setFullscreenVisible(false)}>
          <Image source={{ uri: artwork.imageUrl, }} style={styles.fullscreenImage} resizeMode="contain"/>
        </Pressable>
      </Modal>

      <View style={[styles.bottomBar, {paddingBottom: insets.bottom, height: 60 + insets.bottom,},]}> 
        <Pressable onPress={() => {setActiveTab("home"); saveLastTab("home");}} > 
          <Text style={[ styles.navText, activeTab === "home" && styles.activeNavText ]}>Home</Text> 
        </Pressable> 
        <Pressable onPress={() => {setActiveTab("search"); saveLastTab("search");}} > 
          <Text style={[ styles.navText, activeTab === "search" && styles.activeNavText ]}>Search</Text> 
        </Pressable> 
        <Pressable onPress={() => {setActiveTab("saved"); saveLastTab("saved");}} > 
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

  fullscreenContainer: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
  },

  fullscreenImage: {
    width: "100%",
    height: "100%",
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

  removeButton: {
    marginTop: 8,
    backgroundColor: "#b84b4b",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },

  removeButtonText: {
    color: "white",
    fontWeight: "600",
  },
  
  contrastButton: {
    marginTop: 10,
    backgroundColor: "#000",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignSelf: "center",
  },

  contrastButtonText: {
    color: "#fff",
    fontWeight: "700",
  },

  dataSaverButton: {
    alignSelf: "center",
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10,
    backgroundColor: "#444",
  },

  dataSaverButtonText: {
    color: "white",
    fontWeight: "700",
  },

  placeholderImage: {
    width: 100,
    height: 100,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ddd",
    borderRadius: 8,
  },

  savedCount: {
    textAlign: "center",
    marginTop: 4,
    marginBottom: 10,
    color: "#666",
    fontSize: 14,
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