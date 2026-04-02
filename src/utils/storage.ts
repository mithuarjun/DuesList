import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================
// STORAGE KEYS
// ============================================
const MASTER_DATA_KEY = '@master_student_data';
const FEE_DATA_PREFIX = '@fee_data_'; // followed by "Class_Month"
const OLD_DUE_PREFIX = '@old_due_'; // followed by "Class_Month"

// ============================================
// TYPES
// ============================================
export interface MasterStudent {
  roll: number;
  name: string;
  admissionNumber: string;
  admissionDate: string;
  fatherName: string;
  motherName: string;
  mobile: string;
  address: string;
  monthlyFee: number;
  vehicleFee: number;
}

export interface MasterData {
  [className: string]: MasterStudent[];
}

export interface FeeStudent {
  roll: number;
  name: string;
  tuition: string;
  vehicle: string;
  exam: string;
  amountPaid: string;
}

// ============================================
// MASTER DATA (Student Records)
// ============================================

/** Save the entire master student data */
export const saveMasterData = async (data: MasterData) => {
  try {
    console.log('[STORAGE] Saving master data...', Object.keys(data));
    await AsyncStorage.setItem(MASTER_DATA_KEY, JSON.stringify(data));
    console.log('[STORAGE] Master data saved successfully.');
  } catch (e) {
    console.error('[STORAGE] Error saving master data', e);
  }
};

/** Load all master student data */
export const loadMasterData = async (): Promise<MasterData> => {
  try {
    console.log('[STORAGE] Loading master data...');
    const json = await AsyncStorage.getItem(MASTER_DATA_KEY);
    const data = json ? JSON.parse(json) : {};
    console.log('[STORAGE] Master data loaded. Classes:', Object.keys(data));
    return data;
  } catch (e) {
    console.error('[STORAGE] Error loading master data', e);
    return {};
  }
};

/** Get list of all class names from master data */
export const getClassList = async (): Promise<string[]> => {
  const data = await loadMasterData();
  return Object.keys(data).sort();
};

/** Get students for a specific class */
export const getStudentsForClass = async (className: string): Promise<MasterStudent[]> => {
  const data = await loadMasterData();
  return data[className] || [];
};

// ============================================
// FEE DATA (Monthly Fee Records)
// ============================================

/** Build fee storage key from class and month */
const buildFeeKey = (className: string, month: string): string => {
  return FEE_DATA_PREFIX + `${className}_${month}_fee`;
};

/** Save fee data for a specific class + month */
export const saveFeeData = async (className: string, month: string, students: FeeStudent[]) => {
  try {
    const key = buildFeeKey(className, month);
    console.log(`[STORAGE] Saving fee data → Key: "${key}", Students: ${students.length}`);
    await AsyncStorage.setItem(key, JSON.stringify(students));
    console.log(`[STORAGE] Fee data saved successfully for "${key}".`);
  } catch (e) {
    console.error('[STORAGE] Error saving fee data', e);
  }
};

/** Load fee data for a specific class + month */
export const loadFeeData = async (className: string, month: string): Promise<FeeStudent[]> => {
  try {
    const key = buildFeeKey(className, month);
    console.log(`[STORAGE] Loading fee data → Key: "${key}"`);
    const json = await AsyncStorage.getItem(key);
    const data = json ? JSON.parse(json) : [];
    console.log(`[STORAGE] Fee data loaded. Found ${data.length} records. ${json ? 'FROM SAVED DATA' : 'NO SAVED DATA'}`);
    return data;
  } catch (e) {
    console.error('[STORAGE] Error loading fee data', e);
    return [];
  }
};

/** Clear fee data for a specific class + month */
export const clearFeeData = async (className: string, month: string) => {
  try {
    const key = buildFeeKey(className, month);
    await AsyncStorage.removeItem(key);
  } catch (e) {
    console.error('Error clearing fee data', e);
  }
};

// ============================================
// OLD DUE DATA (Manual Old Due overrides)
// ============================================

/** Build old due storage key */
const buildOldDueKey = (className: string, month: string): string => {
  return OLD_DUE_PREFIX + `${className}_${month}`;
};

/** Save old due data: Map of roll -> oldDue string */
export const saveOldDueData = async (
  className: string,
  month: string,
  oldDues: Map<number, string>
) => {
  try {
    const key = buildOldDueKey(className, month);
    // Convert Map to plain object for JSON serialization
    const obj: Record<string, string> = {};
    oldDues.forEach((value, roll) => {
      obj[roll.toString()] = value;
    });
    await AsyncStorage.setItem(key, JSON.stringify(obj));
    console.log(`[STORAGE] Old due data saved for "${key}"`);
  } catch (e) {
    console.error('[STORAGE] Error saving old due data', e);
  }
};

