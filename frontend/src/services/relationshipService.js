import { db } from './firebase';
import { 
  collection, doc, getDoc, getDocs, query, where, 
  updateDoc, arrayUnion, arrayRemove, addDoc
} from 'firebase/firestore';

export const relationshipService = {
  // Student applies to institution course
  async applyToCourse(studentId, institutionId, courseId, applicationData) {
    try {
      const studentRef = doc(db, 'students', studentId);
      const institutionRef = doc(db, 'institutions', institutionId);
      const courseRef = doc(db, 'courses', courseId);

      // Check if student already applied to 2 courses in this institution
      const studentSnap = await getDoc(studentRef);
      const studentData = studentSnap.data();
      
      // FIX: Check if applications exists and is an array before using map/filter
      const institutionApplications = (studentData.applications && Array.isArray(studentData.applications)) 
        ? studentData.applications.filter(app => app.institutionId === institutionId)
        : [];

      if (institutionApplications.length >= 2) {
        throw new Error('Maximum 2 applications per institution allowed');
      }

      // Check if course exists and is available
      const courseSnap = await getDoc(courseRef);
      if (!courseSnap.exists()) {
        throw new Error('Course not found');
      }

      // Create application
      const application = {
        applicationId: `${studentId}_${institutionId}_${courseId}_${Date.now()}`,
        studentId,
        institutionId,
        courseId,
        courseName: courseSnap.data().name,
        institutionName: (await getDoc(institutionRef)).data().name,
        status: 'pending',
        appliedAt: new Date(),
        ...applicationData
      };

      // Update student applications
      await updateDoc(studentRef, {
        applications: arrayUnion(application)
      });

      // Update institution applications
      await updateDoc(institutionRef, {
        applications: arrayUnion({
          applicationId: application.applicationId,
          studentId,
          courseId,
          status: 'pending',
          appliedAt: new Date()
        })
      });

      // Log activity
      await this.logActivity(
        'student_application',
        `Student applied to ${courseSnap.data().name} at ${(await getDoc(institutionRef)).data().name}`,
        studentId,
        { institutionId, courseId, applicationId: application.applicationId }
      );

      return application;
    } catch (error) {
      console.error('Apply to course error:', error);
      throw error;
    }
  },

  // Institution admits student
  async admitStudent(applicationId, institutionId, studentId, courseId) {
    try {
      const studentRef = doc(db, 'students', studentId);
      const institutionRef = doc(db, 'institutions', institutionId);

      // Update student application status
      const studentSnap = await getDoc(studentRef);
      const studentData = studentSnap.data();
      
      // FIX: Check if applications exists and is an array before mapping
      const applications = (studentData.applications && Array.isArray(studentData.applications)) 
        ? studentData.applications 
        : [];
      
      const updatedApplications = applications.map(app => 
        app.applicationId === applicationId 
          ? { ...app, status: 'admitted', admittedAt: new Date() }
          : app
      );

      await updateDoc(studentRef, {
        applications: updatedApplications
      });

      // Update institution application status
      const institutionSnap = await getDoc(institutionRef);
      const institutionData = institutionSnap.data();
      
      // FIX: Check if applications exists and is an array before mapping
      const instApplications = (institutionData.applications && Array.isArray(institutionData.applications)) 
        ? institutionData.applications 
        : [];
      
      const updatedInstApplications = instApplications.map(app =>
        app.applicationId === applicationId
          ? { ...app, status: 'admitted', admittedAt: new Date() }
          : app
      );

      await updateDoc(institutionRef, {
        applications: updatedInstApplications,
        admittedStudents: arrayUnion({ studentId, courseId, admittedAt: new Date() })
      });

      // Check for multiple admissions and handle accordingly
      await this.handleMultipleAdmissions(studentId);

      // Log activity
      await this.logActivity(
        'student_admitted',
        `Student admitted to course`,
        institutionId,
        { studentId, courseId, applicationId }
      );

      return { success: true, message: 'Student admitted successfully' };

    } catch (error) {
      console.error('Admit student error:', error);
      throw new Error('Failed to admit student: ' + error.message);
    }
  },

  // Handle multiple admissions (student can only accept one)
  async handleMultipleAdmissions(studentId) {
    try {
      const studentRef = doc(db, 'students', studentId);
      const studentSnap = await getDoc(studentRef);
      const studentData = studentSnap.data();

      // FIX: Check if applications exists and is an array before filtering
      const applications = (studentData.applications && Array.isArray(studentData.applications)) 
        ? studentData.applications 
        : [];

      const admittedApplications = applications.filter(
        app => app.status === 'admitted'
      );

      if (admittedApplications.length > 1) {
        // Student needs to choose one institution
        await updateDoc(studentRef, {
          hasMultipleAdmissions: true,
          pendingAdmissionChoice: admittedApplications
        });

        // Send notification to student
        await this.createNotification(
          studentId,
          'multiple_admissions',
          'You have been admitted to multiple institutions. Please choose one.',
          { applications: admittedApplications }
        );
      }
    } catch (error) {
      console.error('Handle multiple admissions error:', error);
      // Don't throw error - this shouldn't block the main admission process
    }
  },

  // Student accepts admission (automatically rejects others)
  async acceptAdmission(studentId, acceptedApplicationId) {
    try {
      const studentRef = doc(db, 'students', studentId);
      const studentSnap = await getDoc(studentRef);
      const studentData = studentSnap.data();

      // FIX: Check if applications exists and is an array before mapping
      const applications = (studentData.applications && Array.isArray(studentData.applications)) 
        ? studentData.applications 
        : [];

      const updatedApplications = applications.map(app => {
        if (app.applicationId === acceptedApplicationId) {
          return { ...app, status: 'accepted', acceptedAt: new Date() };
        } else if (app.status === 'admitted') {
          return { ...app, status: 'rejected', rejectedAt: new Date() };
        }
        return app;
      });

      await updateDoc(studentRef, {
        applications: updatedApplications,
        hasMultipleAdmissions: false,
        pendingAdmissionChoice: []
      });

      // Notify institutions
      for (const app of applications) {
        if (app.status === 'admitted' || app.status === 'accepted') {
          const institutionRef = doc(db, 'institutions', app.institutionId);
          const institutionSnap = await getDoc(institutionRef);
          const institutionData = institutionSnap.data();

          // FIX: Check if applications exists and is an array before mapping
          const instApplications = (institutionData.applications && Array.isArray(institutionData.applications)) 
            ? institutionData.applications 
            : [];

          const updatedInstApplications = instApplications.map(instApp =>
            instApp.applicationId === app.applicationId
              ? { 
                  ...instApp, 
                  status: app.applicationId === acceptedApplicationId ? 'accepted' : 'rejected'
                }
              : instApp
          );

          await updateDoc(institutionRef, {
            applications: updatedInstApplications
          });

          // Handle waiting list if admission was rejected
          if (app.applicationId !== acceptedApplicationId && app.status === 'admitted') {
            await this.promoteFromWaitingList(app.institutionId, app.courseId);
          }
        }
      }

      // Log activity
      await this.logActivity(
        'admission_accepted',
        `Student accepted admission`,
        studentId,
        { acceptedApplicationId }
      );

      return { success: true, message: 'Admission accepted successfully' };

    } catch (error) {
      console.error('Accept admission error:', error);
      throw error;
    }
  },

  // Promote next student from waiting list
  async promoteFromWaitingList(institutionId, courseId) {
    try {
      const institutionRef = doc(db, 'institutions', institutionId);
      const institutionSnap = await getDoc(institutionRef);
      const institutionData = institutionSnap.data();

      // FIX: Check if waitingList exists and is an array before filtering
      const waitingList = (institutionData.waitingList && Array.isArray(institutionData.waitingList)) 
        ? institutionData.waitingList.filter(
            item => item.courseId === courseId && item.status === 'waiting'
          )
        : [];

      if (waitingList.length > 0) {
        const nextStudent = waitingList[0];
        
        // Update waiting list
        const currentWaitingList = (institutionData.waitingList && Array.isArray(institutionData.waitingList)) 
          ? institutionData.waitingList 
          : [];

        const updatedWaitingList = currentWaitingList.map(item =>
          item.studentId === nextStudent.studentId && item.courseId === courseId
            ? { ...item, status: 'admitted', admittedAt: new Date() }
            : item
        );

        await updateDoc(institutionRef, {
          waitingList: updatedWaitingList,
          admittedStudents: arrayUnion({
            studentId: nextStudent.studentId,
            courseId,
            admittedAt: new Date(),
            fromWaitingList: true
          })
        });

        // Update student application
        const studentRef = doc(db, 'students', nextStudent.studentId);
        const studentSnap = await getDoc(studentRef);
        const studentData = studentSnap.data();

        // FIX: Check if applications exists and is an array before mapping
        const applications = (studentData.applications && Array.isArray(studentData.applications)) 
          ? studentData.applications 
          : [];

        const updatedApplications = applications.map(app =>
          app.institutionId === institutionId && app.courseId === courseId
            ? { ...app, status: 'admitted', admittedAt: new Date(), fromWaitingList: true }
            : app
        );

        await updateDoc(studentRef, {
          applications: updatedApplications
        });

        // Send notification to promoted student
        await this.createNotification(
          nextStudent.studentId,
          'admission_promoted',
          'You have been admitted from the waiting list!',
          { institutionId, courseId }
        );
      }
    } catch (error) {
      console.error('Promote from waiting list error:', error);
      // Don't throw error - this shouldn't block the main process
    }
  },

  // Company posts job with automatic qualification matching
  async postJobWithMatching(companyId, jobData) {
    try {
      const jobsCollection = collection(db, 'jobPostings');
      
      const jobPost = {
        ...jobData,
        companyId,
        postedAt: new Date(),
        status: 'active',
        qualifiedApplicants: [],
        applications: []
      };

      // Add to jobPostings collection
      const docRef = await addDoc(jobsCollection, jobPost);

      // Automatically find qualified students
      await this.findQualifiedStudentsForJob(docRef.id, jobData.qualifications);

      return docRef.id;
    } catch (error) {
      console.error('Post job with matching error:', error);
      throw error;
    }
  },

  // Find qualified students based on job requirements
  async findQualifiedStudentsForJob(jobId, qualifications) {
    try {
      const studentsSnapshot = await getDocs(collection(db, 'students'));
      const qualifiedStudents = [];

      for (const studentDoc of studentsSnapshot.docs) {
        const student = { id: studentDoc.id, ...studentDoc.data() };
        const matchScore = await this.calculateJobMatchScore(student, qualifications);

        if (matchScore >= 60) { // Minimum 60% match
          qualifiedStudents.push({
            studentId: student.id,
            matchScore,
            matchedAt: new Date()
          });

          // Send notification to qualified student
          await this.createNotification(
            student.id,
            'job_match',
            'New job opportunity matches your profile!',
            { jobId, matchScore }
          );
        }
      }

      // Update job with qualified applicants
      const jobRef = doc(db, 'jobPostings', jobId);
      await updateDoc(jobRef, {
        qualifiedApplicants: qualifiedStudents
      });

    } catch (error) {
      console.error('Find qualified students error:', error);
      throw error;
    }
  },

  // Calculate job match score based on qualifications
  async calculateJobMatchScore(student, qualifications) {
    let score = 0;
    const maxScore = 100;

    // Education match (30%)
    if (student.education && qualifications.education) {
      if (student.education.level === qualifications.education) {
        score += 30;
      }
    }

    // Skills match (40%)
    if (student.skills && qualifications.skills) {
      const studentSkills = Array.isArray(student.skills) ? student.skills : [];
      const requiredSkills = Array.isArray(qualifications.skills) ? qualifications.skills : [];
      
      const matchedSkills = studentSkills.filter(skill => 
        requiredSkills.includes(skill)
      );
      const skillMatchPercent = requiredSkills.length > 0 ? (matchedSkills.length / requiredSkills.length) * 40 : 0;
      score += Math.min(skillMatchPercent, 40);
    }

    // Experience match (20%)
    if (student.experience && qualifications.experience) {
      const studentExp = parseInt(student.experience) || 0;
      const requiredExp = parseInt(qualifications.experience) || 0;
      
      if (studentExp >= requiredExp) {
        score += 20;
      } else {
        score += requiredExp > 0 ? (studentExp / requiredExp) * 20 : 0;
      }
    }

    // Certifications match (10%)
    if (student.certifications && qualifications.certifications) {
      const studentCerts = Array.isArray(student.certifications) ? student.certifications : [];
      const requiredCerts = Array.isArray(qualifications.certifications) ? qualifications.certifications : [];
      
      const matchedCerts = studentCerts.filter(cert =>
        requiredCerts.includes(cert)
      );
      const certMatchPercent = requiredCerts.length > 0 ? (matchedCerts.length / requiredCerts.length) * 10 : 0;
      score += Math.min(certMatchPercent, 10);
    }

    return Math.round(score);
  },

  // Student applies to job
  async applyToJob(studentId, jobId, applicationData) {
    try {
      const studentRef = doc(db, 'students', studentId);
      const jobRef = doc(db, 'jobPostings', jobId);

      const application = {
        applicationId: `${studentId}_${jobId}_${Date.now()}`,
        studentId,
        jobId,
        appliedAt: new Date(),
        status: 'pending',
        ...applicationData
      };

      // Update student job applications
      await updateDoc(studentRef, {
        jobApplications: arrayUnion(application)
      });

      // Update job applications
      await updateDoc(jobRef, {
        applications: arrayUnion({
          applicationId: application.applicationId,
          studentId,
          appliedAt: new Date(),
          status: 'pending'
        })
      });

      // Log activity
      await this.logActivity(
        'job_application',
        `Student applied to job`,
        studentId,
        { jobId, applicationId: application.applicationId }
      );

      return application;
    } catch (error) {
      console.error('Apply to job error:', error);
      throw error;
    }
  },

  // Utility functions
  async logActivity(action, description, userId, metadata = {}) {
    try {
      const activitiesCollection = collection(db, 'activities');
      await addDoc(activitiesCollection, {
        action,
        description,
        userId,
        metadata,
        timestamp: new Date(),
        ipAddress: 'system'
      });
    } catch (error) {
      console.error('Log activity error:', error);
    }
  },

  async createNotification(userId, type, message, data = {}) {
    try {
      const notificationsCollection = collection(db, 'notifications');
      await addDoc(notificationsCollection, {
        userId,
        type,
        message,
        data,
        read: false,
        createdAt: new Date()
      });
    } catch (error) {
      console.error('Create notification error:', error);
    }
  }
};