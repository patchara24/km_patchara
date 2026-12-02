import React, { useMemo, useState } from 'react';
import {
  Check,
  CloudUpload,
  Code,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  FolderPlus,
  Layers,
  Link2,
  LogOut,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DomainId,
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
  filterTopics,
  generateAppsScriptCode,
  generateCategoryIdFromTitle,
  generateMenuIdFromTitle,
  RELATIONAL_SHEET_NAMES,
  RelationalSheetName,
  validateAppsScriptUrl,
} from '../utils/kmLogic';
import {
  downloadKmWorkbookXlsx,
  parseKmWorkbookBuffer,
  ParsedWorkbookImport,
  parseKmWorkbookFile,
} from '../utils/xlsxExport';
import {
  deleteDriveFile,
  DriveFileSummary,
  listDriveKmFiles,
  pullFromGoogleSheets,
  pushToGoogleSheets,
  testAppsScriptConnection,
  uploadFileToDrive,
} from '../utils/googleWorkspace';
import { ConfirmDialog } from './ConfirmDialog';
import { SixSheetEditorPanel } from './SixSheetEditorPanel';

interface DatabaseXlsxViewProps {
  state: KmDatabaseState;
  onSelectTopic: (topicId: string) => void;
  onEditTopic: (topicId: string) => void;
  onSaveCategories: (categories: KmCategory[], reassignedTopics?: KmTopic[]) => void;
  onCreateTopic: (topic: KmTopic) => void;
  onUpdateTopic: (topic: KmTopic, previousId?: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onUpdateSchedule: (schedule: ScheduleSlot[]) => void;
  onUpdateWorkload: (workload: WorkloadItem[]) => void;
  onUpdateProfile: (profile: TeacherProfile) => void;
  onImportDatabase: (imported: ParsedWorkbookImport) => void;
  onNavigateWorkspaceSync: () => void;
  onUpdateSyncMeta: (
    spreadsheetId: string,
    driveFolderId: string,
    appsScriptUrl: string,
    lastSyncedAt?: string
  ) => void;
  onPullDatabase: (
    pulled: {
      categories: KmCategory[];
      topics: KmTopic[];
      schedule: ScheduleSlot[];
      workload: WorkloadItem[];
      profile: TeacherProfile;
    },
    lastSyncedAt: string
  ) => void;
}

type DatabaseSubTab = 'menus' | 'content' | 'evidence' | 'tables';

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

export const DatabaseXlsxView: React.FC<DatabaseXlsxViewProps> = ({
  state,
  onSelectTopic,
  onEditTopic,
  onSaveCategories,
  onCreateTopic,
  onUpdateTopic,
  onDeleteTopic,
  onUpdateSchedule,
  onUpdateWorkload,
  onUpdateProfile,
  onImportDatabase,
  onNavigateWorkspaceSync,
  onUpdateSyncMeta,
  onPullDatabase,
}) => {
  const [subTab, setSubTab] = useState<DatabaseSubTab>('tables');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [confirmPushSheetsOpen, setConfirmPushSheetsOpen] = useState(false);
  const [confirmPullSheetsOpen, setConfirmPullSheetsOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    parsed: ParsedWorkbookImport;
    fileName: string;
  } | null>(null);

  // Category CRUD state
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catTitleInput, setCatTitleInput] = useState('');
  const [catIdInput, setCatIdInput] = useState('');
  const [catIdManual, setCatIdManual] = useState(false);
  const [catIndicatorsInput, setCatIndicatorsInput] = useState('ตัวชี้วัด');
  const [deleteCatTarget, setDeleteCatTarget] = useState<KmCategory | null>(null);

  // Menu CRUD state
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [editingMenuOrigId, setEditingMenuOrigId] = useState<string | null>(null);
  const [menuTitleInput, setMenuTitleInput] = useState('');
  const [menuIdInput, setMenuIdInput] = useState('');
  const [menuIdManual, setMenuIdManual] = useState(false);
  const [menuCategoryInput, setMenuCategoryInput] = useState<string>(
    state.categories[0]?.id ?? 'domain1'
  );
  const [menuIndicatorInput, setMenuIndicatorInput] = useState('ตัวชี้วัดที่ 1');
  const [menuYearInput, setMenuYearInput] = useState('2568');
  const [menuFiscalInput, setMenuFiscalInput] = useState('2569');
  const [menuStatusInput, setMenuStatusInput] = useState<EvidenceStatus>('กำลังดำเนินการ');
  const [menuDescInput, setMenuDescInput] = useState('');
  const [deleteMenuTarget, setDeleteMenuTarget] = useState<KmTopic | null>(null);

  // Content CRUD keyed by menu_id
  const [selectedContentMenuId, setSelectedContentMenuId] = useState<string>(
    state.topics[0]?.id ?? ''
  );
  const contentTargetTopic =
    state.topics.find((t) => t.id === selectedContentMenuId) ?? state.topics[0];

  const [contentFormId, setContentFormId] = useState<string>('');
  const [contentDesc, setContentDesc] = useState('');
  const [contentObjectivesText, setContentObjectivesText] = useState('');
  const [contentOutcomes, setContentOutcomes] = useState('');
  const [contentReflection, setContentReflection] = useState('');
  const [contentImprovement, setContentImprovement] = useState('');
  const [contentNextSteps, setContentNextSteps] = useState('');
  const [contentDriveUrl, setContentDriveUrl] = useState('');
  const [contentSheetsUrl, setContentSheetsUrl] = useState('');
  const [contentDocsUrl, setContentDocsUrl] = useState('');
  const [contentSlidesUrl, setContentSlidesUrl] = useState('');
  const [contentCanvaUrl, setContentCanvaUrl] = useState('');

  // Sync content editor fields whenever selected topic changes
  const syncContentFieldsFromTopic = (topic: KmTopic | undefined) => {
    if (!topic) return;
    setContentFormId(topic.id);
    setContentDesc(topic.description);
    setContentObjectivesText(topic.objectives.join('\n'));
    setContentOutcomes(topic.studentOutcomes);
    setContentReflection(topic.reflection);
    setContentImprovement(topic.improvementNotes ?? '');
    setContentNextSteps(topic.nextSteps);
    setContentDriveUrl(topic.workspaceLinks.driveFolderUrl);
    setContentSheetsUrl(topic.workspaceLinks.sheetsUrl);
    setContentDocsUrl(topic.workspaceLinks.docsUrl);
    setContentSlidesUrl(topic.workspaceLinks.slidesUrl);
    setContentCanvaUrl(topic.workspaceLinks.canvaUrl ?? '');
  };

  if (contentTargetTopic && contentFormId !== contentTargetTopic.id) {
    syncContentFieldsFromTopic(contentTargetTopic);
  }

