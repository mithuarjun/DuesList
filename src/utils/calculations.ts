/**
 * Calculates the total fee for a single student (without old due).
 */
export const calculateStudentTotal = (tuition: string, vehicle: string, exam: string): number => {
  const t = Number(tuition) || 0;
  const v = Number(vehicle) || 0;
  const e = Number(exam) || 0;
  return t + v + e;
};

/**
 * Calculates remaining dues for a student.
 * Remaining = Total - AmountPaid (min 0)
 */
export const calculateRemainingDues = (total: number, amountPaid: string): number => {
  const paid = Number(amountPaid) || 0;
  return Math.max(0, total - paid);
};

/**
 * Calculates aggregate totals for all students.
 */
export const calculateAggregates = (students: any[]) => {
  return students.reduce(
    (acc, student) => {
      acc.totalTuition += Number(student.tuition) || 0;
      acc.totalVehicle += Number(student.vehicle) || 0;
      acc.totalExam += Number(student.exam) || 0;
      const studentTotal = calculateStudentTotal(student.tuition, student.vehicle, student.exam);
      acc.grandTotal += studentTotal;
      acc.totalPaid += Number(student.amountPaid) || 0;
      acc.totalRemaining += calculateRemainingDues(studentTotal, student.amountPaid);
      return acc;
    },
    { totalTuition: 0, totalVehicle: 0, totalExam: 0, grandTotal: 0, totalPaid: 0, totalRemaining: 0 }
  );
};
