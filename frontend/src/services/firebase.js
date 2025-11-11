import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDAEs-prL9MVC0lE6rB0TvVuaJC7OM3naM",
  authDomain: "career-guidance-platform-6c46a.firebaseapp.com",
  projectId: "career-guidance-platform-6c46a",
  storageBucket: "career-guidance-platform-6c46a.firebasestorage.app",
  messagingSenderId: "846743722721",
  appId: "1:846743722721:web:961ca89d81a1f832f835a0",
  measurementId: "G-498705T4V2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Super Admin credentials
const SUPER_ADMIN_EMAIL = "superadmin@careerplatform.com";
const SUPER_ADMIN_PASSWORD = "password123";

// Function to initialize super admin
export const initializeSuperAdmin = async () => {
  try {
    console.log("Checking if Super Admin exists...");
    
    // Try to sign in first (to check if admin exists)
    await signInWithEmailAndPassword(auth, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD);
    console.log("Super Admin already exists - login successful");
  } catch (error) {
    console.log("Super Admin not found or login failed:", error.code, error.message);
    
    // If sign in fails, create the super admin
    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
      try {
        console.log("Creating new Super Admin...");
        
        const userCredential = await createUserWithEmailAndPassword(
          auth, 
          SUPER_ADMIN_EMAIL, 
          SUPER_ADMIN_PASSWORD
        );
        
        const user = userCredential.user;
        console.log("Super Admin created in Authentication:", user.uid);
        
        // Create admin document in Firestore
        await setDoc(doc(db, 'users', user.uid), {
          email: SUPER_ADMIN_EMAIL,
          role: 'admin',
          name: 'Super Administrator',
          createdAt: new Date()
        });
        
        console.log("Super Admin document created in Firestore!");
        console.log("You can now login with:");
        console.log("Email:", SUPER_ADMIN_EMAIL);
        console.log("Password:", SUPER_ADMIN_PASSWORD);
        
      } catch (createError) {
        console.error("Error creating super admin:", createError.code, createError.message);
        
        // If user already exists but password is wrong, we need to handle this
        if (createError.code === 'auth/email-already-in-use') {
          console.log("Super Admin email already exists but password might be different");
        }
      }
    }
  }
};

// Initialize super admin when the app loads
initializeSuperAdmin();

export default app;