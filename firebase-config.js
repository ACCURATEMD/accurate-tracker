// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { 
  getFirestore, 
  connectFirestoreEmulator, 
  enableNetwork, 
  disableNetwork,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  enableMultiTabIndexedDbPersistence
} from "firebase/firestore";
import { 
  getAuth, 
  signInAnonymously, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDpSsH03AHdWV_iA-dmikRYfuZj9b1Bnkc",
  authDomain: "accurate-tracker-345b6.firebaseapp.com",
  projectId: "accurate-tracker-345b6",
  storageBucket: "accurate-tracker-345b6.firebasestorage.app",
  messagingSenderId: "231082860952",
  appId: "1:231082860952:web:f9dd713ea581a3cbb28bed",
  measurementId: "G-VJ0CCKH7R1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app);

// Enable offline persistence for Firestore
try {
  await enableMultiTabIndexedDbPersistence(db);
  console.log("Offline persistence enabled successfully");
} catch (err) {
  if (err.code == 'failed-precondition') {
    console.warn("Multiple tabs open, persistence can only be enabled in one tab at a time.");
  } else if (err.code == 'unimplemented') {
    console.warn("The current browser does not support all of the features required to enable persistence");
  }
}

// Authentication state management
let currentUser = null;

// Sign in anonymously to enable data persistence per user
const signInUser = async () => {
  try {
    const userCredential = await signInAnonymously(auth);
    currentUser = userCredential.user;
    console.log("User signed in:", currentUser.uid);
    return currentUser;
  } catch (error) {
    console.error("Authentication error:", error);
    throw error;
  }
};

// Listen for authentication state changes
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    console.log("User is signed in:", user.uid);
    // Initialize app data after authentication
    initializeAppData();
  } else {
    currentUser = null;
    console.log("User is signed out");
  }
});

// Data persistence functions
class DataManager {
  constructor() {
    this.localStorageKey = 'firebase-tracker-data';
    this.lastSyncKey = 'firebase-tracker-last-sync';
  }

  // Save data to both Firestore and localStorage
  async saveData(collection, docId, data) {
    try {
      // Add timestamp and user info
      const dataWithMetadata = {
        ...data,
        updatedAt: new Date().toISOString(),
        userId: currentUser?.uid || 'anonymous',
        syncStatus: 'synced'
      };

      // Save to Firestore
      if (currentUser) {
        const docRef = doc(db, collection, docId);
        await setDoc(docRef, dataWithMetadata, { merge: true });
        console.log("Data saved to Firestore:", docId);
      }

      // Save to localStorage as backup
      this.saveToLocalStorage(collection, docId, dataWithMetadata);
      
      return dataWithMetadata;
    } catch (error) {
      console.error("Error saving data:", error);
      
      // If Firestore fails, save to localStorage with pending sync status
      const offlineData = {
        ...data,
        updatedAt: new Date().toISOString(),
        userId: currentUser?.uid || 'anonymous',
        syncStatus: 'pending'
      };
      this.saveToLocalStorage(collection, docId, offlineData);
      
      throw error;
    }
  }

  // Get data from Firestore with localStorage fallback
  async getData(collection, docId) {
    try {
      if (currentUser) {
        const docRef = doc(db, collection, docId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const firestoreData = docSnap.data();
          // Update localStorage with latest from Firestore
          this.saveToLocalStorage(collection, docId, firestoreData);
          return firestoreData;
        }
      }
      
      // Fallback to localStorage
      return this.getFromLocalStorage(collection, docId);
    } catch (error) {
      console.error("Error getting data from Firestore, using localStorage:", error);
      return this.getFromLocalStorage(collection, docId);
    }
  }

