import * as XLSX from 'xlsx';
import { Alert, Platform } from 'react-native';

// Only import native modules when NOT on web
let FileSystem: any = null;
let Sharing: any = null;
let Print: any = null;

if (Platform.OS !== 'web') {
  FileSystem = require('expo-file-system');
  Sharing = require('expo-sharing');
  Print = require('expo-print');
}

const SCHOOL_NAME = 'Radhakrishna Saraswati Vidya Mandir';
const SCHOOL_ADDRESS = 'Patelnagar, Jogbani 854328';

const showAlert = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const base64ToArrayBuffer = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

/**
 * Exports student fee data to an Excel file (.xlsx).
 * Includes: Old Due, Tuition, Vehicle, Exam, Total, Amount Paid, Remaining Dues
 */
export const exportToExcel = async (
  students: any[],
  classLevel: string,
  month: string,
  oldDueMap?: Map<number, number>
) => {
  try {
    if (students.length === 0) {
      showAlert('No Data', 'Please add at least one student before exporting.');
      return;
    }

    const headerRows = [
      { 'Roll': SCHOOL_NAME, 'Name': '', 'Old Due': '', 'Tuition': '', 'Vehicle': '', 'Exam': '', 'Total': '', 'Paid': '', 'Remaining': '' },
      { 'Roll': SCHOOL_ADDRESS, 'Name': '', 'Old Due': '', 'Tuition': '', 'Vehicle': '', 'Exam': '', 'Total': '', 'Paid': '', 'Remaining': '' },
      { 'Roll': `Class: ${classLevel}`, 'Name': `Month: ${month}`, 'Old Due': '', 'Tuition': '', 'Vehicle': '', 'Exam': '', 'Total': '', 'Paid': '', 'Remaining': '' },
      { 'Roll': '', 'Name': '', 'Old Due': '', 'Tuition': '', 'Vehicle': '', 'Exam': '', 'Total': '', 'Paid': '', 'Remaining': '' },
    ];

    const data = students.map((s: any, index: number) => {
      const oldDue = oldDueMap ? (oldDueMap.get(s.roll) || 0) : 0;
      const tuition = Number(s.tuition) || 0;
      const vehicle = Number(s.vehicle) || 0;
      const exam = Number(s.exam) || 0;
      const total = oldDue + tuition + vehicle + exam;
      const paid = Number(s.amountPaid) || 0;
      const remaining = Math.max(0, total - paid);
      return {
        'Roll': index + 1,
        'Name': s.name,
        'Old Due': oldDue,
        'Tuition': tuition,
        'Vehicle': vehicle,
        'Exam': exam,
        'Total': total,
        'Paid': paid,
        'Remaining': remaining,
      };
    });

    const totals = data.reduce(
      (acc: any, s: any) => {
        acc['Old Due'] += s['Old Due'];
        acc['Tuition'] += s['Tuition'];
        acc['Vehicle'] += s['Vehicle'];
        acc['Exam'] += s['Exam'];
        acc['Total'] += s['Total'];
        acc['Paid'] += s['Paid'];
        acc['Remaining'] += s['Remaining'];
        return acc;
      },
      { 'Roll': '', 'Name': 'TOTAL', 'Old Due': 0, 'Tuition': 0, 'Vehicle': 0, 'Exam': 0, 'Total': 0, 'Paid': 0, 'Remaining': 0 }
    );
    data.push(totals);

    const allData = [...headerRows, ...data];

    const ws = XLSX.utils.json_to_sheet(allData, { skipHeader: false });
    ws['!cols'] = [
      { wch: 8 },
      { wch: 22 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Fee Details');

    const sanitizedClass = (classLevel || 'Class').replace(/[^a-zA-Z0-9]/g, '_');
    const sanitizedMonth = (month || 'Month').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `${sanitizedClass}_${sanitizedMonth}.xlsx`;

    if (Platform.OS === 'web') {
      const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const bytes = base64ToArrayBuffer(wbout);
      const blob = new Blob([bytes], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const uri = FileSystem.documentDirectory + fileName;
      await FileSystem.writeAsStringAsync(uri, wbout, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Share Fee Sheet',
        });
      } else {
        showAlert('Success', `File saved as ${fileName}`);
      }
    }
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    showAlert('Export Error', 'Could not generate Excel file. Error: ' + (error as Error).message);
  }
};

/**
 * Builds the HTML content for the PDF report.
 * Includes: Old Due, Tuition, Vehicle, Exam, Total, Amount Paid, Remaining Dues
 */
const buildPDFHtml = (students: any[], classLevel: string, month: string, oldDueMap?: Map<number, number>): string => {
  const tableRows = students
    .map(
      (s: any, index: number) => {
        const oldDue = oldDueMap ? (oldDueMap.get(s.roll) || 0) : 0;
        const tuition = Number(s.tuition) || 0;
        const vehicle = Number(s.vehicle) || 0;
        const exam = Number(s.exam) || 0;
        const total = oldDue + tuition + vehicle + exam;
        const paid = Number(s.amountPaid) || 0;
        const remaining = Math.max(0, total - paid);
        return `
        <tr>
          <td style="text-align: center;">${index + 1}</td>
          <td>${s.name}</td>
          <td style="text-align: right; background-color: #fffbeb; color: #92400e;">${oldDue}</td>
          <td style="text-align: right;">${tuition}</td>
          <td style="text-align: right;">${vehicle}</td>
          <td style="text-align: right;">${exam}</td>
          <td style="text-align: right; font-weight: bold;">${total}</td>
          <td style="text-align: right; background-color: #ecfdf5; color: #065f46;">${paid}</td>
          <td style="text-align: right; background-color: #fef2f2; color: #dc2626; font-weight: bold;">${remaining}</td>
        </tr>
      `;
      }
    )
    .join('');

  const totals = students.reduce(
    (acc: any, s: any) => {
      const oldDue = oldDueMap ? (oldDueMap.get(s.roll) || 0) : 0;
      const tuition = Number(s.tuition) || 0;
      const vehicle = Number(s.vehicle) || 0;
      const exam = Number(s.exam) || 0;
      const total = oldDue + tuition + vehicle + exam;
      const paid = Number(s.amountPaid) || 0;
      const remaining = Math.max(0, total - paid);
      acc.o += oldDue;
      acc.t += tuition;
      acc.v += vehicle;
      acc.e += exam;
      acc.g += total;
      acc.p += paid;
      acc.r += remaining;
      return acc;
    },
    { o: 0, t: 0, v: 0, e: 0, g: 0, p: 0, r: 0 }
  );

  return `
    <html>
      <head>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: 'Helvetica', 'Arial', sans-serif; padding: 8px; }
          .school-name { text-align: center; font-size: 22px; font-weight: bold; color: #1e3a8a; margin-bottom: 2px; }
          .school-address { text-align: center; font-size: 13px; color: #555; margin-bottom: 12px; }
          .info-row { text-align: center; font-size: 15px; color: #333; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #999; padding: 8px 10px; text-align: left; font-size: 12px; }
          th { background-color: #1e3a8a; color: white; font-weight: bold; }
          th.old-due-header { background-color: #b45309; }
          th.paid-header { background-color: #059669; }
          th.remaining-header { background-color: #dc2626; }
          tr:nth-child(even) { background-color: #f3f4f6; }
          .total-row { background-color: #dbeafe !important; font-weight: bold; font-size: 13px; }
          .footer { margin-top: 20px; text-align: right; font-style: italic; color: #777; font-size: 10px; }
        </style>
      </head>
      <body>
        <div class="school-name">${SCHOOL_NAME}</div>
        <div class="school-address">${SCHOOL_ADDRESS}</div>
        <div class="info-row"><strong>Class:</strong> ${classLevel} &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Month:</strong> ${month}</div>
        <table>
          <thead>
            <tr>
              <th style="text-align: center;">Roll</th>
              <th>Name</th>
              <th class="old-due-header" style="text-align: right;">Old Due</th>
              <th style="text-align: right;">Tuition</th>
              <th style="text-align: right;">Vehicle</th>
              <th style="text-align: right;">Exam</th>
              <th style="text-align: right;">Total</th>
              <th class="paid-header" style="text-align: right;">Paid</th>
              <th class="remaining-header" style="text-align: right;">Remaining</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
            <tr class="total-row">
              <td colspan="2" style="text-align: center;">GRAND TOTAL</td>
              <td style="text-align: right; background-color: #fef3c7; color: #92400e;">${totals.o}</td>
              <td style="text-align: right;">${totals.t}</td>
              <td style="text-align: right;">${totals.v}</td>
              <td style="text-align: right;">${totals.e}</td>
              <td style="text-align: right;">${totals.g}</td>
              <td style="text-align: right; background-color: #d1fae5; color: #065f46;">${totals.p}</td>
              <td style="text-align: right; background-color: #fee2e2; color: #dc2626;">${totals.r}</td>
            </tr>
          </tbody>
        </table>
        <div class="footer">Generated on ${new Date().toLocaleDateString()}</div>
      </body>
    </html>
  `;
};

/**
 * Exports student fee data to a PDF file (A4 Landscape).
 */
export const exportToPDF = async (
  students: any[],
  classLevel: string,
  month: string,
  oldDueMap?: Map<number, number>
) => {
  try {
    if (students.length === 0) {
      showAlert('No Data', 'Please add at least one student before exporting.');
      return;
    }

    const htmlContent = buildPDFHtml(students, classLevel, month, oldDueMap);

    if (Platform.OS === 'web') {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }
    } else {
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Fee Report PDF',
        });
      } else {
        showAlert('Success', 'PDF saved successfully.');
      }
    }
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    showAlert('Export Error', 'Could not generate PDF. Error: ' + (error as Error).message);
  }
};
