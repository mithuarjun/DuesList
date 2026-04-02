import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface SummaryProps {
  totalTuition: number;
  totalVehicle: number;
  totalExam: number;
  grandTotal: number;
}

const Summary: React.FC<SummaryProps> = ({
  totalTuition,
  totalVehicle,
  totalExam,
  grandTotal,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.summaryTitle}>Class Totals Summary</Text>
      <View style={styles.row}>
        <View style={styles.stat}>
          <Text style={styles.label}>Tuition</Text>
          <Text style={styles.value}>{totalTuition}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Vehicle</Text>
          <Text style={styles.value}>{totalVehicle}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Exam</Text>
          <Text style={styles.value}>{totalExam}</Text>
        </View>
      </View>
      <View style={styles.grandTotalRow}>
        <Text style={styles.grandTotalLabel}>Grand Total</Text>
        <Text style={styles.grandTotalValue}>₹ {grandTotal}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#111827',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  summaryTitle: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 12,
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  label: {
    color: '#d1d5db',
    fontSize: 12,
    marginBottom: 4,
  },
  value: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  grandTotalLabel: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  grandTotalValue: {
    color: '#fbbf24',
    fontSize: 22,
    fontWeight: '800',
  },
});

export default Summary;