  // Evidence CRUD keyed by menu_id
  const [evMenuFilter, setEvMenuFilter] = useState<string>('all');
  const [evFormMenuId, setEvFormMenuId] = useState<string>(state.topics[0]?.id ?? '');
  const [evEditingId, setEvEditingId] = useState<string | null>(null);
  const [evSavedPresetId, setEvSavedPresetId] = useState('');
  const [evTitleInput, setEvTitleInput] = useState('');
  const [evTypeInput, setEvTypeInput] = useState<EvidenceRow['fileType']>('PDF');
  const [evDateInput, setEvDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [evLinkInput, setEvLinkInput] = useState('');
  const [evStatusInput, setEvStatusInput] = useState<EvidenceStatus>('ครบถ้วน');
  const [evNoteInput, setEvNoteInput] = useState('');
  const [deleteEvTarget, setDeleteEvTarget] = useState<{
    menuId: string;
    row: EvidenceRow;
  } | null>(null);

  // Active Google Sheet tab (6 sheets)
  const [activeSheetPreview, setActiveSheetPreview] = useState<RelationalSheetName>('Categories');

  const isAppsScriptReady = useMemo(
    () => validateAppsScriptUrl(state.sync.appsScriptUrl).valid,
    [state.sync.appsScriptUrl]
  );

  const sortedCategories = useMemo(
    () => [...state.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [state.categories]
  );

  const filteredTopics = filterTopics(state.topics, domainFilter, searchQuery);

  const allEvidenceEntries = useMemo(
    () =>
      state.topics.flatMap((topic) =>
        topic.evidenceRows.map((row) => ({
          menuId: topic.id,
          menuTitle: topic.menuTitle,
          domainTitle: topic.domainTitle,
          row,
        }))
      ),
    [state.topics]
  );

  const filteredEvidence =
    evMenuFilter === 'all'
      ? allEvidenceEntries
      : allEvidenceEntries.filter((e) => e.menuId === evMenuFilter);

  const handleExport = () => {
    const fileName = downloadKmWorkbookXlsx(state);
    setErrorMsg('');
    setStatusMsg(
      `ส่งออกไฟล์ฐานข้อมูล .xlsx (6 ชีต: Categories, Menus, Menu_Content, Evidence_Items, Schedule, Profile_Workload) เรียบร้อยแล้ว: ${fileName}`
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const parsed = await parseKmWorkbookFile(file, state);
      if (parsed.importedCount === 0) {
        setErrorMsg('ไม่พบข้อมูลสำหรับนำเข้าในไฟล์ Excel (.xlsx) ที่เลือก');
        return;
      }
      setPendingImport({
        parsed,
        fileName: file.name,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ Excel (.xlsx) ได้'
      );
    } finally {
      e.target.value = '';
    }
  };

  // Category handlers
  const openNewCategoryForm = () => {
    setEditingCatId(null);
    setCatTitleInput('');
    setCatIdInput('');
    setCatIdManual(false);
    setCatIndicatorsInput('ตัวชี้วัด');
    setShowCatForm(true);
    setErrorMsg('');
  };

  const openEditCategoryForm = (cat: KmCategory) => {
    setEditingCatId(cat.id);
    setCatTitleInput(cat.title);
    setCatIdInput(cat.id);
    setCatIdManual(true);
    setCatIndicatorsInput(cat.indicatorsLabel);
    setShowCatForm(true);
    setErrorMsg('');
  };

  const handleCatTitleChange = (title: string) => {
    setCatTitleInput(title);
    if (!catIdManual) {
      const otherIds = state.categories
        .filter((c) => c.id !== editingCatId)
        .map((c) => c.id);
      setCatIdInput(title.trim() ? generateCategoryIdFromTitle(title, otherIds) : '');
    }
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const title = catTitleInput.trim();
    if (!title) {
      setErrorMsg('กรุณาระบุชื่อหมวดหมู่');
      return;
    }
    const otherIds = state.categories
      .filter((c) => c.id !== editingCatId)
      .map((c) => c.id);
    const nextId =
      catIdInput.trim() || generateCategoryIdFromTitle(title, otherIds);

    if (otherIds.includes(nextId)) {
      setErrorMsg(`รหัสหมวดหมู่ "${nextId}" มีอยู่แล้วในระบบ`);
      return;
    }

    const indicatorsLabel = catIndicatorsInput.trim() || 'ตัวชี้วัด';

    if (editingCatId) {
      const updatedCategories = state.categories.map((c) =>
        c.id === editingCatId
          ? { ...c, id: nextId, title, indicatorsLabel }
          : c
      );
      const updatedTopics = state.topics.map((t) =>
        t.domainId === editingCatId
          ? {
              ...t,
              domainId: nextId,
              domainTitle: title,
              indicatorCountLabel: indicatorsLabel,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : t
      );
      onSaveCategories(updatedCategories, updatedTopics);
      setStatusMsg(`อัปเดตหมวดหมู่ "${title}" (${nextId}) เรียบร้อยแล้ว`);
    } else {
      const nextOrder =
        state.categories.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1;
      const newCategory: KmCategory = {
        id: nextId,
        title,
        indicatorsLabel,
        sortOrder: nextOrder,
      };
      onSaveCategories([...state.categories, newCategory]);
      setStatusMsg(`เพิ่มหมวดหมู่ใหม่ "${title}" (${nextId}) เรียบร้อยแล้ว`);
    }

    setShowCatForm(false);
    setEditingCatId(null);
    setErrorMsg('');
  };

  const handleConfirmDeleteCategory = () => {
    if (!deleteCatTarget) return;
    if (state.categories.length <= 1) {
      setDeleteCatTarget(null);
      setErrorMsg('ต้องมีหมวดหมู่เหลืออยู่อย่างน้อย 1 หมวดหมู่');
      return;
    }
    const remaining = state.categories.filter((c) => c.id !== deleteCatTarget.id);
    const fallbackCat = remaining[0];
    const reassignedTopics = state.topics.map((t) =>
      t.domainId === deleteCatTarget.id
        ? {
            ...t,
            domainId: fallbackCat.id,
            domainTitle: fallbackCat.title,
            indicatorCountLabel: fallbackCat.indicatorsLabel,
          }
        : t
    );
    if (domainFilter === deleteCatTarget.id) {
      setDomainFilter('all');
    }
    onSaveCategories(remaining, reassignedTopics);
    setStatusMsg(
      `ลบหมวดหมู่ "${deleteCatTarget.title}" แล้ว (ย้ายเมนูเดิมไปยัง "${fallbackCat.title}")`
    );
    setDeleteCatTarget(null);
  };

  // Menu CRUD handlers
  const openNewMenuForm = () => {
    setEditingMenuOrigId(null);
    setMenuTitleInput('');
    setMenuIdInput('');
    setMenuIdManual(false);
    setMenuCategoryInput(sortedCategories[0]?.id ?? 'domain1');
    setMenuIndicatorInput('ตัวชี้วัดที่ 1');
    setMenuYearInput('2568');
    setMenuFiscalInput('2569');
    setMenuStatusInput('กำลังดำเนินการ');
    setMenuDescInput('');
    setShowMenuForm(true);
    setErrorMsg('');
  };

  const openEditMenuQuickForm = (topic: KmTopic) => {
    setEditingMenuOrigId(topic.id);
    setMenuTitleInput(topic.menuTitle);
    setMenuIdInput(topic.id);
    setMenuIdManual(true);
    setMenuCategoryInput(topic.domainId);
    setMenuIndicatorInput(topic.indicatorCode);
    setMenuYearInput(topic.academicYear);
    setMenuFiscalInput(topic.fiscalYear);
    setMenuStatusInput(topic.status);
    setMenuDescInput(topic.description);
    setShowMenuForm(true);
    setErrorMsg('');
  };

  const handleMenuTitleChange = (title: string) => {
    setMenuTitleInput(title);
    if (!menuIdManual) {
      const otherIds = state.topics
        .filter((t) => t.id !== editingMenuOrigId)
        .map((t) => t.id);
      setMenuIdInput(title.trim() ? generateMenuIdFromTitle(title, otherIds) : '');
    }
  };

  const handleSaveMenu = (e: React.FormEvent) => {
    e.preventDefault();
    const title = menuTitleInput.trim();
    if (!title) {
      setErrorMsg('กรุณาระบุชื่อเมนู');
      return;
    }
    const otherIds = state.topics
      .filter((t) => t.id !== editingMenuOrigId)
      .map((t) => t.id);
    const derivedId =
      menuIdInput.trim() || generateMenuIdFromTitle(title, otherIds);

    if (otherIds.includes(derivedId)) {
      setErrorMsg(`รหัสเมนู (menu_id) "${derivedId}" ซ้ำกับเมนูอื่นในฐานข้อมูล`);
      return;
    }

    const cat =
      state.categories.find((c) => c.id === menuCategoryInput) ??
      sortedCategories[0];
    const today = new Date().toISOString().slice(0, 10);

    if (editingMenuOrigId) {
      const existing = state.topics.find((t) => t.id === editingMenuOrigId);
      if (!existing) return;
      onUpdateTopic(
        {
          ...existing,
          id: derivedId,
          domainId: cat?.id ?? existing.domainId,
          domainTitle: cat?.title ?? existing.domainTitle,
          indicatorCountLabel: cat?.indicatorsLabel ?? existing.indicatorCountLabel,
          indicatorCode: menuIndicatorInput.trim() || existing.indicatorCode,
          menuTitle: title,
          academicYear: menuYearInput.trim() || '2568',
          fiscalYear: menuFiscalInput.trim() || '2569',
          status: menuStatusInput,
          description: menuDescInput.trim() || existing.description,
          updatedAt: today,
        },
        editingMenuOrigId
      );
      if (selectedContentMenuId === editingMenuOrigId) {
        setSelectedContentMenuId(derivedId);
      }
      setStatusMsg(`บันทึกการแก้ไขเมนู "${title}" (ID: ${derivedId}) เรียบร้อยแล้ว`);
    } else {
      const newTopic: KmTopic = {
        id: derivedId,
        domainId: cat?.id ?? 'domain1',
        domainTitle: cat?.title ?? 'หมวดหมู่ทั่วไป',
        indicatorCountLabel: cat?.indicatorsLabel ?? 'ตัวชี้วัด',
        indicatorCode: menuIndicatorInput.trim() || 'ตัวชี้วัดเพิ่มเติม',
        menuTitle: title,
        academicYear: menuYearInput.trim() || '2568',
        fiscalYear: menuFiscalInput.trim() || '2569',
        description:
          menuDescInput.trim() ||
          `คลังความรู้และหลักฐานผลการดำเนินงานด้าน "${title}" โรงเรียนนครสวรรค์`,
        objectives: [
          `เพื่อรวบรวมองค์ความรู้และหลักฐานผลการปฏิบัติงานในหัวข้อ ${title}`,
        ],
        evidenceRows: [],
        attachments: [],
        workspaceLinks: {
          driveFolderUrl: '',
          sheetsUrl: '',
          docsUrl: '',
          slidesUrl: '',
          canvaUrl: '',
        },
        studentOutcomes: 'ผู้เรียนได้รับการพัฒนาทักษะและคุณลักษณะตามมาตรฐานการเรียนรู้',
        studentMetrics: [],
        reflection: 'ผลการดำเนินงานบรรลุตามเป้าหมายที่กำหนดและมีหลักฐานเชิงประจักษ์',
        improvementNotes: 'ปรับปรุงสื่อและเครื่องมือวัดประเมินผลให้สอดคล้องกับผู้เรียนรายบุคคล',
        nextSteps: 'ต่อยอดเป็นคลังความรู้ดิจิทัลและขยายผลในชุมชนการเรียนรู้ทางวิชาชีพ (PLC)',
        status: menuStatusInput,
        updatedAt: today,
      };
      onCreateTopic(newTopic);
      setSelectedContentMenuId(derivedId);
      setEvFormMenuId(derivedId);
      setStatusMsg(`เพิ่มเมนูใหม่ "${title}" โดยสร้าง ID "${derivedId}" จากชื่อเมนูเรียบร้อยแล้ว`);
    }

    setShowMenuForm(false);
    setEditingMenuOrigId(null);
    setErrorMsg('');
  };

  const handleMoveMenuCategory = (topic: KmTopic, nextCategoryId: string) => {
    const cat = state.categories.find((c) => c.id === nextCategoryId);
    if (!cat) return;
    onUpdateTopic({
      ...topic,
      domainId: cat.id,
      domainTitle: cat.title,
      indicatorCountLabel: cat.indicatorsLabel,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setStatusMsg(`จัดหมวดหมู่เมนู "${topic.menuTitle}" ไปยัง "${cat.title}" แล้ว`);
  };

  // Save Content keyed by menu_id
  const handleSaveMenuContent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentTargetTopic) return;
    const objectives = contentObjectivesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateTopic({
      ...contentTargetTopic,
      description: contentDesc.trim() || contentTargetTopic.description,
      objectives:
        objectives.length > 0 ? objectives : contentTargetTopic.objectives,
      studentOutcomes: contentOutcomes,
      reflection: contentReflection,
      improvementNotes: contentImprovement,
      nextSteps: contentNextSteps,
      workspaceLinks: {
        driveFolderUrl: contentDriveUrl.trim(),
        sheetsUrl: contentSheetsUrl.trim(),
        docsUrl: contentDocsUrl.trim(),
        slidesUrl: contentSlidesUrl.trim(),
        canvaUrl: contentCanvaUrl.trim(),
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setStatusMsg(
      `บันทึกเนื้อหาสำหรับ menu_id "${contentTargetTopic.id}" (${contentTargetTopic.menuTitle}) เรียบร้อยแล้ว`
    );
  };

  const selectedEvMenuTitle =
    state.topics.find((t) => t.id === evFormMenuId)?.menuTitle ?? '—';

  const handleSelectSavedPreset = (savedEvId: string) => {
    setErrorMsg('');
    setEvEditingId(null);
    if (!savedEvId) {
      setEvSavedPresetId('');
      setEvTitleInput('');
      setEvLinkInput('');
      setEvNoteInput('');
      return;
    }
    const found = allEvidenceEntries.find((e) => e.row.id === savedEvId);
    if (!found) return;
    setEvSavedPresetId(found.row.id);
    setEvFormMenuId(found.menuId);
    setEvTitleInput(found.row.title);
    setEvTypeInput(found.row.fileType);
    setEvDateInput(found.row.recordedDate);
    setEvLinkInput(found.row.linkUrl);
    setEvStatusInput(found.row.status);
    setEvNoteInput(found.row.note);
  };

  const handleEditEvidenceRow = (menuId: string, row: EvidenceRow) => {
    setErrorMsg('');
    setEvSavedPresetId('');
    setEvEditingId(row.id);
    setEvFormMenuId(menuId);
    setEvTitleInput(row.title);
    setEvTypeInput(row.fileType);
    setEvDateInput(row.recordedDate);
    setEvLinkInput(row.linkUrl);
    setEvStatusInput(row.status);
    setEvNoteInput(row.note);
  };

  // Evidence CRUD keyed by menu_id
  const handleSaveEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMenu = state.topics.find((t) => t.id === evFormMenuId);
    if (!targetMenu) {
      setErrorMsg('กรุณาเลือกเมนู (menu_id) ที่ต้องการผูกหลักฐาน');
      return;
    }
    if (!evTitleInput.trim()) {
      setErrorMsg('กรุณาระบุชื่อรายการหลักฐาน');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    if (evEditingId) {
      const ownerTopic = state.topics.find((t) =>
        t.evidenceRows.some((r) => r.id === evEditingId)
      );
      const updatedRow: EvidenceRow = {
        id: evEditingId,
        title: evTitleInput.trim(),
        fileType: evTypeInput,
        recordedDate: evDateInput || today,
        linkUrl: evLinkInput.trim(),
        status: evStatusInput,
        note: evNoteInput.trim(),
      };
      if (ownerTopic && ownerTopic.id !== targetMenu.id) {
        onUpdateTopic({
          ...ownerTopic,
          evidenceRows: ownerTopic.evidenceRows.filter((r) => r.id !== evEditingId),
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
            r.id === evEditingId ? updatedRow : r
          ),
          updatedAt: today,
        });
      }
      setStatusMsg(
        `บันทึกการแก้ไขหลักฐาน "${updatedRow.title}" (evidence_id: ${updatedRow.id}) เรียบร้อยแล้ว`
      );
    } else {
      const newRow: EvidenceRow = {
        id: `ev-${Date.now()}`,
        title: evTitleInput.trim(),
        fileType: evTypeInput,
        recordedDate: evDateInput || today,
        linkUrl: evLinkInput.trim(),
        status: evStatusInput,
        note: evNoteInput.trim(),
      };
      onUpdateTopic({
        ...targetMenu,
        evidenceRows: [...targetMenu.evidenceRows, newRow],
        updatedAt: today,
      });
      setStatusMsg(
        `เพิ่มหลักฐาน "${newRow.title}" (evidence_id: ${newRow.id}) เข้าสู่เมนู "${targetMenu.menuTitle}" เรียบร้อยแล้ว`
      );
    }

    setEvEditingId(null);
    setEvSavedPresetId('');
    setEvTitleInput('');
    setEvLinkInput('');
    setEvNoteInput('');
    setErrorMsg('');
  };

  const handleConfirmDeleteEvidence = () => {
    if (!deleteEvTarget) return;
    const owner = state.topics.find((t) => t.id === deleteEvTarget.menuId);
    if (owner) {
      onUpdateTopic({
        ...owner,
        evidenceRows: owner.evidenceRows.filter((r) => r.id !== deleteEvTarget.row.id),
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      setStatusMsg(
        `ลบหลักฐาน "${deleteEvTarget.row.title}" จาก menu_id "${owner.id}" แล้ว`
      );
    }
    setDeleteEvTarget(null);
  };

  const executePushToSheets = async () => {
    setConfirmPushSheetsOpen(false);
    const id = state.sync.spreadsheetId.trim();
    if (!id) {
      setErrorMsg('กรุณาระบุ Google Spreadsheet ID ก่อนส่งข้อมูล');
      return;
    }
    setSyncBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await pushToGoogleSheets(state.sync.appsScriptUrl, id, state);
      const now = new Date().toLocaleString('th-TH');
      onUpdateSyncMeta(id, state.sync.driveFolderId, state.sync.appsScriptUrl, now);
      setStatusMsg(
        `ซิงค์ฐานข้อมูลทั้ง 6 ชีต (${res.updatedRows} แถว) ขึ้นสเปรดชีต "${res.sheetTitle}" เรียบร้อยแล้ว`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถส่งข้อมูลขึ้น Google Sheets ได้'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const executePullFromSheets = async () => {
    setConfirmPullSheetsOpen(false);
    const id = state.sync.spreadsheetId.trim();
    if (!id) {
      setErrorMsg('กรุณาระบุ Google Spreadsheet ID ก่อนดึงข้อมูล');
      return;
    }
    setSyncBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (isAppsScriptReady) {
        const res = await pullFromGoogleSheets(state.sync.appsScriptUrl, id, state);
        const now = new Date().toLocaleString('th-TH');
        onPullDatabase(
          {
            categories: res.categories,
            topics: res.topics,
            schedule: res.schedule,
            workload: res.workload,
            profile: res.profile,
          },
          now
        );
        setStatusMsg(
          `ดึงข้อมูล 6 ชีตจาก Google Sheets ("${res.sheetTitle}") ผ่าน Apps Script สำเร็จ: ${res.categories.length} หมวดหมู่ · ${res.topics.length} เมนู`
        );
      } else {
        const response = await fetch(`/api/google-sheet-export/${encodeURIComponent(id)}`);
        if (!response.ok) {
          let message = 'ไม่สามารถดึงข้อมูลจาก Google Sheets ได้';
          try {
            const payload = (await response.json()) as { error?: string };
            if (payload.error) message = payload.error;
          } catch {
            // ignore non-json error body
          }
          throw new Error(message);
        }
        const buffer = await response.arrayBuffer();
        const parsed = parseKmWorkbookBuffer(buffer, state);
        const now = new Date().toLocaleString('th-TH');
        onUpdateSyncMeta(id, state.sync.driveFolderId, state.sync.appsScriptUrl, now);
        onPullDatabase(
          {
            categories: parsed.categories,
            topics: parsed.topics,
            schedule: parsed.schedule,
            workload: parsed.workload,
            profile: parsed.profile,
          },
          now
        );
        setStatusMsg(
          `นำเข้าข้อมูล 6 ชีตจาก Google Sheets (${id}) สำเร็จ: ${parsed.categories.length} หมวดหมู่ · ${parsed.topics.length} เมนู`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูลจาก Google Sheets ได้'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Global Google Sheets / XLSX Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end">
        <div>
          <div className="text-xs font-semibold text-[#742B90]">
            GOOGLE SHEETS 6-SHEET DATABASE · APPS SCRIPT SYNC
          </div>
          <h2 className="mt-1 text-2xl font-bold text-black">
            ฐานข้อมูล Google Sheets (6 ชีต) เพิ่ม ลบ และแก้ไขข้อมูลทั้งระบบ
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            จัดการและซิงค์ข้อมูลโดยตรงทั้ง 6 ชีต (Categories, Menus, Menu_Content, Evidence_Items, Schedule, Profile_Workload) ผูกกับ Google Spreadsheet
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-zinc-50"
          >
            <Printer className="h-4 w-4" />
            <span>พิมพ์รายงาน</span>
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA]">
            <Upload className="h-4 w-4" />
            <span>นำเข้า .xlsx</span>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
          >
            <Download className="h-4 w-4" />
            <span>ส่งออก .xlsx (6 ชีต)</span>
          </button>
        </div>
      </div>

      {/* Google Sheets 6-Sheet Live Sync Bar */}
      <section className="rounded-xl border border-[#742B90]/25 bg-[#F7F1FA]/60 px-4 py-3.5 no-print">
        <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <FileSpreadsheet className="h-4 w-4 text-[#742B90] shrink-0" />
              <span className="font-bold text-black">Google Spreadsheet ID:</span>
              <span className="font-mono font-semibold text-[#742B90] break-all">
                {state.sync.spreadsheetId || 'ยังไม่ได้ระบุ ID'}
              </span>
              {state.sync.spreadsheetId && (
                <a
                  href={`https://docs.google.com/spreadsheets/d/${state.sync.spreadsheetId}/edit`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline whitespace-nowrap"
                >
                  <span>เปิดสเปรดชีต</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-black">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isAppsScriptReady ? 'bg-emerald-600' : 'bg-amber-500'
                  }`}
                />
                {isAppsScriptReady
                  ? 'เชื่อมต่อ Apps Script Web App แล้ว (Push/Pull 2 ทางพร้อมใช้งาน)'
                  : 'ยังไม่ได้วาง Apps Script Web App URL (ใช้ดึงจากลิงก์แชร์ หรือไปตั้งค่า Apps Script)'}
              </span>
              {state.sync.lastSyncedAt && (
                <span>ซิงค์ล่าสุด: {state.sync.lastSyncedAt}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!isAppsScriptReady || syncBusy}
              onClick={() => setConfirmPushSheetsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] disabled:opacity-50"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>ส่งขึ้น Sheets (Push)</span>
            </button>
            <button
              type="button"
              disabled={!state.sync.spreadsheetId.trim() || syncBusy}
              onClick={() => setConfirmPullSheetsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
              <span>{isAppsScriptReady ? 'ดึงจาก Sheets (Pull)' : 'ดึงจากลิงก์แชร์ Sheets'}</span>
            </button>
            <button
              type="button"
              onClick={onNavigateWorkspaceSync}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-black hover:border-[#742B90] hover:text-[#742B90]"
            >
              <Code className="h-3.5 w-3.5" />
              <span>ตั้งค่า Apps Script</span>
            </button>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Database Manager Sub-Tabs (6-Sheet Editor First) */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-1.5 no-print">
        {(
          [
            {
              id: 'tables',
              label: 'ตาราง Google Sheets (6 ชีต)',
              icon: Table2,
            },
            {
              id: 'menus',
              label: `หมวดหมู่ & เมนู (${state.categories.length} / ${state.topics.length})`,
              icon: Layers,
            },
            {
              id: 'content',
              label: 'เนื้อหาตาม ID เมนู (Menu_Content)',
              icon: Database,
            },
            {
              id: 'evidence',
              label: `หลักฐานตาม ID (${allEvidenceEntries.length})`,
              icon: Link2,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTab(tab.id);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#742B90] text-white'
                  : 'bg-white text-black border border-zinc-200 hover:border-[#742B90] hover:text-[#742B90]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Categories & Menus CRUD */}
      {subTab === 'menus' && (
        <div className="space-y-6">
          {/* Categories Section */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-black">
                  1. จัดการหมวดหมู่เมนู (Categories Table)
                </h3>
                <p className="text-xs text-zinc-600">
                  เพิ่ม แก้ไข หรือลบหมวดหมู่ เพื่อจัดกลุ่มเมนูในแถบด้านข้าง Dashboard และฐานข้อมูล Google Sheets
                </p>
              </div>
              <button
                type="button"
                onClick={openNewCategoryForm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>เพิ่มหมวดหมู่ใหม่</span>
              </button>
            </div>

            {showCatForm && (
              <form
                onSubmit={handleSaveCategory}
                className="rounded-lg border border-[#742B90]/30 bg-[#F7F1FA] p-4 space-y-3"
              >
                <div className="text-xs font-bold text-[#742B90]">
                  {editingCatId ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่ใหม่'}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="cat-title-input" className="block text-xs font-semibold text-black">
                      ชื่อหมวดหมู่ *
                    </label>
                    <input
                      id="cat-title-input"
                      type="text"
                      value={catTitleInput}
                      onChange={(e) => handleCatTitleChange(e.target.value)}
                      placeholder="เช่น ด้านที่ 4 งานนวัตกรรมสถานศึกษา"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="cat-id-input" className="block text-xs font-semibold text-black">
                      รหัสหมวดหมู่ (category_id)
                    </label>
                    <div className="mt-1 flex gap-1.5">
                      <input
                        id="cat-id-input"
                        type="text"
                        value={catIdInput}
                        onChange={(e) => {
                          setCatIdManual(true);
                          setCatIdInput(e.target.value);
                        }}
                        placeholder="สร้างอัตโนมัติจากชื่อหมวดหมู่"
                        className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-black"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCatIdManual(false);
                          const otherIds = state.categories
                            .filter((c) => c.id !== editingCatId)
                            .map((c) => c.id);
                          setCatIdInput(
                            generateCategoryIdFromTitle(catTitleInput, otherIds)
                          );
                        }}
                        className="rounded-lg border border-[#742B90] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#742B90] hover:bg-zinc-50 whitespace-nowrap"
                      >
                        สร้าง ID
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cat-ind-input" className="block text-xs font-semibold text-black">
                      ป้ายจำนวนตัวชี้วัด
                    </label>
                    <input
                      id="cat-ind-input"
                      type="text"
                      value={catIndicatorsInput}
                      onChange={(e) => setCatIndicatorsInput(e.target.value)}
                      placeholder="เช่น 3 ตัวชี้วัด"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCatForm(false)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-50"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#742B90] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#581E6E]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>บันทึกหมวดหมู่</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sortedCategories.map((cat) => {
                const count = state.topics.filter((t) => t.domainId === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className="flex flex-col justify-between rounded-lg border border-zinc-200 bg-zinc-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#742B90]">
                          ID: {cat.id}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {cat.indicatorsLabel} · {count} เมนู
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-black">{cat.title}</div>
                    </div>
                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-zinc-200 pt-2.5">
                      <button
                        type="button"
                        onClick={() => openEditCategoryForm(cat)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>แก้ไขหมวด</span>
                      </button>
                      <button
                        type="button"
                        disabled={state.categories.length <= 1}
                        onClick={() => setDeleteCatTarget(cat)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>ลบ</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Menus Section */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-base font-bold text-black">
                  2. จัดการรายการเมนูและจัดหมวดหมู่ (Menus Table)
                </h3>
                <p className="text-xs text-zinc-600">
                  รหัส menu_id จะถูกสร้างจากชื่อเมนูโดยอัตโนมัติ และสามารถเปลี่ยนหมวดหมู่ของแต่ละเมนูได้ทันทีในตาราง
                </p>
              </div>
              <button
                type="button"
                onClick={openNewMenuForm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>เพิ่มเมนูใหม่</span>
              </button>
            </div>

            {showMenuForm && (
              <form
                onSubmit={handleSaveMenu}
                className="rounded-xl border border-[#742B90]/30 bg-[#F7F1FA] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#742B90]">
                    {editingMenuOrigId
                      ? `แก้ไขเมนู: ${editingMenuOrigId}`
                      : 'เพิ่มเมนูใหม่ (สร้าง ID จากชื่อเมนูอัตโนมัติ)'}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="menu-title-input" className="block text-xs font-semibold text-black">
                      ชื่อเมนู *
                    </label>
                    <input
                      id="menu-title-input"
                      type="text"
                      value={menuTitleInput}
                      onChange={(e) => handleMenuTitleChange(e.target.value)}
                      placeholder="เช่น คลังสื่อ AI เพื่อการเรียนรู้"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-black"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="menu-id-input" className="block text-xs font-semibold text-black">
                      รหัสเมนู (menu_id จากชื่อเมนู)
                    </label>
                    <div className="mt-1 flex gap-1.5">
                      <input
                        id="menu-id-input"
                        type="text"
                        value={menuIdInput}
                        onChange={(e) => {
                          setMenuIdManual(true);
                          setMenuIdInput(e.target.value);
                        }}
                        placeholder="สร้างอัตโนมัติจากชื่อเมนู"
                        className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-black"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuIdManual(false);
                          const otherIds = state.topics
                            .filter((t) => t.id !== editingMenuOrigId)
                            .map((t) => t.id);
                          setMenuIdInput(
                            generateMenuIdFromTitle(menuTitleInput, otherIds)
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#742B90] bg-white px-2.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-zinc-50 whitespace-nowrap"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>สร้าง ID จากชื่อเมนู</span>
                      </button>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="menu-category-select" className="block text-xs font-semibold text-black">
                      จัดอยู่ในหมวดหมู่
                    </label>
                    <select
                      id="menu-category-select"
                      value={menuCategoryInput}
                      onChange={(e) => setMenuCategoryInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                    >
                      {sortedCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="menu-ind-input" className="block text-xs font-semibold text-black">
                      รหัสตัวชี้วัด
                    </label>
                    <input
                      id="menu-ind-input"
                      type="text"
                      value={menuIndicatorInput}
                      onChange={(e) => setMenuIndicatorInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="menu-status-select" className="block text-xs font-semibold text-black">
                      สถานะ
                    </label>
                    <select
                      id="menu-status-select"
                      value={menuStatusInput}
                      onChange={(e) =>
                        setMenuStatusInput(e.target.value as EvidenceStatus)
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                    >
                      <option value="ครบถ้วน">ครบถ้วน</option>
                      <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                      <option value="รอตรวจสอบ">รอตรวจสอบ</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="menu-year-input" className="block text-xs font-semibold text-black">
                      ปีการศึกษา
                    </label>
                    <input
                      id="menu-year-input"
                      type="text"
                      value={menuYearInput}
                      onChange={(e) => setMenuYearInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="menu-fiscal-input" className="block text-xs font-semibold text-black">
                      ปีงบประมาณ
                    </label>
                    <input
                      id="menu-fiscal-input"
                      type="text"
                      value={menuFiscalInput}
                      onChange={(e) => setMenuFiscalInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="menu-desc-input" className="block text-xs font-semibold text-black">
                      คำอธิบายเบื้องต้น (Menu_Content)
                    </label>
                    <input
                      id="menu-desc-input"
                      type="text"
                      value={menuDescInput}
                      onChange={(e) => setMenuDescInput(e.target.value)}
                      placeholder="สรุปรายละเอียดของเมนูนี้..."
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMenuForm(false)}
                    className="rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-zinc-50"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{editingMenuOrigId ? 'บันทึกการแก้ไขเมนู' : 'เพิ่มเมนูลงฐานข้อมูล'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Filter & Search */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center no-print">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setDomainFilter('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    domainFilter === 'all'
                      ? 'bg-white text-[#742B90] shadow-sm'
                      : 'text-zinc-600 hover:text-black'
                  }`}
                >
                  ทั้งหมด ({state.topics.length})
                </button>
                {sortedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setDomainFilter(cat.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      domainFilter === cat.id
                        ? 'bg-white text-[#742B90] shadow-sm'
                        : 'text-zinc-600 hover:text-black'
                    }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหา ID เมนู ชื่อเมนู หรือหลักฐาน..."
                  className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-black focus:border-[#742B90] focus:outline-none"
                />
              </div>
            </div>

            {/* Menus Relational Table */}
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#742B90] text-xs font-semibold text-white">
                    <th className="px-3 py-3 text-center">ที่</th>
                    <th className="px-3 py-3">รหัสเมนู (menu_id)</th>
                    <th className="px-3 py-3">ชื่อเมนู</th>
                    <th className="px-3 py-3">จัดหมวดหมู่</th>
                    <th className="px-3 py-3 text-center">ปีการศึกษา</th>
                    <th className="px-3 py-3 text-right">หลักฐาน</th>
                    <th className="px-3 py-3">สถานะ</th>
                    <th className="px-3 py-3 text-right no-print">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredTopics.map((topic, index) => (
                    <tr key={topic.id} className="hover:bg-zinc-50">
                      <td className="px-3 py-3 text-center font-mono text-xs text-zinc-500 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs font-semibold text-[#742B90]">
                        {topic.id}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="font-semibold text-black hover:text-[#742B90] hover:underline text-left"
                        >
                          {topic.menuTitle}
                        </button>
                        <div className="text-[11px] text-zinc-500">{topic.indicatorCode}</div>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          aria-label={`จัดหมวดหมู่ของ ${topic.menuTitle}`}
                          value={topic.domainId}
                          onChange={(e) => handleMoveMenuCategory(topic, e.target.value)}
                          className="max-w-[220px] rounded border border-zinc-300 bg-white px-2 py-1 text-xs text-black"
                        >
                          {sortedCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.title}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-xs tabular-nums">
                        {topic.academicYear}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                        {topic.evidenceRows.length}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-black">
                        {topic.status}
                      </td>
                      <td className="px-3 py-3 text-right no-print whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedContentMenuId(topic.id);
                              syncContentFieldsFromTopic(topic);
                              setSubTab('content');
                            }}
                            className="whitespace-nowrap text-xs font-semibold text-zinc-700 hover:text-[#742B90] hover:underline"
                          >
                            เนื้อหา
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditMenuQuickForm(topic)}
                            className="whitespace-nowrap text-xs font-semibold text-[#742B90] hover:underline"
                          >
                            แก้ไขเมนู
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTopic(topic.id)}
                            className="whitespace-nowrap text-xs font-semibold text-zinc-700 hover:underline"
                          >
                            หน้าเต็ม
                          </button>
                          <button
                            type="button"
                            disabled={state.topics.length <= 1}
                            onClick={() => setDeleteMenuTarget(topic)}
                            aria-label={`ลบเมนู ${topic.menuTitle}`}
                            className="rounded p-1 text-red-600 hover:bg-red-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Menu_Content CRUD keyed by menu_id */}
      {subTab === 'content' && (
        <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
          <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
            <div>
              <h3 className="text-base font-bold text-black">
                จัดการเนื้อหาตามรหัสเมนู (Menu_Content Table)
              </h3>
              <p className="text-xs text-zinc-600">
                เชื่อมโยงตารางเนื้อหาด้วยคีย์ <span className="font-mono font-semibold text-[#742B90]">menu_id</span> ที่สร้างจากชื่อเมนู เพื่อซิงค์กับ Google Sheets และไฟล์ .xlsx ได้อย่างเป็นระบบ
              </p>
            </div>
            <div className="w-full sm:w-80">
              <label htmlFor="content-menu-select" className="block text-xs font-semibold text-black">
                เลือกเมนู (menu_id → ชื่อเมนู)
              </label>
              <select
                id="content-menu-select"
                value={contentTargetTopic?.id ?? ''}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedContentMenuId(id);
                  const found = state.topics.find((t) => t.id === id);
                  syncContentFieldsFromTopic(found);
                }}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
              >
                {state.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.id}] {t.menuTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {contentTargetTopic && (
            <form onSubmit={handleSaveMenuContent} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#742B90]/25 bg-[#F7F1FA] px-4 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-[#742B90]">menu_id: {contentTargetTopic.id}</span>
                  <span className="mx-2 text-zinc-400">·</span>
                  <span className="font-semibold text-black">{contentTargetTopic.menuTitle}</span>
                  <span className="mx-2 text-zinc-400">·</span>
                  <span className="text-zinc-600">{contentTargetTopic.domainTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTopic(contentTargetTopic.id)}
                  className="font-semibold text-[#742B90] hover:underline"
                >
                  เปิดดูหน้ารายงาน →
                </button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <label htmlFor="mc-desc" className="block text-xs font-semibold text-black">
                    คำอธิบายหัวข้อ (description)
                  </label>
                  <textarea
                    id="mc-desc"
                    rows={3}
                    value={contentDesc}
                    onChange={(e) => setContentDesc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label htmlFor="mc-objectives" className="block text-xs font-semibold text-black">
                    วัตถุประสงค์ (1 บรรทัดต่อ 1 ข้อ)
                  </label>
                  <textarea
                    id="mc-objectives"
                    rows={3}
                    value={contentObjectivesText}
                    onChange={(e) => setContentObjectivesText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="mc-outcomes" className="block text-xs font-semibold text-black">
                  ผลลัพธ์ที่เกิดกับผู้เรียน (student_outcomes)
                </label>
                <textarea
                  id="mc-outcomes"
                  rows={2}
                  value={contentOutcomes}
                  onChange={(e) => setContentOutcomes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label htmlFor="mc-reflection" className="block text-xs font-semibold text-emerald-800">
                    จุดเด่นและความสำเร็จ
                  </label>
                  <textarea
                    id="mc-reflection"
                    rows={3}
                    value={contentReflection}
                    onChange={(e) => setContentReflection(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label htmlFor="mc-improvement" className="block text-xs font-semibold text-amber-800">
                    สิ่งที่ควรปรับปรุงพัฒนา
                  </label>
                  <textarea
                    id="mc-improvement"
                    rows={3}
                    value={contentImprovement}
                    onChange={(e) => setContentImprovement(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label htmlFor="mc-nextsteps" className="block text-xs font-semibold text-[#742B90]">
                    แนวทางพัฒนาต่อยอด
                  </label>
                  <textarea
                    id="mc-nextsteps"
                    rows={3}
                    value={contentNextSteps}
                    onChange={(e) => setContentNextSteps(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700">Google Drive URL</label>
                  <input
                    type="url"
                    value={contentDriveUrl}
                    onChange={(e) => setContentDriveUrl(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700">Google Sheets URL</label>
                  <input
                    type="url"
                    value={contentSheetsUrl}
                    onChange={(e) => setContentSheetsUrl(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700">Google Docs URL</label>
                  <input
                    type="url"
                    value={contentDocsUrl}
                    onChange={(e) => setContentDocsUrl(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700">Google Slides URL</label>
                  <input
                    type="url"
                    value={contentSlidesUrl}
                    onChange={(e) => setContentSlidesUrl(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700">Canva URL</label>
                  <input
                    type="url"
                    value={contentCanvaUrl}
                    onChange={(e) => setContentCanvaUrl(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
                >
                  <Save className="h-4 w-4" />
                  <span>บันทึกเนื้อหาลงฐานข้อมูล (menu_id: {contentTargetTopic.id})</span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* TAB 3: Evidence_Items CRUD keyed by menu_id */}
      {subTab === 'evidence' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveEvidence}
            className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-black">
                  {evEditingId
                    ? `แก้ไขรายการหลักฐาน (${evEditingId})`
                    : 'เพิ่มหรือแก้ไขรายการหลักฐาน (Evidence_Items)'}
                </h3>
                <p className="text-xs text-zinc-600">
                  เลือกข้อมูลจากฐานข้อมูลที่เคยบันทึกไว้เพื่อนำมาบันทึกเพิ่มเป็นรายการใหม่ หรือกรอกข้อมูลเพื่อเพิ่มลงในเมนูที่ต้องการ
                </p>
              </div>
              {evEditingId && (
                <button
                  type="button"
                  onClick={() => handleSelectSavedPreset('')}
                  className="text-xs font-semibold text-zinc-600 hover:underline"
                >
                  ยกเลิกการแก้ไข
                </button>
              )}
            </div>

            <div className="grid gap-3 rounded-lg border border-[#742B90]/20 bg-[#F7F1FA] p-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="ev-saved-db-select" className="block text-xs font-semibold text-[#742B90]">
                  เลือกข้อมูลจากฐานข้อมูลที่เคยบันทึกไว้
                </label>
                <select
                  id="ev-saved-db-select"
                  value={evSavedPresetId}
                  onChange={(e) => handleSelectSavedPreset(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black"
                >
                  <option value="">-- สร้างรายการหลักฐานใหม่ --</option>
                  {allEvidenceEntries.map(({ menuId, row }) => (
                    <option key={`${menuId}-${row.id}`} value={row.id}>
                      [{row.id}] {row.title} ({menuId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-xs font-semibold text-black">
                  ชื่อเมนู (menu_title)
                </span>
                <div
                  id="ev-menu-title-display"
                  className="mt-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-[#742B90]"
                >
                  {selectedEvMenuTitle}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="ev-menu-id-select" className="block text-xs font-semibold text-black">
                  เมนูที่ผูกหลักฐาน (menu_id) *
                </label>
                <select
                  id="ev-menu-id-select"
                  value={evFormMenuId}
                  onChange={(e) => setEvFormMenuId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
                >
                  {state.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.id}] {t.menuTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ev-title-input" className="block text-xs font-semibold text-black">
                  ชื่อรายการหลักฐาน *
                </label>
                <input
                  id="ev-title-input"
                  type="text"
                  value={evTitleInput}
                  onChange={(e) => setEvTitleInput(e.target.value)}
                  placeholder="เช่น ภาพอินโฟกราฟิกสรุปบทเรียนจาก Canva"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
                />
              </div>
              <div>
                <label htmlFor="ev-type-select" className="block text-xs font-semibold text-black">
                  ประเภทไฟล์
                </label>
                <select
                  id="ev-type-select"
                  value={evTypeInput}
                  onChange={(e) =>
                    setEvTypeInput(e.target.value as EvidenceRow['fileType'])
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
                >
                  {EVIDENCE_FILE_TYPES.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ev-date-input" className="block text-xs font-semibold text-black">
                  วันที่บันทึก
                </label>
                <input
                  id="ev-date-input"
                  type="date"
                  value={evDateInput}
                  onChange={(e) => setEvDateInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
                />
              </div>
              <div>
                <label htmlFor="ev-status-select" className="block text-xs font-semibold text-black">
                  สถานะ
                </label>
                <select
                  id="ev-status-select"
                  value={evStatusInput}
                  onChange={(e) =>
                    setEvStatusInput(e.target.value as EvidenceStatus)
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
                >
                  <option value="ครบถ้วน">ครบถ้วน</option>
                  <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
                  <option value="รอตรวจสอบ">รอตรวจสอบ</option>
                </select>
              </div>
              <div>
                <label htmlFor="ev-link-input" className="block text-xs font-semibold text-black">
                  ลิงก์หลักฐาน (URL)
                </label>
                <input
                  id="ev-link-input"
                  type="url"
                  value={evLinkInput}
                  onChange={(e) => setEvLinkInput(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-black"
                />
              </div>
              <div>
                <label htmlFor="ev-note-input" className="block text-xs font-semibold text-black">
                  หมายเหตุ
                </label>
                <input
                  id="ev-note-input"
                  type="text"
                  value={evNoteInput}
                  onChange={(e) => setEvNoteInput(e.target.value)}
                  placeholder="รายละเอียดเพิ่มเติม"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
              >
                {evEditingId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{evEditingId ? 'บันทึกการแก้ไขหลักฐาน' : 'เพิ่มหลักฐานลงตาราง'}</span>
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
              <div className="text-xs font-bold text-black">
                ตารางหลักฐานทั้งหมด ({filteredEvidence.length} รายการ)
              </div>
              <select
                aria-label="กรองหลักฐานตามเมนู"
                value={evMenuFilter}
                onChange={(e) => setEvMenuFilter(e.target.value)}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
              >
                <option value="all">แสดงทุกเมนู ({allEvidenceEntries.length})</option>
                {state.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.id}] {t.menuTitle} ({t.evidenceRows.length})
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#742B90] font-semibold text-white">
                    <th className="px-3 py-2.5">evidence_id</th>
                    <th className="px-3 py-2.5">menu_id</th>
                    <th className="px-3 py-2.5">ชื่อเมนู</th>
                    <th className="px-3 py-2.5">รายการหลักฐาน</th>
                    <th className="px-3 py-2.5">ประเภท</th>
                    <th className="px-3 py-2.5">วันที่</th>
                    <th className="px-3 py-2.5">สถานะ</th>
                    <th className="px-3 py-2.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredEvidence.map(({ menuId, menuTitle, row }) => (
                    <tr key={`${menuId}-${row.id}`} className="hover:bg-zinc-50">
                      <td className="px-3 py-2.5 font-mono font-semibold text-black whitespace-nowrap">
                        {row.id}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#742B90]">
                        {menuId}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-700">{menuTitle}</td>
                      <td className="px-3 py-2.5 font-medium text-black">
                        {row.title}
                        {row.linkUrl && (
                          <a
                            href={row.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 inline-flex items-center text-[11px] font-semibold text-[#742B90] hover:underline"
                          >
                            เปิดลิงก์
                          </a>
                        )}
                      </td>
                      <td className="px-3 py-2.5">{row.fileType}</td>
                      <td className="px-3 py-2.5 font-mono tabular-nums">{row.recordedDate}</td>
                      <td className="px-3 py-2.5">{row.status}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEditEvidenceRow(menuId, row)}
                          className="mr-2 font-semibold text-[#742B90] hover:underline"
                        >
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteEvTarget({ menuId, row })}
                          className="font-semibold text-red-600 hover:underline"
                        >
                          ลบ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4 (Primary): Editable Google Sheets 6-Sheet Database */}
      {subTab === 'tables' && (
        <SixSheetEditorPanel
          state={state}
          activeSheet={activeSheetPreview}
          onChangeSheet={setActiveSheetPreview}
          onSaveCategories={onSaveCategories}
          onCreateTopic={onCreateTopic}
          onUpdateTopic={onUpdateTopic}
          onDeleteTopic={onDeleteTopic}
          onUpdateSchedule={onUpdateSchedule}
          onUpdateWorkload={onUpdateWorkload}
          onUpdateProfile={onUpdateProfile}
          onNotify={(msg, isError) => {
            if (isError) {
              setErrorMsg(msg);
              setStatusMsg('');
            } else {
              setStatusMsg(msg);
              setErrorMsg('');
            }
          }}
        />
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        title="ยืนยันการลบหมวดหมู่"
        description={`ต้องการลบหมวดหมู่ "${deleteCatTarget?.title ?? ''}" หรือไม่? เมนูที่อยู่ในหมวดหมู่นี้จะถูกย้ายไปยังหมวดหมู่อื่นโดยไม่สูญหาย`}
        confirmLabel="ลบหมวดหมู่"
        onCancel={() => setDeleteCatTarget(null)}
        onConfirm={handleConfirmDeleteCategory}
      />

      <ConfirmDialog
        open={Boolean(deleteMenuTarget)}
        title="ยืนยันการลบเมนูออกจากฐานข้อมูล"
        description={`ต้องการลบเมนู "${deleteMenuTarget?.menuTitle ?? ''}" (menu_id: ${deleteMenuTarget?.id ?? ''}) พร้อมเนื้อหาและหลักฐานทั้งหมดหรือไม่?`}
        confirmLabel="ลบเมนู"
        onCancel={() => setDeleteMenuTarget(null)}
        onConfirm={() => {
          if (deleteMenuTarget) {
            onDeleteTopic(deleteMenuTarget.id);
            setStatusMsg(`ลบเมนู "${deleteMenuTarget.menuTitle}" ออกจากระบบแล้ว`);
          }
          setDeleteMenuTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteEvTarget)}
        title="ยืนยันการลบรายการหลักฐาน"
        description={`ต้องการลบหลักฐาน "${deleteEvTarget?.row.title ?? ''}" ออกจาก menu_id "${deleteEvTarget?.menuId ?? ''}" หรือไม่?`}
        confirmLabel="ลบหลักฐาน"
        onCancel={() => setDeleteEvTarget(null)}
        onConfirm={handleConfirmDeleteEvidence}
      />

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="ยืนยันการนำเข้าข้อมูลจากไฟล์ Excel (.xlsx)"
        description={`พบข้อมูลจำนวน ${pendingImport?.parsed.importedCount ?? 0} เมนูจากไฟล์ "${
          pendingImport?.fileName ?? ''
        }" ต้องการนำเข้าหมวดหมู่ เมนู เนื้อหา และหลักฐานเข้าสู่ฐานข้อมูลหรือไม่?`}
        confirmLabel="นำเข้าข้อมูล"
        danger={false}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            onImportDatabase(pendingImport.parsed);
            setStatusMsg(
              `นำเข้าข้อมูลจาก "${pendingImport.fileName}" สำเร็จ (${pendingImport.parsed.topics.length} เมนู / ${pendingImport.parsed.categories.length} หมวดหมู่)`
            );
          }
          setPendingImport(null);
        }}
      />

      <ConfirmDialog
        open={confirmPushSheetsOpen}
        title="ยืนยันการซิงค์ข้อมูล 6 ชีตขึ้น Google Sheets"
        description={`ระบบจะส่งข้อมูลทั้ง 6 ชีต (${state.categories.length} หมวดหมู่ · ${state.topics.length} เมนู) ไปยังสเปรดชีต ID: ${state.sync.spreadsheetId} ต้องการดำเนินการต่อหรือไม่?`}
        confirmLabel="ยืนยันส่งข้อมูล (Push)"
        danger={false}
        onCancel={() => setConfirmPushSheetsOpen(false)}
        onConfirm={executePushToSheets}
      />

      <ConfirmDialog
        open={confirmPullSheetsOpen}
        title="ยืนยันการดึงข้อมูล 6 ชีตจาก Google Sheets"
        description={`ระบบจะดึงข้อมูลทั้ง 6 ชีตจากสเปรดชีต ID: ${state.sync.spreadsheetId} มาอัปเดตฐานข้อมูลในหน้าเว็บปัจจุบัน ต้องการดำเนินการต่อหรือไม่?`}
        confirmLabel="ยืนยันดึงข้อมูล (Pull)"
        danger={false}
        onCancel={() => setConfirmPullSheetsOpen(false)}
        onConfirm={executePullFromSheets}
      />
    </div>
  );
};

interface GoogleWorkspaceSyncViewProps {
  state: KmDatabaseState;
  onUpdateSyncMeta: (
    spreadsheetId: string,
    driveFolderId: string,
    appsScriptUrl: string,
    lastSyncedAt?: string
  ) => void;
  onPullDatabase: (
    pulled: {
      categories: KmCategory[];
      topics: KmTopic[];
      schedule: ScheduleSlot[];
      workload: WorkloadItem[];
      profile: TeacherProfile;
    },
    lastSyncedAt: string
  ) => void;
}

export const GoogleWorkspaceSyncView: React.FC<GoogleWorkspaceSyncViewProps> = ({
  state,
  onUpdateSyncMeta,
  onPullDatabase,
}) => {
  const [sheetIdInput, setSheetIdInput] = useState(state.sync.spreadsheetId);
  const [folderIdInput, setFolderIdInput] = useState(state.sync.driveFolderId);
  const [appsScriptUrlInput, setAppsScriptUrlInput] = useState(state.sync.appsScriptUrl);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [driveFiles, setDriveFiles] = useState<DriveFileSummary[]>([]);
  const [confirmPushOpen, setConfirmPushOpen] = useState(false);
  const [confirmPullOpen, setConfirmPullOpen] = useState(false);
  const [confirmPublicPullOpen, setConfirmPublicPullOpen] = useState(false);
  const [deleteDriveTarget, setDeleteDriveTarget] = useState<DriveFileSummary | null>(null);

  const scriptValidation = useMemo(
    () => validateAppsScriptUrl(appsScriptUrlInput),
    [appsScriptUrlInput]
  );
  const isAppsScriptReady = scriptValidation.valid;

  const appsScriptCode = useMemo(
    () => generateAppsScriptCode(sheetIdInput || state.sync.spreadsheetId),
    [sheetIdInput, state.sync.spreadsheetId]
  );

  const normalizeSpreadsheetIdInput = (raw: string): string => {
    const trimmed = raw.trim();
    const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : trimmed;
  };

  const handleSheetIdChange = (raw: string) => {
    const normalized = normalizeSpreadsheetIdInput(raw);
    setSheetIdInput(normalized);
    onUpdateSyncMeta(
      normalized,
      folderIdInput.trim(),
      appsScriptUrlInput.trim(),
      state.sync.lastSyncedAt
    );
  };

  const handleAppsScriptUrlChange = (raw: string) => {
    const trimmed = raw.trim();
    setAppsScriptUrlInput(raw);
    onUpdateSyncMeta(
      sheetIdInput.trim(),
      folderIdInput.trim(),
      trimmed,
      state.sync.lastSyncedAt
    );
  };

  const handleCopyScriptCode = async () => {
    await navigator.clipboard.writeText(appsScriptCode);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleTestConnection = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await testAppsScriptConnection(
        appsScriptUrlInput,
        sheetIdInput.trim() || undefined
      );
      const now = new Date().toLocaleString('th-TH');
      setSheetIdInput(res.spreadsheetId);
      onUpdateSyncMeta(
        res.spreadsheetId,
        folderIdInput.trim(),
        appsScriptUrlInput.trim(),
        now
      );
      setNotice(
        `เชื่อมต่อ Apps Script สำเร็จ! สเปรดชีต "${res.spreadsheetTitle}" (ชีตที่มีอยู่: ${res.sheetNames.join(', ')})`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Google Apps Script ได้'
      );
    } finally {
      setBusy(false);
    }
  };

  const executePush = async () => {
    setConfirmPushOpen(false);
    if (!sheetIdInput.trim()) {
      setError('กรุณาระบุ Google Spreadsheet ID');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await pushToGoogleSheets(
        appsScriptUrlInput,
        sheetIdInput.trim(),
        state
      );
      const now = new Date().toLocaleString('th-TH');
      onUpdateSyncMeta(
        sheetIdInput.trim(),
        folderIdInput.trim(),
        appsScriptUrlInput.trim(),
        now
      );
      setNotice(
        `ซิงค์ข้อมูลรวม ${res.updatedRows} แถวไปยังชีต (${res.sheetTitle}) ผ่าน Apps Script เรียบร้อยแล้ว`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่งข้อมูลไป Google Sheets ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const executePull = async () => {
    setConfirmPullOpen(false);
    if (!sheetIdInput.trim()) {
      setError('กรุณาระบุ Google Spreadsheet ID ที่ต้องการดึงข้อมูล');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await pullFromGoogleSheets(
        appsScriptUrlInput,
        sheetIdInput.trim(),
        state
      );
      const now = new Date().toLocaleString('th-TH');
      onPullDatabase(
        {
          categories: res.categories,
          topics: res.topics,
          schedule: res.schedule,
          workload: res.workload,
          profile: res.profile,
        },
        now
      );
      setNotice(
        `ดึงฐานข้อมูลจากชีต (${res.sheetTitle}) ผ่าน Apps Script สำเร็จ: ${res.categories.length} หมวดหมู่ · ${res.topics.length} เมนู`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ดึงข้อมูลจาก Google Sheets ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const executePublicPull = async () => {
    setConfirmPublicPullOpen(false);
    const id = sheetIdInput.trim();
    if (!id) {
      setError('กรุณาระบุ Google Spreadsheet ID ที่ต้องการดึงข้อมูล');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/google-sheet-export/${encodeURIComponent(id)}`);
      if (!response.ok) {
        let message = 'ไม่สามารถดึงข้อมูลจากลิงก์ Google Sheets ได้';
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error) message = payload.error;
        } catch {
          // ignore non-json error body
        }
        throw new Error(message);
      }
      const buffer = await response.arrayBuffer();
      const parsed = parseKmWorkbookBuffer(buffer, state);
      const now = new Date().toLocaleString('th-TH');
      onUpdateSyncMeta(id, folderIdInput.trim(), appsScriptUrlInput.trim(), now);
      onPullDatabase(
        {
          categories: parsed.categories,
          topics: parsed.topics,
          schedule: parsed.schedule,
          workload: parsed.workload,
          profile: parsed.profile,
        },
        now
      );
      setNotice(
        `ดึงฐานข้อมูลจาก Google Sheets (${id}) สำเร็จ: ${parsed.categories.length} หมวดหมู่ · ${parsed.topics.length} เมนู`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ดึงข้อมูลจาก Google Sheets ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadDriveFiles = async () => {
    setBusy(true);
    setError('');
    try {
      const files = await listDriveKmFiles(
        appsScriptUrlInput,
        folderIdInput.trim() || undefined
      );
      setDriveFiles(files);
      setNotice(`โหลดรายการไฟล์ภาพและ PDF จาก Google Drive แล้ว (${files.length} ไฟล์)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถดึงรายการไฟล์จาก Google Drive ได้');
    } finally {
      setBusy(false);
    }
  };

  const handleDriveUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const uploaded = await uploadFileToDrive(
        appsScriptUrlInput,
        file,
        folderIdInput.trim() || undefined
      );
      setDriveFiles((prev) => [uploaded, ...prev]);
      setNotice(`อัปโหลดไฟล์ "${uploaded.name}" ขึ้น Google Drive ผ่าน Apps Script สำเร็จ`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'อัปโหลดไปยัง Google Drive ไม่สำเร็จ');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const executeDeleteDriveFile = async () => {
    if (!deleteDriveTarget) return;
    const target = deleteDriveTarget;
    setDeleteDriveTarget(null);
    setBusy(true);
    setError('');
    try {
      await deleteDriveFile(appsScriptUrlInput, target.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== target.id));
      setNotice(`ลบไฟล์ "${target.name}" ออกจาก Google Drive เรียบร้อยแล้ว`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ลบไฟล์ใน Google Drive ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold text-[#742B90]">
            GOOGLE APPS SCRIPT · SHEETS, DRIVE &amp; DOCS SYNC
          </div>
          <h2 className="mt-1 text-2xl font-bold text-black">
            เชื่อมต่อ Google Sheets (6 แผ่นงาน) และ Google Drive ผ่าน Apps Script
          </h2>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
            isAppsScriptReady
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isAppsScriptReady ? 'bg-emerald-600' : 'bg-amber-500'
            }`}
          />
          <span>
            {isAppsScriptReady ? 'ตั้งค่า Apps Script URL แล้ว' : 'รอวาง Web App URL'}
          </span>
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Apps Script Endpoint Setup Card */}
      <section className="rounded-xl border border-[#742B90]/25 bg-[#F7F1FA]/50 p-6 space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-black">
              ตั้งค่า Google Apps Script Web App (ไม่ต้องใช้ Google Cloud OAuth)
            </h3>
            <p className="mt-0.5 text-xs text-zinc-600">
              ทำงานโดยตรงบนบัญชี @nssc.ac.th ผ่านสเปรดชีตของคุณ เพื่อซิงค์ข้อมูล 6 ชีต จัดการไฟล์ Google Drive และสร้างรายงาน Google Docs
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowScriptCode((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA] shrink-0"
          >
            <Code className="h-3.5 w-3.5" />
            <span>{showScriptCode ? 'ซ่อนโค้ด Code.gs' : 'ดูโค้ด Code.gs และวิธีติดตั้ง'}</span>
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="apps-script-url-input" className="block text-xs font-semibold text-black">
              Google Apps Script Web App URL *
            </label>
            <input
              id="apps-script-url-input"
              type="url"
              value={appsScriptUrlInput}
              onChange={(e) => handleAppsScriptUrlChange(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-black"
            />
            {appsScriptUrlInput.trim() && !scriptValidation.valid && (
              <p className="mt-1 text-xs text-red-600">{scriptValidation.error}</p>
            )}
          </div>
          <button
            type="button"
            disabled={!isAppsScriptReady || busy}
            onClick={handleTestConnection}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] disabled:opacity-50 shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>ทดสอบการเชื่อมต่อ</span>
          </button>
        </div>

        {showScriptCode && (
          <div className="rounded-lg border border-zinc-200 bg-white p-4 space-y-3">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="text-xs text-zinc-700 space-y-1">
                <div className="font-bold text-black">วิธีติดตั้ง Apps Script ใน 4 ขั้นตอน</div>
                <ol className="list-decimal pl-4 space-y-0.5">
                  <li>เปิดสเปรดชีต Google Sheets แล้วไปที่เมนู <span className="font-semibold">ส่วนขยาย (Extensions) → Apps Script</span></li>
                  <li>ลบโค้ดเดิมออก แล้ววางโค้ด <span className="font-mono font-semibold">Code.gs</span> ด้านล่างลงไป จากนั้นกดบันทึก</li>
                  <li>กด <span className="font-semibold">ทำให้ใช้งานได้ (Deploy) → การทำให้ใช้งานได้รายการใหม่ (New deployment)</span> เลือกประเภท <span className="font-semibold">เว็บแอป (Web app)</span></li>
                  <li>ตั้งค่า Execute as: <span className="font-semibold">ฉัน (Me)</span> และ Who has access: <span className="font-semibold">ทุกคน (Anyone)</span> แล้วนำ Web App URL มาวางในช่องด้านบน</li>
                </ol>
              </div>
              <button
                type="button"
                onClick={handleCopyScriptCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA] self-start shrink-0"
              >
                {copiedScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedScript ? 'คัดลอกโค้ดแล้ว' : 'คัดลอกโค้ด Code.gs'}</span>
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] leading-relaxed text-zinc-800">
              {appsScriptCode}
            </pre>
          </div>
        )}
      </section>

      {/* Relational Google Sheets Sync Card */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#742B90]" />
            <h3 className="text-base font-bold text-black">
              1. ซิงโครไนซ์ฐานข้อมูล Google Sheets (2-Way Relational Sync)
            </h3>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#742B90]">
            {RELATIONAL_SHEET_NAMES.join(' · ')}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="workspace-spreadsheet-id-input" className="block text-xs font-semibold text-black">
              Google Spreadsheet ID (วาง ID หรือ URL ที่มีอยู่)
            </label>
            <input
              id="workspace-spreadsheet-id-input"
              type="text"
              value={sheetIdInput}
              onChange={(e) => handleSheetIdChange(e.target.value)}
              placeholder="เช่น 1EwXiDGvnreoiY2iqnNJMNoKOO6fPT6OQFgHp3haDnWU"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-black"
            />
          </div>
          <div>
            <label htmlFor="workspace-drive-folder-id-input" className="block text-xs font-semibold text-black">
              Google Drive Folder ID (ไม่บังคับ สำหรับเก็บรูปหลักฐาน)
            </label>
            <input
              id="workspace-drive-folder-id-input"
              type="text"
              value={folderIdInput}
              onChange={(e) => {
                setFolderIdInput(e.target.value);
                onUpdateSyncMeta(
                  sheetIdInput.trim(),
                  e.target.value.trim(),
                  appsScriptUrlInput.trim(),
                  state.sync.lastSyncedAt
                );
              }}
              placeholder="เว้นว่างเพื่ออัปโหลดไปยัง Drive หลัก"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-black"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={!isAppsScriptReady || busy}
            onClick={() => setConfirmPushOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] disabled:opacity-50"
          >
            <CloudUpload className="h-4 w-4" />
            <span>ส่งข้อมูลขึ้น Sheets (Push)</span>
          </button>
          <button
            type="button"
            disabled={!isAppsScriptReady || busy}
            onClick={() => setConfirmPullOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-4 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA] disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>ดึงข้อมูลจาก Sheets (Pull)</span>
          </button>
          <button
            type="button"
            disabled={!sheetIdInput.trim() || busy}
            onClick={() => setConfirmPublicPullOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>นำเข้าจากลิงก์แชร์ Google Sheets</span>
          </button>
          {sheetIdInput && (
            <a
              href={`https://docs.google.com/spreadsheets/d/${sheetIdInput}/edit`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#742B90] hover:underline"
            >
              <span>เปิดสเปรดชีต</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </section>

      {/* Google Drive Media Manager */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="h-5 w-5 text-[#742B90]" />
            <h3 className="text-base font-bold text-black">
              2. จัดการไฟล์รูปภาพและ PDF บน Google Drive (ผ่าน Apps Script)
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!isAppsScriptReady || busy}
              onClick={handleLoadDriveFiles}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-zinc-50 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>ดึงรายการรูปภาพจาก Drive</span>
            </button>
            <label
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white ${
                isAppsScriptReady && !busy
                  ? 'cursor-pointer bg-[#742B90] hover:bg-[#581E6E]'
                  : 'cursor-not-allowed bg-zinc-400'
              }`}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>อัปโหลดรูปภาพ / PDF</span>
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={!isAppsScriptReady || busy}
                onChange={handleDriveUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {driveFiles.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center text-xs text-zinc-500">
            วาง Web App URL ของ Apps Script ด้านบน แล้วกด “ดึงรายการรูปภาพจาก Drive” หรืออัปโหลดไฟล์ใหม่
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {driveFiles.map((file) => (
              <div
                key={file.id}
                className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
              >
                {file.thumbnailLink ? (
                  <img
                    src={file.thumbnailLink}
                    alt={file.name}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover bg-zinc-100"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-[#F7F1FA] text-xs font-semibold text-[#742B90]">
                    {file.mimeType}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-black">{file.name}</div>
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium text-[#742B90] hover:underline"
                      >
                        เปิดใน Drive
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteDriveTarget(file)}
                    aria-label={`ลบไฟล์ ${file.name} จาก Google Drive`}
                    className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmPushOpen}
        title="ยืนยันการเขียนทับข้อมูลไปยัง Google Sheets"
        description={`ระบบจะซิงค์ข้อมูลทั้ง 6 ชีต (${state.categories.length} หมวดหมู่ · ${state.topics.length} เมนู) ไปยังสเปรดชีต ID: ${sheetIdInput} ต้องการดำเนินการต่อหรือไม่?`}
        confirmLabel="ยืนยันส่งข้อมูล (Push)"
        danger={false}
        onCancel={() => setConfirmPushOpen(false)}
        onConfirm={executePush}
      />

      <ConfirmDialog
        open={confirmPullOpen}
        title="ยืนยันการดึงข้อมูลจาก Google Sheets"
        description="หมวดหมู่ เมนู เนื้อหา หลักฐาน ตารางสอน และภาระงานในหน้าเว็บปัจจุบันจะถูกอัปเดตให้ตรงกับ Google Sheets ที่ระบุ ต้องการดำเนินการต่อหรือไม่?"
        confirmLabel="ยืนยันดึงข้อมูล (Pull)"
        danger={false}
        onCancel={() => setConfirmPullOpen(false)}
        onConfirm={executePull}
      />

      <ConfirmDialog
        open={confirmPublicPullOpen}
        title="ยืนยันการนำเข้าข้อมูลจากลิงก์ Google Sheets"
        description={`ระบบจะดึงข้อมูลจาก Google Spreadsheet ID: ${sheetIdInput} (ต้องเปิดแชร์ให้ผู้ที่มีลิงก์ดูได้) มาอัปเดตในหน้าเว็บปัจจุบัน ต้องการดำเนินการต่อหรือไม่?`}
        confirmLabel="ยืนยันนำเข้าข้อมูล"
        danger={false}
        onCancel={() => setConfirmPublicPullOpen(false)}
        onConfirm={executePublicPull}
      />

      <ConfirmDialog
        open={Boolean(deleteDriveTarget)}
        title="ยืนยันการลบไฟล์บน Google Drive"
        description={`ต้องการลบไฟล์ "${deleteDriveTarget?.name ?? ''}" ออกจาก Google Drive อย่างถาวรหรือไม่?`}
        confirmLabel="ลบไฟล์บน Drive"
        onCancel={() => setDeleteDriveTarget(null)}
        onConfirm={executeDeleteDriveFile}
      />
    </div>
  );
};

