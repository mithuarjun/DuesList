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
} from 'react-native';
import { Plus, Edit2, Trash2, Users, X } from 'lucide-react-native';
import { saveMasterData, loadMasterData, MasterStudent, MasterData } from '../utils/storage';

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
  const [monthlyFee, setMonthlyFee] = useState('');
  const [vehicleFee, setVehicleFee] = useState('');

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
    setMonthlyFee('0');
    setVehicleFee('0');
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
    setMonthlyFee(String(student.monthlyFee || 0));
    setVehicleFee(String(student.vehicleFee || 0));
    setShowStudentModal(true);
  };

  const handleSaveStudent = () => {
    const name = studentName.trim();
    const roll = parseInt(studentRoll);
    const admNumber = admissionNumber.trim();
    const admDate = admissionDate.trim();
    const mobileNo = mobile.trim();
    const mFee = Number(monthlyFee) || 0;
    const vFee = Number(vehicleFee) || 0;

    // VALIDATION
    if (!name) {
      showNotification('Error', 'Student name is required.');
      return;
    }
    if (!admNumber) {
      showNotification('Error', 'Admission Number is required.');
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
    if (mFee < 0 || vFee < 0) {
      showNotification('Error', 'Fees cannot be negative.');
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

    // Check for duplicate Admission Number
    const duplicateAdm = currentStudents.find(
      (s) => s.admissionNumber === admNumber && (!editingStudent || s.roll !== editingStudent.roll)
    );
    if (duplicateAdm) {
      showNotification('Duplicate', `Admission # ${admNumber} already exists for ${duplicateAdm.name}.`);
      return;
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
      monthlyFee: mFee,
      vehicleFee: vFee,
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

  // ============ HELPERS ============

  const showNotification = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  // ============ RENDER ============

  return (
    <View style={styles.container}>
      {/* School Header */}
      <View style={styles.schoolHeader}>
        <Text style={styles.schoolName}>{SCHOOL_NAME}</Text>
        <Text style={styles.schoolAddress}>{SCHOOL_ADDRESS}</Text>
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
              onLongPress={() => handleDeleteClass(cls)}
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

      {/* Student List */}
      {selectedClass ? (
        <View style={styles.studentSection}>
          <View style={styles.studentHeader}>
            <Text style={styles.studentCount}>
              <Users size={14} color="#6b7280" /> {students.length} students in {selectedClass}
            </Text>
            <TouchableOpacity style={styles.addStudentBtn} onPress={handleOpenAddStudent}>
              <Plus size={16} color="#fff" />
              <Text style={styles.addStudentBtnText}>Add Student</Text>
            </TouchableOpacity>
          </View>

          {/* Table Header */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, { width: 60 }]}>Roll</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Student Name</Text>
            <Text style={[styles.tableHeaderCell, { width: 80 }]}>Actions</Text>
          </View>

          {/* Table Rows */}
          <ScrollView style={styles.tableBody}>
            {students.map((student) => (
              <View key={student.roll} style={styles.tableRow}>
                <Text style={[styles.tableCell, { width: 60, textAlign: 'center' }]}>
                  {student.roll}
                </Text>
                <Text style={[styles.tableCell, { flex: 1 }]}>{student.name}</Text>
                <View style={[styles.tableCell, styles.actionCell, { width: 80 }]}>
                  <TouchableOpacity onPress={() => handleOpenEditStudent(student)} style={styles.iconBtn}>
                    <Edit2 size={15} color="#4f46e5" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteStudent(student)} style={styles.iconBtn}>
                    <Trash2 size={15} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {students.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No students added yet. Tap "Add Student" to begin.</Text>
              </View>
            )}
          </ScrollView>

          <Text style={styles.hintText}>💡 Long-press a class tab to delete it.</Text>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            No classes created yet. Tap "Add Class" above to get started.
          </Text>
        </View>
      )}

      {/* Student Add/Edit Modal */}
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
                  <View style={{ flex: 2 }}>
                    <Text style={styles.inputLabel}>Admission Number *</Text>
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
              </View>

              {/* SECTION: FEES */}
              <View style={styles.formSection}>
                <Text style={styles.sectionHeading}>Default Fee Structure</Text>
                <View style={styles.inputRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Monthly Fee (₹)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={monthlyFee}
                      onChangeText={setMonthlyFee}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Vehicle Fee (₹)</Text>
                    <TextInput
                      style={styles.modalInput}
                      value={vehicleFee}
                      onChangeText={setVehicleFee}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveStudent}
              >
                <Text style={styles.saveBtnText}>
                  {editingStudent ? 'Update Details' : 'Register Student'}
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
  schoolHeader: {
    paddingTop: 6,
    paddingBottom: 4,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  schoolName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e3a8a',
    textAlign: 'center',
  },
  schoolAddress: {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
  },
  screenTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4f46e5',
    textAlign: 'center',
    paddingVertical: 5,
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
  // Table
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#e8ecf1',
    borderWidth: 1,
    borderColor: '#c7cdd5',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  tableHeaderCell: {
    padding: 8,
    fontWeight: 'bold',
    fontSize: 11,
    color: '#1f2937',
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: '#c7cdd5',
  },
  tableBody: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: '#c7cdd5',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: '#fff',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tableCell: {
    padding: 8,
    fontSize: 13,
    color: '#374151',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  actionCell: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  iconBtn: { padding: 4 },
  hintText: {
    fontSize: 10,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 6,
  },
  // Empty state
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
  // Modal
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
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
  modalBody: {
    padding: 16,
  },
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
    letterSpacing: 0.5,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 4,
    fontWeight: '600',
  },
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
  textArea: {
    height: 70,
    textAlignVertical: 'top',
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  modalBtn: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
  },
  cancelBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 6,
  },
  saveBtn: {
    backgroundColor: '#4f46e5',
  },
  cancelBtnText: { color: '#6b7280', fontWeight: '600', fontSize: 13 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

export default MasterScreen;
