import * as XLSX from 'xlsx';
import { Expert } from '../types/expert';
import { formatThaiDate } from './expertUtils';

/**
 * Prevents spreadsheet formula injection while keeping standalone '-' intact.
 */
function sanitizeExcelCell(value?: string | null): string {
  if (!value) return '-';
  const trimmed = value.trim();
  if (!trimmed) return '-';
  if (trimmed === '-') return '-';
  if (/^[=+@]/.test(trimmed) || /^-.+/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function exportExpertsToExcel(
  experts: Expert[],
  scope: 'filtered' | 'all',
): { fileName: string; count: number } {
  const rows = experts.map((expert, index) => ({
    ลำดับ: index + 1,
    รหัสวิทยากร: sanitizeExcelCell(expert.id),
    'ชื่อ-นามสกุล': sanitizeExcelCell(expert.fullName),
    ตำแหน่งทางวิชาการ: sanitizeExcelCell(expert.academicRank),
    'คณะ / หน่วยงาน': sanitizeExcelCell(expert.faculty),
    'ภาควิชา / สาขาวิชา': sanitizeExcelCell(expert.department),
    หมวดวิทยากรหลัก: sanitizeExcelCell(expert.category),
    'ความเชี่ยวชาญ / สาขาที่สอน': sanitizeExcelCell(expert.expertise),
    'ผลงาน / ประวัติการเป็นวิทยากร': sanitizeExcelCell(expert.works),
    วุฒิการศึกษา: sanitizeExcelCell(expert.education),
    อีเมล: sanitizeExcelCell(expert.email),
    เบอร์สำนักงาน: sanitizeExcelCell(expert.officePhone),
    ลิงก์โปรไฟล์: sanitizeExcelCell(expert.profileUrl),
    ลิงก์รูปภาพ: sanitizeExcelCell(expert.photoUrl),
    วันที่อัปเดต: sanitizeExcelCell(formatThaiDate(expert.updatedAt) || expert.updatedAt),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 7 },
    { wch: 16 },
    { wch: 30 },
    { wch: 24 },
    { wch: 28 },
    { wch: 26 },
    { wch: 24 },
    { wch: 42 },
    { wch: 46 },
    { wch: 36 },
    { wch: 26 },
    { wch: 18 },
    { wch: 34 },
    { wch: 34 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  const sheetName = scope === 'filtered' ? 'วิทยากร_ตามเงื่อนไข' : 'วิทยากร_ทั้งหมด';
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const today = new Date().toISOString().slice(0, 10);
  const fileName =
    scope === 'filtered'
      ? `UBU_Experts_Filtered_${today}.xlsx`
      : `UBU_Experts_All_${today}.xlsx`;

  XLSX.writeFile(workbook, fileName);

  return { fileName, count: experts.length };
}
