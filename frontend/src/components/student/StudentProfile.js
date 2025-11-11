import React, { useState, useEffect } from 'react';
import { db, storage } from '../../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const StudentProfile = () => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    education: {
      level: '',
      field: '',
      institution: '',
      completionYear: ''
    },
    skills: [],
    experience: '',
    gpa: ''
  });
  const [newSkill, setNewSkill] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // SIMPLIFIED user ID detection
  const getCurrentUserId = () => {
    try {
      // Method 1: Check common Firebase auth keys
      const firebaseKeys = [
        'firebase:authUser:',
        'currentUser',
        'user',
        'authUser'
      ];

      for (const keyPattern of firebaseKeys) {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.includes(keyPattern)) {
            try {
              const data = JSON.parse(localStorage.getItem(key));
              if (data?.uid) return data.uid;
              if (data?.user?.uid) return data.user.uid;
            } catch (e) {
              // Skip if not JSON
            }
          }
        }
      }

      // Method 2: Check for direct user ID
      const directKeys = ['userId', 'uid', 'userID'];
      for (const key of directKeys) {
        const value = localStorage.getItem(key);
        if (value) return value;
      }

      // Method 3: Get current user from your auth system
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      if (currentUser?.uid) return currentUser.uid;
      if (currentUser?.id) return currentUser.id;

      return null;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  useEffect(() => {
    loadStudentProfile();
  }, []);

  const loadStudentProfile = async () => {
    setLoading(true);
    try {
      const studentId = getCurrentUserId();
      console.log('Student ID:', studentId);

      if (!studentId) {
        setUploadError('Please log in to access your profile. No user ID found.');
        setLoading(false);
        return;
      }

      const studentDoc = await getDoc(doc(db, 'students', studentId));
      
      if (studentDoc.exists()) {
        const studentData = studentDoc.data();
        console.log('Student data loaded:', studentData);
        
        setStudent({ id: studentDoc.id, ...studentData });
        setFormData({
          fullName: studentData.fullName || '',
          email: studentData.email || '',
          phone: studentData.phone || '',
          address: studentData.address || '',
          education: studentData.education || {
            level: '',
            field: '',
            institution: '',
            completionYear: ''
          },
          skills: studentData.skills || [],
          experience: studentData.experience || '',
          gpa: studentData.gpa || ''
        });
      } else {
        // Create new student profile
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const newStudentData = {
          fullName: currentUser.displayName || currentUser.name || '',
          email: currentUser.email || '',
          phone: '',
          address: '',
          education: {
            level: '',
            field: '',
            institution: '',
            completionYear: ''
          },
          skills: [],
          experience: '',
          gpa: '',
          createdAt: new Date(),
          updatedAt: new Date(),
          profileCompleted: false
        };

        await setDoc(doc(db, 'students', studentId), newStudentData);
        
        setStudent({ id: studentId, ...newStudentData });
        setFormData(newStudentData);
        
        setSuccessMessage('New student profile created! You can now edit your information.');
        setTimeout(() => setSuccessMessage(''), 4000);
      }
    } catch (error) {
      console.error('Error loading student profile:', error);
      setUploadError('Failed to load profile. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleFileUpload = async (fileType, file) => {
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File size too large. Maximum 5MB allowed.');
      setTimeout(() => setUploadError(''), 5000);
      return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Please upload PDF, JPG, or PNG files only.');
      setTimeout(() => setUploadError(''), 5000);
      return;
    }

    setUploading(true);
    setUploadError('');

    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in to upload files.');
      }

      // Create file reference
      const timestamp = Date.now();
      const fileExtension = file.name.split('.').pop();
      const fileName = `${fileType}_${timestamp}.${fileExtension}`;
      const fileRef = ref(storage, `students/${studentId}/${fileName}`);

      // Upload file
      const snapshot = await uploadBytes(fileRef, file);

      // Get download URL
      const downloadURL = await getDownloadURL(snapshot.ref);

      // Prepare update data
      let updateData = {};
      if (fileType === 'transcript') {
        updateData = {
          transcriptUrl: downloadURL,
          transcriptName: file.name,
          transcriptUploadedAt: new Date()
        };
      } else if (fileType === 'idDocument') {
        updateData = {
          idDocumentUrl: downloadURL,
          idDocumentName: file.name,
          idDocumentUploadedAt: new Date()
        };
      } else if (fileType === 'certificates') {
        const currentCertificates = student?.certificates || [];
        updateData = {
          certificates: [...currentCertificates, {
            url: downloadURL,
            name: file.name,
            uploadedAt: new Date(),
            type: 'certificate'
          }]
        };
      }

      // Update Firestore
      await setDoc(doc(db, 'students', studentId), updateData, { merge: true });

      // Update local state
      setStudent(prev => ({ ...prev, ...updateData }));
      setSuccessMessage(`${fileType.charAt(0).toUpperCase() + fileType.slice(1)} uploaded successfully!`);
      setTimeout(() => setSuccessMessage(''), 3000);
      
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError(`Upload failed: ${error.message}`);
      setTimeout(() => setUploadError(''), 5000);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setUploadError('');

    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in to save your profile.');
      }

      // Prepare update data
      const updateData = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone || '',
        address: formData.address || '',
        education: {
          level: formData.education.level || '',
          field: formData.education.field || '',
          institution: formData.education.institution || '',
          completionYear: formData.education.completionYear || ''
        },
        skills: formData.skills || [],
        experience: formData.experience || '',
        gpa: formData.gpa || '',
        updatedAt: new Date(),
        profileCompleted: true
      };

      // Update Firestore
      await setDoc(doc(db, 'students', studentId), updateData, { merge: true });

      // Update local state
      setStudent(prev => ({ ...prev, ...updateData }));
      setEditing(false);
      setSuccessMessage('Profile updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
      
    } catch (error) {
      console.error('Error saving profile:', error);
      setUploadError('Failed to save profile. Please try again.');
      setTimeout(() => setUploadError(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAsGraduated = async () => {
    if (!window.confirm('Mark yourself as graduated? This will make you visible to companies for employment.')) {
      return;
    }

    setSaving(true);
    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in to update your status.');
      }

      await setDoc(doc(db, 'students', studentId), {
        hasCompletedStudies: true,
        studyCompletionDate: new Date(),
        updatedAt: new Date()
      }, { merge: true });

      setStudent(prev => ({
        ...prev,
        hasCompletedStudies: true,
        studyCompletionDate: new Date()
      }));

      setSuccessMessage('Congratulations! You are now marked as graduated and visible to employers.');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      console.error('Error marking as graduated:', error);
      setUploadError('Failed to update status. Please try again.');
      setTimeout(() => setUploadError(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const clearMessages = () => {
    setSuccessMessage('');
    setUploadError('');
  };

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
        <div>
          <h5 className="mb-0">Student Profile</h5>
          <small className="text-muted">Manage your personal and academic information</small>
        </div>
        <div>
          {!editing && (
            <button 
              className="btn btn-primary me-2"
              onClick={() => setEditing(true)}
            >
              Edit Profile
            </button>
          )}
          {student?.hasCompletedStudies ? (
            <span className="badge bg-success">Graduated</span>
          ) : (
            <button 
              className="btn btn-success"
              onClick={handleMarkAsGraduated}
              disabled={saving}
            >
              {saving ? 'Marking...' : 'Mark as Graduated'}
            </button>
          )}
        </div>
      </div>

      <div className="card-body">
        {/* Success and Error Messages */}
        {successMessage && (
          <div className="alert alert-success alert-dismissible fade show">
            {successMessage}
            <button type="button" className="btn-close" onClick={clearMessages}></button>
          </div>
        )}
        
        {uploadError && (
          <div className="alert alert-danger alert-dismissible fade show">
            {uploadError}
            <button type="button" className="btn-close" onClick={clearMessages}></button>
          </div>
        )}

        {/* Upload Status */}
        {uploading && (
          <div className="alert alert-info">
            <div className="d-flex align-items-center">
              <div className="spinner-border spinner-border-sm me-2"></div>
              <span>Uploading file... Please wait.</span>
            </div>
          </div>
        )}

        {/* Personal Information */}
        <div className="row mb-4">
          <div className="col-md-6 mb-3">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control"
              value={formData.fullName}
              onChange={(e) => handleInputChange('fullName', e.target.value)}
              disabled={!editing}
              placeholder="Enter your full name"
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              disabled={!editing}
              placeholder="Enter your email"
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              className="form-control"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              disabled={!editing}
              placeholder="Enter your phone number"
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Address</label>
            <input
              type="text"
              className="form-control"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              disabled={!editing}
              placeholder="Enter your address"
            />
          </div>
        </div>

        {/* Education Information */}
        <div className="row mb-4">
          <div className="col-12">
            <h6>Education Information</h6>
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Education Level</label>
            <select
              className="form-select"
              value={formData.education.level}
              onChange={(e) => handleInputChange('education.level', e.target.value)}
              disabled={!editing}
            >
              <option value="">Select Level</option>
              <option value="Certificate">Certificate</option>
              <option value="Diploma">Diploma</option>
              <option value="Bachelor">Bachelor's Degree</option>
              <option value="Honors">Honors Degree</option>
              <option value="Masters">Master's Degree</option>
              <option value="PhD">PhD</option>
            </select>
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Field of Study</label>
            <input
              type="text"
              className="form-control"
              value={formData.education.field}
              onChange={(e) => handleInputChange('education.field', e.target.value)}
              disabled={!editing}
              placeholder="e.g., Computer Science, Business Administration"
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Institution</label>
            <input
              type="text"
              className="form-control"
              value={formData.education.institution}
              onChange={(e) => handleInputChange('education.institution', e.target.value)}
              disabled={!editing}
              placeholder="e.g., National University of Lesotho"
            />
          </div>
          <div className="col-md-3 mb-3">
            <label className="form-label">Completion Year</label>
            <input
              type="number"
              className="form-control"
              value={formData.education.completionYear}
              onChange={(e) => handleInputChange('education.completionYear', e.target.value)}
              disabled={!editing}
              min="2000"
              max="2030"
              placeholder="2024"
            />
          </div>
          <div className="col-md-3 mb-3">
            <label className="form-label">GPA</label>
            <input
              type="number"
              step="0.1"
              className="form-control"
              value={formData.gpa}
              onChange={(e) => handleInputChange('gpa', e.target.value)}
              disabled={!editing}
              min="0"
              max="4.0"
              placeholder="3.5"
            />
          </div>
        </div>

        {/* Skills */}
        <div className="row mb-4">
          <div className="col-12">
            <h6>Skills</h6>
            <div className="d-flex flex-wrap gap-2 mb-3">
              {formData.skills.map((skill, index) => (
                <span key={index} className="badge bg-primary">
                  {skill}
                  {editing && (
                    <button
                      type="button"
                      className="btn-close btn-close-white ms-1"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label="Remove skill"
                    ></button>
                  )}
                </span>
              ))}
            </div>
            {editing && (
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add a skill"
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
                />
                <button
                  className="btn btn-outline-primary"
                  type="button"
                  onClick={handleAddSkill}
                >
                  Add Skill
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Work Experience */}
        <div className="row mb-4">
          <div className="col-md-6">
            <label className="form-label">Work Experience (years)</label>
            <input
              type="number"
              className="form-control"
              value={formData.experience}
              onChange={(e) => handleInputChange('experience', e.target.value)}
              disabled={!editing}
              min="0"
              placeholder="0"
            />
          </div>
        </div>

        {/* Document Upload Section */}
        <div className="row mb-4">
          <div className="col-12">
            <h6>Document Upload</h6>
            <div className="alert alert-warning">
              <small>
                <strong>Note:</strong> Files should be smaller than 5MB. Supported formats: PDF, JPG, PNG.
              </small>
            </div>
            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label">Academic Transcript</label>
                <input
                  type="file"
                  className="form-control"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('transcript', e.target.files[0])}
                  disabled={uploading}
                />
                {student?.transcriptUrl && (
                  <div className="mt-1">
                    <small className="text-success">✓ Transcript uploaded</small>
                    {student.transcriptName && (
                      <small className="text-muted d-block">File: {student.transcriptName}</small>
                    )}
                  </div>
                )}
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label">ID Document</label>
                <input
                  type="file"
                  className="form-control"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('idDocument', e.target.files[0])}
                  disabled={uploading}
                />
                {student?.idDocumentUrl && (
                  <div className="mt-1">
                    <small className="text-success">✓ ID document uploaded</small>
                    {student.idDocumentName && (
                      <small className="text-muted d-block">File: {student.idDocumentName}</small>
                    )}
                  </div>
                )}
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label">Additional Certificates</label>
                <input
                  type="file"
                  className="form-control"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('certificates', e.target.files[0])}
                  disabled={uploading}
                />
                {student?.certificates && student.certificates.length > 0 && (
                  <div className="mt-1">
                    <small className="text-success">✓ {student.certificates.length} certificate(s) uploaded</small>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {editing && (
          <div className="d-flex gap-2">
            <button
              className="btn btn-primary"
              onClick={handleSaveProfile}
              disabled={saving || uploading}
            >
              {saving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
            <button
              className="btn btn-outline-secondary"
              onClick={() => {
                setEditing(false);
                loadStudentProfile();
                clearMessages();
              }}
              disabled={saving || uploading}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentProfile;