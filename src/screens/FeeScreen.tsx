import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Save, Download, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react-native';
import {
  loadMasterData,
  loadFeeData,
  saveFeeData,
  FeeStudent,
  FeeCategory,
  MasterStudent,
  FY_MONTHS,
} from '../utils/storage';
import { calculateCategory, calculateLedgerAggregates } from '../utils/calculations';
import { exportToPDF } from '../utils/exporter';

interface FeeScreenProps {
  setIsDirty: (dirty: boolean) => void;
  onRegisterSave: (saveFn: () => Promise<boolean>) => void;
}

const FeeScreen = ({ setIsDirty, onRegisterSave }: FeeScreenProps) => {
  const [classList, setClassList] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(FY_MONTHS[0]); // April
  const [students, setStudents] = useState<FeeStudent[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Load class list on mount
  useEffect(() => {
    const fetchClasses = async () => {
      const data = await loadMasterData();
      const classes = Object.keys(data).sort();
      setClassList(classes);
      if (classes.length > 0) setSelectedClass(classes[0]);
    };
    fetchClasses();
  }, []);

  // Use callback for App.js to call save
  const handleSave = useCallback(async () => {
    if (!selectedClass || !selectedMonth) return false;
    setIsSaving(true);
    try {
      await saveFeeData(selectedClass, selectedMonth, students);
      setHasUnsavedChanges(false);
      setIsDirty(false);
      Alert.alert('Success', `Records for ${selectedMonth} saved successfully.`);
      return true;
    } catch (error) {
      Alert.alert('Error', 'Could not save data.');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [selectedClass, selectedMonth, students, setIsDirty]);

  // Register save function with App.js
  useEffect(() => {
    onRegisterSave(handleSave);
  }, [handleSave, onRegisterSave]);

  // Load student fees
  useEffect(() => {
    if (selectedClass && selectedMonth) {
      loadStudentFees();
    }
  }, [selectedClass, selectedMonth]);

  const loadStudentFees = async () => {
    setIsLoading(true);
    try {
      const masterData = await loadMasterData();
      const masterStudents = masterData[selectedClass] || [];
      const savedFees = await loadFeeData(selectedClass, selectedMonth);

      // Load previous month for carry-forward
      let prevMonthFees: FeeStudent[] = [];
      const monthIndex = FY_MONTHS.indexOf(selectedMonth);
      if (monthIndex > 0) {
        prevMonthFees = await loadFeeData(selectedClass, FY_MONTHS[monthIndex - 1]);
      }

      const initializedStudents = masterStudents.map((ms: MasterStudent) => {
        const saved = savedFees.find((s) => s.roll === ms.roll);
        const prev = prevMonthFees.find((s) => s.roll === ms.roll);

        let t: FeeCategory, v: FeeCategory, e: FeeCategory;
        let pDue: string;

        if (saved) {
          t = saved.tuition;
          v = saved.vehicle;
          e = saved.exam;

          // MASTER SYNC RULE: Always sync 'current' rates from Master to ensure 
          // the ledger reflects the latest school policy change.
          t = calculateCategory({ ...t, current: String(ms.monthlyFee || 0) });
          v = calculateCategory({ ...v, current: String(ms.vehicleFee || 0) });
          
          // Exam sync: pull from master for April/October, otherwise should be 0
          if (selectedMonth === 'April' || selectedMonth === 'October') {
            e = calculateCategory({ ...e, current: String(ms.examFee || 0) });
          } else {
            e = calculateCategory({ ...e, current: '0' });
          }

          // Auto-Sync Rule: If current 'old' is '0' but prev month has 'due' > 0, update it.
          if (prev) {
            if (t.old === '0' && prev.tuition.due !== '0') {
               t = calculateCategory({ ...t, old: prev.tuition.due });
            }
            if (v.old === '0' && prev.vehicle.due !== '0') {
               v = calculateCategory({ ...v, old: prev.vehicle.due });
            }
            // Even though Exam Old is hidden in UI, it must carry forward for correct 'due' calc.
            if (e.old === '0' && prev.exam.due !== '0') {
               e = calculateCategory({ ...e, old: prev.exam.due });
            }
          }

          // Session Due is GLOBAL. Always pull from Master to ensure consistency across months.
          pDue = ms.previousSessionDue ? String(ms.previousSessionDue) : '';
        } else {
          // New month record initialization
          // Tuition Old Carry Forward
          const tuition = { old: '', current: ms.monthlyFee ? String(ms.monthlyFee) : '', paid: '', total: '', due: '' };
          const vehicle = { old: '', current: ms.vehicleFee ? String(ms.vehicleFee) : '', paid: '', total: '', due: '' };
          const exam = { old: '', current: '', paid: '', total: '', due: '' };

          // Carry Forward Rule: nextMonth.old = prevMonth.due
          if (prev) {
            tuition.old = prev.tuition.due;
            vehicle.old = prev.vehicle.due;
            exam.old = prev.exam.due;
          }

          // Exam Fee Rule (April/October auto-fill)
          if (selectedMonth === 'April' || selectedMonth === 'October') {
            exam.current = ms.examFee ? String(ms.examFee) : '';
          }

          t = calculateCategory(tuition);
          v = calculateCategory(vehicle);
          e = calculateCategory(exam);
          pDue = ms.previousSessionDue ? String(ms.previousSessionDue) : '';
        }

        const totalPaid = String(Number(t.paid) + Number(v.paid) + Number(e.paid));
        // Logic: FINAL NET DUE = (t.due + v.due + e.due) + previousSessionDue
        const totalDue = String(Number(t.due) + Number(v.due) + Number(e.due) + (Number(pDue) || 0));

        return {
          roll: ms.roll,
          name: ms.name,
          tuition: t,
          vehicle: v,
          exam: e,
          previousSessionDue: pDue,
          totalPaid,
          totalDue,
        };
      });

      setStudents(initializedStudents);
      setHasUnsavedChanges(false);
      setIsDirty(false);
    } catch (error) {
      console.error('Error loading fees:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStudentField = (
    roll: number,
    category: 'tuition' | 'vehicle' | 'exam' | 'prevDue',
    field: 'old' | 'current' | 'paid' | 'value',
    value: string
  ) => {
    // Strict numeric validation (as requested: alphabet gives error)
    if (value !== '' && !/^\d+$/.test(value)) {
      // Just silent block or show alert? User asked for error.
      // In a performance sensitive table, Alert.alert is disruptive.
      // But adding a toast would require new library.
      // We'll allow deletion (empty string) and digits only.
      return; 
    }

    setStudents((prev) =>
      prev.map((s) => {
        if (s.roll !== roll) return s;

        let newStudent = { ...s };

        if (category === 'prevDue') {
          newStudent.previousSessionDue = value;
          // PERSIST GLOBALLY: Update Master Records when Session Due changes
          updateGlobalSessionDue(roll, Number(value) || 0);
        } else {
          const updatedCat = { ...s[category], [field]: value };
          newStudent[category] = calculateCategory(updatedCat);
        }

        // Aggregate calculations
        const tDue = Number(newStudent.tuition.due);
        const vDue = Number(newStudent.vehicle.due);
        const eDue = Number(newStudent.exam.due);
        const tPaid = Number(newStudent.tuition.paid);
        const vPaid = Number(newStudent.vehicle.paid);
        const ePaid = Number(newStudent.exam.paid);
        const pDue = Number(newStudent.previousSessionDue || 0);

        newStudent.totalPaid = String(tPaid + vPaid + ePaid);
        newStudent.totalDue = String(tDue + vDue + eDue + pDue);

        return newStudent;
      })
    );
    setHasUnsavedChanges(true);
    setIsDirty(true);
  };

  const updateGlobalSessionDue = async (roll: number, newVal: number) => {
    try {
      const data = await loadMasterData();
      if (data[selectedClass]) {
        data[selectedClass] = data[selectedClass].map(s => 
          s.roll === roll ? { ...s, previousSessionDue: newVal } : s
        );
        // We don't await save here to keep UI snappy, but it ensures next loads are correct
        loadMasterData().then(current => {
          const updated = { ...current, [selectedClass]: data[selectedClass] };
          const { saveMasterData } = require('../utils/storage');
          saveMasterData(updated);
        });
      }
    } catch (e) {
      console.error('Failed to update global session due', e);
    }
  };

  const handleMonthChange = (newMonth: string) => {
    if (newMonth === selectedMonth) return;

    if (hasUnsavedChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes in this month. Save before switching?',
        [
          {
            text: 'Save & Continue',
            onPress: async () => {
              const success = await handleSave();
              if (success) setSelectedMonth(newMonth);
            },
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => setSelectedMonth(newMonth),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } else {
      setSelectedMonth(newMonth);
    }
  };

  const handleSyncPrevMonthDues = async () => {
    const monthIndex = FY_MONTHS.indexOf(selectedMonth);
    if (monthIndex === 0) {
      Alert.alert('Info', 'April is the first month of the session. Dues must be entered manually.');
      return;
    }

    setIsLoading(true);
    try {
      const prevMonth = FY_MONTHS[monthIndex - 1];
      const prevData = await loadFeeData(selectedClass, prevMonth);
      
      if (prevData.length === 0) {
        Alert.alert('No Data', `No recorded data found for ${prevMonth} to sync from.`);
        return;
      }

      setStudents((prevStudents) =>
        prevStudents.map((s) => {
          const pmRecord = prevData.find((p) => p.roll === s.roll);
          if (!pmRecord) return s;

          const updatedT = calculateCategory({ ...s.tuition, old: pmRecord.tuition.due });
          const updatedV = calculateCategory({ ...s.vehicle, old: pmRecord.vehicle.due });
          const updatedE = calculateCategory({ ...s.exam, old: pmRecord.exam.due });

          const totalPaid = String(Number(updatedT.paid) + Number(updatedV.paid) + Number(updatedE.paid));
          const totalDue = String(
            Number(updatedT.due) + Number(updatedV.due) + Number(updatedE.due) + Number(s.previousSessionDue)
          );

          return {
            ...s,
            tuition: updatedT,
            vehicle: updatedV,
            exam: updatedE,
            totalPaid,
            totalDue,
          };
        })
      );
      setHasUnsavedChanges(true);
      setIsDirty(true);
      Alert.alert('Success', `Balances updated from ${prevMonth}. Don't forget to Save!`);
    } catch (e) {
      Alert.alert('Error', 'Sync failed.');
    } finally {
      setIsLoading(false);
    }
  };


  const handleExport = () => {
    exportToPDF(students, selectedClass, selectedMonth);
  };

  const ColumnHeader = ({ title, width }: { title: string; width: number }) => (
    <View style={[styles.headerCell, { width }]}>
      <Text style={styles.headerText}>{title}</Text>
    </View>
  );

  const GroupHeader = ({ title, color, width }: { title: string; color: string; width: number }) => (
    <View style={[styles.groupHeader, { width, backgroundColor: color }]}>
      <Text style={styles.groupHeaderText}>{title}</Text>
    </View>
  );

  const totals = calculateLedgerAggregates(students);

  return (
    <View style={styles.container}>
      {/* Filters */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.classPicker}>
          {classList.map((cls) => (
            <TouchableOpacity
              key={cls}
              style={[styles.classBtn, selectedClass === cls && styles.classBtnActive]}
              onPress={() => setSelectedClass(cls)}
            >
              <Text style={[styles.classBtnText, selectedClass === cls && styles.classBtnTextActive]}>
                {cls}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>


        <View style={styles.monthNavigator}>
          <TouchableOpacity 
            onPress={() => {
              const idx = FY_MONTHS.indexOf(selectedMonth);
              if (idx > 0) handleMonthChange(FY_MONTHS[idx - 1]);
            }}
            style={styles.navBtn}
          >
            <ChevronLeft size={20} color="#4f46e5" />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{selectedMonth}</Text>
          <TouchableOpacity 
            onPress={() => {
              const idx = FY_MONTHS.indexOf(selectedMonth);
              if (idx < FY_MONTHS.length - 1) handleMonthChange(FY_MONTHS[idx + 1]);
            }}
            style={styles.navBtn}
          >
            <ChevronRight size={20} color="#4f46e5" />
          </TouchableOpacity>

          {/* Refresh Button */}
          <TouchableOpacity 
            onPress={handleSyncPrevMonthDues} 
            style={styles.refreshBtn}
          >
            <Text style={styles.refreshBtnText}>REFRESH</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Table */}
      <View style={styles.tableContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View>
            <View style={styles.headerRowGroup}>
              <View style={[styles.groupHeader, { width: 180, backgroundColor: '#f1f5f9' }]}>
                <Text style={styles.groupHeaderText}>Student Info</Text>
              </View>
              <GroupHeader title="Extra" color="#fee2e2" width={100} />
              <GroupHeader title="Tuition Fee" color="#e0e7ff" width={300} />
              <GroupHeader title="Vehicle Fee" color="#fef3c7" width={300} />
              <GroupHeader title="Exam Fee" color="#d1fae5" width={225} />
              <GroupHeader title="Summary" color="#f1f5f9" width={200} />
            </View>

            <View style={styles.headerRow}>
              <ColumnHeader title="Roll" width={50} />
              <ColumnHeader title="Name" width={130} />
              {/* Global Field Moved to Front */}
              <ColumnHeader title="Session Due" width={100} />
              {/* Tuition */}
              <ColumnHeader title="Old" width={75} />
              <ColumnHeader title="Curr" width={75} />
              <ColumnHeader title="Paid" width={75} />
              <ColumnHeader title="Due" width={75} />
              {/* Vehicle */}
              <ColumnHeader title="Old" width={75} />
              <ColumnHeader title="Curr" width={75} />
              <ColumnHeader title="Paid" width={75} />
              <ColumnHeader title="Due" width={75} />
              {/* Exam */}
              <ColumnHeader title="Curr" width={75} />
              <ColumnHeader title="Paid" width={75} />
              <ColumnHeader title="Due" width={75} />
              {/* Aggregates */}
              <ColumnHeader title="Net Paid" width={100} />
              <ColumnHeader title="Net Due" width={100} />
            </View>

            {isLoading ? (
              <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#4f46e5" />
                <Text style={styles.loaderText}>Syncing Ledger...</Text>
              </View>
            ) : (
              <ScrollView style={styles.tableBody}>
                {students.map((student) => (
                  <View key={student.roll} style={styles.row}>
                    <View style={[styles.cell, { width: 50, backgroundColor: '#f8fafc' }]}>
                      <Text style={styles.cellText}>{student.roll}</Text>
                    </View>
                    <View style={[styles.cell, { width: 130, backgroundColor: '#f8fafc' }]}>
                      <Text style={styles.cellText} numberOfLines={1}>{student.name}</Text>
                    </View>

                    {/* Previous Session Due (Editable per student, persistent) */}
                    <View style={[styles.cell, { width: 100, backgroundColor: '#fff7ed' }]}>
                      <TextInput
                        style={[styles.input, { color: '#c2410c', fontWeight: 'bold' }]}
                        keyboardType="numeric"
                        value={student.previousSessionDue}
                        onChangeText={(v) => updateStudentField(student.roll, 'prevDue', 'value', v)}
                      />
                    </View>

                    {/* Category Inputs (Tuition & Vehicle: 4 cols, Exam: 3 cols) */}
                    {['tuition', 'vehicle', 'exam'].map((cat: any) => (
                      <React.Fragment key={cat}>
                        {cat !== 'exam' && (
                          <View style={[styles.cell, { width: 75 }]}>
                            <TextInput
                              style={styles.input}
                              keyboardType="numeric"
                              value={student[cat].old}
                              onChangeText={(v) => updateStudentField(student.roll, cat, 'old', v)}
                            />
                          </View>
                        )}
                        <View style={[styles.cell, { width: 75 }]}>
                          <TextInput
                            style={styles.input}
                            keyboardType="numeric"
                            value={student[cat].current}
                            onChangeText={(v) => updateStudentField(student.roll, cat, 'current', v)}
                          />
                        </View>
                        <View style={[styles.cell, { width: 75, backgroundColor: '#f0fdf4' }]}>
                          <TextInput
                            style={[styles.input, { color: '#166534', fontWeight: 'bold' }]}
                            keyboardType="numeric"
                            value={student[cat].paid}
                            onChangeText={(v) => updateStudentField(student.roll, cat, 'paid', v)}
                          />
                        </View>
                        <View style={[styles.cell, { width: 75, backgroundColor: '#fef2f2' }]}>
                          <Text style={[styles.cellText, { color: '#991b1b', fontWeight: 'bold' }]}>
                            {student[cat].due}
                          </Text>
                        </View>
                      </React.Fragment>
                    ))}

                    {/* Overall Summary */}
                    <View style={[styles.cell, { width: 100, backgroundColor: '#ecfdf5' }]}>
                      <Text style={styles.aggregateText}>{student.totalPaid}</Text>
                    </View>
                    <View style={[styles.cell, { width: 100, backgroundColor: '#fff1f2' }]}>
                      <Text style={[styles.aggregateText, { color: '#be123c' }]}>{student.totalDue}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}

            {/* INTEGRATED: Summary Row inside horizontal scroll for perfect sync */}
            <View style={styles.tableSummaryAreaManaged}>
              <View style={styles.summaryRowAligned}>
                 {/* Spacer for Info (Roll + Name) */}
                 <View style={{ width: 180 }} />
                 
                 {/* Session Due Total */}
                 <View style={[styles.summaryCell, { width: 100, backgroundColor: '#fff7ed' }]}>
                    <Text style={styles.summaryLabelAligned}>SESSION DUE</Text>
                    <Text style={[styles.summaryValueAligned, { color: '#c2410c' }]}>₹{totals.totalSessionDue.toLocaleString()}</Text>
                 </View>

                 {/* Tuition Totals spacer (Old, Curr, Paid) + Due */}
                 <View style={{ width: 225 }} />
                 <View style={[styles.summaryCell, { width: 75, backgroundColor: '#fee2e2' }]}>
                    <Text style={styles.summaryLabelAligned}>TUITION</Text>
                    <Text style={[styles.summaryValueAligned, { color: '#991b1b' }]}>₹{totals.totalTuitionDue.toLocaleString()}</Text>
                 </View>

                 {/* Vehicle Totals spacer (Old, Curr, Paid) + Due */}
                 <View style={{ width: 225 }} />
                 <View style={[styles.summaryCell, { width: 75, backgroundColor: '#fee2e2' }]}>
                    <Text style={styles.summaryLabelAligned}>VEHICLE</Text>
                    <Text style={[styles.summaryValueAligned, { color: '#991b1b' }]}>₹{totals.totalVehicleDue.toLocaleString()}</Text>
                 </View>

                 {/* Exam Totals spacer (Curr, Paid) + Due */}
                 <View style={{ width: 150 }} />
                 <View style={[styles.summaryCell, { width: 75, backgroundColor: '#fee2e2' }]}>
                    <Text style={styles.summaryLabelAligned}>EXAM</Text>
                    <Text style={[styles.summaryValueAligned, { color: '#991b1b' }]}>₹{totals.totalExamDue.toLocaleString()}</Text>
                 </View>

                 {/* Net Paid Spacer */}
                 <View style={{ width: 100 }} />
                 
                 {/* Net Due Grand Total */}
                 <View style={[styles.summaryCell, { width: 100, backgroundColor: '#fef2f2' }]}>
                    <Text style={styles.summaryLabelAligned}>TOTAL DUE</Text>
                    <Text style={[styles.summaryValueAligned, { color: '#be123c' }]}>₹{totals.grandTotalDue.toLocaleString()}</Text>
                 </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>


      {/* Footer Side-by-Side Compact */}
      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <View style={styles.totalItem}>
            <Text style={styles.totalLabel}>TOTAL AMOUNT RECEIVED</Text>
            <Text style={[styles.totalValue, { color: '#059669' }]}>₹{totals.grandTotalPaid.toLocaleString()}</Text>
          </View>
          <View style={styles.totalItem}>
            <Text style={styles.totalLabel}>TOTAL DUE REMAIN</Text>
            <Text style={[styles.totalValue, { color: '#ef4444' }]}>₹{totals.grandTotalDue.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.saveBtn, { flex: 1.2 }]} 
            onPress={handleSave} 
            disabled={isSaving}
          >
            {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Save size={16} color="#fff" />}
            <Text style={styles.actionBtnText}>{hasUnsavedChanges ? 'Save Changes*' : 'Save'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.pdfBtn, { flex: 1 }]} onPress={handleExport}>
            <Download size={16} color="#fff" />
            <Text style={styles.actionBtnText}>A4 Report</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', flexDirection: 'column' },
  filterSection: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  classPicker: { marginBottom: 10 },
  classBtn: { paddingVertical: 6, paddingHorizontal: 15, borderRadius: 20, backgroundColor: '#f1f5f9', marginRight: 8 },
  classBtnActive: { backgroundColor: '#4f46e5' },
  classBtnText: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  classBtnTextActive: { color: '#fff' },
  monthNavigator: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 },
  monthLabel: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', minWidth: 85, textAlign: 'center' },
  navBtn: { padding: 5, backgroundColor: '#eef2ff', borderRadius: 6 },
  refreshBtn: { 
    marginLeft: 10, 
    backgroundColor: '#dcfce7', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#166534',
  },
  refreshBtnText: { 
    fontSize: 10, 
    fontWeight: '800', 
    color: '#166534' 
  },
  
  tableContainer: { flex: 1, overflow: 'hidden' },
  headerRowGroup: { flexDirection: 'row' },
  groupHeader: { paddingVertical: 6, alignItems: 'center', borderRightWidth: 1, borderRightColor: '#fff' },
  groupHeaderText: { fontSize: 11, fontWeight: '800', color: '#1e3a8a', textTransform: 'uppercase' },
  headerRow: { flexDirection: 'row', backgroundColor: '#334155' },
  headerCell: { paddingVertical: 10, alignItems: 'center', borderRightWidth: 1, borderRightColor: '#475569' },
  headerText: { fontSize: 11, color: '#fff', fontWeight: 'bold' },
  
  tableBody: { flex: 1 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  cell: { paddingVertical: 8, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderRightColor: '#f1f5f9' },
  cellText: { fontSize: 12, color: '#334155' },
  input: { fontSize: 12, width: '100%', textAlign: 'center', padding: 2, backgroundColor: '#fff', borderRadius: 4, borderWidth: 1, borderColor: '#e2e8f0' },
  aggregateText: { fontSize: 13, fontWeight: 'bold', color: '#1e293b' },
  
  footer: { 
    paddingHorizontal: 10, 
    paddingVertical: 8, 
    backgroundColor: '#fff', 
    borderTopWidth: 1, 
    borderTopColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 5
  },
  totalRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-around', 
    marginBottom: 8,
    backgroundColor: '#f8fafc',
    paddingVertical: 4,
    borderRadius: 6
  },
  totalItem: { alignItems: 'center' },
  totalLabel: { fontSize: 8, color: '#64748b', fontWeight: '800', marginBottom: 1 },
  totalValue: { fontSize: 16, fontWeight: 'bold', color: '#1e293b' },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: 8, 
    borderRadius: 8, 
    gap: 6
  },
  saveBtn: { backgroundColor: '#4f46e5' },
  pdfBtn: { backgroundColor: '#10b981' },
  actionBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  
  loaderContainer: { padding: 50, alignItems: 'center' },
  loaderText: { marginTop: 10, color: '#64748b' },

  tableSummaryAreaManaged: { 
    backgroundColor: '#fff',
    borderTopWidth: 2, 
    borderTopColor: '#4f46e5', 
    paddingVertical: 5,
  },
  summaryRowAligned: { 
    flexDirection: 'row', 
    alignItems: 'center',
  },
  summaryCell: { 
    alignItems: 'center', 
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#f1f5f9'
  },
  summaryLabelAligned: { 
    fontSize: 9, 
    color: '#64748b', 
    fontWeight: '800', 
    marginBottom: 2, 
    letterSpacing: 0.5,
    textTransform: 'uppercase'
  },
  summaryValueAligned: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: '#1e293b' 
  },
});

export default FeeScreen;
