import React from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';

interface HeaderProps {
  classLevel: string;
  month: string;
  onClassChange: (text: string) => void;
  onMonthChange: (text: string) => void;
}

const Header: React.FC<HeaderProps> = ({ classLevel, month, onClassChange, onMonthChange }) => {
  return (
    <View style={styles.container}>
      {/* School Name */}
      <Text style={styles.schoolName}>Radhakrishna Saraswati Vidya Mandir</Text>
      {/* School Address */}
      <Text style={styles.address}>Patelnagar, Jogbani 854328</Text>

      <View style={styles.divider} />

      <Text style={styles.title}>Fee Management</Text>
      <View style={styles.inputRow}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Class</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Class V"
            value={classLevel}
            onChangeText={onClassChange}
          />
        </View>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Month</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. March 2026"
            value={month}
            onChangeText={onMonthChange}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  schoolName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e3a8a',
    textAlign: 'center',
    marginBottom: 2,
  },
  address: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4f46e5',
    marginBottom: 12,
    textAlign: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputContainer: {
    width: '48%',
  },
  label: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#f9fafb',
  },
});

export default Header;
