import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

interface Student {
  id?: string;
  rollNumber: number;
  name: string;
  tuition: string;
  vehicle: string;
  exam: string;
}

interface StudentModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (student: Student) => void;
  editingStudent?: Student | null;
  nextRollNumber: number;
}

const StudentModal: React.FC<StudentModalProps> = ({
  visible,
  onClose,
  onSave,
  editingStudent,
  nextRollNumber,
}) => {
  const [name, setName] = useState('');
  const [tuition, setTuition] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [exam, setExam] = useState('');

  useEffect(() => {
    if (editingStudent) {
      setName(editingStudent.name);
      setTuition(editingStudent.tuition);
      setVehicle(editingStudent.vehicle);
      setExam(editingStudent.exam);
    } else {
      setName('');
      setTuition('');
      setVehicle('');
      setExam('');
    }
  }, [editingStudent, visible]);

  const handleSave = () => {
    if (!name.trim()) {
      alert('Student Name is required');
      return;
    }

    onSave({
      id: editingStudent?.id,
      rollNumber: editingStudent?.rollNumber || nextRollNumber,
      name: name.trim(),
      tuition: tuition || '0',
      vehicle: vehicle || '0',
      exam: exam || '0',
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContent}
        >
          <ScrollView>
            <Text style={styles.modalTitle}>
              {editingStudent ? 'Edit Student Details' : 'Add New Student'}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Student Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter full name"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Tuition Fee (₹)</Text>
              <TextInput
                style={styles.input}
                value={tuition}
                onChangeText={setTuition}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Vehicle Fee (₹)</Text>
              <TextInput
                style={styles.input}
                value={vehicle}
                onChangeText={setVehicle}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Exam Fee (₹)</Text>
              <TextInput
                style={styles.input}
                value={exam}
                onChangeText={setExam}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity onPress={onClose} style={[styles.button, styles.cancelButton]}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSave} style={[styles.button, styles.saveButton]}>
                <Text style={styles.saveButtonText}>Save Details</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    minHeight: '60%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#1f2937',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9fafb',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 8,
  },
  saveButton: {
    backgroundColor: '#4f46e5',
    marginLeft: 8,
  },
  cancelButtonText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
});

export default StudentModal;
