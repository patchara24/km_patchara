import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import {
  EvidenceRow,
  EvidenceStatus,
  KmCategory,
  KmDatabaseState,
  KmTopic,
  ScheduleSlot,
  TeacherProfile,
  WorkloadItem,
} from '../types/km';
import {
  generateCategoryIdFromTitle,
  generateMenuIdFromTitle,
  RELATIONAL_SHEET_NAMES,
  RelationalSheetName,
  toRelationalDatabaseTables,
} from '../utils/kmLogic';
import { ConfirmDialog } from './ConfirmDialog';

interface SixSheetEditorPanelProps {
  state: KmDatabaseState;
  activeSheet: RelationalSheetName;
  onChangeSheet: (sheet: RelationalSheetName) => void;
  onSaveCategories: (categories: KmCategory[], reassignedTopics?: KmTopic[]) => void;
  onCreateTopic: (topic: KmTopic) => void;
  onUpdateTopic: (topic: KmTopic, previousId?: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onUpdateSchedule: (schedule: ScheduleSlot[]) => void;
  onUpdateWorkload: (workload: WorkloadItem[]) => void;
  onUpdateProfile: (profile: TeacherProfile) => void;
  onNotify: (message: string, isError?: boolean) => void;
}

const EVIDENCE_FILE_TYPES: EvidenceRow['fileType'][] = [
  'PDF',
  'รูปภาพ',
  'Google Sheets',
  'Google Docs',
  'Google Slides',
  'Google Drive',
  'Canva',
  'เอกสาร',
];

const SCHEDULE_DAYS: ScheduleSlot['day'][] = [
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
];

type SheetEditorState =
  | { sheet: 'Categories'; editingId: string | null }
  | { sheet: 'Menus'; editingId: string | null }
  | { sheet: 'Menu_Content'; editingId: string }
  | { sheet: 'Evidence_Items'; editingId: string | null; menuId: string }
  | { sheet: 'Schedule'; editingId: string | null }
  | { sheet: 'Profile_Workload'; recordType: 'profile' | 'workload'; editingId: string | null };

type PendingDelete =
  | { sheet: 'Categories'; category: KmCategory }
  | { sheet: 'Menus'; topic: KmTopic }
  | { sheet: 'Evidence_Items'; menuId: string; row: EvidenceRow }
  | { sheet: 'Schedule'; slot: ScheduleSlot }
  | { sheet: 'Profile_Workload'; item: WorkloadItem };

export const SixSheetEditorPanel: React.FC<SixSheetEditorPanelProps> = ({
  state,
  activeSheet,
  onChangeSheet,
  onSaveCategories,
  onCreateTopic,
  onUpdateTopic,
  onDeleteTopic,
  onUpdateSchedule,
  onUpdateWorkload,
  onUpdateProfile,
  onNotify,
}) => {
  const relationalTables = useMemo(() => toRelationalDatabaseTables(state), [state]);
  const [editor, setEditor] = useState<SheetEditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  // Categories fields
  const [catId, setCatId] = useState('');
  const [catTitle, setCatTitle] = useState('');
  const [catIndicators, setCatIndicators] = useState('ตัวชี้วัด');
  const [catSortOrder, setCatSortOrder] = useState(1);

  // Menus fields
  const [menuId, setMenuId] = useState('');
  const [menuCategoryId, setMenuCategoryId] = useState(state.categories[0]?.id ?? '');
  const [menuTitle, setMenuTitle] = useState('');
  const [menuIndicatorCode, setMenuIndicatorCode] = useState('ตัวชี้วัดที่ 1');
  const [menuAcademicYear, setMenuAcademicYear] = useState('2568');
  const [menuFiscalYear, setMenuFiscalYear] = useState('2569');
  const [menuStatus, setMenuStatus] = useState<EvidenceStatus>('กำลังดำเนินการ');

  // Menu_Content fields
  const [contentDesc, setContentDesc] = useState('');
  const [contentObjectives, setContentObjectives] = useState('');
  const [contentOutcomes, setContentOutcomes] = useState('');
  const [contentReflection, setContentReflection] = useState('');
  const [contentImprovement, setContentImprovement] = useState('');
  const [contentNextSteps, setContentNextSteps] = useState('');
  const [contentDriveUrl, setContentDriveUrl] = useState('');
  const [contentSheetsUrl, setContentSheetsUrl] = useState('');
  const [contentDocsUrl, setContentDocsUrl] = useState('');
  const [contentSlidesUrl, setContentSlidesUrl] = useState('');
  const [contentCanvaUrl, setContentCanvaUrl] = useState('');

  // Evidence_Items fields
  const [evMenuId, setEvMenuId] = useState(state.topics[0]?.id ?? '');
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<EvidenceRow['fileType']>('PDF');
  const [evDate, setEvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [evLinkUrl, setEvLinkUrl] = useState('');
  const [evStatus, setEvStatus] = useState<EvidenceStatus>('ครบถ้วน');
  const [evNote, setEvNote] = useState('');

  // Schedule fields
  const [schDay, setSchDay] = useState<ScheduleSlot['day']>('จันทร์');
  const [schPeriod, setSchPeriod] = useState(1);
  const [schTimeRange, setSchTimeRange] = useState('08:30-09:20');
  const [schCode, setSchCode] = useState('');
  const [schName, setSchName] = useState('');
  const [schClassroom, setSchClassroom] = useState('');
  const [schRoom, setSchRoom] = useState('');
  const [schIsActivity, setSchIsActivity] = useState(false);

  // Profile / Workload fields
  const [pwProfileKey, setPwProfileKey] = useState('');
  const [pwProfileValue, setPwProfileValue] = useState('');
  const [pwCategory, setPwCategory] = useState('งานสอนตามตาราง');
  const [pwTitle, setPwTitle] = useState('');
  const [pwHours, setPwHours] = useState(1);
  const [pwDetail, setPwDetail] = useState('');

  const openAddForSheet = (sheet: RelationalSheetName) => {
    if (sheet === 'Categories') {
      setCatId('');
      setCatTitle('');
      setCatIndicators('ตัวชี้วัด');
      setCatSortOrder(state.categories.length + 1);
      setEditor({ sheet: 'Categories', editingId: null });
    } else if (sheet === 'Menus') {
      setMenuId('');
      setMenuCategoryId(state.categories[0]?.id ?? 'domain1');
      setMenuTitle('');
      setMenuIndicatorCode('ตัวชี้วัดที่ 1');
      setMenuAcademicYear('2568');
      setMenuFiscalYear('2569');
      setMenuStatus('กำลังดำเนินการ');
      setEditor({ sheet: 'Menus', editingId: null });
    } else if (sheet === 'Menu_Content') {
      const firstTopic = state.topics[0];
      if (!firstTopic) {
        onNotify('กรุณาเพิ่มเมนูในชีต Menus ก่อนแก้ไขเนื้อหา', true);
        return;
      }
      openEditRow('Menu_Content', 0);
    } else if (sheet === 'Evidence_Items') {
      setEvMenuId(state.topics[0]?.id ?? '');
      setEvTitle('');
      setEvType('PDF');
      setEvDate(new Date().toISOString().slice(0, 10));
      setEvLinkUrl('');
      setEvStatus('ครบถ้วน');
      setEvNote('');
      setEditor({ sheet: 'Evidence_Items', editingId: null, menuId: state.topics[0]?.id ?? '' });
    } else if (sheet === 'Schedule') {
      setSchDay('จันทร์');
      setSchPeriod(1);
      setSchTimeRange('08:30-09:20');
      setSchCode('');
      setSchName('');
      setSchClassroom('');
      setSchRoom('');
      setSchIsActivity(false);
      setEditor({ sheet: 'Schedule', editingId: null });
    } else if (sheet === 'Profile_Workload') {
      setPwCategory('งานสอนตามตาราง');
      setPwTitle('');
      setPwHours(2);
      setPwDetail('');
      setEditor({ sheet: 'Profile_Workload', recordType: 'workload', editingId: null });
    }
  };

  const openEditRow = (sheet: RelationalSheetName, rowIndex: number) => {
    const row = relationalTables[sheet][rowIndex + 1];
    if (!row) return;

    if (sheet === 'Categories') {
      const found = state.categories.find((c) => c.id === row[0]);
      if (!found) return;
      setCatId(found.id);
      setCatTitle(found.title);
      setCatIndicators(found.indicatorsLabel);
      setCatSortOrder(found.sortOrder);
      setEditor({ sheet: 'Categories', editingId: found.id });
    } else if (sheet === 'Menus') {
      const found = state.topics.find((t) => t.id === row[0]);
      if (!found) return;
      setMenuId(found.id);
      setMenuCategoryId(found.domainId);
      setMenuTitle(found.menuTitle);
      setMenuIndicatorCode(found.indicatorCode);
      setMenuAcademicYear(found.academicYear);
      setMenuFiscalYear(found.fiscalYear);
      setMenuStatus(found.status);
      setEditor({ sheet: 'Menus', editingId: found.id });
    } else if (sheet === 'Menu_Content') {
      const found = state.topics.find((t) => t.id === row[0]);
      if (!found) return;
      setContentDesc(found.description);
      setContentObjectives(found.objectives.join('\n'));
      setContentOutcomes(found.studentOutcomes);
      setContentReflection(found.reflection);
      setContentImprovement(found.improvementNotes ?? '');
      setContentNextSteps(found.nextSteps);
      setContentDriveUrl(found.workspaceLinks.driveFolderUrl);
      setContentSheetsUrl(found.workspaceLinks.sheetsUrl);
      setContentDocsUrl(found.workspaceLinks.docsUrl);
      setContentSlidesUrl(found.workspaceLinks.slidesUrl);
      setContentCanvaUrl(found.workspaceLinks.canvaUrl ?? '');
      setEditor({ sheet: 'Menu_Content', editingId: found.id });
    } else if (sheet === 'Evidence_Items') {
      const targetEvId = row[0];
      const ownerMenuId = row[1];
      const ownerTopic = state.topics.find((t) => t.id === ownerMenuId);
      const foundEv = ownerTopic?.evidenceRows.find((ev) => ev.id === targetEvId);
      if (!ownerTopic || !foundEv) return;
      setEvMenuId(ownerTopic.id);
      setEvTitle(foundEv.title);
      setEvType(foundEv.fileType);
      setEvDate(foundEv.recordedDate);
      setEvLinkUrl(foundEv.linkUrl);
      setEvStatus(foundEv.status);
      setEvNote(foundEv.note);
      setEditor({
        sheet: 'Evidence_Items',
        editingId: foundEv.id,
        menuId: ownerTopic.id,
      });
    } else if (sheet === 'Schedule') {
      const foundSlot = state.schedule.find((s) => s.id === row[0]);
      if (!foundSlot) return;
      setSchDay(foundSlot.day);
      setSchPeriod(foundSlot.period);
      setSchTimeRange(foundSlot.timeRange);
      setSchCode(foundSlot.subjectCode);
      setSchName(foundSlot.subjectName);
      setSchClassroom(foundSlot.classroom);
      setSchRoom(foundSlot.room);
      setSchIsActivity(Boolean(foundSlot.isActivity));
      setEditor({ sheet: 'Schedule', editingId: foundSlot.id });
    } else if (sheet === 'Profile_Workload') {
      const recordType = row[0];
      const recordId = row[1];
      if (recordType === 'profile') {
        setPwProfileKey(row[2]);
        setPwProfileValue(row[3]);
        setEditor({ sheet: 'Profile_Workload', recordType: 'profile', editingId: recordId });
      } else {
        const foundW = state.workload.find((w) => w.id === recordId);
        if (!foundW) return;
        setPwCategory(foundW.category);
        setPwTitle(foundW.taskTitle);
        setPwHours(foundW.hoursPerWeek);
        setPwDetail(foundW.detail);
        setEditor({ sheet: 'Profile_Workload', recordType: 'workload', editingId: foundW.id });
      }
    }
  };

  const requestDeleteRow = (sheet: RelationalSheetName, rowIndex: number) => {
    const row = relationalTables[sheet][rowIndex + 1];
    if (!row) return;

    if (sheet === 'Categories') {
      if (state.categories.length <= 1) {
        onNotify('ต้องมีหมวดหมู่อย่างน้อย 1 หมวดหมู่ในระบบ', true);
        return;
      }
      const cat = state.categories.find((c) => c.id === row[0]);
      if (cat) setPendingDelete({ sheet: 'Categories', category: cat });
    } else if (sheet === 'Menus') {
      if (state.topics.length <= 1) {
        onNotify('ต้องมีเมนูอย่างน้อย 1 เมนูในระบบ', true);
        return;
      }
      const topic = state.topics.find((t) => t.id === row[0]);
      if (topic) setPendingDelete({ sheet: 'Menus', topic });
    } else if (sheet === 'Menu_Content') {
      onNotify('แถวใน Menu_Content ผูกกับ Menus 1:1 หากต้องการลบให้ลบเมนูในชีต Menus', true);
    } else if (sheet === 'Evidence_Items') {
      const topic = state.topics.find((t) => t.id === row[1]);
      const ev = topic?.evidenceRows.find((r) => r.id === row[0]);
      if (topic && ev) {
        setPendingDelete({ sheet: 'Evidence_Items', menuId: topic.id, row: ev });
      }
    } else if (sheet === 'Schedule') {
      const slot = state.schedule.find((s) => s.id === row[0]);
      if (slot) setPendingDelete({ sheet: 'Schedule', slot });
    } else if (sheet === 'Profile_Workload') {
      if (row[0] === 'profile') {
        onNotify('ข้อมูลโปรไฟล์หลักไม่สามารถลบได้ สามารถกดแก้ไขค่าได้โดยตรง', true);
        return;
      }
      const item = state.workload.find((w) => w.id === row[1]);
      if (item) setPendingDelete({ sheet: 'Profile_Workload', item });
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const today = new Date().toISOString().slice(0, 10);

    if (pendingDelete.sheet === 'Categories') {
      const remaining = state.categories.filter((c) => c.id !== pendingDelete.category.id);
      const fallback = remaining[0];
      const reassigned = state.topics.map((t) =>
        t.domainId === pendingDelete.category.id
          ? {
              ...t,
              domainId: fallback.id,
              domainTitle: fallback.title,
              indicatorCountLabel: fallback.indicatorsLabel,
              updatedAt: today,
            }
          : t
      );
      onSaveCategories(remaining, reassigned);
      onNotify(`ลบหมวดหมู่ "${pendingDelete.category.title}" จากชีต Categories แล้ว`);
    } else if (pendingDelete.sheet === 'Menus') {
      onDeleteTopic(pendingDelete.topic.id);
      onNotify(`ลบเมนู "${pendingDelete.topic.menuTitle}" จากชีต Menus แล้ว`);
    } else if (pendingDelete.sheet === 'Evidence_Items') {
      const owner = state.topics.find((t) => t.id === pendingDelete.menuId);
      if (owner) {
        onUpdateTopic({
          ...owner,
          evidenceRows: owner.evidenceRows.filter((r) => r.id !== pendingDelete.row.id),
          updatedAt: today,
        });
        onNotify(`ลบหลักฐาน "${pendingDelete.row.title}" จากชีต Evidence_Items แล้ว`);
      }
    } else if (pendingDelete.sheet === 'Schedule') {
      onUpdateSchedule(state.schedule.filter((s) => s.id !== pendingDelete.slot.id));
      onNotify(`ลบคาบสอน "${pendingDelete.slot.subjectName}" จากชีต Schedule แล้ว`);
    } else if (pendingDelete.sheet === 'Profile_Workload') {
      onUpdateWorkload(state.workload.filter((w) => w.id !== pendingDelete.item.id));
      onNotify(`ลบภาระงาน "${pendingDelete.item.taskTitle}" จากชีต Profile_Workload แล้ว`);
    }

    setPendingDelete(null);
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const today = new Date().toISOString().slice(0, 10);

    if (editor.sheet === 'Categories') {
      const trimmedTitle = catTitle.trim();
      if (!trimmedTitle) {
        onNotify('กรุณาระบุชื่อหมวดหมู่', true);
        return;
      }
      const otherIds = state.categories
        .filter((c) => c.id !== editor.editingId)
        .map((c) => c.id);
      const finalId =
        catId.trim() || generateCategoryIdFromTitle(trimmedTitle, otherIds);
      if (otherIds.includes(finalId)) {
        onNotify(`รหัสหมวดหมู่ "${finalId}" ถูกใช้งานแล้ว`, true);
        return;
      }

      if (editor.editingId) {
        const updatedCats = state.categories
          .map((c) =>
            c.id === editor.editingId
              ? {
                  ...c,
                  id: finalId,
                  title: trimmedTitle,
                  indicatorsLabel: catIndicators.trim() || 'ตัวชี้วัด',
                  sortOrder: Number(catSortOrder) || c.sortOrder,
                }
              : c
          )
          .sort((a, b) => a.sortOrder - b.sortOrder);
        const reassigned = state.topics.map((t) =>
          t.domainId === editor.editingId
            ? {
                ...t,
                domainId: finalId,
                domainTitle: trimmedTitle,
                indicatorCountLabel: catIndicators.trim() || 'ตัวชี้วัด',
                updatedAt: today,
              }
            : t
        );
        onSaveCategories(updatedCats, reassigned);
        onNotify(`แก้ไขหมวดหมู่ "${trimmedTitle}" ในชีต Categories แล้ว`);
      } else {
        const nextCat: KmCategory = {
          id: finalId,
          title: trimmedTitle,
          indicatorsLabel: catIndicators.trim() || 'ตัวชี้วัด',
          sortOrder: Number(catSortOrder) || state.categories.length + 1,
        };
        onSaveCategories([...state.categories, nextCat]);
        onNotify(`เพิ่มหมวดหมู่ "${trimmedTitle}" ลงในชีต Categories แล้ว`);
      }
    } else if (editor.sheet === 'Menus') {
      const trimmedTitle = menuTitle.trim();
      if (!trimmedTitle) {
        onNotify('กรุณาระบุชื่อเมนู', true);
        return;
      }
      const otherIds = state.topics
        .filter((t) => t.id !== editor.editingId)
        .map((t) => t.id);
      const finalId =
        menuId.trim() || generateMenuIdFromTitle(trimmedTitle, otherIds);
      if (otherIds.includes(finalId)) {
        onNotify(`รหัส menu_id "${finalId}" ซ้ำกับเมนูอื่นในระบบ`, true);
        return;
      }
      const cat =
        state.categories.find((c) => c.id === menuCategoryId) ?? state.categories[0];

      if (editor.editingId) {
        const existing = state.topics.find((t) => t.id === editor.editingId);
        if (!existing) return;
        onUpdateTopic(
          {
            ...existing,
            id: finalId,
            domainId: cat?.id ?? existing.domainId,
            domainTitle: cat?.title ?? existing.domainTitle,
            indicatorCountLabel: cat?.indicatorsLabel ?? existing.indicatorCountLabel,
            indicatorCode: menuIndicatorCode.trim() || existing.indicatorCode,
            menuTitle: trimmedTitle,
            academicYear: menuAcademicYear.trim() || existing.academicYear,
            fiscalYear: menuFiscalYear.trim() || existing.fiscalYear,
            status: menuStatus,
            updatedAt: today,
          },
          editor.editingId
        );
        onNotify(`แก้ไขเมนู "${trimmedTitle}" ในชีต Menus แล้ว`);
      } else {
        const created: KmTopic = {
          id: finalId,
          domainId: cat?.id ?? 'domain1',
          domainTitle: cat?.title ?? 'หมวดหมู่',
          indicatorCountLabel: cat?.indicatorsLabel ?? 'ตัวชี้วัด',
          indicatorCode: menuIndicatorCode.trim() || 'ตัวชี้วัดที่ 1',
          menuTitle: trimmedTitle,
          academicYear: menuAcademicYear.trim() || '2568',
          fiscalYear: menuFiscalYear.trim() || '2569',
          description: `เอกสาร KM และหลักฐานการปฏิบัติงานหัวข้อ ${trimmedTitle}`,
          objectives: [`เพื่อรวบรวมองค์ความรู้และหลักฐานในหัวข้อ ${trimmedTitle}`],
          evidenceRows: [],
          attachments: [],
          workspaceLinks: {
            driveFolderUrl: 'https://drive.google.com',
            sheetsUrl: 'https://sheets.google.com',
            docsUrl: 'https://docs.google.com',
            slidesUrl: 'https://slides.google.com',
          },
          studentOutcomes: 'ผู้เรียนได้รับการพัฒนาตามเป้าหมายของตัวชี้วัด',
          studentMetrics: [],
          reflection: 'การดำเนินงานบรรลุตามแผนที่กำหนด',
          improvementNotes: '',
          nextSteps: 'ต่อยอดและขยายผลในภาคเรียนถัดไป',
          status: menuStatus,
          updatedAt: today,
        };
        onCreateTopic(created);
        onNotify(`เพิ่มเมนู "${trimmedTitle}" (${finalId}) ลงในชีต Menus แล้ว`);
      }
    } else if (editor.sheet === 'Menu_Content') {
      const target = state.topics.find((t) => t.id === editor.editingId);
      if (!target) return;
      onUpdateTopic({
        ...target,
        description: contentDesc.trim(),
        objectives: contentObjectives
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        studentOutcomes: contentOutcomes.trim(),
        reflection: contentReflection.trim(),
        improvementNotes: contentImprovement.trim(),
        nextSteps: contentNextSteps.trim(),
        workspaceLinks: {
          driveFolderUrl: contentDriveUrl.trim(),
          sheetsUrl: contentSheetsUrl.trim(),
          docsUrl: contentDocsUrl.trim(),
          slidesUrl: contentSlidesUrl.trim(),
          canvaUrl: contentCanvaUrl.trim(),
        },
        updatedAt: today,
      });
      onNotify(`บันทึกเนื้อหาของเมนู "${target.menuTitle}" ในชีต Menu_Content แล้ว`);
    } else if (editor.sheet === 'Evidence_Items') {
      const targetMenu = state.topics.find((t) => t.id === evMenuId);
      if (!targetMenu || !evTitle.trim()) {
        onNotify('กรุณาเลือกเมนูและระบุชื่อรายการหลักฐาน', true);
        return;
      }

      if (editor.editingId) {
        const ownerTopic = state.topics.find((t) =>
          t.evidenceRows.some((r) => r.id === editor.editingId)
        );
        const updatedRow: EvidenceRow = {
          id: editor.editingId,
          title: evTitle.trim(),
          fileType: evType,
          recordedDate: evDate || today,
          linkUrl: evLinkUrl.trim(),
          status: evStatus,
          note: evNote.trim(),
        };
        if (ownerTopic && ownerTopic.id !== targetMenu.id) {
          onUpdateTopic({
            ...ownerTopic,
            evidenceRows: ownerTopic.evidenceRows.filter((r) => r.id !== editor.editingId),
            updatedAt: today,
          });
          onUpdateTopic({
            ...targetMenu,
            evidenceRows: [...targetMenu.evidenceRows, updatedRow],
            updatedAt: today,
          });
        } else {
          onUpdateTopic({
            ...targetMenu,
            evidenceRows: targetMenu.evidenceRows.map((r) =>
              r.id === editor.editingId ? updatedRow : r
            ),
            updatedAt: today,
          });
        }
        onNotify(`แก้ไขหลักฐาน "${updatedRow.title}" ในชีต Evidence_Items แล้ว`);
      } else {
        const newRow: EvidenceRow = {
          id: `ev-${Date.now()}`,
          title: evTitle.trim(),
          fileType: evType,
          recordedDate: evDate || today,
          linkUrl: evLinkUrl.trim(),
          status: evStatus,
          note: evNote.trim(),
        };
        onUpdateTopic({
          ...targetMenu,
          evidenceRows: [...targetMenu.evidenceRows, newRow],
          updatedAt: today,
        });
        onNotify(`เพิ่มหลักฐาน "${newRow.title}" ลงในชีต Evidence_Items แล้ว`);
      }
    } else if (editor.sheet === 'Schedule') {
      if (!schName.trim()) {
        onNotify('กรุณาระบุชื่อวิชาหรือกิจกรรม', true);
        return;
      }
      const nextSlot: ScheduleSlot = {
        id: editor.editingId ?? `sch-${Date.now()}`,
        day: schDay,
        period: Math.min(8, Math.max(1, Number(schPeriod) || 1)),
        timeRange: schTimeRange.trim() || '08:30-09:20',
        subjectCode: schCode.trim() || '-',
        subjectName: schName.trim(),
        classroom: schClassroom.trim() || '-',
        room: schRoom.trim() || '-',
        isActivity: schIsActivity,
      };
      const nextList = editor.editingId
        ? state.schedule.map((s) => (s.id === editor.editingId ? nextSlot : s))
        : [...state.schedule, nextSlot];
      onUpdateSchedule(nextList);
      onNotify(
        editor.editingId
          ? `แก้ไขตารางสอน "${nextSlot.subjectName}" ในชีต Schedule แล้ว`
          : `เพิ่มตารางสอน "${nextSlot.subjectName}" ลงในชีต Schedule แล้ว`
      );
    } else if (editor.sheet === 'Profile_Workload') {
      if (editor.recordType === 'profile') {
        const nextVal = pwProfileValue.trim();
        if (!nextVal) {
          onNotify('กรุณาระบุข้อมูลโปรไฟล์', true);
          return;
        }
        const nextProfile = { ...state.profile };
        if (editor.editingId === 'name') nextProfile.fullName = nextVal;
        else if (editor.editingId === 'position') nextProfile.position = nextVal;
        else if (editor.editingId === 'school') nextProfile.schoolName = nextVal;
        else if (editor.editingId === 'email') nextProfile.email = nextVal;
        onUpdateProfile(nextProfile);
        onNotify(`อัปเดตข้อมูล "${pwProfileKey}" ในชีต Profile_Workload แล้ว`);
      } else {
        if (!pwTitle.trim()) {
          onNotify('กรุณาระบุชื่องาน/หน้าที่', true);
          return;
        }
        const nextItem: WorkloadItem = {
          id: editor.editingId ?? `wl-${Date.now()}`,
          category: pwCategory.trim() || 'งานพิเศษ',
          taskTitle: pwTitle.trim(),
          hoursPerWeek: Number(pwHours) || 0,
          detail: pwDetail.trim(),
        };
        const nextList = editor.editingId
          ? state.workload.map((w) => (w.id === editor.editingId ? nextItem : w))
          : [...state.workload, nextItem];
        onUpdateWorkload(nextList);
        onNotify(
          editor.editingId
            ? `แก้ไขภาระงาน "${nextItem.taskTitle}" ในชีต Profile_Workload แล้ว`
            : `เพิ่มภาระงาน "${nextItem.taskTitle}" ลงในชีต Profile_Workload แล้ว`
        );
      }
    }

    setEditor(null);
  };

  const selectedEvMenuTitle =
    state.topics.find((t) => t.id === evMenuId)?.menuTitle ?? '—';

  return (
    <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
      {/* 6-Sheet Selector & Add Row Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {RELATIONAL_SHEET_NAMES.map((sheetName) => (
            <button
              key={sheetName}
              type="button"
              onClick={() => {
                onChangeSheet(sheetName);
                setEditor(null);
              }}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                activeSheet === sheetName
                  ? 'bg-[#742B90] text-white'
                  : 'bg-white text-black border border-zinc-200 hover:border-[#742B90]'
              }`}
            >
              {sheetName} ({Math.max(0, relationalTables[sheetName].length - 1)})
            </button>
          ))}
        </div>

        {activeSheet !== 'Menu_Content' ? (
          <button
            type="button"
            onClick={() => openAddForSheet(activeSheet)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#581E6E] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>เพิ่มข้อมูลในชีต {activeSheet}</span>
          </button>
        ) : (
          <span className="text-xs text-zinc-600">
            กด “แก้ไข” ในแถวที่ต้องการ เพื่อปรับปรุงเนื้อหาของเมนูนั้น
          </span>
        )}
      </div>

      {/* Inline Row Add / Edit Form */}
      {editor && editor.sheet === activeSheet && (
        <form
          onSubmit={handleSaveEditor}
          className="border-b border-[#742B90]/25 bg-[#F7F1FA]/60 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-[#742B90]">
              {editor.sheet === 'Profile_Workload' && editor.recordType === 'profile'
                ? `แก้ไขข้อมูลโปรไฟล์ในชีต Profile_Workload (${pwProfileKey})`
                : 'editingId' in editor && editor.editingId
                  ? `แก้ไขแถวข้อมูลในชีต ${editor.sheet}`
                  : `เพิ่มแถวใหม่ลงในชีต ${editor.sheet}`}
            </div>
            <button
              type="button"
              onClick={() => setEditor(null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-black"
            >
              <X className="h-3.5 w-3.5" />
              <span>ยกเลิก</span>
            </button>
          </div>

          {editor.sheet === 'Categories' && (
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-black">ชื่อหมวดหมู่ *</label>
                <input
                  type="text"
                  value={catTitle}
                  onChange={(e) => {
                    setCatTitle(e.target.value);
                    if (!editor.editingId) {
                      setCatId(
                        generateCategoryIdFromTitle(
                          e.target.value,
                          state.categories.map((c) => c.id)
                        )
                      );
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">category_id</label>
                <input
                  type="text"
                  value={catId}
                  onChange={(e) => setCatId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ป้ายตัวชี้วัด</label>
                <input
                  type="text"
                  value={catIndicators}
                  onChange={(e) => setCatIndicators(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ลำดับ (sort_order)</label>
                <input
                  type="number"
                  min={1}
                  value={catSortOrder}
                  onChange={(e) => setCatSortOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
            </div>
          )}

          {editor.sheet === 'Menus' && (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-black">ชื่อเมนู *</label>
                <input
                  type="text"
                  value={menuTitle}
                  onChange={(e) => {
                    setMenuTitle(e.target.value);
                    if (!editor.editingId) {
                      setMenuId(
                        generateMenuIdFromTitle(
                          e.target.value,
                          state.topics.map((t) => t.id)
                        )
                      );
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">menu_id</label>
                <input
                  type="text"
                  value={menuId}
                  onChange={(e) => setMenuId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">หมวดหมู่</label>
                <select
                  value={menuCategoryId}
                  onChange={(e) => setMenuCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-black"
                >
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">รหัสตัวชี้วัด</label>
                <input
                  type="text"
                  value={menuIndicatorCode}
                  onChange={(e) => setMenuIndicatorCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">สถานะ</label>
                <select
                  value={menuStatus}
                  onChange={(e) => setMenuStatus(e.target.value as EvidenceStatus)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-black"
                >
                  <option value="ครบถ้วน">ครบถ้วน</option>
                  <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                  <option value="รอตรวจสอบ">รอตรวจสอบ</option>
                </select>
              </div>
            </div>
          )}

          {editor.sheet === 'Menu_Content' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-black">คำอธิบาย</label>
                <textarea
                  rows={2}
                  value={contentDesc}
                  onChange={(e) => setContentDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">วัตถุประสงค์ (1 บรรทัดต่อ 1 ข้อ)</label>
                <textarea
                  rows={2}
                  value={contentObjectives}
                  onChange={(e) => setContentObjectives(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ผลลัพธ์ผู้เรียน</label>
                <textarea
                  rows={2}
                  value={contentOutcomes}
                  onChange={(e) => setContentOutcomes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">จุดเด่นและความสำเร็จ</label>
                <textarea
                  rows={2}
                  value={contentReflection}
                  onChange={(e) => setContentReflection(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">สิ่งที่ควรปรับปรุงพัฒนา</label>
                <input
                  type="text"
                  value={contentImprovement}
                  onChange={(e) => setContentImprovement(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">แนวทางพัฒนาต่อยอด</label>
                <input
                  type="text"
                  value={contentNextSteps}
                  onChange={(e) => setContentNextSteps(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
            </div>
          )}

          {editor.sheet === 'Evidence_Items' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-black">เมนูที่ผูกหลักฐาน (menu_id)</label>
                <select
                  value={evMenuId}
                  onChange={(e) => setEvMenuId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-black"
                >
                  {state.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.id}] {t.menuTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-xs font-semibold text-black">ชื่อเมนู (menu_title)</span>
                <div className="mt-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#742B90]">
                  {selectedEvMenuTitle}
                </div>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-black">ชื่อรายการหลักฐาน *</label>
                <input
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ประเภทไฟล์</label>
                <select
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as EvidenceRow['fileType'])}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-black"
                >
                  {EVIDENCE_FILE_TYPES.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">วันที่บันทึก</label>
                <input
                  type="date"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">สถานะ</label>
                <select
                  value={evStatus}
                  onChange={(e) => setEvStatus(e.target.value as EvidenceStatus)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-black"
                >
                  <option value="ครบถ้วน">ครบถ้วน</option>
                  <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                  <option value="รอตรวจสอบ">รอตรวจสอบ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ลิงก์ (URL)</label>
                <input
                  type="url"
                  value={evLinkUrl}
                  onChange={(e) => setEvLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-black"
                />
              </div>
            </div>
          )}

          {editor.sheet === 'Schedule' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-black">วัน</label>
                <select
                  value={schDay}
                  onChange={(e) => setSchDay(e.target.value as ScheduleSlot['day'])}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-black"
                >
                  {SCHEDULE_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">คาบที่ (1-8)</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={schPeriod}
                  onChange={(e) => setSchPeriod(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">เวลา</label>
                <input
                  type="text"
                  value={schTimeRange}
                  onChange={(e) => setSchTimeRange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">รหัสวิชา</label>
                <input
                  type="text"
                  value={schCode}
                  onChange={(e) => setSchCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-black">ชื่อรายวิชา / กิจกรรม *</label>
                <input
                  type="text"
                  value={schName}
                  onChange={(e) => setSchName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ชั้นเรียน</label>
                <input
                  type="text"
                  value={schClassroom}
                  onChange={(e) => setSchClassroom(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ห้องเรียน</label>
                <input
                  type="text"
                  value={schRoom}
                  onChange={(e) => setSchRoom(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
            </div>
          )}

          {editor.sheet === 'Profile_Workload' && editor.recordType === 'profile' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-semibold text-black">หัวข้อข้อมูล</span>
                <div className="mt-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#742B90]">
                  {pwProfileKey}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ค่าข้อมูล *</label>
                <input
                  type="text"
                  value={pwProfileValue}
                  onChange={(e) => setPwProfileValue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
            </div>
          )}

          {editor.sheet === 'Profile_Workload' && editor.recordType === 'workload' && (
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-black">หมวดภาระงาน</label>
                <input
                  type="text"
                  value={pwCategory}
                  onChange={(e) => setPwCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ชื่องาน / หน้าที่ *</label>
                <input
                  type="text"
                  value={pwTitle}
                  onChange={(e) => setPwTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">ชั่วโมง/สัปดาห์</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={pwHours}
                  onChange={(e) => setPwHours(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">รายละเอียด</label>
                <input
                  type="text"
                  value={pwDetail}
                  onChange={(e) => setPwDetail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#581E6E]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>บันทึกข้อมูลลงชีต {editor.sheet}</span>
            </button>
          </div>
        </form>
      )}

      {/* 6-Sheet Editable Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 bg-[#F7F1FA] font-mono text-[#742B90]">
              {(relationalTables[activeSheet][0] ?? []).map((col, idx) => (
                <th key={idx} className="px-3 py-2.5 font-bold whitespace-nowrap">
                  {col}
                </th>
              ))}
              <th className="sticky right-0 border-l border-zinc-200 bg-[#F7F1FA] px-3 py-2.5 text-right font-sans font-bold whitespace-nowrap">
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {relationalTables[activeSheet].slice(1).map((row, rIdx) => {
              const isProfileRow =
                activeSheet === 'Profile_Workload' && row[0] === 'profile';
              const canDelete = activeSheet !== 'Menu_Content' && !isProfileRow;
              return (
                <tr key={rIdx} className="group hover:bg-zinc-50">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="max-w-[220px] truncate px-3 py-2 text-zinc-800"
                      title={cell}
                    >
                      {cell || '—'}
                    </td>
                  ))}
                  <td className="sticky right-0 border-l border-zinc-100 bg-white group-hover:bg-zinc-50 px-3 py-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditRow(activeSheet, rIdx)}
                      className="mr-2.5 inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>แก้ไข</span>
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => requestDeleteRow(activeSheet, rIdx)}
                        className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>ลบ</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`ยืนยันการลบข้อมูลจากชีต ${pendingDelete?.sheet ?? ''}`}
        description="รายการที่เลือกจะถูกลบออกจากฐานข้อมูล 6 ชีต (และอัปเดตเมื่อกดส่งขึ้น Google Sheets) ต้องการดำเนินการต่อหรือไม่?"
        confirmLabel="ยืนยันลบข้อมูล"
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
};