/** Load old due data: returns Map of roll -> oldDue string */
export const loadOldDueData = async (
  className: string,
  month: string
): Promise<Map<number, string>> => {
  try {
    const key = buildOldDueKey(className, month);
    const json = await AsyncStorage.getItem(key);
    const result = new Map<number, string>();
    if (json) {
      const obj = JSON.parse(json);
      Object.keys(obj).forEach((rollStr) => {
        result.set(parseInt(rollStr, 10), obj[rollStr]);
      });
    }
    console.log(`[STORAGE] Old due data loaded for "${key}": ${result.size} entries`);
    return result;
  } catch (e) {
    console.error('[STORAGE] Error loading old due data', e);
    return new Map();
  }
};

/** Clear old due data for a specific class + month */
export const clearOldDueData = async (className: string, month: string) => {
  try {
    const key = buildOldDueKey(className, month);
    await AsyncStorage.removeItem(key);
  } catch (e) {
    console.error('[STORAGE] Error clearing old due data', e);
  }
};

// ============================================
// OLD DUE CALCULATION
// ============================================

// Financial year months: April to March
const FY_MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
];

/**
 * Calculate Old Due for a single student (by roll number).
 * Old Due = sum of that student's total from all previous months.
 * Previous months = April → (currentMonth - 1) in financial year order.
 * Does NOT include the current month.
 * Returns 0 if no previous data or if current month is April.
 */
export const calculateOldDuePerStudent = async (
  className: string,
  currentMonth: string,
  studentRoll: number
): Promise<number> => {
  const currentMonthIndex = FY_MONTHS.indexOf(currentMonth);

  // If April (first month) or invalid month, no previous data
  if (currentMonthIndex <= 0) return 0;

  let oldDue = 0;

  for (let i = 0; i < currentMonthIndex; i++) {
    const m = FY_MONTHS[i];
    const savedData = await loadFeeData(className, m);
    const studentData = savedData.find((s) => s.roll === studentRoll);
    if (studentData) {
      const t = parseFloat(studentData.tuition) || 0;
      const v = parseFloat(studentData.vehicle) || 0;
      const e = parseFloat(studentData.exam) || 0;
      oldDue += t + v + e;
    }
  }

  return oldDue;
};

/**
 * Calculate Old Due for ALL students of a class in batch.
 * Uses carry-forward logic: nextMonth.oldDue = previousMonth.remainingDues
 * remainingDues = (oldDue + tuition + vehicle + exam) - amountPaid
 * Returns a Map of roll -> oldDue amount.
 */
export const calculateOldDuesForClass = async (
  className: string,
  currentMonth: string
): Promise<Map<number, number>> => {
  const currentMonthIndex = FY_MONTHS.indexOf(currentMonth);

  // If April (first month) or invalid month, no previous data
  if (currentMonthIndex <= 0) return new Map<number, number>();

  console.log(`[STORAGE] Calculating old dues (carry-forward): April → ${FY_MONTHS[currentMonthIndex - 1]} for class "${className}"`);

  // Track cumulative remaining dues per student across months
  const cumulativeDues = new Map<number, number>();

  for (let i = 0; i < currentMonthIndex; i++) {
    const m = FY_MONTHS[i];
    const savedData = await loadFeeData(className, m);
    
    // Also load saved old dues for this month (manual overrides)
    const savedOldDues = await loadOldDueData(className, m);

    if (savedData.length > 0) {
      savedData.forEach((s) => {
        // Get old due for this month: saved override or accumulated from previous
        let monthOldDue = 0;
        const savedOldDue = savedOldDues.get(s.roll);
        if (savedOldDue !== undefined) {
          monthOldDue = Number(savedOldDue) || 0;
        } else if (i > 0) {
          monthOldDue = cumulativeDues.get(s.roll) || 0;
        }

        const t = Number(s.tuition) || 0;
        const v = Number(s.vehicle) || 0;
        const e = Number(s.exam) || 0;
        const paid = Number(s.amountPaid) || 0;
        const total = monthOldDue + t + v + e;
        const remaining = Math.max(0, total - paid);
        cumulativeDues.set(s.roll, remaining);
      });
    }
  }

  console.log(`[STORAGE] Old dues (carry-forward) calculated for ${cumulativeDues.size} students`);
  return cumulativeDues;
};

// ============================================
// LEGACY (for migration if needed)
// ============================================
export const clearAllData = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const appKeys = keys.filter(
      (k) => k.startsWith('@master') || k.startsWith('@fee_data') || k === '@school_fee_data'
    );
    await AsyncStorage.multiRemove(appKeys);
  } catch (e) {
    console.error('Error clearing all data', e);
  }
};
