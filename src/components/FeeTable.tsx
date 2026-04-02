import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Edit2, Trash2 } from 'lucide-react-native';

interface Student {
  id: string;
  rollNumber: number;
  name: string;
  tuition: string;
  vehicle: string;
  exam: string;
}

interface FeeTableProps {
  students: Student[];
  onEdit: (student: Student) => void;
  onDelete: (id: string) => void;
}

const COLUMN_WIDTHS = {
  roll: 60,
  name: 150,
  fee: 90,
  total: 100,
  actions: 80,
};

const FeeTable: React.FC<FeeTableProps> = ({ students, onEdit, onDelete }) => {
  const renderHeader = () => (
    <View style={styles.headerRow}>
      <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.roll }]}>Roll</Text>
      <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.name }]}>Name</Text>
      <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.fee }]}>Tuition</Text>
      <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.fee }]}>Vehicle</Text>
      <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.fee }]}>Exam</Text>
      <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.total }]}>Total</Text>
      <View testID="action-col">
        <Text style={[styles.headerCell, { width: COLUMN_WIDTHS.actions }]}>Actions</Text>
      </View>
    </View>
  );

  const calculateTotal = (student: Student) => {
    return (parseFloat(student.tuition) || 0) + (parseFloat(student.vehicle) || 0) + (parseFloat(student.exam) || 0);
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={true}>
      <View>
        {renderHeader()}
        <ScrollView style={styles.listContainer}>
          {students.map((student, index) => (
            <View key={student.id} style={styles.dataRow}>
              <Text style={[styles.cell, { width: COLUMN_WIDTHS.roll }]}>{index + 1}</Text>
              <Text style={[styles.cell, { width: COLUMN_WIDTHS.name }]}>{student.name || '-'}</Text>
              <Text style={[styles.cell, { width: COLUMN_WIDTHS.fee }]}>{student.tuition || '0'}</Text>
              <Text style={[styles.cell, { width: COLUMN_WIDTHS.fee }]}>{student.vehicle || '0'}</Text>
              <Text style={[styles.cell, { width: COLUMN_WIDTHS.fee }]}>{student.exam || '0'}</Text>
              <Text style={[styles.cell, styles.totalCell, { width: COLUMN_WIDTHS.total }]}>
                {calculateTotal(student)}
              </Text>
              <View testID="action-col" style={[styles.cell, styles.actionCell, { width: COLUMN_WIDTHS.actions }]}>
                <TouchableOpacity onPress={() => onEdit(student)} style={styles.iconButton}>
                  <Edit2 size={16} color="#4f46e5" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onDelete(student.id)} style={styles.iconButton}>
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {students.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No student records yet. Add a row to get started!</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  listContainer: {
    maxHeight: Dimensions.get('window').height * 0.5,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderBottomWidth: 1,
    borderBottomColor: '#d1d5db',
  },
  headerCell: {
    padding: 12,
    fontWeight: 'bold',
    fontSize: 12,
    color: '#374151',
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: '#d1d5db',
  },
  dataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  cell: {
    padding: 12,
    fontSize: 13,
    color: '#4b5563',
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
    justifyContent: 'center',
  },
  totalCell: {
    fontWeight: '700',
    color: '#111827',
    backgroundColor: '#eef2ff',
  },
  actionCell: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  iconButton: {
    padding: 4,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    width: 600, // Should cover the table width
  },
  emptyText: {
    color: '#9ca3af',
    fontStyle: 'italic',
  },
});

export default FeeTable;
