import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { Plus, Edit2, Trash2, Users, X, Printer, ChevronRight, User, Phone, MapPin, Calendar, CreditCard } from 'lucide-react-native';
import { saveMasterData, loadMasterData, MasterStudent, MasterData } from '../utils/storage';
import { exportMasterListToPDF } from '../utils/exporter';

// School info
const SCHOOL_NAME = 'Radhakrishna Saraswati Vidya Mandir';
const SCHOOL_ADDRESS = 'Patelnagar, Jogbani 854328';

const MasterScreen = () => {
  // State
  const [masterData, setMasterData] = useState<MasterData>({});
  const [selectedClass, setSelectedClass] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [showAddClass, setShowAddClass] = useState(false);

  // Student modal state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<MasterStudent | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewingStudent, setViewingStudent] = useState<MasterStudent | null>(null);
  
  // Basic Info
  const [studentRoll, setStudentRoll] = useState('');
  const [studentName, setStudentName] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  
  // Parent Info
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [mobile, setMobile] = useState('');
  
  // Address & Fees
  const [address, setAddress] = useState('');
  const [dob, setDob] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('');
  const [vehicleFee, setVehicleFee] = useState('');
  const [examFee, setExamFee] = useState('');
  const [previousSessionDue, setPreviousSessionDue] = useState('');

  // Load master data on mount
  useEffect(() => {
    const load = async () => {
      const data = await loadMasterData();
      setMasterData(data);
      // Select the first class if available
      const classes = Object.keys(data).sort();
      if (classes.length > 0 && !selectedClass) {
        setSelectedClass(classes[0]);
      }
    };
    load();
  }, []);

  // Save whenever masterData changes
  useEffect(() => {
    if (Object.keys(masterData).length > 0) {
      saveMasterData(masterData);
    }
  }, [masterData]);

  // Get sorted students for selected class
  const students = selectedClass
    ? [...(masterData[selectedClass] || [])].sort((a, b) => a.roll - b.roll)
    : [];

  const classList = Object.keys(masterData).sort();

  // ============ HELPERS ============

  const showNotification = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  // ============ CLASS MANAGEMENT ============

  const handleAddClass = () => {
    const name = newClassName.trim();
    if (!name) return;
    if (masterData[name]) {
      showNotification('Duplicate', `Class "${name}" already exists.`);
      return;
    }
    const updated = { ...masterData, [name]: [] };
    setMasterData(updated);
    setSelectedClass(name);
    setNewClassName('');
    setShowAddClass(false);
  };

  const handleDeleteClass = (className: string) => {
    const doDelete = () => {
      const updated = { ...masterData };
      delete updated[className];
      setMasterData(updated);
      saveMasterData(updated);
      if (selectedClass === className) {
        const remaining = Object.keys(updated).sort();
        setSelectedClass(remaining.length > 0 ? remaining[0] : '');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete class "${className}" and all its students?`)) doDelete();
    } else {
      Alert.alert('Delete Class', `Delete "${className}" and all its students?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  // ============ STUDENT MANAGEMENT ============

  const handleOpenAddStudent = () => {
    setEditingStudent(null);
    // Auto-suggest next roll number
    const maxRoll = students.length > 0 ? Math.max(...students.map((s) => s.roll)) : 0;
    setStudentRoll(String(maxRoll + 1));
    setStudentName('');
    setAdmissionNumber('');
    // Default to today
    const today = new Date().toLocaleDateString('en-GB'); // DD/MM/YYYY
    setAdmissionDate(today);
    setFatherName('');
    setMotherName('');
    setMobile('');
    setAddress('');
    setDob('');
    setBloodGroup('');
    setMonthlyFee('');
    setVehicleFee('');
    setExamFee('');
    setPreviousSessionDue('');
    setShowStudentModal(true);
  };

  const handleOpenEditStudent = (student: MasterStudent) => {
    setEditingStudent(student);
    setStudentRoll(String(student.roll));
    setStudentName(student.name);
    setAdmissionNumber(student.admissionNumber || '');
    setAdmissionDate(student.admissionDate || '');
    setFatherName(student.fatherName || '');
    setMotherName(student.motherName || '');
    setMobile(student.mobile || '');
    setAddress(student.address || '');
    setDob(student.dob || '');
    setBloodGroup(student.bloodGroup || '');
    setMonthlyFee(student.monthlyFee ? String(student.monthlyFee) : '');
    setVehicleFee(student.vehicleFee ? String(student.vehicleFee) : '');
    setExamFee(student.examFee ? String(student.examFee) : '');
    setPreviousSessionDue(student.previousSessionDue ? String(student.previousSessionDue) : '');
    setShowStudentModal(true);
  };

  const handleSaveStudent = () => {
    const name = studentName.trim();
    const roll = parseInt(studentRoll);
    const admNumber = admissionNumber.trim();
    const admDate = admissionDate.trim();
    const mobileNo = mobile.trim();
    const pDueStr = previousSessionDue.trim();
    
    // Numeric validation helper (allows digits or empty)
    const isValidNumber = (val: string) => val === '' || /^\d+$/.test(val);

    if (!isValidNumber(monthlyFee) || !isValidNumber(vehicleFee) || !isValidNumber(examFee) || !isValidNumber(pDueStr)) {
      showNotification('Input Error', 'Fees and dues must contain only numbers (0-9).');
      return;
    }

    const mFee = Number(monthlyFee) || 0;
    const vFee = Number(vehicleFee) || 0;
    const eFee = Number(examFee) || 0;
    const pDue = Number(pDueStr) || 0;

    // VALIDATION
    if (!name) {
      showNotification('Error', 'Student name is required.');
      return;
    }
    if (isNaN(roll) || roll <= 0) {
      showNotification('Error', 'Valid roll number is required.');
      return;
    }
    if (mobileNo && mobileNo.length !== 10) {
      showNotification('Error', 'Mobile number must be exactly 10 digits.');
      return;
    }
    if (mFee < 0 || vFee < 0 || eFee < 0 || pDue < 0) {
      showNotification('Error', 'Fees and dues cannot be negative.');
      return;
    }

    const currentStudents = masterData[selectedClass] || [];

    // Check for duplicate roll number (exclude current student if editing)
    const duplicateRoll = currentStudents.find(
      (s) => s.roll === roll && (!editingStudent || s.roll !== editingStudent.roll)
    );
    if (duplicateRoll) {
      showNotification('Duplicate', `Roll number ${roll} already exists for ${duplicateRoll.name}.`);
      return;
    }

    if (admNumber) {
      const duplicateAdm = currentStudents.find(
        (s) => s.admissionNumber === admNumber && (!editingStudent || s.roll !== editingStudent.roll)
      );
      if (duplicateAdm) {
        showNotification('Duplicate', `Admission # ${admNumber} already exists for ${duplicateAdm.name}.`);
        return;
      }
    }

    const newStudentData: MasterStudent = {
      roll,
      name,
      admissionNumber: admNumber,
      admissionDate: admDate,
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      mobile: mobileNo,
      address: address.trim(),
      dob: dob.trim(),
      bloodGroup: bloodGroup,
      monthlyFee: mFee,
      vehicleFee: vFee,
      examFee: eFee,
      previousSessionDue: pDue,
    };

    let updatedStudents: MasterStudent[];
    if (editingStudent) {
      // Edit existing
      updatedStudents = currentStudents.map((s) =>
        s.roll === editingStudent.roll ? newStudentData : s
      );
    } else {
      // Add new
      updatedStudents = [...currentStudents, newStudentData];
    }

    // Sort by roll
    updatedStudents.sort((a, b) => a.roll - b.roll);

    const updated = { ...masterData, [selectedClass]: updatedStudents };
    setMasterData(updated);
    setShowStudentModal(false);
  };

  const handleDeleteStudent = (student: MasterStudent) => {
    const doDelete = () => {
      const currentStudents = masterData[selectedClass] || [];
      const updatedStudents = currentStudents.filter((s) => s.roll !== student.roll);
      const updated = { ...masterData, [selectedClass]: updatedStudents };
      setMasterData(updated);
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete student "${student.name}" (Roll ${student.roll})?`)) doDelete();
    } else {
      Alert.alert('Delete Student', `Delete "${student.name}" (Roll ${student.roll})?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  const handleViewStudent = (student: MasterStudent) => {
    setViewingStudent(student);
    setShowDetailModal(true);
  };

  const handleEditFromView = () => {
    if (viewingStudent) {
      const student = viewingStudent;
      setShowDetailModal(false);
      handleOpenEditStudent(student);
    }
  };

  const handlePrint = () => {
    if (!selectedClass) return;
    exportMasterListToPDF(students, selectedClass);
  };

  // ============ RENDER ============

  return (
    <View style={styles.container}>
      {/* School Header */}
      <View style={styles.schoolHeader}>
        <Text style={styles.schoolName}>{SCHOOL_NAME}</Text>
        <Text style={styles.schoolAddress}>{SCHOOL_ADDRESS}</Text>
      </View>

      {/* BACKGROUND LOGO WATERMARK */}
      <View style={styles.backgroundContainer} pointerEvents="none">
        <Image 
          source={require('../../assets/brand/logo.png')} 
          style={styles.backgroundImage}
          resizeMode="contain"
        />
      </View>

      <Text style={styles.screenTitle}>Master Student Records</Text>

      {/* Class Tabs */}
      <View style={styles.classSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classTabs}>
          {classList.map((cls) => (
            <TouchableOpacity
              key={cls}
              style={[styles.classTab, selectedClass === cls && styles.classTabActive]}
              onPress={() => setSelectedClass(cls)}
            >
              <Text style={[styles.classTabText, selectedClass === cls && styles.classTabTextActive]}>
                {cls}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Add Class Button */}
          {!showAddClass ? (
            <TouchableOpacity style={styles.addClassBtn} onPress={() => setShowAddClass(true)}>
              <Plus size={16} color="#4f46e5" />
              <Text style={styles.addClassBtnText}>Add Class</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.addClassInput}>
              <TextInput
                style={styles.classInput}
                placeholder="e.g. Class V"
                value={newClassName}
                onChangeText={setNewClassName}
                autoFocus
              />
              <TouchableOpacity style={styles.classInputBtn} onPress={handleAddClass}>
                <Text style={styles.classInputBtnText}>Add</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowAddClass(false)}>
                <X size={18} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Student Cards List */}
      {selectedClass ? (
        <View style={styles.studentSection}>
          <View style={styles.studentHeader}>
            <Text style={styles.studentCount}>
              <Users size={14} color="#6b7280" /> {students.length} students in {selectedClass}
            </Text>
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={[styles.actionBtn, styles.deleteClassBtn, { marginRight: 8 }]} 
                onPress={() => handleDeleteClass(selectedClass)}
              >
                <Trash2 size={14} color="#dc2626" />
                <Text style={styles.deleteClassBtnText}>Delete Class</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.addStudentBtn} onPress={handleOpenAddStudent}>
                <Plus size={16} color="#fff" />
                <Text style={styles.addStudentBtnText}>Add Student</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.cardList} showsVerticalScrollIndicator={false}>
            {students.map((student) => (
              <TouchableOpacity 
                key={student.roll} 
                style={styles.studentCard}
                onPress={() => handleViewStudent(student)}
              >
                <View style={styles.cardInfo}>
                  <View style={styles.rollBadge}>
                    <Text style={styles.rollText}>{student.roll}</Text>
                  </View>
                  <View style={styles.nameDetails}>
                    <Text style={styles.cardName}>{student.name}</Text>
                    <Text style={styles.cardSubtext}>{student.admissionNumber ? `Adm: ${student.admissionNumber}` : 'No Adm #'}</Text>
                  </View>
                </View>
                <View style={[styles.cardAction, { flexDirection: 'row', alignItems: 'center' }]}>
                  {student.mobile ? (
                    <View style={styles.mobileHint}>
                      <Phone size={12} color="#64748b" />
                      <Text style={styles.mobileHintText}>{student.mobile}</Text>
                    </View>
                  ) : null}
                  <ChevronRight size={20} color="#cbd5e1" />
                </View>
              </TouchableOpacity>
            ))}
            
            {students.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No students added yet. Tap "Add Student" to begin.</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.masterFooter}>
             <TouchableOpacity style={styles.printBtn} onPress={handlePrint}>
               <Printer size={18} color="#fff" />
               <Text style={styles.printBtnText}>Print Class List (A4)</Text>
             </TouchableOpacity>
             
             {/* BRANDING FOOTER */}
             <View style={styles.brandingFooter}>
                <Text style={styles.brandingText}>© GemSphere Technologies Pvt Ltd</Text>
             </View>
          </View>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            No classes created yet. Tap "Add Class" above to get started.
          </Text>
        </View>
      )}

      {/* Student View (Detail) Modal */}
      <Modal visible={showDetailModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <View style={styles.detailAvatar}>
                <User size={30} color="#fff" />
              </View>
              <View style={styles.detailMainInfo}>
                <Text style={styles.detailName}>{viewingStudent?.name}</Text>
                <Text style={styles.detailClass}>Roll: {viewingStudent?.roll} • {selectedClass}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                <X size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.detailBody}>
              <View style={styles.detailSection}>
                <View style={styles.detailItem}>
                  <Phone size={14} color="#4f46e5" />
                  <Text style={styles.detailLabel}>Mobile</Text>
                  <Text style={styles.detailValue}>{viewingStudent?.mobile || 'Not set'}</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Parental Information</Text>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Father's Name</Text>
                  <Text style={styles.detailValue}>{viewingStudent?.fatherName || '-'}</Text>
                </View>
                <View style={{height: 1, backgroundColor: '#f1f5f9', marginVertical: 8}} />
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Mother's Name</Text>
                  <Text style={styles.detailValue}>{viewingStudent?.motherName || '-'}</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Other Details</Text>
                <View style={styles.gridRow}>
                  <View style={styles.gridItem}>
                    <Calendar size={14} color="#4f46e5" />
                    <Text style={styles.detailLabel}>DOB</Text>
                    <Text style={styles.detailValue}>{viewingStudent?.dob || '-'}</Text>
                  </View>
                  <View style={styles.gridItem}>
                    <Text style={styles.detailLabel}>Blood Group</Text>
                    <Text style={styles.detailValue}>{viewingStudent?.bloodGroup || '-'}</Text>
                  </View>
                </View>
                <View style={{height: 1, backgroundColor: '#f1f5f9', marginVertical: 8}} />
                <View style={styles.detailItem}>
                  <MapPin size={14} color="#4f46e5" />
                  <Text style={styles.detailLabel}>Address</Text>
                  <Text style={styles.detailValue}>{viewingStudent?.address || 'No address'}</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={[styles.sectionTitle, { color: '#dc2626' }]}>Default Fees</Text>
                <View style={styles.gridRow}>
                  <View style={styles.gridItem}>
                    <CreditCard size={14} color="#4f46e5" />
                    <Text style={styles.detailLabel}>Monthly</Text>
                    <Text style={styles.detailValue}>₹{viewingStudent?.monthlyFee || 0}</Text>
                  </View>
                  <View style={styles.gridItem}>
                    <Text style={styles.detailLabel}>Vehicle</Text>
                    <Text style={styles.detailValue}>₹{viewingStudent?.vehicleFee || 0}</Text>
                  </View>
                </View>
                <View style={{height: 1, backgroundColor: '#f1f5f9', marginVertical: 8}} />
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Prev Session Due</Text>
                  <Text style={[styles.detailValue, { color: '#be123c' }]}>₹{viewingStudent?.previousSessionDue || 0}</Text>
                </View>
              </View>
            </ScrollView>

            <View style={styles.detailFooter}>
              <TouchableOpacity 
                style={styles.deleteBtnSmall} 
                onPress={() => {
                  if (viewingStudent) {
                    setShowDetailModal(false);
                    handleDeleteStudent(viewingStudent);
                  }
                }}
              >
                <Trash2 size={18} color="#ef4444" />
                <Text style={styles.deleteBtnTextSmall}>Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.editBtnFull} onPress={handleEditFromView}>
                <Edit2 size={18} color="#fff" />
                <Text style={styles.editBtnTextFull}>Edit Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Student Add/Edit Modal (Existing) */}
      <Modal visible={showStudentModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingStudent ? 'Edit Student Profile' : 'New Student Registration'}
              </Text>
              <TouchableOpacity onPress={() => setShowStudentModal(false)}>
                <X size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* SECTION: BASIC INFO */}
              <View style={styles.formSection}>
                <Text style={styles.sectionHeading}>Basic Information</Text>
                <View style={styles.inputRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Roll Number *</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={studentRoll}
                      onChangeText={setStudentRoll}
                      keyboardType="numeric"
                      placeholder="Roll #"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Admission Number</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={admissionNumber}
                      onChangeText={setAdmissionNumber}
                      placeholder="Adm #"
                    />
                  </View>
                </View>

                <Text style={styles.inputLabel}>Student Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  value={studentName}
                  onChangeText={setStudentName}
                  placeholder="Enter full name"
                />

                <Text style={styles.inputLabel}>Admission Date</Text>
                <TextInput
                  style={styles.modalInput}
                  value={admissionDate}
                  onChangeText={setAdmissionDate}
                  placeholder="DD/MM/YYYY"
                />
              </View>

              {/* SECTION: PARENT INFO */}
              <View style={styles.formSection}>
                <Text style={styles.sectionHeading}>Parental Details</Text>
                <Text style={styles.inputLabel}>Father's Name</Text>
                <TextInput
                  style={styles.modalInput}
                  value={fatherName}
                  onChangeText={setFatherName}
                  placeholder="Father's full name"
                />

                <Text style={styles.inputLabel}>Mother's Name</Text>
                <TextInput
                  style={styles.modalInput}
                  value={motherName}
                  onChangeText={setMotherName}
                  placeholder="Mother's full name"
                />

                <Text style={styles.inputLabel}>Mobile Number (10 digits)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="numeric"
                  maxLength={10}
                  placeholder="Contact number"
                />
              </View>

              {/* SECTION: ADDRESS */}
              <View style={styles.formSection}>
                <Text style={styles.sectionHeading}>Residential Address</Text>
                <TextInput
                  style={[styles.modalInput, styles.textArea]}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Enter full address"
                  multiline
                  numberOfLines={3}
                />

                <View style={styles.inputRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Date of Birth</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={dob}
                      onChangeText={setDob}
                      placeholder="DD/MM/YYYY"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Blood Group</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={bloodGroup}
                      onChangeText={setBloodGroup}
                      placeholder="e.g. O+"
                    />
                  </View>
                </View>
              </View>

              {/* SECTION: FEES */}
              <View style={[styles.formSection, { backgroundColor: '#f0f9ff', borderColor: '#bae6fd' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <CreditCard size={16} color="#0369a1" />
                  <Text style={[styles.sectionHeading, { color: '#0369a1', marginBottom: 0, marginLeft: 8 }]}>Fee Structure (Default)</Text>
                </View>
                
                <View style={styles.inputRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Monthly Fee (₹)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={monthlyFee}
                      onChangeText={setMonthlyFee}
                      keyboardType="numeric"
                      placeholder="e.g. 1200"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Vehicle Fee (₹)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={vehicleFee}
                      onChangeText={setVehicleFee}
                      keyboardType="numeric"
                      placeholder="e.g. 500"
                    />
                  </View>
                </View>
                
                <View style={styles.inputRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Exam Fee (₹)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={examFee}
                      onChangeText={setExamFee}
                      keyboardType="numeric"
                      placeholder="e.g. 200"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Previous Session Due (₹)</Text>
                    <TextInput
                      style={[styles.modalInput, { color: '#be123c', fontWeight: '800' }]}
                      value={previousSessionDue}
                      onChangeText={setPreviousSessionDue}
                      keyboardType="numeric"
                      placeholder="e.g. 1500"
                    />
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowStudentModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveStudent}
              >
                <Text style={styles.saveBtnText}>
                  {editingStudent ? 'Update' : 'Register'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ============ STYLES ============
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.05,
    zIndex: -1,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  schoolHeader: {
    paddingTop: 4,
    paddingBottom: 4,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  schoolName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e3a8a',
    textAlign: 'center',
  },
  schoolAddress: {
    fontSize: 10,
    color: '#6b7280',
    textAlign: 'center',
  },
  screenTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e3a8a',
    textAlign: 'center',
    paddingVertical: 10,
    letterSpacing: 0.5,
  },
  // Class tabs
  classSection: { paddingHorizontal: 10, marginBottom: 4 },
  classTabs: { flexDirection: 'row' },
  classTab: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#e5e7eb',
    marginRight: 6,
  },
  classTabActive: { backgroundColor: '#4f46e5' },
  classTabText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  classTabTextActive: { color: '#fff' },
  addClassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4f46e5',
    borderStyle: 'dashed',
  },
  addClassBtnText: { marginLeft: 4, color: '#4f46e5', fontWeight: '600', fontSize: 12 },
  addClassInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  classInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    width: 100,
    backgroundColor: '#fff',
  },
  classInputBtn: {
    backgroundColor: '#4f46e5',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  classInputBtnText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  // Student section
  studentSection: { flex: 1, paddingHorizontal: 10 },
  studentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  studentCount: { fontSize: 12, color: '#6b7280' },
  addStudentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4f46e5',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  addStudentBtnText: { color: '#fff', fontWeight: '600', marginLeft: 4, fontSize: 11 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
  },
  deleteClassBtn: {
    borderColor: '#fecaca',
    backgroundColor: '#fff1f2',
  },
  deleteClassBtnText: {
    color: '#dc2626',
    fontWeight: '600',
    marginLeft: 4,
    fontSize: 11,
  },
  // Card list styles
  cardList: { flex: 1, marginTop: 10 },
  studentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#4f46e5',
  },
  cardInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rollBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rollText: { fontSize: 13, fontWeight: 'bold', color: '#4f46e5' },
  nameDetails: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  cardSubtext: { fontSize: 11, color: '#64748b', marginTop: 1 },
  cardAction: { gap: 10 },
  mobileHint: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mobileHintText: { fontSize: 11, color: '#64748b' },
  masterFooter: { 
    marginTop: 10, 
    flexDirection: 'column', 
    alignItems: 'center', 
    gap: 8,
    paddingBottom: 20
  },
  brandingFooter: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    width: '100%',
    paddingTop: 8,
    alignItems: 'center'
  },
  brandingText: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: 'bold',
    fontStyle: 'italic'
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#334155',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  printBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyText: {
    fontSize: 13,
    color: '#9ca3af',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  // Full detail view styles
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  detailHeader: {
    backgroundColor: '#f8fafc',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detailAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#4f46e5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  detailMainInfo: { flex: 1 },
  detailName: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  detailClass: { fontSize: 13, color: '#64748b', marginTop: 2 },
  detailBody: { padding: 20 },
  detailSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', marginBottom: 10, letterSpacing: 1 },
  detailItem: { marginBottom: 8 },
  detailLabel: { fontSize: 11, color: '#94a3b8', marginBottom: 2 },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#1e293b' },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between' },
  gridItem: { flex: 1 },
  detailFooter: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 10,
  },
  deleteBtnSmall: {
    padding: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fee2e2',
    backgroundColor: '#fff',
  },
  deleteBtnTextSmall: { color: '#ef4444', marginLeft: 4, fontWeight: 'bold' },
  editBtnFull: {
    flex: 1,
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  editBtnTextFull: { color: '#fff', fontWeight: 'bold' },
  // Modal (Existing)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '92%',
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1e293b',
  },
  modalBody: { padding: 16 },
  formSection: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4f46e5',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  inputRow: { flexDirection: 'row', marginBottom: 4 },
  inputLabel: { fontSize: 11, color: '#64748b', marginBottom: 4, fontWeight: '600' },
  modalInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#fff',
    marginBottom: 12,
    color: '#1e293b',
  },
  textArea: { height: 70, textAlignVertical: 'top' },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 12,
  },
  modalBtn: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  saveBtn: { backgroundColor: '#4f46e5' },
  cancelBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cancelBtnText: { color: '#6b7280', fontWeight: '600', fontSize: 13 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

export default MasterScreen;
