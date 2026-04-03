import { FeeCategory, FeeStudent } from './storage';

export const calculateCategory = (cat: { old: string; current: string; paid: string }): FeeCategory => {
  const old = Number(cat.old) || 0;
  const current = Number(cat.current) || 0;
  const paid = Number(cat.paid) || 0;
  const total = old + current;
  // Advance payment logic: Allow negative due for credit carry-forward
  const due = total - paid;
  return {
    old: old ? String(old) : '',
    current: current ? String(current) : '',
    total: total ? String(total) : '',
    paid: paid ? String(paid) : '',
    due: due ? String(due) : '',
  };
};

/**
 * Calculates aggregate totals for all students in a ledger month.
 */
export const calculateLedgerAggregates = (students: FeeStudent[]) => {
  return students.reduce(
    (acc, s) => {
      acc.totalTuitionPaid += Number(s.tuition.paid) || 0;
      acc.totalVehiclePaid += Number(s.vehicle.paid) || 0;
      acc.totalExamPaid += Number(s.exam.paid) || 0;
      
      // Aggregation: Only add positive dues. ADVANCE PAYMENTS (Negative dues) 
      // are not subtracted from school totals but adjusted at student level.
      acc.totalTuitionDue += Math.max(0, Number(s.tuition.due) || 0);
      acc.totalVehicleDue += Math.max(0, Number(s.vehicle.due) || 0);
      acc.totalExamDue += Math.max(0, Number(s.exam.due) || 0);
      acc.totalSessionDue += Math.max(0, Number(s.previousSessionDue) || 0);

      acc.grandTotalPaid += Number(s.totalPaid) || 0;
      // Net collection outstanding (excluding advance credits)
      acc.grandTotalDue += Math.max(0, Number(s.totalDue) || 0);
      return acc;
    },
    { 
      totalTuitionPaid: 0, 
      totalVehiclePaid: 0, 
      totalExamPaid: 0,
      totalTuitionDue: 0,
      totalVehicleDue: 0,
      totalExamDue: 0,
      totalSessionDue: 0,
      grandTotalPaid: 0, 
      grandTotalDue: 0 
    }
  );
};

