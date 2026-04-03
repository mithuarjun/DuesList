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

/**
 * Builds professional A4 Landscape HTML for PDF.
 */
const buildProfessionalPDF = (students: any[], classLevel: string, month: string): string => {
  const totals = students.reduce(
    (acc: any, s: any) => {
      acc.sessionDue += Number(s.previousSessionDue) || 0;
      acc.tOld += Number(s.tuition.old) || 0;
      acc.tCurr += Number(s.tuition.current) || 0;
      acc.tPaid += Number(s.tuition.paid) || 0;
      acc.tDue += Math.max(0, Number(s.tuition.due) || 0);
      acc.vOld += Number(s.vehicle.old) || 0;
      acc.vCurr += Number(s.vehicle.current) || 0;
      acc.vPaid += Number(s.vehicle.paid) || 0;
      acc.vDue += Math.max(0, Number(s.vehicle.due) || 0);
      acc.eCurr += Number(s.exam.current) || 0;
      acc.ePaid += Number(s.exam.paid) || 0;
      acc.eDue += Math.max(0, Number(s.exam.due) || 0);
      acc.paid += Number(s.totalPaid) || 0;
      acc.due += Math.max(0, Number(s.totalDue) || 0);
      return acc;
    },
    { 
      sessionDue: 0, 
      tOld: 0, tCurr: 0, tPaid: 0, tDue: 0, 
      vOld: 0, vCurr: 0, vPaid: 0, vDue: 0, 
      eCurr: 0, ePaid: 0, eDue: 0, 
      paid: 0, due: 0 
    }
  );

  const tableRows = students
    .map((s: any) => `
      <tr>
        <td style="text-align: center;">${s.roll}</td>
        <td style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${s.name}</td>
        <td style="text-align: right; font-weight: bold; color: #c2410c;">${s.previousSessionDue || 0}</td>
        
        <td style="text-align: right;">${s.tuition.old || 0}</td>
        <td style="text-align: right;">${s.tuition.current || 0}</td>
        <td style="text-align: right; background-color: #f0fdf4;">${s.tuition.paid || 0}</td>
        <td style="text-align: right; background-color: #fef2f2; font-weight: bold; color: #991b1b;">${s.tuition.due || 0}</td>
        
        <td style="text-align: right;">${s.vehicle.old || 0}</td>
        <td style="text-align: right;">${s.vehicle.current || 0}</td>
        <td style="text-align: right; background-color: #f0fdf4;">${s.vehicle.paid || 0}</td>
        <td style="text-align: right; background-color: #fef2f2; font-weight: bold; color: #991b1b;">${s.vehicle.due || 0}</td>
        
        <td style="text-align: right;">${s.exam.current || 0}</td>
        <td style="text-align: right; background-color: #f0fdf4;">${s.exam.paid || 0}</td>
        <td style="text-align: right; background-color: #fef2f2; font-weight: bold; color: #991b1b;">${s.exam.due || 0}</td>
        
        <td style="text-align: right; background-color: #ecfdf5; font-weight: bold;">${s.totalPaid || 0}</td>
        <td style="text-align: right; background-color: #fff1f2; font-weight: bold; color: #be123c;">${s.totalDue || 0}</td>
      </tr>
    `)
    .join('');

  return `
    <html>
      <head>
        <style>
          @page { size: A4 landscape; margin: 8mm; }
          body { font-family: 'Helvetica', 'Arial', sans-serif; color: #000; line-height: 1.2; padding: 0; margin: 0; }
          .header { text-align: center; margin-bottom: 10px; border-bottom: 2px solid #000; padding-bottom: 5px; }
          .school-name { font-size: 20px; font-weight: bold; color: #000; margin: 0; }
          .school-addr { font-size: 12px; color: #000; margin: 2px 0; }
          .report-info { font-size: 14px; font-weight: bold; margin-top: 5px; display: flex; justify-content: center; gap: 30px; }
          
          table { width: 100%; border-collapse: collapse; table-layout: fixed; border: 1px solid #000; }
          th, td { border: 1px solid #000; padding: 4px 6px; font-size: 10px; overflow: hidden; color: #000; }
          th { background-color: #fff; color: #000; font-weight: bold; text-transform: uppercase; }
          .group-header { background-color: #fff; color: #000; font-size: 10px; text-align: center; border-bottom: 1px solid #000; }
          
          .summary-row td { background-color: #fff; font-weight: bold; border-top: 2px solid #000; color: #000; }
          
          .footer { margin-top: 15px; display: flex; justify-content: flex-end; gap: 40px; border-top: 1px solid #000; padding-top: 10px; }
          .footer-item { text-align: right; }
          .footer-label { font-size: 10px; color: #000; font-weight: bold; text-transform: uppercase; }
          .footer-value { font-size: 16px; font-weight: bold; color: #000; margin-top: 2px; }
          
          .print-date { font-size: 9px; color: #000; text-align: left; margin-top: 10px; font-style: italic; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="school-name">${SCHOOL_NAME}</h1>
          <p class="school-addr">${SCHOOL_ADDRESS}</p>
          <div class="report-info">
            <span>Class: ${classLevel}</span>
            <span>Month: ${month}</span>
            <span>Academic Session: 2026-27</span>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th colspan="2" class="group-header">Student Info</th>
              <th class="group-header">Extra</th>
              <th colspan="4" class="group-header">Tuition Fee</th>
              <th colspan="4" class="group-header">Vehicle Fee</th>
              <th colspan="3" class="group-header">Exam Fee</th>
              <th colspan="2" class="group-header">Summary</th>
            </tr>
            <tr>
              <th style="width: 35px;">Roll</th>
              <th style="width: 120px;">Name</th>
              <th style="width: 60px;">Sess. Due</th>
              <th style="width: 45px;">Old</th>
              <th style="width: 45px;">Curr</th>
              <th style="width: 45px;">Paid</th>
              <th style="width: 45px;">Due</th>
              <th style="width: 45px;">Old</th>
              <th style="width: 45px;">Curr</th>
              <th style="width: 45px;">Paid</th>
              <th style="width: 45px;">Due</th>
              <th style="width: 45px;">Curr</th>
              <th style="width: 45px;">Paid</th>
              <th style="width: 45px;">Due</th>
              <th style="width: 60px;">Net Paid</th>
              <th style="width: 70px;">Net Due</th>
            </tr>
          </thead>
          <tbody>
            ${students
    .map((s: any) => `
      <tr>
        <td style="text-align: center;">${s.roll}</td>
        <td style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${s.name}</td>
        <td style="text-align: right; font-weight: bold;">${s.previousSessionDue || 0}</td>
        
        <td style="text-align: right;">${s.tuition.old || 0}</td>
        <td style="text-align: right;">${s.tuition.current || 0}</td>
        <td style="text-align: right;">${s.tuition.paid || 0}</td>
        <td style="text-align: right; font-weight: bold;">${s.tuition.due || 0}</td>
        
        <td style="text-align: right;">${s.vehicle.old || 0}</td>
        <td style="text-align: right;">${s.vehicle.current || 0}</td>
        <td style="text-align: right;">${s.vehicle.paid || 0}</td>
        <td style="text-align: right; font-weight: bold;">${s.vehicle.due || 0}</td>
        
        <td style="text-align: right;">${s.exam.current || 0}</td>
        <td style="text-align: right;">${s.exam.paid || 0}</td>
        <td style="text-align: right; font-weight: bold;">${s.exam.due || 0}</td>
        
        <td style="text-align: right; font-weight: bold;">${s.totalPaid || 0}</td>
        <td style="text-align: right; font-weight: bold;">${s.totalDue || 0}</td>
      </tr>
    `)
    .join('')}
            <tr class="summary-row">
              <td colspan="2" style="text-align: right; font-size: 11px;">TOTAL DUE:</td>
              <td style="text-align: right;">
                <div style="font-size: 7px;">SESSION DUE</div>
                ${totals.sessionDue.toLocaleString()}
              </td>
              <td colspan="3"></td>
              <td style="text-align: right;">
                <div style="font-size: 7px;">TUITION</div>
                ${totals.tDue.toLocaleString()}
              </td>
              <td colspan="3"></td>
              <td style="text-align: right;">
                <div style="font-size: 7px;">VEHICLE</div>
                ${totals.vDue.toLocaleString()}
              </td>
              <td colspan="2"></td>
              <td style="text-align: right;">
                <div style="font-size: 7px;">EXAM</div>
                ${totals.eDue.toLocaleString()}
              </td>
              <td></td>
              <td style="text-align: right;">
                <div style="font-size: 7px;">TOTAL DUE</div>
                ${totals.due.toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          <div class="footer-item">
            <div class="footer-label">Total Amount Received</div>
            <div class="footer-value">₹${totals.paid.toLocaleString()}</div>
          </div>
          <div class="footer-item">
            <div class="footer-label">Total Due Remain</div>
            <div class="footer-value">₹${totals.due.toLocaleString()}</div>
          </div>
        </div>
        <div class="print-date">Report generated on ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
      </body>
    </html>
  `;
};

