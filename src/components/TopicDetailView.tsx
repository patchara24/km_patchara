import React, { useState } from 'react';
import {
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Maximize2,
  Palette,
  Presentation,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { KmTopic, MediaAttachment } from '../types/km';
import { ConfirmDialog } from './ConfirmDialog';

interface TopicDetailViewProps {
  topic: KmTopic;
  teacherName: string;
  isAppsScriptConnected: boolean;
  onEdit: () => void;
  onOpenSearchAssistant: () => void;
  onDeleteAttachment: (attachment: MediaAttachment) => void;
  onCreateGoogleDoc: (topic: KmTopic) => Promise<void>;
  readOnly?: boolean;
}

export const TopicDetailView: React.FC<TopicDetailViewProps> = ({
  topic,
  teacherName,
  isAppsScriptConnected,
  onEdit,
  onOpenSearchAssistant,
  onDeleteAttachment,
  onCreateGoogleDoc,
  readOnly = false,
}) => {
  const [lightboxImage, setLightboxImage] = useState<MediaAttachment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAttachment | null>(null);
  const [creatingDoc, setCreatingDoc] = useState(false);

  const handleCreateDocClick = async () => {
    setCreatingDoc(true);
    try {
      await onCreateGoogleDoc(topic);
    } finally {
      setCreatingDoc(false);
    }
  };

  return (
    <article className="space-y-7">
      {/* 1. หน้าปกหัวข้อ — ชื่อหมวด / ปีการศึกษา / ปีงบประมาณ (รูปแบบ ok1.jpg) */}
      <header className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="bg-[#742B90] px-6 py-6 text-white">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="text-xs font-medium text-white/85">
                {topic.domainTitle} ({topic.indicatorCountLabel}) · {topic.indicatorCode}
              </div>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {topic.menuTitle}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90">
                <span>ผู้รับผิดชอบ: {teacherName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">ปีการศึกษา {topic.academicYear}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">ปีงบประมาณ {topic.fiscalYear}</span>
                <span aria-hidden="true">·</span>
                <span>สถานะ: {topic.status}</span>
              </div>
            </div>

            {!readOnly && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenSearchAssistant}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>สืบค้นเกณฑ์ PA/KM</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateDocClick}
                  disabled={creatingDoc || !isAppsScriptConnected}
                  title={
                    isAppsScriptConnected
                      ? 'สร้างเอกสารรายงานใน Google Docs ผ่าน Apps Script'
                      : 'กรุณาตั้งค่า Web App URL ของ Apps Script ก่อนสร้าง Google Docs'
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-50 whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{creatingDoc ? 'กำลังสร้าง Docs...' : 'ส่งออก Google Docs'}</span>
                </button>
                <button
                  type="button"
                  onClick={onEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#742B90] hover:bg-zinc-100 whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>แก้ไขข้อมูล (edit)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. คำอธิบายและวัตถุประสงค์ */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <h3 className="text-base font-bold text-[#742B90]">01. คำอธิบายและวัตถุประสงค์</h3>
        <p className="mt-3 text-sm leading-relaxed text-zinc-800">{topic.description}</p>
        <div className="mt-5 border-t border-zinc-100 pt-4">
          <h4 className="text-xs font-bold text-black">วัตถุประสงค์การดำเนินงาน</h4>
          <ol className="mt-2.5 list-decimal space-y-2 pl-5 text-sm text-zinc-800">
            {topic.objectives.map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. ตารางสรุปรายการหลักฐาน */}
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-[#742B90]">02. ตารางสรุปรายการหลักฐาน</h3>
            <p className="text-xs text-zinc-600 tabular-nums">
              ทั้งหมด {topic.evidenceRows.length} รายการ · อัปเดตล่าสุด {topic.updatedAt}
            </p>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={onEdit}
              className="text-xs font-semibold text-[#742B90] hover:underline"
            >
              + เพิ่ม/แก้ไขหลักฐาน
            </button>
          )}
        </div>

        {topic.evidenceRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">
            {readOnly
              ? 'ยังไม่มีรายการหลักฐานในหมวดนี้'
              : 'ยังไม่มีรายการหลักฐานในหมวดนี้ คลิก “แก้ไขข้อมูล” เพื่อเพิ่มรายการหลักฐาน'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
                  <th className="w-14 px-5 py-3 text-center">ลำดับ</th>
                  <th className="px-4 py-3">รายการหลักฐาน / เอกสาร</th>
                  <th className="px-4 py-3">ประเภท</th>
                  <th className="px-4 py-3">วันที่บันทึก</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-5 py-3 text-right">เชื่อมโยงเอกสาร</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {topic.evidenceRows.map((ev, index) => (
                  <tr key={ev.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3.5 text-center font-mono text-xs text-zinc-500 tabular-nums">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-black">{ev.title}</div>
                      {ev.note && <div className="mt-0.5 text-xs text-zinc-500">{ev.note}</div>}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-zinc-700">{ev.fileType}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-600 tabular-nums">
                      {ev.recordedDate}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-black">{ev.status}</td>
                    <td className="px-5 py-3.5 text-right">
                      {ev.linkUrl ? (
                        <a
                          href={ev.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#742B90] hover:underline"
                        >
                          <span>เปิดไฟล์</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. ภาพหลักฐาน / PDF / เชื่อมต่อ Google Drive, Sheets, Docs, Slides และ Canva */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-[#742B90]">
              03. ภาพหลักฐาน · PDF · เชื่อมต่อ Google Workspace &amp; Canva
            </h3>
            <p className="text-xs text-zinc-600">
              คลังภาพหลักฐานและลิงก์เชื่อมต่อตรงไปยัง Google Drive, Sheets, Docs, Slides และ Canva
            </p>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={onEdit}
              className="text-xs font-semibold text-[#742B90] hover:underline self-start sm:self-auto"
            >
              อัปโหลด / เชื่อมต่อ Canva
            </button>
          )}
        </div>

        {/* Workspace & Canva Direct Links Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <a
            href={topic.workspaceLinks.driveFolderUrl || 'https://drive.google.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
          >
            <span className="flex items-center gap-2.5">
              <FolderOpen className="h-4 w-4 text-[#742B90]" />
              Google Drive
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </a>
          <a
            href={topic.workspaceLinks.sheetsUrl || 'https://sheets.google.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
          >
            <span className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 text-[#742B90]" />
              Google Sheets
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </a>
          <a
            href={topic.workspaceLinks.docsUrl || 'https://docs.google.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
          >
            <span className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-[#742B90]" />
              Google Docs
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </a>
          <a
            href={topic.workspaceLinks.slidesUrl || 'https://slides.google.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
          >
            <span className="flex items-center gap-2.5">
              <Presentation className="h-4 w-4 text-[#742B90]" />
              Google Slides
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </a>
          <a
            href={topic.workspaceLinks.canvaUrl || 'https://www.canva.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
          >
            <span className="flex items-center gap-2.5">
              <Palette className="h-4 w-4 text-[#00C4CC]" />
              Canva
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </a>
        </div>

        {/* Media gallery */}
        {topic.attachments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center text-xs text-zinc-500">
            ยังไม่มีภาพหลักฐาน ไฟล์ PDF หรือลิงก์ Canva ในหมวดนี้
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topic.attachments.map((att) => (
              <div
                key={att.id}
                className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
              >
                {att.kind === 'image' ? (
                  <div className="relative aspect-[4/3] bg-zinc-100">
                    <img
                      src={att.url}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setLightboxImage(att)}
                      aria-label={`ขยายภาพ ${att.name}`}
                      className="absolute bottom-2 right-2 rounded-lg bg-black/70 p-1.5 text-white hover:bg-black"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : att.kind === 'canva' ? (
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-[#00C4CC]/10 to-[#742B90]/10">
                    <iframe
                      src={att.embedUrl || att.url}
                      title={att.name}
                      loading="lazy"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#742B90] shadow-sm hover:bg-white"
                      >
                        <span>เปิดใน Canva</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setLightboxImage(att)}
                        aria-label={`ขยายดู ${att.name}`}
                        className="rounded-lg bg-black/75 p-1.5 text-white hover:bg-black"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] flex-col items-center justify-center bg-[#F7F1FA] p-4 text-center">
                    <FileText className="h-10 w-10 text-[#742B90]" />
                    <span className="mt-2 text-xs font-semibold text-black">{att.name}</span>
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 text-xs font-semibold text-[#742B90] hover:underline"
                    >
                      เปิดไฟล์ PDF
                    </a>
                  </div>
                )}
                <div className="flex items-start justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-black">{att.name}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11px] text-zinc-600">
                      {att.caption || att.uploadedAt}
                    </div>
                  </div>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(att)}
                      aria-label={`ลบภาพ ${att.name}`}
                      className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. ผลลัพธ์ที่เกิดกับนักเรียน */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <h3 className="text-base font-bold text-[#742B90]">04. ผลลัพธ์ที่เกิดกับนักเรียน</h3>
        {topic.studentMetrics.length > 0 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {topic.studentMetrics.map((m, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-zinc-200 bg-[#F7F1FA] px-4 py-3"
              >
                <div className="text-xs text-zinc-600">{m.label}</div>
                <div className="mt-1 text-xl font-bold text-[#742B90] tabular-nums">{m.value}</div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-sm leading-relaxed text-zinc-800">{topic.studentOutcomes}</p>
      </section>

      {/* 05. บทเรียนและการพัฒนาต่อเนื่อง */}
      <section className="box-border rounded-xl border border-slate-200 bg-white p-6 text-slate-900 font-['Sarabun','Noto_Sans_Thai',sans-serif]">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="block text-xs font-medium text-slate-500">
              05. บทเรียนและการพัฒนาต่อเนื่อง
            </span>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              การสะท้อนผลและแนวทางพัฒนาต่อยอด
            </h2>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={onEdit}
              className="text-xs font-semibold text-[#742B90] hover:underline"
            >
              แก้ไขข้อมูลส่วนนี้
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="m-0 text-xs font-semibold text-[#065f46]">
              จุดเด่นและความสำเร็จ
            </h3>
            <p
              className={`mt-2 text-sm leading-relaxed whitespace-pre-line ${
                topic.reflection?.trim() ? 'text-slate-700' : 'text-slate-400'
              }`}
            >
              {topic.reflection?.trim()
                ? topic.reflection
                : 'ระบุจุดเด่นและปัจจัยความสำเร็จของการดำเนินงานในหมวดนี้...'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="m-0 text-xs font-semibold text-[#92400e]">
              สิ่งที่ควรปรับปรุงพัฒนา
            </h3>
            <p
              className={`mt-2 text-sm leading-relaxed whitespace-pre-line ${
                topic.improvementNotes?.trim() ? 'text-slate-700' : 'text-slate-400'
              }`}
            >
              {topic.improvementNotes?.trim()
                ? topic.improvementNotes
                : 'ระบุประเด็นปัญหา อุปสรรค หรือสิ่งที่ควรปรับปรุงพัฒนา...'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="m-0 text-xs font-semibold text-[#1e3a8a]">
              แนวทางพัฒนาต่อยอด
            </h3>
            <p
              className={`mt-2 text-sm leading-relaxed whitespace-pre-line ${
                topic.nextSteps?.trim() ? 'text-slate-700' : 'text-slate-400'
              }`}
            >
              {topic.nextSteps?.trim()
                ? topic.nextSteps
                : 'ระบุแนวทางพัฒนาต่อยอดหรือการขยายผลในภาคเรียนถัดไป...'}
            </p>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-xl bg-white">
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-bold text-black">
                {lightboxImage.kind === 'canva' ? (
                  <Palette className="h-4 w-4 text-[#00C4CC]" />
                ) : (
                  <ImageIcon className="h-4 w-4 text-[#742B90]" />
                )}
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-2">
                {lightboxImage.kind === 'canva' && (
                  <a
                    href={lightboxImage.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#742B90] px-2.5 py-1 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA]"
                  >
                    <span>เปิดใน Canva</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="ปิดภาพขยาย"
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-black"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            {lightboxImage.kind === 'canva' ? (
              <iframe
                src={lightboxImage.embedUrl || lightboxImage.url}
                title={lightboxImage.name}
                allowFullScreen
                className="h-[70vh] w-full border-0 bg-zinc-50"
              />
            ) : (
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-[75vh] w-full object-contain bg-zinc-950"
              />
            )}
            {lightboxImage.caption && (
              <div className="px-4 py-3 text-xs text-zinc-700">{lightboxImage.caption}</div>
            )}
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบไฟล์หลักฐาน"
        description={`ต้องการลบไฟล์ "${deleteTarget?.name ?? ''}"${
          deleteTarget?.driveFileId ? ' (รวมถึงไฟล์บน Google Drive)' : ''
        } หรือไม่?`}
        confirmLabel="ลบไฟล์"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteAttachment(deleteTarget);
          }
          setDeleteTarget(null);
        }}
      />
    </article>
  );
};
