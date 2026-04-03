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
  dob: string;
  bloodGroup: string;
  monthlyFee: number;
  vehicleFee: number;
  examFee: number;
  previousSessionDue: number; // New persistent field across months
}

export interface MasterData {
  [className: string]: MasterStudent[];
}

export interface FeeCategory {
  old: string;
  current: string;
  total: string;
  paid: string;
  due: string;
}

export interface FeeStudent {
  roll: number;
  name: string;
  tuition: FeeCategory;
  vehicle: FeeCategory;
  exam: FeeCategory;
  previousSessionDue: string;
  totalPaid: string;
  totalDue: string;
}

// ============================================
// MASTER DATA (Student Records)
// ============================================

/** Save the entire master student data */
export const saveMasterData = async (data: MasterData) => {
  try {
    await AsyncStorage.setItem(MASTER_DATA_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('[STORAGE] Error saving master data', e);
  }
};

/** Load all master student data */
export const loadMasterData = async (): Promise<MasterData> => {
  try {
    const json = await AsyncStorage.getItem(MASTER_DATA_KEY);
    return json ? JSON.parse(json) : {};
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
  return FEE_DATA_PREFIX + `${className}_${month}_fee_v2`; // v2 for the ledger structure
};

/** Save fee data for a specific class + month */
export const saveFeeData = async (className: string, month: string, students: FeeStudent[]) => {
  try {
    const key = buildFeeKey(className, month);
    await AsyncStorage.setItem(key, JSON.stringify(students));
  } catch (e) {
    console.error('[STORAGE] Error saving fee data', e);
  }
};

/** Load fee data for a specific class + month */
export const loadFeeData = async (className: string, month: string): Promise<FeeStudent[]> => {
  try {
    const key = buildFeeKey(className, month);
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
  } catch (e) {
    console.error('[STORAGE] Error loading fee data', e);
    return [];
  }
};

// ============================================
// OLD DUE CALCULATION logic migrated to FeeScreen for live updates
// ============================================

// Financial year months: April to March
export const FY_MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
];

/** Clear all data (Legacy migration) */
export const clearAllData = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const appKeys = keys.filter(
      (k) => k.startsWith('@master') || k.startsWith('@fee_data')
    );
    await AsyncStorage.multiRemove(appKeys);
  } catch (e) {
    console.error('Error clearing all data', e);
  }
};
