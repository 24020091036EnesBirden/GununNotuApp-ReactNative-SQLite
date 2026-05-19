import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import * as SQLite from 'expo-sqlite';

// --- VERİ TABANI AYARLARI ---
const getDBConnection = async () => {
  return await SQLite.openDatabaseAsync('notes.db');
};

const initDatabase = async () => {
  const db = await getDBConnection();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
};

// --- ANA EKRAN (NOT LİSTELEME VE EKLEME) ---
function HomeScreen({ navigation }) {
  const [noteText, setNoteText] = useState('');
  const [notes, setNotes] = useState([]);

  const fetchNotes = async () => {
    const db = await getDBConnection();
    const data = await db.getAllAsync('SELECT * FROM notes ORDER BY id DESC;');
    setNotes(data);
  };

  useEffect(() => {
    initDatabase().then(() => fetchNotes());
  }, []);

  const handleAddNote = async () => {
    if (!noteText.trim()) {
      Alert.alert('Hata', 'Lütfen bir not yazın!');
      return;
    }
    const db = await getDBConnection();
    const date = new Date().toLocaleDateString('tr-TR');
    await db.runAsync('INSERT INTO notes (content, date) VALUES (?, ?);', [noteText, date]);
    setNoteText('');
    fetchNotes();
  };

  const handleDelete = async (id) => {
    const db = await getDBConnection();
    await db.runAsync('DELETE FROM notes WHERE id = ?;', [id]);
    fetchNotes();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Günün Notu / Mesajı 📝</Text>
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Bugünün mesajını yazın..."
          value={noteText}
          onChangeText={setNoteText}
        />
        <TouchableOpacity style={styles.addButton} onPress={handleAddNote}>
          <Text style={styles.buttonText}>Ekle</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notes}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.noteItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.noteText}>{item.content}</Text>
              <Text style={styles.noteDate}>{item.date}</Text>
            </View>
            
            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={styles.editButton} 
                onPress={() => navigation.navigate('Detail', { note: item, refresh: fetchNotes })}
              >
                <Text style={styles.buttonText}>✏️</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item.id)}>
                <Text style={styles.buttonText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

// --- DETAY EKRANI (NOT DÜZENLEME) ---
function DetailScreen({ route, navigation }) {
  const { note, refresh } = route.params;
  const [updatedText, setUpdatedText] = useState(note.content);

  const handleUpdate = async () => {
    if (!updatedText.trim()) {
      Alert.alert('Hata', 'Mesaj alanı boş bırakılamaz!');
      return;
    }
    const db = await getDBConnection();
    await db.runAsync('UPDATE notes SET content = ? WHERE id = ?;', [updatedText, note.id]);
    refresh();
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mesajı Düzenle ✏️</Text>
      <Text style={styles.dateInfo}>Tarih: {note.date}</Text>
      
      <TextInput
        style={styles.input}
        multiline
        value={updatedText}
        onChangeText={setUpdatedText}
      />

      <TouchableOpacity style={styles.saveButton} onPress={handleUpdate}>
        <Text style={styles.buttonText}>Güncelle ve Kaydet</Text>
      </TouchableOpacity>
    </View>
  );
}

// --- NAVIGASYON GİRİŞ KAPISI ---
const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Günün Notları' }} />
        <Stack.Screen name="Detail" component={DetailScreen} options={{ title: 'Notu Düzenle' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#333' },
  inputContainer: { flexDirection: 'row', marginBottom: 20 },
  input: { flex: 1, borderWidth: 1, borderColor: '#ccc', backgroundColor: '#fff', padding: 12, borderRadius: 8, marginRight: 10 },
  addButton: { backgroundColor: '#007AFF', padding: 12, borderRadius: 8, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  noteItem: { flexDirection: 'row', backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, alignItems: 'center', elevation: 2 },
  noteText: { fontSize: 16, color: '#333' },
  noteDate: { fontSize: 12, color: '#888', marginTop: 5 },
  actionButtons: { flexDirection: 'row' },
  editButton: { backgroundColor: '#FFCC00', padding: 8, borderRadius: 6, marginRight: 5 },
  deleteButton: { backgroundColor: '#FF3B30', padding: 8, borderRadius: 6 },
  dateInfo: { fontSize: 14, color: '#666', marginBottom: 20, textAlign: 'center' },
  saveButton: { backgroundColor: '#34C759', padding: 15, borderRadius: 8, alignItems: 'center' }
});