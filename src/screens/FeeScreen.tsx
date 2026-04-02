import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { Download, FileText, Trash2, Save } from 'lucide-react-native';
import {
  loadMasterData,
  getStudentsForClass,
  saveFeeData,
  loadFeeData,
  clearFeeData,
  calculateOldDuesForClass,
  saveOldDueData,
  loadOldDueData,
  clearOldDueData,
  FeeStudent,
  MasterData,
} from '../utils/storage';
import { exportToExcel, exportToPDF } from '../utils/exporter';

// School info
const SCHOOL_NAME = 'Radhakrishna Saraswati Vidya Mandir';
const SCHOOL_ADDRESS = 'Patelnagar, Jogbani 854328';

const COLUMN_WIDTHS = {
  roll: 50,
  name: 120,
  oldDue: 80,
  fee: 80,
  total: 85,
  paid: 85,
  remaining: 95,
};

// Financial year months: April to March
const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
];

// Get current month name to auto-select
const getCurrentMonth = (): string => {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return monthNames[new Date().getMonth()];
};

const FeeScreen = () => {
  // State
  const [classList, setClassList] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [month, setMonth] = useState(getCurrentMonth());
  const [students, setStudents] = useState<FeeStudent[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Old Due per student: Map of roll -> oldDue string (editable)
  const [oldDueMap, setOldDueMap] = useState<Map<number, string>>(new Map());

  // Previous due state
  const [previousDue, setPreviousDue] = useState(0);
  const [prevTotals, setPrevTotals] = useState({ tuition: 0, vehicle: 0, exam: 0, grand: 0 });

  // Load available classes on mount
  useEffect(() => {
    const loadClasses = async () => {
      const data = await loadMasterData();
      const classes = Object.keys(data).sort();
      setClassList(classes);
    };
    loadClasses();
  }, []);

  // Load fee data when class + month change
  useEffect(() => {
    if (selectedClass && month) {
      loadStudentFees();
    }
  }, [selectedClass, month]);

  // Auto-save fee data when students change (with 1s DEBOUNCE)
  useEffect(() => {
    if (isLoaded && selectedClass && month && students.length > 0) {
      const timer = setTimeout(() => {
        console.log('[FEE] Debounced auto-save triggered...');
        saveFeeData(selectedClass, month, students);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [students]);

  // Recalculate previous due totals & old dues per student
  useEffect(() => {
    if (isLoaded && selectedClass && month) {
      calculatePreviousTotals();
      loadOldDues();
    }
  }, [month, selectedClass, isLoaded]);

  // Auto-save old due data when oldDueMap changes (with 1s DEBOUNCE)
  useEffect(() => {
    if (isLoaded && selectedClass && month && oldDueMap.size > 0) {
      const timer = setTimeout(() => {
        console.log('[FEE] Debounced old due save triggered...');
        saveOldDueData(selectedClass, month, oldDueMap);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [oldDueMap]);

  // ============ OLD DUE FUNCTIONS ============

  /** Load old dues for all students in the selected class */
  const loadOldDues = async () => {
    console.log(`[FEE] Loading old dues for class "${selectedClass}", month "${month}"`);

    // 1. Calculate from previous months (carry-forward logic)
    const calculatedDues = await calculateOldDuesForClass(selectedClass, month);

    // 2. Load any manually saved old due overrides
    const savedDues = await loadOldDueData(selectedClass, month);

    // 3. Merge: start with calculated, override with saved values
    const mergedMap = new Map<number, string>();
    calculatedDues.forEach((value, key) => {
      mergedMap.set(key, value.toString());
    });
    savedDues.forEach((value, key) => {
      mergedMap.set(key, value);
    });

    setOldDueMap(mergedMap);
    console.log(`[FEE] Old dues merged: ${calculatedDues.size} calculated, ${savedDues.size} saved overrides`);
  };

  /** Get old due for a specific student by roll number */
  const getOldDue = (roll: number): number => {
    return Number(oldDueMap.get(roll) || '0') || 0;
  };

  /** Get old due string for TextInput display */
  const getOldDueStr = (roll: number): string => {
    return oldDueMap.get(roll) || '0';
  };

  /** Update old due for a specific student (manual edit) */
  const updateOldDue = (roll: number, value: string) => {
    setOldDueMap((prev) => {
      const newMap = new Map(prev);
      newMap.set(roll, value);
      return newMap;
    });
  };

  /** Convert string oldDueMap to numeric for exports */
  const getNumericOldDueMap = (): Map<number, number> => {
    const numMap = new Map<number, number>();
    oldDueMap.forEach((value, key) => {
      numMap.set(key, Number(value) || 0);
    });
    return numMap;
  };

  // ============ CALCULATION FUNCTIONS ============

  /** Calculate total per student: Old Due + Tuition + Vehicle + Exam */
  const getTotal = (s: FeeStudent): number => {
    const oldDue = getOldDue(s.roll);
    return oldDue + (Number(s.tuition) || 0) + (Number(s.vehicle) || 0) + (Number(s.exam) || 0);
  };

  /** Calculate remaining dues per student: Total - AmountPaid (min 0) */
  const getRemainingDues = (s: FeeStudent): number => {
    const total = getTotal(s);
    const paid = Number(s.amountPaid) || 0;
    return Math.max(0, total - paid);
  };

  /** Calculate column totals for current month */
  const calculateColumnTotals = () => {
    let oldDueTotal = 0;
    let tuitionTotal = 0;
    let vehicleTotal = 0;
    let examTotal = 0;
    let paidTotal = 0;
    let remainingTotal = 0;
    students.forEach((s) => {
      oldDueTotal += getOldDue(s.roll);
      tuitionTotal += Number(s.tuition) || 0;
      vehicleTotal += Number(s.vehicle) || 0;
      examTotal += Number(s.exam) || 0;
      paidTotal += Number(s.amountPaid) || 0;
      remainingTotal += getRemainingDues(s);
    });
    const grandTotal = oldDueTotal + tuitionTotal + vehicleTotal + examTotal;
    return {
      oldDueTotal,
      tuitionTotal,
      vehicleTotal,
      examTotal,
      grandTotal,
      paidTotal,
      remainingTotal,
    };
  };

  /** Calculate previous totals = sum of all months from April to month before current */
  const calculatePreviousTotals = async () => {
    const currentMonthIndex = MONTHS.indexOf(month);

    if (currentMonthIndex <= 0) {
      setPreviousDue(0);
      setPrevTotals({ tuition: 0, vehicle: 0, exam: 0, grand: 0 });
      return;
    }

    let pTuition = 0;
    let pVehicle = 0;
    let pExam = 0;
    let pGrand = 0;

    for (let i = 0; i < currentMonthIndex; i++) {
      const m = MONTHS[i];
      const savedData = await loadFeeData(selectedClass, m);
      if (savedData.length > 0) {
        savedData.forEach((s) => {
          const t = Number(s.tuition) || 0;
          const v = Number(s.vehicle) || 0;
          const e = Number(s.exam) || 0;
          pTuition += t;
          pVehicle += v;
          pExam += e;
          pGrand += (t + v + e);
        });
      }
    }

    setPreviousDue(pGrand);
    setPrevTotals({ tuition: pTuition, vehicle: pVehicle, exam: pExam, grand: pGrand });
  };

  /** Load students from Master and merge with any saved fee data */
  const loadStudentFees = async () => {
    console.log(`[FEE] Loading data for Class: "${selectedClass}", Month: "${month}"`);

    const masterStudents = await getStudentsForClass(selectedClass);
    const savedFees = await loadFeeData(selectedClass, month);

    const merged: FeeStudent[] = masterStudents.map((ms) => {
      const saved = savedFees.find((sf) => sf.roll === ms.roll);
      if (saved) {
        return {
          roll: ms.roll,
          name: ms.name,
          tuition: saved.tuition || '0',
          vehicle: saved.vehicle || '0',
          exam: saved.exam || '0',
          amountPaid: saved.amountPaid || '0',
        };
      } else {
        return {
          roll: ms.roll,
          name: ms.name,
          tuition: '0',
          vehicle: '0',
          exam: '0',
          amountPaid: '0',
        };
      }
    });

    setStudents(merged);
    setIsLoaded(true);
  };

  /** Update a fee field for a student */
  const updateFee = (roll: number, field: 'tuition' | 'vehicle' | 'exam' | 'amountPaid', value: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.roll === roll ? { ...s, [field]: value } : s))
    );
  };

  /** Clear fees for this month */
  const handleClearFees = () => {
    const doClear = () => {
      const reset = students.map((s) => ({ ...s, tuition: '0', vehicle: '0', exam: '0', amountPaid: '0' }));
      setStudents(reset);
      setOldDueMap(new Map());
      clearFeeData(selectedClass, month);
      clearOldDueData(selectedClass, month);
      console.log('[FEE] Fees and old dues cleared for this month.');
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Clear all fee data for this month?')) doClear();
    } else {
      Alert.alert('Clear Fees', 'Clear all fee data for this month?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: doClear },
      ]);
    }
  };

  /** Manual save button handler */
  const handleManualSave = async () => {
    if (!selectedClass || !month || students.length === 0) return;
    await saveFeeData(selectedClass, month, students);
    await saveOldDueData(selectedClass, month, oldDueMap);
    const msg = `Fee data saved for ${selectedClass} - ${month}`;
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert('Saved!', msg);
    }
  };

  const columnTotals = calculateColumnTotals();
  const dataReady = selectedClass && month && students.length > 0;

  return (
    <View style={styles.container}>
      {/* School Header */}
      <View style={styles.schoolHeader}>
        <Text style={styles.schoolName}>{SCHOOL_NAME}</Text>
        <Text style={styles.schoolAddress}>{SCHOOL_ADDRESS}</Text>
      </View>

      <Text style={styles.screenTitle}>Fee Management</Text>

      {/* Class & Month Selection Row */}
      <View style={styles.selectionRow}>
        <View style={styles.selectContainer}>
          <Text style={styles.selectLabel}>Class</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.classChips}>
              {classList.map((cls) => (
                <TouchableOpacity
                  key={cls}
                  style={[styles.classChip, selectedClass === cls && styles.classChipActive]}
                  onPress={() => { setSelectedClass(cls); setIsLoaded(false); }}
                >
                  <Text style={[styles.classChipText, selectedClass === cls && styles.classChipTextActive]}>
                    {cls}
                  </Text>
                </TouchableOpacity>
              ))}
              {classList.length === 0 && (
                <Text style={styles.noClassText}>No classes found. Add in Master section first.</Text>
              )}
            </View>
          </ScrollView>
        </View>

        <View style={styles.selectContainer}>
          <Text style={styles.selectLabel}>
            Month{month ? `: ${month}` : ''}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.monthChips}>
              {MONTHS.map((m) => {
                const isActive = month === m;
                const isDisabled = !selectedClass;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.monthChip,
                      isActive && styles.monthChipActive,
                      isDisabled && styles.monthChipDisabled,
                    ]}
                    onPress={() => {
                      if (!isDisabled) {
                        setMonth(m);
                        setIsLoaded(false);
                      }
                    }}
                    disabled={isDisabled}
                  >
                    <Text
                      style={[
                        styles.monthChipText,
                        isActive && styles.monthChipTextActive,
                        isDisabled && styles.monthChipTextDisabled,
                      ]}
                    >
                      {m.substring(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>

      {/* Action Buttons */}
      {dataReady && (
        <View style={styles.actionToolbar} testID="action-toolbar">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              onPress={handleManualSave}
              style={[styles.actionBtn, { backgroundColor: '#4f46e5' }]}
            >
              <Save size={16} color="#fff" />
              <Text style={styles.actionBtnText}>Save Data</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => exportToExcel(students, selectedClass, month, getNumericOldDueMap())}
              style={[styles.actionBtn, { backgroundColor: '#10b981' }]}
            >
              <Download size={16} color="#fff" />
              <Text style={styles.actionBtnText}>Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => exportToPDF(students, selectedClass, month, getNumericOldDueMap())}
              style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]}
            >
              <FileText size={16} color="#fff" />
              <Text style={styles.actionBtnText}>PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleClearFees}
              style={[styles.actionBtn, { backgroundColor: '#ef4444' }]}
            >
              <Trash2 size={16} color="#fff" />
              <Text style={styles.actionBtnText}>Clear Fees</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Fee Table */}
      {dataReady ? (
        <View style={styles.tableWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={true} decelerationRate="fast" scrollEventThrottle={16} bounces={false}>
            <View>
              {/* Table Header */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.thCell, { width: COLUMN_WIDTHS.roll }]}>Roll</Text>
                <Text style={[styles.thCell, { width: COLUMN_WIDTHS.name }]}>Name</Text>
                <Text style={[styles.thCell, styles.thOldDue, { width: COLUMN_WIDTHS.oldDue }]}>Old Due</Text>
                <Text style={[styles.thCell, { width: COLUMN_WIDTHS.fee }]}>Tuition</Text>
                <Text style={[styles.thCell, { width: COLUMN_WIDTHS.fee }]}>Vehicle</Text>
                <Text style={[styles.thCell, { width: COLUMN_WIDTHS.fee }]}>Exam</Text>
                <Text style={[styles.thCell, { width: COLUMN_WIDTHS.total }]}>Total</Text>
                <Text style={[styles.thCell, styles.thPaid, { width: COLUMN_WIDTHS.paid }]}>Paid</Text>
                <Text style={[styles.thCell, styles.thRemaining, { width: COLUMN_WIDTHS.remaining }]}>Remaining</Text>
              </View>

              {/* Table Body */}
              <ScrollView style={styles.tableBody}>
                {students.map((student) => {
                  const studentTotal = getTotal(student);
                  const studentRemaining = getRemainingDues(student);
                  return (
                    <View key={student.roll} style={styles.dataRow}>
                      <Text style={[styles.tdCell, styles.readOnlyCell, { width: COLUMN_WIDTHS.roll }]}>
                        {student.roll}
                      </Text>
                      <Text style={[styles.tdCell, styles.readOnlyCell, { width: COLUMN_WIDTHS.name }]}>
                        {student.name}
                      </Text>
                      <TextInput
                        style={[styles.tdCell, styles.oldDueCell, { width: COLUMN_WIDTHS.oldDue }]}
                        value={getOldDueStr(student.roll)}
                        onChangeText={(val) => updateOldDue(student.roll, val)}
                        keyboardType="numeric"
                        selectTextOnFocus
                      />
                      <TextInput
                        style={[styles.tdCell, styles.editableCell, { width: COLUMN_WIDTHS.fee }]}
                        value={student.tuition}
                        onChangeText={(val) => updateFee(student.roll, 'tuition', val)}
                        keyboardType="numeric"
                        selectTextOnFocus
                      />
                      <TextInput
                        style={[styles.tdCell, styles.editableCell, { width: COLUMN_WIDTHS.fee }]}
                        value={student.vehicle}
                        onChangeText={(val) => updateFee(student.roll, 'vehicle', val)}
                        keyboardType="numeric"
                        selectTextOnFocus
                      />
                      <TextInput
                        style={[styles.tdCell, styles.editableCell, { width: COLUMN_WIDTHS.fee }]}
                        value={student.exam}
                        onChangeText={(val) => updateFee(student.roll, 'exam', val)}
                        keyboardType="numeric"
                        selectTextOnFocus
                      />
                      <Text style={[styles.tdCell, styles.totalCell, { width: COLUMN_WIDTHS.total }]}>
                        {studentTotal}
                      </Text>
                      <TextInput
                        style={[styles.tdCell, styles.paidCell, { width: COLUMN_WIDTHS.paid }]}
                        value={student.amountPaid}
                        onChangeText={(val) => updateFee(student.roll, 'amountPaid', val)}
                        keyboardType="numeric"
                        selectTextOnFocus
                      />
                      <Text style={[styles.tdCell, styles.remainingCell, { width: COLUMN_WIDTHS.remaining }]}>
                        {studentRemaining}
                      </Text>
                    </View>
                  );
                })}

                {/* TOTAL Row */}
                <View style={styles.totalRow}>
                  <Text style={[styles.tdCell, styles.totalRowCell, { width: COLUMN_WIDTHS.roll }]}> </Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, { width: COLUMN_WIDTHS.name, textAlign: 'left', paddingLeft: 10 }]}>TOTAL</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, styles.totalRowOldDue, { width: COLUMN_WIDTHS.oldDue }]}>{columnTotals.oldDueTotal}</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, { width: COLUMN_WIDTHS.fee }]}>{columnTotals.tuitionTotal}</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, { width: COLUMN_WIDTHS.fee }]}>{columnTotals.vehicleTotal}</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, { width: COLUMN_WIDTHS.fee }]}>{columnTotals.examTotal}</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, styles.totalRowGrand, { width: COLUMN_WIDTHS.total }]}>{columnTotals.grandTotal}</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, styles.totalRowPaid, { width: COLUMN_WIDTHS.paid }]}>{columnTotals.paidTotal}</Text>
                  <Text style={[styles.tdCell, styles.totalRowCell, styles.totalRowRemaining, { width: COLUMN_WIDTHS.remaining }]}>{columnTotals.remainingTotal}</Text>
                </View>

                {/* PREVIOUS Row */}
                <View style={[styles.totalRow, styles.previousRow]}>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.roll }]}> </Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.name, textAlign: 'left', paddingLeft: 10 }]}>PREVIOUS</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, styles.previousRowOldDue, { width: COLUMN_WIDTHS.oldDue }]}>{prevTotals.grand}</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.fee }]}>{prevTotals.tuition}</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.fee }]}>{prevTotals.vehicle}</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.fee }]}>{prevTotals.exam}</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.total }]}>{prevTotals.grand}</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.paid }]}>-</Text>
                  <Text style={[styles.tdCell, styles.previousRowCell, { width: COLUMN_WIDTHS.remaining }]}>-</Text>
                </View>

                {/* GRAND TOTAL Row */}
                <View style={[styles.totalRow, styles.grandTotalRow]}>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.roll }]}> </Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.name, textAlign: 'left', paddingLeft: 10 }]}>GRAND TOTAL</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.oldDue }]}>{columnTotals.oldDueTotal + prevTotals.grand}</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.fee }]}>{columnTotals.tuitionTotal + prevTotals.tuition}</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.fee }]}>{columnTotals.vehicleTotal + prevTotals.vehicle}</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.fee }]}>{columnTotals.examTotal + prevTotals.exam}</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, styles.grandTotalRowFinal, { width: COLUMN_WIDTHS.total }]}>{columnTotals.grandTotal + prevTotals.grand}</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.paid }]}>{columnTotals.paidTotal}</Text>
                  <Text style={[styles.tdCell, styles.grandTotalRowCell, { width: COLUMN_WIDTHS.remaining }]}>{columnTotals.remainingTotal}</Text>
                </View>
              </ScrollView>
            </View>
          </ScrollView>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            {!selectedClass
              ? 'Please select a class above.'
              : !month
              ? 'Please select a month.'
              : 'No students found for this class. Add students in Master section.'}
          </Text>
        </View>
      )}

      {/* Bottom Summary */}
      {dataReady && (
        <View style={styles.summaryBar}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>Total</Text>
              <Text style={styles.summaryAmount}>₹{columnTotals.grandTotal}</Text>
            </View>
            <View style={[styles.summaryCell, styles.summaryCellBorder]}>
              <Text style={styles.summaryLabel}>Paid</Text>
              <Text style={[styles.summaryAmount, { color: '#059669' }]}>₹{columnTotals.paidTotal}</Text>
            </View>
            <View style={[styles.summaryCell, styles.summaryCellBorder]}>
              <Text style={[styles.summaryLabel, { color: '#dc2626', fontWeight: '700' }]}>Remaining</Text>
              <Text style={styles.netDueAmount}>₹{columnTotals.remainingTotal}</Text>
            </View>
          </View>
        </View>
      )}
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
  schoolName: { fontSize: 16, fontWeight: '800', color: '#1e3a8a', textAlign: 'center' },
  schoolAddress: { fontSize: 11, color: '#6b7280', textAlign: 'center' },
  screenTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4f46e5',
    textAlign: 'center',
    paddingVertical: 5,
  },
  // Selection
  selectionRow: { paddingHorizontal: 10, marginBottom: 4 },
  selectContainer: { marginBottom: 6 },
  selectLabel: { fontSize: 11, color: '#6b7280', marginBottom: 3, fontWeight: '600' },
  classChips: { flexDirection: 'row', gap: 6 },
  classChip: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#e5e7eb',
  },
  classChipActive: { backgroundColor: '#4f46e5' },
  classChipText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  classChipTextActive: { color: '#fff' },
  noClassText: { color: '#9ca3af', fontStyle: 'italic', fontSize: 12 },
  monthChips: { flexDirection: 'row', gap: 4 },
  monthChip: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: '#e5e7eb',
    minWidth: 38,
    alignItems: 'center',
  },
  monthChipActive: { backgroundColor: '#10b981' },
  monthChipDisabled: { backgroundColor: '#f3f4f6', opacity: 0.5 },
  monthChipText: { fontSize: 11, color: '#374151', fontWeight: '600' },
  monthChipTextActive: { color: '#fff' },
  monthChipTextDisabled: { color: '#9ca3af' },
  // Action buttons
  actionToolbar: { paddingHorizontal: 10, paddingBottom: 6 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginRight: 8,
  },
  actionBtnText: { color: '#fff', fontWeight: '600', marginLeft: 4, fontSize: 11 },
  // Table
  tableWrapper: {
    flex: 1,
    marginHorizontal: 10,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#c7cdd5',
    backgroundColor: '#fff',
    marginBottom: 4,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#e8ecf1',
    borderBottomWidth: 1,
    borderBottomColor: '#b0b8c4',
  },
  thCell: {
    padding: 7,
    fontWeight: 'bold',
    fontSize: 10,
    color: '#1f2937',
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: '#c7cdd5',
  },
  thOldDue: {
    backgroundColor: '#fef9c3',
    color: '#92400e',
  },
  thPaid: {
    backgroundColor: '#d1fae5',
    color: '#065f46',
  },
  thRemaining: {
    backgroundColor: '#fee2e2',
    color: '#991b1b',
  },
  tableBody: {},
  dataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tdCell: {
    padding: 7,
    fontSize: 12,
    color: '#374151',
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  readOnlyCell: {
    backgroundColor: '#f9fafb',
    color: '#6b7280',
  },
  editableCell: {
    backgroundColor: '#fff',
    color: '#111827',
  },
  oldDueCell: {
    backgroundColor: '#fffbeb',
    color: '#92400e',
    fontWeight: '600',
  },
  totalCell: {
    fontWeight: '700',
    color: '#111827',
    backgroundColor: '#eef2ff',
  },
  paidCell: {
    backgroundColor: '#ecfdf5',
    color: '#065f46',
  },
  remainingCell: {
    fontWeight: '700',
    color: '#dc2626',
    backgroundColor: '#fef2f2',
  },
  // TOTAL row
  totalRow: {
    flexDirection: 'row',
    backgroundColor: '#e8ecf1',
    borderTopWidth: 2,
    borderTopColor: '#9ca3af',
  },
  totalRowCell: {
    fontWeight: '800',
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#e8ecf1',
  },
  totalRowOldDue: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  totalRowGrand: {
    backgroundColor: '#c7d2fe',
    color: '#312e81',
  },
  totalRowPaid: {
    backgroundColor: '#a7f3d0',
    color: '#065f46',
  },
  totalRowRemaining: {
    backgroundColor: '#fecaca',
    color: '#991b1b',
  },
  // PREVIOUS Row
  previousRow: {
    backgroundColor: '#fffbeb',
    borderTopWidth: 1,
    borderTopColor: '#fde68a',
  },
  previousRowCell: {
    fontWeight: '700',
    fontSize: 11,
    color: '#92400e',
    backgroundColor: '#fffbeb',
  },
  previousRowOldDue: {
    backgroundColor: '#fef3c7',
    color: '#b45309',
    fontWeight: '800',
  },
  // GRAND TOTAL Row
  grandTotalRow: {
    backgroundColor: '#e8ecf1',
    borderTopWidth: 2,
    borderTopColor: '#9ca3af',
  },
  grandTotalRowCell: {
    fontWeight: '800',
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#e8ecf1',
  },
  grandTotalRowFinal: {
    backgroundColor: '#dbeafe',
    color: '#111827',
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
  // Summary Bar
  summaryBar: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#d1d5db',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
  },
  summaryGrid: {
    flexDirection: 'row',
  },
  summaryCell: {
    flex: 1,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  summaryCellBorder: {
    borderLeftWidth: 1,
    borderLeftColor: '#e5e7eb',
  },
  summaryLabel: {
    fontSize: 10,
    color: '#6b7280',
    marginBottom: 1,
  },
  summaryAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  netDueAmount: {
    fontSize: 17,
    fontWeight: '900',
    color: '#dc2626',
  },
});

export default FeeScreen;
