import * as XLSX from 'xlsx';
import {
  KmCategory,
  KmDatabaseState,
  KmTopic,
  ScheduleSlot,
  TeacherProfile,
  WorkloadItem,
} from '../types/km';
import {
  buildXlsxSheetData,
  fromRelationalDatabaseTables,
  generateMenuIdFromTitle,
  RELATIONAL_SHEET_NAMES,
  RelationalTables,
} from './kmLogic';

export function downloadKmWorkbookXlsx(state: KmDatabaseState): string {
  const {
    categoryRows,
    menuRows,
    menuContentRows,
    evidenceRows,
    scheduleRows,
    profileWorkloadRows,
  } = buildXlsxSheetData(state);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(categoryRows), 'Categories');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(menuRows), 'Menus');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(menuContentRows), 'Menu_Content');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(evidenceRows), 'Evidence_Items');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(scheduleRows), 'Schedule');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(profileWorkloadRows),
    'Profile_Workload'
  );

  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `KM_ครูคศ3_โรงเรียนนครสวรรค์_${dateStr}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

export interface ParsedWorkbookImport {
  categories: KmCategory[];
  topics: KmTopic[];
  schedule: ScheduleSlot[];
  workload: WorkloadItem[];
  profile: TeacherProfile;
  importedCount: number;
}

export async function parseKmWorkbookFile(
  file: File,
  currentState: KmDatabaseState
): Promise<ParsedWorkbookImport> {
  const buffer = await file.arrayBuffer();
  return parseKmWorkbookBuffer(buffer, currentState);
}

export function parseKmWorkbookBuffer(
  buffer: ArrayBuffer,
  currentState: KmDatabaseState
): ParsedWorkbookImport {
  const wb = XLSX.read(buffer, { type: 'array' });
  if (!wb.SheetNames.length) {
    throw new Error('ไม่พบชีตข้อมูลในไฟล์ Excel (.xlsx)');
  }

  // Check if workbook uses multi-sheet relational format (Categories / Menus / Menu_Content)
  const hasRelationalMenus = wb.SheetNames.includes('Menus') || wb.SheetNames.includes('Menu_Content');
  if (hasRelationalMenus) {
    const tables: Partial<RelationalTables> = {};
    for (const sheetName of RELATIONAL_SHEET_NAMES) {
      const sheet = wb.Sheets[sheetName];
      if (!sheet) continue;
      const matrix = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
        header: 1,
        defval: '',
      });
      tables[sheetName] = matrix.map((row) => row.map((cell) => String(cell ?? '')));
    }

    const restored = fromRelationalDatabaseTables(tables, currentState);
    const menuCount = Math.max(0, (tables.Menus?.length ?? 1) - 1);
    const catCount = Math.max(0, (tables.Categories?.length ?? 1) - 1);
    const importedCount = menuCount || catCount || restored.topics.length;
    if (importedCount === 0) {
      throw new Error('ไฟล์ Excel ไม่มีข้อมูลแถวสำหรับนำเข้า');
    }

    return {
      ...restored,
      importedCount,
    };
  }

  // Legacy single-sheet fallback (also allows creating new menus from rows)
  const firstSheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  if (!rows.length) {
    throw new Error('ไฟล์ Excel ไม่มีข้อมูลแถวสำหรับนำเข้า');
  }

  const byId = new Map(currentState.topics.map((t) => [t.id, t]));
  const categories = [...currentState.categories];
  const catByTitle = new Map(categories.map((c) => [c.title, c]));
  let importedCount = 0;

  for (const row of rows) {
    const rawTitle = String(row['ชื่อเมนู'] ?? row['menu_title'] ?? '').trim();
    const rawId = String(row['menu_id'] ?? row['รหัสเมนู'] ?? row['topic_id'] ?? '').trim();
    const id =
      rawId ||
      (rawTitle
        ? generateMenuIdFromTitle(rawTitle, Array.from(byId.keys()))
        : '');
    if (!id) continue;

    const existing = byId.get(id);
    const menuTitle = rawTitle || existing?.menuTitle || id;
    const domainTitle = String(row['ด้าน'] ?? row['category_title'] ?? existing?.domainTitle ?? categories[0]?.title ?? 'หมวดหมู่ทั่วไป').trim();
    const matchedCat = catByTitle.get(domainTitle) ?? categories[0];

    const academicYear = String(row['ปีการศึกษา'] ?? row['academic_year'] ?? existing?.academicYear ?? '2568').trim();
    const fiscalYear = String(row['ปีงบประมาณ'] ?? row['fiscal_year'] ?? existing?.fiscalYear ?? '2569').trim();
    const description = String(row['คำอธิบาย'] ?? row['description'] ?? existing?.description ?? '');
    const studentOutcomes = String(row['ผลลัพธ์ที่เกิดกับนักเรียน'] ?? row['student_outcomes'] ?? existing?.studentOutcomes ?? '');
    const reflection = String(row['การสะท้อนผล'] ?? row['reflection'] ?? existing?.reflection ?? '');
    const improvementNotes = String(
      row['สิ่งที่ควรปรับปรุงพัฒนา'] ?? row['improvement_notes'] ?? existing?.improvementNotes ?? ''
    );
    const nextSteps = String(row['แนวทางพัฒนาต่อยอด'] ?? row['next_steps'] ?? existing?.nextSteps ?? '');
    const rawStatus = String(row['สถานะ'] ?? row['status'] ?? existing?.status ?? 'กำลังดำเนินการ');
    const status =
      rawStatus === 'ครบถ้วน' || rawStatus === 'กำลังดำเนินการ' || rawStatus === 'รอตรวจสอบ'
        ? rawStatus
        : existing?.status ?? 'กำลังดำเนินการ';

    const objStr = String(row['วัตถุประสงค์'] ?? '').trim();
    const objectives = objStr
      ? objStr.split(';').map((s) => s.trim()).filter(Boolean)
      : existing?.objectives ?? ['เพื่อพัฒนาคุณภาพการจัดการเรียนรู้'];

    byId.set(id, {
      id,
      domainId: matchedCat?.id ?? existing?.domainId ?? 'domain1',
      domainTitle: matchedCat?.title ?? domainTitle,
      indicatorCountLabel: matchedCat?.indicatorsLabel ?? existing?.indicatorCountLabel ?? 'ตัวชี้วัด',
      indicatorCode: String(row['รหัสตัวชี้วัด'] ?? row['indicator_code'] ?? existing?.indicatorCode ?? ''),
      menuTitle,
      academicYear,
      fiscalYear,
      description,
      objectives,
      evidenceRows: existing?.evidenceRows ?? [],
      attachments: existing?.attachments ?? [],
      studentOutcomes,
      studentMetrics: existing?.studentMetrics ?? [],
      reflection,
      improvementNotes,
      nextSteps,
      status,
      workspaceLinks: {
        driveFolderUrl: String(row['ลิงก์_Google_Drive'] ?? existing?.workspaceLinks.driveFolderUrl ?? ''),
        sheetsUrl: String(row['ลิงก์_Google_Sheets'] ?? existing?.workspaceLinks.sheetsUrl ?? ''),
        docsUrl: String(row['ลิงก์_Google_Docs'] ?? existing?.workspaceLinks.docsUrl ?? ''),
        slidesUrl: String(row['ลิงก์_Google_Slides'] ?? existing?.workspaceLinks.slidesUrl ?? ''),
        canvaUrl: String(row['ลิงก์_Canva'] ?? row['canva_url'] ?? existing?.workspaceLinks.canvaUrl ?? ''),
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    importedCount += 1;
  }

  return {
    categories,
    topics: Array.from(byId.values()),
    schedule: currentState.schedule,
    workload: currentState.workload,
    profile: currentState.profile,
    importedCount,
  };
}
