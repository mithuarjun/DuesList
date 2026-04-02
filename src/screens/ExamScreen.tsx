import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * ExamScreen - Placeholder screen.
 * Exam section logic will be implemented in a future update.
 */
const ExamScreen = () => {
  return (
    <View style={styles.container}>
      <View style={styles.schoolHeader}>
        <Text style={styles.schoolName}>Radhakrishna Saraswati Vidya Mandir</Text>
        <Text style={styles.schoolAddress}>Patelnagar, Jogbani 854328</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.emoji}>📝</Text>
        <Text style={styles.title}>Exam Section</Text>
        <Text style={styles.subtitle}>Coming Soon</Text>
        <Text style={styles.description}>
          This section will allow you to manage exam results, marks entry, and generate result sheets.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  schoolHeader: {
    paddingTop: 6,
    paddingBottom: 4,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  schoolName: { fontSize: 16, fontWeight: '800', color: '#1e3a8a', textAlign: 'center' },
  schoolAddress: { fontSize: 11, color: '#6b7280', textAlign: 'center' },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emoji: { fontSize: 50, marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#1f2937', marginBottom: 6 },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4f46e5',
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: '#eef2ff',
    overflow: 'hidden',
  },
  description: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default ExamScreen;