  // Get all documents from a collection
  async getAllData(collectionName) {
    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      const data = [];
      querySnapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      
      // Save to localStorage
      localStorage.setItem(`${this.localStorageKey}-${collectionName}`, JSON.stringify(data));
      
      return data;
    } catch (error) {
      console.error("Error getting collection data:", error);
      
      // Fallback to localStorage
      const localData = localStorage.getItem(`${this.localStorageKey}-${collectionName}`);
      return localData ? JSON.parse(localData) : [];
    }
  }

  // Add new document to collection
  async addData(collectionName, data) {
    try {
      const dataWithMetadata = {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: currentUser?.uid || 'anonymous',
        syncStatus: 'synced'
      };

      // Add to Firestore
      const docRef = await addDoc(collection(db, collectionName), dataWithMetadata);
      console.log("Document added with ID:", docRef.id);
      
      return { id: docRef.id, ...dataWithMetadata };
    } catch (error) {
      console.error("Error adding document:", error);
      
      // Save to localStorage with temporary ID
      const tempId = 'temp-' + Date.now();
      const offlineData = {
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: currentUser?.uid || 'anonymous',
        syncStatus: 'pending'
      };
      
      this.saveToLocalStorage(collectionName, tempId, offlineData);
      return { id: tempId, ...offlineData };
    }
  }

  // Listen for real-time updates
  listenToData(collectionName, callback) {
    if (!currentUser) {
      console.warn("No user authenticated, cannot listen to real-time updates");
      return null;
    }

    const unsubscribe = onSnapshot(collection(db, collectionName), (snapshot) => {
      const data = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
      });
      
      // Update localStorage
      localStorage.setItem(`${this.localStorageKey}-${collectionName}`, JSON.stringify(data));
      
      callback(data);
    }, (error) => {
      console.error("Error listening to data:", error);
      // Use localStorage data if real-time fails
      const localData = this.getCollectionFromLocalStorage(collectionName);
      callback(localData);
    });

    return unsubscribe;
  }

  // Local storage helpers
  saveToLocalStorage(collection, docId, data) {
    try {
      const key = `${this.localStorageKey}-${collection}-${docId}`;
      localStorage.setItem(key, JSON.stringify(data));
      localStorage.setItem(this.lastSyncKey, new Date().toISOString());
    } catch (error) {
      console.error("Error saving to localStorage:", error);
    }
  }

  getFromLocalStorage(collection, docId) {
    try {
      const key = `${this.localStorageKey}-${collection}-${docId}`;
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Error getting from localStorage:", error);
      return null;
    }
  }

  getCollectionFromLocalStorage(collectionName) {
    try {
      const data = localStorage.getItem(`${this.localStorageKey}-${collectionName}`);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error getting collection from localStorage:", error);
      return [];
    }
  }

  // Sync pending data when connection is restored
  async syncPendingData() {
    try {
      console.log("Syncing pending data...");
      
      // Get all localStorage keys for this app
      const keys = Object.keys(localStorage).filter(key => 
        key.startsWith(this.localStorageKey) && !key.includes('last-sync')
      );
      
      for (const key of keys) {
        const data = JSON.parse(localStorage.getItem(key));
        if (data && data.syncStatus === 'pending') {
          // Extract collection and document ID from key
          const parts = key.replace(`${this.localStorageKey}-`, '').split('-');
          const collection = parts[0];
          const docId = parts.slice(1).join('-');
          
          try {
            await this.saveData(collection, docId, data);
            console.log(`Synced pending data for ${collection}/${docId}`);
          } catch (error) {
            console.error(`Failed to sync ${collection}/${docId}:`, error);
          }
        }
      }
    } catch (error) {
      console.error("Error syncing pending data:", error);
    }
  }

  // Clear all local data (useful for logout)
  clearLocalData() {
    const keys = Object.keys(localStorage).filter(key => 
      key.startsWith(this.localStorageKey)
    );
    keys.forEach(key => localStorage.removeItem(key));
  }
}

// Initialize data manager
const dataManager = new DataManager();

// Initialize app data after authentication
async function initializeAppData() {
  if (currentUser) {
    // Sync any pending offline data
    await dataManager.syncPendingData();
    
    // Trigger app initialization event
    window.dispatchEvent(new CustomEvent('firebaseReady', { 
      detail: { user: currentUser, dataManager } 
    }));
  }
}

// Network status monitoring
window.addEventListener('online', () => {
  console.log("Network connection restored");
  enableNetwork(db).then(() => {
    console.log("Firestore network enabled");
    dataManager.syncPendingData();
  });
});

window.addEventListener('offline', () => {
  console.log("Network connection lost");
  disableNetwork(db).then(() => {
    console.log("Firestore network disabled");
  });
});

// Initialize authentication
signInUser().catch(console.error);

// Export for use in other modules
export { 
  app, 
  analytics, 
  db, 
  auth, 
  dataManager, 
  currentUser,
  signInUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  firebaseConfig
};
