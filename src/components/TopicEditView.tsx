import React, { useState } from 'react';
import {
  ArrowLeft,
  CloudUpload,
  FilePlus,
  ImagePlus,
  Palette,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  EvidenceRow,
  EvidenceStatus,
  KmCategory,
  KmTopic,
  MediaAttachment,
} from '../types/km';
import {
  generateMenuIdFromTitle,
  normalizeCanvaUrls,
  validateKmTopic,
} from '../utils/kmLogic';
import { uploadFileToDrive } from '../utils/googleWorkspace';
import { ConfirmDialog } from './ConfirmDialog';

interface TopicEditViewProps {
  topic: KmTopic;
  categories: KmCategory[];
  existingTopicIds: string[];
  appsScriptUrl: string;
  driveFolderId?: string;
  onSave: (updated: KmTopic, previousId?: string) => void;
  onCancel: () => void;
  onDeleteAttachment: (attachment: MediaAttachment) => void;
}

export const TopicEditView: React.FC<TopicEditViewProps> = ({
  topic,
  categories,
  existingTopicIds,
  appsScriptUrl,
  driveFolderId,
  onSave,
  onCancel,
  onDeleteAttachment,
}) => {
  const [draft, setDraft] = useState<KmTopic>(() => ({
    ...topic,
    objectives: [...topic.objectives],
    evidenceRows: topic.evidenceRows.map((r) => ({ ...r })),
    attachments: topic.attachments.map((a) => ({ ...a })),
    workspaceLinks: { ...topic.workspaceLinks },
    studentMetrics: topic.studentMetrics.map((m) => ({ ...m })),
  }));

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [canvaLinkInput, setCanvaLinkInput] = useState('');
  const [canvaTitleInput, setCanvaTitleInput] = useState('');
  const [canvaError, setCanvaError] = useState('');
  const [deleteEvTarget, setDeleteEvTarget] = useState<EvidenceRow | null>(null);
  const [deleteAttTarget, setDeleteAttTarget] = useState<MediaAttachment | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = draft.id.trim();
    const otherIds = existingTopicIds.filter((id) => id !== topic.id);
    const validation = validateKmTopic({ ...draft, id: trimmedId });
    if (trimmedId && otherIds.includes(trimmedId)) {
      validation.valid = false;
      validation.errors.id = 'รหัสเมนู (menu_id) นี้ถูกใช้งานในเมนูอื่นแล้ว';
    }
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    const selectedCategory = categories.find((c) => c.id === draft.domainId);
    onSave(
      {
        ...draft,
        id: trimmedId,
        domainTitle: selectedCategory?.title ?? draft.domainTitle,
        indicatorCountLabel: selectedCategory?.indicatorsLabel ?? draft.indicatorCountLabel,
        objectives: draft.objectives.map((o) => o.trim()).filter(Boolean),
        updatedAt: new Date().toISOString().slice(0, 10),
      },
      topic.id
    );
  };

  const addObjective = () => {
    setDraft({ ...draft, objectives: [...draft.objectives, ''] });
  };

  const updateObjective = (idx: number, val: string) => {
    const next = [...draft.objectives];
    next[idx] = val;
    setDraft({ ...draft, objectives: next });
  };

  const removeObjective = (idx: number) => {
    setDraft({
      ...draft,
      objectives: draft.objectives.filter((_, i) => i !== idx),
    });
  };

  const addEvidenceRow = () => {
    const newRow: EvidenceRow = {
      id: `ev-${Date.now()}`,
      title: '',
      fileType: 'PDF',
      recordedDate: new Date().toISOString().slice(0, 10),
      linkUrl: '',
      status: 'ครบถ้วน',
      note: '',
    };
    setDraft({ ...draft, evidenceRows: [...draft.evidenceRows, newRow] });
  };

  const updateEvidenceRow = (
    id: string,
    patch: Partial<EvidenceRow>
  ) => {
    setDraft({
      ...draft,
      evidenceRows: draft.evidenceRows.map((r) =>
        r.id === id ? { ...r, ...patch } : r
      ),
    });
  };

  const handleLocalFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const nextAtt: MediaAttachment = {
          id: `att-${Date.now()}`,
          name: file.name,
          kind: isPdf ? 'pdf' : 'image',
          url: reader.result,
          uploadedAt: new Date().toISOString().slice(0, 10),
          caption: isPdf ? 'เอกสาร PDF หลักฐาน' : 'ภาพถ่ายหลักฐานประกอบการประเมิน',
        };
        setDraft((prev) => ({
          ...prev,
          attachments: [...prev.attachments, nextAtt],
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const isAppsScriptConnected = Boolean(appsScriptUrl.trim());

  const handleDriveFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDrive(true);
    setUploadError('');
    try {
      const uploaded = await uploadFileToDrive(appsScriptUrl, file, driveFolderId);
      const isPdf = uploaded.mimeType === 'application/pdf';
      // Read local preview dataUrl for instant image display alongside Drive ID
      const previewUrl = await new Promise<string>((resolve) => {
        if (isPdf) {
          resolve(uploaded.webViewLink || 'https://drive.google.com');
          return;
        }
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === 'string' ? reader.result : uploaded.thumbnailLink || '');
        reader.readAsDataURL(file);
      });

      const nextAtt: MediaAttachment = {
        id: `att-drive-${Date.now()}`,
        name: uploaded.name,
        kind: isPdf ? 'pdf' : 'image',
        url: previewUrl,
        driveFileId: uploaded.id,
        uploadedAt: new Date().toISOString().slice(0, 10),
        caption: 'ซิงค์และจัดเก็บบน Google Drive',
      };
      setDraft((prev) => ({
        ...prev,
        attachments: [...prev.attachments, nextAtt],
      }));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'อัปโหลดไปยัง Google Drive ไม่สำเร็จ'
      );
    } finally {
      setUploadingDrive(false);
    }
  };

  const handleAddCanvaAttachment = () => {
    const normalized = normalizeCanvaUrls(canvaLinkInput);
    if (!normalized.valid) {
      setCanvaError(normalized.error || 'ลิงก์ Canva ไม่ถูกต้อง');
      return;
    }
    setCanvaError('');
    const nextTitle = canvaTitleInput.trim() || 'งานออกแบบหลักฐานจาก Canva';
    const nextAtt: MediaAttachment = {
      id: `att-canva-${Date.now()}`,
      name: nextTitle,
      kind: 'canva',
      url: normalized.viewUrl,
      embedUrl: normalized.embedUrl,
      uploadedAt: new Date().toISOString().slice(0, 10),
      caption: 'เชื่อมต่องานออกแบบและภาพหลักฐานจาก Canva',
    };
    setDraft((prev) => ({
      ...prev,
      attachments: [...prev.attachments, nextAtt],
      workspaceLinks: {
        ...prev.workspaceLinks,
        canvaUrl: prev.workspaceLinks.canvaUrl?.trim()
          ? prev.workspaceLinks.canvaUrl
          : normalized.viewUrl,
      },
    }));
    setCanvaLinkInput('');
    setCanvaTitleInput('');
  };

  const addMetric = () => {
    setDraft({
      ...draft,
      studentMetrics: [...draft.studentMetrics, { label: '', value: '' }],
    });
  };

  const updateMetric = (idx: number, field: 'label' | 'value', val: string) => {
    const next = [...draft.studentMetrics];
    next[idx] = { ...next[idx], [field]: val };
    setDraft({ ...draft, studentMetrics: next });
  };

  const removeMetric = (idx: number) => {
    setDraft({
      ...draft,
      studentMetrics: draft.studentMetrics.filter((_, i) => i !== idx),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header bar (edit.jpg mode) */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#742B90]/30 bg-[#F7F1FA] p-5 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-bold text-[#742B90]">
            โหมดแก้ไขข้อมูล (รูปแบบ edit.jpg) · {draft.domainTitle}
          </div>
          <h2 className="mt-1 text-xl font-bold text-black">
            แก้ไขหมวด: {draft.menuTitle || 'ระบุชื่อหัวข้อ'}
          </h2>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>ยกเลิก</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>บันทึกข้อมูล</span>
          </button>
        </div>
      </div>

      {/* 1. หน้าปกหัวข้อ */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="text-base font-bold text-[#742B90]">1. ข้อมูลหน้าปกหัวข้อ และรหัสฐานข้อมูล (menu_id)</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="edit-menu-title" className="block text-xs font-semibold text-black">
              ชื่อหัวข้อ / เมนู *
            </label>
            <input
              id="edit-menu-title"
              type="text"
              value={draft.menuTitle}
              onChange={(e) => setDraft({ ...draft, menuTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black focus:border-[#742B90] focus:outline-none"
            />
            {errors.menuTitle && (
              <p className="mt-1 text-xs text-red-600">{errors.menuTitle}</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="edit-menu-id" className="block text-xs font-semibold text-black">
              รหัสเมนูสำหรับฐานข้อมูล (menu_id จากชื่อเมนู) *
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="edit-menu-id"
                type="text"
                value={draft.id}
                onChange={(e) => setDraft({ ...draft, id: e.target.value })}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-black focus:border-[#742B90] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const otherIds = existingTopicIds.filter((id) => id !== topic.id);
                  const nextId = generateMenuIdFromTitle(draft.menuTitle, otherIds);
                  setDraft({ ...draft, id: nextId });
                }}
                className="rounded-lg border border-[#742B90] bg-[#F7F1FA] px-3 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#efe3f5] whitespace-nowrap"
              >
                สร้าง ID จากชื่อเมนู
              </button>
            </div>
            {errors.id && (
              <p className="mt-1 text-xs text-red-600">{errors.id}</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="edit-category-id" className="block text-xs font-semibold text-black">
              หมวดหมู่เมนู (Category)
            </label>
            <select
              id="edit-category-id"
              value={draft.domainId}
              onChange={(e) => {
                const cat = categories.find((c) => c.id === e.target.value);
                setDraft({
                  ...draft,
                  domainId: e.target.value,
                  domainTitle: cat?.title ?? draft.domainTitle,
                  indicatorCountLabel: cat?.indicatorsLabel ?? draft.indicatorCountLabel,
                });
              }}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.title} ({cat.indicatorsLabel})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="edit-academic-year" className="block text-xs font-semibold text-black">
              ปีการศึกษา *
            </label>
            <input
              id="edit-academic-year"
              type="text"
              value={draft.academicYear}
              onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black tabular-nums"
            />
            {errors.academicYear && (
              <p className="mt-1 text-xs text-red-600">{errors.academicYear}</p>
            )}
          </div>
          <div>
            <label htmlFor="edit-fiscal-year" className="block text-xs font-semibold text-black">
              ปีงบประมาณ *
            </label>
            <input
              id="edit-fiscal-year"
              type="text"
              value={draft.fiscalYear}
              onChange={(e) => setDraft({ ...draft, fiscalYear: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black tabular-nums"
            />
            {errors.fiscalYear && (
              <p className="mt-1 text-xs text-red-600">{errors.fiscalYear}</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-black">รหัสตัวชี้วัด</label>
            <input
              type="text"
              value={draft.indicatorCode}
              onChange={(e) => setDraft({ ...draft, indicatorCode: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-black">สถานะความสมบูรณ์</label>
            <select
              value={draft.status}
              onChange={(e) =>
                setDraft({ ...draft, status: e.target.value as EvidenceStatus })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
            >
              <option value="ครบถ้วน">ครบถ้วน</option>
              <option value="กำลังดำเนินการ">กำลังดำเนินการ</option>
              <option value="รอตรวจสอบ">รอตรวจสอบ</option>
            </select>
          </div>
        </div>
      </section>

      {/* 2. คำอธิบายและวัตถุประสงค์ */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <h3 className="text-base font-bold text-[#742B90]">2. คำอธิบายและวัตถุประสงค์</h3>
        <div>
          <label htmlFor="edit-description" className="block text-xs font-semibold text-black">
            คำอธิบายหัวข้อ *
          </label>
          <textarea
            id="edit-description"
            rows={3}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black focus:border-[#742B90] focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-black">รายการวัตถุประสงค์ *</label>
            <button
              type="button"
              onClick={addObjective}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#742B90] hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              เพิ่มวัตถุประสงค์
            </button>
          </div>
          {draft.objectives.map((obj, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-6 text-center font-mono text-xs text-zinc-500 tabular-nums">
                {idx + 1}.
              </span>
              <input
                type="text"
                value={obj}
                onChange={(e) => updateObjective(idx, e.target.value)}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                placeholder="ระบุวัตถุประสงค์..."
              />
              <button
                type="button"
                onClick={() => removeObjective(idx)}
                aria-label={`ลบวัตถุประสงค์ข้อ ${idx + 1}`}
                className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {errors.objectives && (
            <p className="text-xs text-red-600">{errors.objectives}</p>
          )}
        </div>
      </section>

      {/* 3. ตารางสรุปรายการหลักฐาน */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#742B90]">3. ตารางสรุปรายการหลักฐาน</h3>
          <button
            type="button"
            onClick={addEvidenceRow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#581E6E]"
          >
            <FilePlus className="h-3.5 w-3.5" />
            เพิ่มรายการหลักฐาน
          </button>
        </div>

        <div className="space-y-3">
          {draft.evidenceRows.map((ev, idx) => (
            <div
              key={ev.id}
              className="grid gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-medium text-zinc-600">
                  ชื่อรายการที่ {idx + 1}
                </label>
                <input
                  type="text"
                  value={ev.title}
                  onChange={(e) => updateEvidenceRow(ev.id, { title: e.target.value })}
                  placeholder="ชื่อเอกสารหรือหลักฐาน..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-black"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-zinc-600">ประเภท</label>
                <select
                  value={ev.fileType}
                  onChange={(e) =>
                    updateEvidenceRow(ev.id, {
                      fileType: e.target.value as EvidenceRow['fileType'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-black"
                >
                  <option value="PDF">PDF</option>
                  <option value="รูปภาพ">รูปภาพ</option>
                  <option value="Google Sheets">Google Sheets</option>
                  <option value="Google Docs">Google Docs</option>
                  <option value="Google Slides">Google Slides</option>
                  <option value="Google Drive">Google Drive</option>
                  <option value="Canva">Canva</option>
                  <option value="เอกสาร">เอกสาร</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-zinc-600">วันที่บันทึก</label>
                <input
                  type="date"
                  value={ev.recordedDate}
                  onChange={(e) => updateEvidenceRow(ev.id, { recordedDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-black tabular-nums"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-zinc-600">
                  URL ลิงก์ Drive / Sheets / Docs
                </label>
                <input
                  type="url"
                  value={ev.linkUrl}
                  onChange={(e) => updateEvidenceRow(ev.id, { linkUrl: e.target.value })}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black"
                />
              </div>
              <div className="flex items-end justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => setDeleteEvTarget(ev)}
                  aria-label={`ลบหลักฐาน ${ev.title || idx + 1}`}
                  className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. อัปโหลดรูปภาพ / PDF / เชื่อมต่อ Google Drive, Sheets, Docs, Slides และ Canva */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-base font-bold text-[#742B90]">
            4. ภาพหลักฐาน / PDF และลิงก์ Google Workspace &amp; Canva
          </h3>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA]">
              <ImagePlus className="h-4 w-4" />
              <span>อัปโหลดรูปภาพ / PDF (ในเครื่อง)</span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleLocalFileUpload}
                className="sr-only"
              />
            </label>
            <label
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white ${
                isAppsScriptConnected
                  ? 'cursor-pointer bg-[#742B90] hover:bg-[#581E6E]'
                  : 'cursor-not-allowed bg-zinc-400'
              }`}
              title={
                isAppsScriptConnected
                  ? 'อัปโหลดไปยัง Google Drive ผ่าน Apps Script ทันที'
                  : 'กรุณาตั้งค่า Web App URL ของ Apps Script ก่อนอัปโหลดขึ้น Drive'
              }
            >
              <CloudUpload className="h-4 w-4" />
              <span>{uploadingDrive ? 'กำลังอัปโหลด...' : 'อัปโหลดขึ้น Google Drive'}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={!isAppsScriptConnected || uploadingDrive}
                onChange={handleDriveFileUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* Add Canva Design Attachment */}
        <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-black">
            <Palette className="h-4 w-4 text-[#00C4CC]" />
            <span>เชื่อมต่องานออกแบบและภาพหลักฐานจาก Canva</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-12">
            <input
              type="url"
              aria-label="ลิงก์งานออกแบบ Canva"
              placeholder="วางลิงก์ Canva (เช่น https://www.canva.com/design/.../view)"
              value={canvaLinkInput}
              onChange={(e) => {
                setCanvaLinkInput(e.target.value);
                if (canvaError) setCanvaError('');
              }}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black sm:col-span-6 focus:border-[#742B90] focus:outline-none"
            />
            <input
              type="text"
              aria-label="ชื่องานออกแบบ Canva"
              placeholder="ชื่อภาพหลักฐาน / สื่อ Canva (ไม่บังคับ)"
              value={canvaTitleInput}
              onChange={(e) => setCanvaTitleInput(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black sm:col-span-4 focus:border-[#742B90] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCanvaAttachment}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#742B90] px-3 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>เพิ่มจาก Canva</span>
            </button>
          </div>
          {canvaError && <p className="text-xs text-red-600">{canvaError}</p>}
        </div>

        {uploadError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {uploadError}
          </div>
        )}

        {draft.attachments.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-3">
            {draft.attachments.map((att, idx) => (
              <div key={att.id} className="rounded-lg border border-zinc-200 p-3 space-y-2">
                {att.kind === 'image' ? (
                  <img
                    src={att.url}
                    alt={att.name}
                    className="aspect-[4/3] w-full rounded object-cover bg-zinc-100"
                  />
                ) : att.kind === 'canva' ? (
                  <div className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded bg-gradient-to-br from-[#00C4CC]/15 to-[#742B90]/15 p-3 text-center">
                    <Palette className="h-7 w-7 text-[#742B90]" />
                    <span className="line-clamp-2 text-xs font-bold text-black">{att.name}</span>
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-[#742B90] hover:underline"
                    >
                      เปิดตรวจสอบใน Canva
                    </a>
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded bg-[#F7F1FA] text-xs font-bold text-[#742B90]">
                    PDF: {att.name}
                  </div>
                )}
                <input
                  type="text"
                  value={att.caption}
                  placeholder="คำบรรยายภาพ..."
                  onChange={(e) => {
                    const next = [...draft.attachments];
                    next[idx] = { ...att, caption: e.target.value };
                    setDraft({ ...draft, attachments: next });
                  }}
                  className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-black"
                />
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setDeleteAttTarget(att)}
                    className="font-semibold text-red-600 hover:underline shrink-0"
                  >
                    ลบภาพ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-black">ลิงก์โฟลเดอร์ Google Drive</label>
            <input
              type="url"
              value={draft.workspaceLinks.driveFolderUrl}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workspaceLinks: { ...draft.workspaceLinks, driveFolderUrl: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-black">ลิงก์ Google Sheets</label>
            <input
              type="url"
              value={draft.workspaceLinks.sheetsUrl}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workspaceLinks: { ...draft.workspaceLinks, sheetsUrl: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-black">ลิงก์ Google Docs</label>
            <input
              type="url"
              value={draft.workspaceLinks.docsUrl}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workspaceLinks: { ...draft.workspaceLinks, docsUrl: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-black">ลิงก์ Google Slides</label>
            <input
              type="url"
              value={draft.workspaceLinks.slidesUrl}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workspaceLinks: { ...draft.workspaceLinks, slidesUrl: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-black">
              ลิงก์ Canva (งานออกแบบ / สื่อการสอน / อินโฟกราฟิก)
            </label>
            <input
              type="url"
              placeholder="https://www.canva.com/design/..."
              value={draft.workspaceLinks.canvaUrl ?? ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workspaceLinks: { ...draft.workspaceLinks, canvaUrl: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black"
            />
          </div>
        </div>
      </section>

      {/* 5. ผลลัพธ์ที่เกิดกับนักเรียน */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#742B90]">5. ผลลัพธ์ที่เกิดกับนักเรียน</h3>
          <button
            type="button"
            onClick={addMetric}
            className="text-xs font-semibold text-[#742B90] hover:underline"
          >
            + เพิ่มตัวเลขสถิติ
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {draft.studentMetrics.map((m, idx) => (
            <div key={idx} className="flex gap-2 rounded-lg border border-zinc-200 p-2.5">
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  placeholder="ชื่อตัวชี้วัด"
                  value={m.label}
                  onChange={(e) => updateMetric(idx, 'label', e.target.value)}
                  className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-black"
                />
                <input
                  type="text"
                  placeholder="ค่าผลลัพธ์ (เช่น 92.5%)"
                  value={m.value}
                  onChange={(e) => updateMetric(idx, 'value', e.target.value)}
                  className="w-full rounded border border-zinc-300 px-2 py-1 text-xs font-bold text-[#742B90]"
                />
              </div>
              <button
                type="button"
                onClick={() => removeMetric(idx)}
                aria-label="ลบสถิติ"
                className="self-start p-1 text-zinc-400 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <textarea
          rows={3}
          value={draft.studentOutcomes}
          onChange={(e) => setDraft({ ...draft, studentOutcomes: e.target.value })}
          placeholder="สรุปผลลัพธ์เชิงคุณภาพและเชิงปริมาณที่เกิดกับผู้เรียน..."
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
        />
      </section>

      {/* 6. การสะท้อนผลและแนวทางพัฒนาต่อยอด */}
      <section className="box-border rounded-xl border border-slate-200 bg-white p-6 text-slate-900 font-['Sarabun','Noto_Sans_Thai',sans-serif]">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="block text-xs font-medium text-slate-500">
              06. บทเรียนและการพัฒนาต่อเนื่อง
            </span>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              การสะท้อนผลและแนวทางพัฒนาต่อยอด
            </h2>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="m-0 text-xs font-semibold text-[#065f46]">
              จุดเด่นและความสำเร็จ
            </h3>
            <textarea
              rows={4}
              aria-label="จุดเด่นและความสำเร็จ"
              value={draft.reflection}
              onChange={(e) => setDraft({ ...draft, reflection: e.target.value })}
              placeholder="ระบุจุดเด่นและปัจจัยความสำเร็จของการดำเนินงานในหมวดนี้..."
              className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-[#742B90] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="m-0 text-xs font-semibold text-[#92400e]">
              สิ่งที่ควรปรับปรุงพัฒนา
            </h3>
            <textarea
              rows={4}
              aria-label="สิ่งที่ควรปรับปรุงพัฒนา"
              value={draft.improvementNotes ?? ''}
              onChange={(e) => setDraft({ ...draft, improvementNotes: e.target.value })}
              placeholder="ระบุประเด็นปัญหา อุปสรรค หรือสิ่งที่ควรปรับปรุงพัฒนา..."
              className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-[#742B90] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="m-0 text-xs font-semibold text-[#1e3a8a]">
              แนวทางพัฒนาต่อยอด
            </h3>
            <textarea
              rows={4}
              aria-label="แนวทางพัฒนาต่อยอด"
              value={draft.nextSteps}
              onChange={(e) => setDraft({ ...draft, nextSteps: e.target.value })}
              placeholder="ระบุแนวทางพัฒนาต่อยอดหรือการขยายผลในภาคเรียนถัดไป..."
              className="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-[#742B90] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Bottom sticky save bar */}
      <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-50"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#742B90] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#581E6E]"
        >
          <Save className="h-4 w-4" />
          <span>บันทึกการเปลี่ยนแปลง</span>
        </button>
      </div>

      {/* Confirm dialogs */}
      <ConfirmDialog
        open={Boolean(deleteEvTarget)}
        title="ยืนยันการลบรายการหลักฐาน"
        description={`ต้องการลบ "${deleteEvTarget?.title || 'รายการหลักฐานนี้'}" ออกจากตารางหรือไม่?`}
        confirmLabel="ลบรายการ"
        onCancel={() => setDeleteEvTarget(null)}
        onConfirm={() => {
          if (deleteEvTarget) {
            setDraft({
              ...draft,
              evidenceRows: draft.evidenceRows.filter((r) => r.id !== deleteEvTarget.id),
            });
          }
          setDeleteEvTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteAttTarget)}
        title="ยืนยันการลบไฟล์ภาพ / PDF"
        description={`ต้องการลบไฟล์ "${deleteAttTarget?.name ?? ''}" ออกจากหมวดนี้หรือไม่?`}
        confirmLabel="ลบไฟล์"
        onCancel={() => setDeleteAttTarget(null)}
        onConfirm={() => {
          if (deleteAttTarget) {
            setDraft({
              ...draft,
              attachments: draft.attachments.filter((a) => a.id !== deleteAttTarget.id),
            });
            onDeleteAttachment(deleteAttTarget);
          }
          setDeleteAttTarget(null);
        }}
      />
    </form>
  );
};