/**
 * Exports to PDF (A4 Landscape).
 */
export const exportToPDF = async (students: any[], classLevel: string, month: string) => {
  try {
    if (students.length === 0) {
      showAlert('No Data', 'No records found for the selected class and month.');
      return;
    }

    const htmlContent = buildProfessionalPDF(students, classLevel, month);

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
          dialogTitle: `Fee Report - ${classLevel} - ${month}`,
        });
      } else {
        showAlert('Success', 'PDF generated successfully.');
      }
    }
  } catch (error) {
    console.error('Error exporting PDF:', error);
    showAlert('Export Error', 'Could not generate PDF report.');
  }
};

/**
 * Minimal Excel Export (optional for legacy support)
 */
export const exportToExcel = async (students: any[], classLevel: string, month: string) => {
  // Keeping this simple or removing if asked. User focused on PDF.
  try {
    const data = students.map(s => ({
      Roll: s.roll,
      Name: s.name,
      Tuition_Old: s.tuition.old,
      Tuition_Curr: s.tuition.current,
      Tuition_Paid: s.tuition.paid,
      Tuition_Due: s.tuition.due,
      Vehicle_Old: s.vehicle.old,
      Vehicle_Curr: s.vehicle.current,
      Vehicle_Paid: s.vehicle.paid,
      Vehicle_Due: s.vehicle.due,
      Exam_Old: s.exam.old,
      Exam_Curr: s.exam.current,
      Exam_Paid: s.exam.paid,
      Exam_Due: s.exam.due,
      Total_Paid: s.totalPaid,
      Total_Due: s.totalDue,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ledger');
    
    const fileName = `${classLevel}_${month}_Ledger.xlsx`;
    const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

    if (Platform.OS === 'web') {
      const bytes = new Uint8Array(atob(wbout).split("").map(c => c.charCodeAt(0)));
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
    } else {
      const uri = FileSystem.documentDirectory + fileName;
      await FileSystem.writeAsStringAsync(uri, wbout, { encoding: FileSystem.EncodingType.Base64 });
      await Sharing.shareAsync(uri);
    }
  } catch (e) {
    console.error(e);
  }
};

/**
 * Builds A4 Portrait HTML for Class Student List.
 */
const buildMasterListHTML = (students: any[], classLevel: string): string => {
  return `
    <html>
      <head>
        <style>
          @page { size: A4 landscape; margin: 10mm; }
          body { font-family: 'Helvetica', 'Arial', sans-serif; color: #1e293b; line-height: 1.4; padding: 0; margin: 0; }
          .header { text-align: center; margin-bottom: 20px; border-bottom: 3px double #1e3a8a; padding-bottom: 10px; }
          .school-name { font-size: 22px; font-weight: bold; color: #1e3a8a; margin: 0; text-transform: uppercase; }
          .school-addr { font-size: 12px; color: #475569; margin: 4px 0; }
          .title { font-size: 16px; font-weight: 800; color: #4f46e5; margin-top: 10px; text-decoration: underline; }
          
          table { width: 100%; border-collapse: collapse; margin-top: 15px; table-layout: fixed; }
          th, td { border: 1px solid #94a3b8; padding: 6px 4px; font-size: 11px; overflow: hidden; }
          th { background-color: #f1f5f9; color: #1e293b; font-weight: bold; text-transform: uppercase; }
          
          .footer { margin-top: 30px; text-align: right; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
          .signature { margin-top: 50px; display: flex; justify-content: flex-end; }
          .sig-line { border-top: 1px solid #1e293b; width: 150px; text-align: center; padding-top: 5px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="school-name">${SCHOOL_NAME}</h1>
          <p class="school-addr">${SCHOOL_ADDRESS}</p>
          <div class="title">STUDENT MASTER LIST - ${classLevel} (Session 2026-27)</div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 40px;">Roll</th>
              <th style="width: 140px; text-align: left;">Student Name</th>
              <th style="width: 100px;">Father's Name</th>
              <th style="width: 100px;">Mother's Name</th>
              <th style="width: 90px;">Mobile</th>
              <th style="width: 80px;">DOB</th>
              <th style="width: 50px;">Blood</th>
              <th style="width: 70px;">Adm #</th>
              <th style="width: 90px;">Adm Date</th>
              <th>Address</th>
            </tr>
          </thead>
          <tbody>
            ${students
    .map((s: any) => `
      <tr>
        <td style="text-align: center; width: 40px;">${s.roll}</td>
        <td style="width: 140px; font-weight: bold;">${s.name}</td>
        <td style="width: 100px;">${s.fatherName || '-'}</td>
        <td style="width: 100px;">${s.motherName || '-'}</td>
        <td style="width: 90px; text-align: center;">${s.mobile || '-'}</td>
        <td style="width: 80px; text-align: center;">${s.dob || '-'}</td>
        <td style="width: 50px; text-align: center;">${s.bloodGroup || '-'}</td>
        <td style="width: 70px; text-align: center;">${s.admissionNumber || '-'}</td>
        <td style="width: 90px; text-align: center;">${s.admissionDate || '-'}</td>
        <td style="font-size: 9px;">${s.address || '-'}</td>
      </tr>
    `)
    .join('')}

        <div class="footer">
          Generated on ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
        </div>
      </body>
    </html>
  `;
};

export const exportMasterListToPDF = async (students: any[], classLevel: string) => {
  try {
    if (students.length === 0) {
      showAlert('No Data', 'No students found in the selected class.');
      return;
    }

    const htmlContent = buildMasterListHTML(students, classLevel);

    if (Platform.OS === 'web') {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => printWindow.print(), 500);
      }
    } else {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Student List - ${classLevel}` });
    }
  } catch (error) {
    console.error('List Export Error:', error);
    showAlert('Error', 'Could not generate student list PDF.');
  }
};
