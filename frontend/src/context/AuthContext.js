import React, { useContext, useState, useEffect } from 'react';
import { auth, db } from '../services/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const AuthContext = React.createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 5000);
  };

  const register = async (email, password, role, additionalData = {}) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    await createUserProfile(user, role, additionalData);
    localStorage.setItem('userRole', role);
    
    return userCredential;
  };

  const login = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const role = await determineUserRole(user);
    
    return userCredential;
  };

  const logout = () => {
    localStorage.removeItem('userRole');
    setUserRole(null);
    return signOut(auth);
  };

  const determineUserRole = async (user) => {
    if (!user) return null;

    console.log("Checking role for user:", user.email);

    try {
      // First, check users collection
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const role = userData.role;
        console.log("Role from users collection:", role);
        setUserRole(role);
        localStorage.setItem('userRole', role);
        return role;
      }

      // Force role detection based on email and localStorage
      const storedRole = localStorage.getItem('userRole');
      console.log("Stored role from localStorage:", storedRole);

      if (storedRole) {
        console.log("Using stored role from localStorage:", storedRole);
        setUserRole(storedRole);
        return storedRole;
      }

      // Email-based role detection as final fallback
      if (user.email.includes('admin') || user.email === 'superadmin@careerplatform.com' || user.email === 'admin@careerguidance.ls') {
        console.log("Setting role to admin based on email");
        setUserRole('admin');
        localStorage.setItem('userRole', 'admin');
        return 'admin';
      }

      if (user.email.includes('@limkokwing.ls') || user.email.includes('@nul.ls') || user.email.includes('institute')) {
        console.log("Setting role to institute based on email");
        setUserRole('institute');
        localStorage.setItem('userRole', 'institute');
        return 'institute';
      }

      if (user.email.includes('company') || user.email.includes('corp')) {
        console.log("Setting role to company based on email");
        setUserRole('company');
        localStorage.setItem('userRole', 'company');
        return 'company';
      }

      // Check role-specific collections
      const studentDoc = await getDoc(doc(db, 'students', user.uid));
      if (studentDoc.exists()) {
        setUserRole('student');
        localStorage.setItem('userRole', 'student');
        return 'student';
      }

      const institutionDoc = await getDoc(doc(db, 'institutions', user.uid));
      if (institutionDoc.exists()) {
        setUserRole('institute');
        localStorage.setItem('userRole', 'institute');
        return 'institute';
      }

      const companyDoc = await getDoc(doc(db, 'companies', user.uid));
      if (companyDoc.exists()) {
        setUserRole('company');
        localStorage.setItem('userRole', 'company');
        return 'company';
      }

      // Ultimate fallback - use student as default
      console.log("Defaulting to student role");
      setUserRole('student');
      localStorage.setItem('userRole', 'student');
      return 'student';

    } catch (error) {
      console.error('Error determining user role:', error);
      const storedRole = localStorage.getItem('userRole');
      setUserRole(storedRole || 'student');
      return storedRole || 'student';
    }
  };

  const createUserProfile = async (user, role, additionalData = {}) => {
    try {
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        role: role,
        name: additionalData.fullName || additionalData.name || user.email,
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      if (role === 'student') {
        await setDoc(doc(db, 'students', user.uid), {
          email: user.email,
          fullName: additionalData.fullName || '',
          phoneNumber: additionalData.phoneNumber || '',
          qualifications: additionalData.qualifications || '',
          careerInterests: additionalData.careerInterests || '',
          emailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...additionalData
        });
      } else if (role === 'institute') {
        await setDoc(doc(db, 'institutions', user.uid), {
          email: user.email,
          name: additionalData.name || '',
          phone: additionalData.phone || '',
          address: additionalData.address || '',
          website: additionalData.website || '',
          description: additionalData.description || '',
          status: 'active',
          emailVerified: true,
          admissionsOpen: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...additionalData
        });
      } else if (role === 'company') {
        await setDoc(doc(db, 'companies', user.uid), {
          email: user.email,
          name: additionalData.name || '',
          phone: additionalData.phone || '',
          address: additionalData.address || '',
          website: additionalData.website || '',
          description: additionalData.description || '',
          status: 'active',
          emailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...additionalData
        });
      }
    } catch (error) {
      console.error('Error creating user profile:', error);
      throw error;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        await determineUserRole(user);
      } else {
        setUserRole(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userRole,
    message,
    login,
    register,
    logout,
    determineUserRole,
    createUserProfile,
    showMessage
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}