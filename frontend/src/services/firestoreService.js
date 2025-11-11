import { db } from '../config/firebase';
import { collection, addDoc, getDocs, query, where, updateDoc, doc, getDoc } from 'firebase/firestore';

const firestoreService = {
  // Add faculty directly to Firestore
  addFaculty: async (facultyData, instituteId) => {
    try {
      const docRef = await addDoc(collection(db, 'faculties'), {
        ...facultyData,
        instituteId: instituteId,
        createdAt: new Date()
      });
      return { success: true, facultyId: docRef.id };
    } catch (error) {
      throw new Error('Failed to add faculty: ' + error.message);
    }
  },

  // Add course directly to Firestore
  addCourse: async (courseData, instituteId) => {
    try {
      const docRef = await addDoc(collection(db, 'courses'), {
        ...courseData,
        instituteId: instituteId,
        createdAt: new Date(),
        status: 'Active',
        students: 0
      });
      return { success: true, courseId: docRef.id };
    } catch (error) {
      throw new Error('Failed to add course: ' + error.message);
    }
  },

  // Get institute courses
  getCourses: async (instituteId) => {
    try {
      const q = query(collection(db, 'courses'), where('instituteId', '==', instituteId));
      const querySnapshot = await getDocs(q);
      const courses = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      return { success: true, courses };
    } catch (error) {
      throw new Error('Failed to fetch courses: ' + error.message);
    }
  },

  // Get institute faculties
  getFaculties: async (instituteId) => {
    try {
      const q = query(collection(db, 'faculties'), where('instituteId', '==', instituteId));
      const querySnapshot = await getDocs(q);
      const faculties = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      return { success: true, faculties };
    } catch (error) {
      throw new Error('Failed to fetch faculties: ' + error.message);
    }
  },

  // Get institute profile
  getInstituteProfile: async (instituteId) => {
    try {
      const docRef = doc(db, 'institutions', instituteId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { success: true, profile: docSnap.data() };
      } else {
        throw new Error('Institute profile not found');
      }
    } catch (error) {
      throw new Error('Failed to fetch profile: ' + error.message);
    }
  }
};

export default firestoreService;