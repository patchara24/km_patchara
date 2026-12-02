import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { KmDatabaseState, NavSection, ScheduleSlot, WorkloadItem } from '../types/km';
import { computeDashboardMetrics } from '../utils/kmLogic';
import { ConfirmDialog } from './ConfirmDialog';

interface DashboardViewProps {
  state: KmDatabaseState;
  onSelectTopic: (topicId: string) => void;
  onNavigate: (section: NavSection) => void;
  onUpdateBanner: (dataUrl: string) => void;
  readOnly?: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onSelectTopic,
  onNavigate,
  onUpdateBanner,
  readOnly = false,
}) => {
  const metrics = computeDashboardMetrics(state);
  const recentTopics = [...state.topics]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateBanner(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-8">
      {/* Banner (head1024.jpg) */}
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="relative min-h-[270px] w-full bg-zinc-900 sm:h-64">
          <img
            src={state.headerBannerUrl}
            alt="ภาพส่วนหัวระบบ KM โรงเรียนนครสวรรค์ (head1024.jpg)"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/25" />
          <div className="absolute bottom-0 left-0 right-0 flex flex-col justify-between gap-4 p-6 text-white sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-medium text-white/85">
                โรงเรียนนครสวรรค์ · กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                ระบบจัดการความรู้ (KM) ครู คศ.3
              </h2>
              <p className="mt-1 text-sm text-white/90">
                {state.profile.fullName} · {state.profile.academicStanding}
              </p>
            </div>
            {!readOnly && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white/95 px-3.5 py-2 text-xs font-semibold text-black hover:bg-white shrink-0">
                <ImagePlus className="h-4 w-4 text-[#742B90]" />
                <span>เปลี่ยนภาพหัวเว็บ (head1024.jpg)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </div>

        {/* Full-width KPI strip below hero */}
        <div className="grid grid-cols-2 divide-y divide-zinc-200 border-t border-zinc-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <div className="text-xs font-medium text-zinc-500">โครงสร้างหมวดหมู่และเมนู</div>
            <div className="mt-1 text-2xl font-bold text-black tabular-nums">
              {metrics.domainStats.length} หมวดหมู่
            </div>
            <div className="mt-0.5 text-xs text-zinc-600 tabular-nums">
              ทั้งหมด {metrics.totalMenus} เมนูในฐานข้อมูล
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-zinc-500">ความสมบูรณ์คลัง KM</div>
            <div className="mt-1 text-2xl font-bold text-[#742B90] tabular-nums">
              {metrics.completionPercent}%
            </div>
            <div className="mt-0.5 text-xs text-zinc-600 tabular-nums">
              เสร็จสมบูรณ์ {metrics.completedMenus} / {metrics.totalMenus} เมนู
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-zinc-500">รายการหลักฐานทั้งหมด</div>
            <div className="mt-1 text-2xl font-bold text-black tabular-nums">
              {metrics.totalEvidenceRows} รายการ
            </div>
            <div className="mt-0.5 text-xs text-zinc-600 tabular-nums">
              ภาพและไฟล์แนบ {metrics.totalAttachments} ไฟล์
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-zinc-500">ภาระงานรวมต่อสัปดาห์</div>
            <div className="mt-1 text-2xl font-bold text-black tabular-nums">
              {metrics.totalTeachingHours} ชม.
            </div>
            <div className="mt-0.5 text-xs text-zinc-600">ตามตารางสอนและงานพิเศษ</div>
          </div>
        </div>
      </section>

      {/* Dynamic Categories Overview */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-black">
              โครงสร้างหมวดหมู่และเมนู ({metrics.domainStats.length} หมวดหมู่ · {metrics.totalMenus} เมนู)
            </h3>
            <p className="text-sm text-zinc-600">
              {readOnly
                ? 'คลิกที่แต่ละเมนูเพื่อเปิดดูรายงานและเอกสารหลักฐาน'
                : 'คลิกที่แต่ละเมนูเพื่อเปิดดูรายงาน หรือไปที่จัดการฐานข้อมูลเพื่อเพิ่ม ลบ แก้ไขหมวดหมู่และเมนู'}
            </p>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => onNavigate('database-xlsx')}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-black hover:border-[#742B90] hover:text-[#742B90] whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>จัดการฐานข้อมูล Google Sheets (6 ชีต)</span>
            </button>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {metrics.domainStats.map((dom) => {
            const items = state.topics.filter((t) => t.domainId === dom.domainId);
            return (
              <div
                key={dom.domainId}
                className="flex flex-col rounded-xl border border-zinc-200 bg-white"
              >
                <div className="border-b border-zinc-200 bg-[#F7F1FA] px-5 py-4">
                  <div className="text-xs font-semibold text-[#742B90]">
                    {dom.indicatorsLabel} · {dom.menuCount} เมนู · {dom.evidenceCount} หลักฐาน
                  </div>
                  <h4 className="mt-1 text-base font-bold text-black">{dom.title}</h4>
                </div>
                {items.length === 0 ? (
                  <div className="p-5 text-center text-xs text-zinc-500">
                    ยังไม่มีเมนูในหมวดหมู่นี้
                  </div>
                ) : (
                  <ul className="divide-y divide-zinc-100 p-2">
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onSelectTopic(item.id)}
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-zinc-50"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-black">{item.menuTitle}</div>
                            <div className="text-xs text-zinc-500">
                              <span className="font-mono text-[11px]">{item.id}</span> ·{' '}
                              {item.evidenceRows.length} หลักฐาน · {item.status}
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Updates + Quick Shortcuts */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white lg:col-span-2">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h3 className="text-base font-bold text-black">หมวดหัวข้อที่อัปเดตล่าสุด</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="px-5 py-3">หมวดหัวข้อ</th>
                  <th className="px-4 py-3">ด้าน</th>
                  <th className="px-4 py-3 text-right">หลักฐาน</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-5 py-3 text-right">วันที่แก้ไข</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recentTopics.map((topic) => (
                  <tr key={topic.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className="font-semibold text-[#742B90] hover:underline text-left"
                      >
                        {topic.menuTitle}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{topic.indicatorCode}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-mono text-xs text-black">
                      {topic.evidenceRows.length}
                    </td>
                    <td className="px-4 py-3 text-xs text-black">{topic.status}</td>
                    <td className="px-5 py-3 text-right tabular-nums font-mono text-xs text-zinc-500">
                      {topic.updatedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5">
          <div>
            <h3 className="text-base font-bold text-black">ทางลัดเชื่อมต่อระบบ</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600">
              จัดการตารางสอน ภาระงาน ฐานข้อมูล 6 ชีต และซิงค์ข้อมูล Google Sheets / Drive
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('home-schedule')}
                className="flex w-full items-center justify-between rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm font-medium text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
              >
                <span className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-[#742B90]" />
                  ตารางสอน
                </span>
                <ArrowRight className="h-4 w-4 text-zinc-400" />
              </button>
              {!readOnly && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('database-xlsx')}
                    className="flex w-full items-center justify-between rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm font-medium text-black hover:border-[#742B90] hover:bg-[#F7F1FA]"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileSpreadsheet className="h-4 w-4 text-[#742B90]" />
                      จัดการฐานข้อมูล Google Sheets (6 ชีต)
                    </span>
                    <ArrowRight className="h-4 w-4 text-zinc-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('workspace-sync')}
                    className="flex w-full items-center justify-between rounded-lg bg-[#742B90] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#581E6E]"
                  >
                    <span>ซิงค์ Google Sheets &amp; Drive</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="mt-5 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
            {readOnly
              ? 'โหมดเผยแพร่สำหรับผู้เยี่ยมชม (อ่านอย่างเดียว)'
              : `ซิงค์ล่าสุด: ${state.sync.lastSyncedAt || 'ยังไม่เคยซิงค์กับ Google Sheets'}`}
          </div>
        </div>
      </section>
    </div>
  );
};

interface ScheduleViewProps {
  state: KmDatabaseState;
  onUpdateSchedule: (slots: ScheduleSlot[]) => void;
  onUpdateScheduleImage: (dataUrl: string) => void;
  readOnly?: boolean;
}

const DAYS: ScheduleSlot['day'][] = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];
const PERIODS = [
  { num: 1, time: '08:30–09:20' },
  { num: 2, time: '09:20–10:10' },
  { num: 3, time: '10:20–11:10' },
  { num: 4, time: '11:10–12:00' },
  { num: 5, time: '12:50–13:40' },
  { num: 6, time: '13:40–14:30' },
  { num: 7, time: '14:40–15:30' },
  { num: 8, time: '15:30–16:20' },
];

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  state,
  onUpdateSchedule,
  onUpdateScheduleImage,
  readOnly = false,
}) => {
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [formError, setFormError] = useState('');

  const getSlot = (day: ScheduleSlot['day'], period: number) =>
    state.schedule.find((s) => s.day === day && s.period === period);

  const openEditCell = (day: ScheduleSlot['day'], period: number, timeRange: string) => {
    const existing = getSlot(day, period);
    setFormError('');
    setEditingSlot(
      existing ?? {
        id: `sc-${Date.now()}`,
        day,
        period,
        timeRange,
        subjectCode: '',
        subjectName: '',
        classroom: '',
        room: '',
        isActivity: false,
      }
    );
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    if (!editingSlot.subjectCode.trim() || !editingSlot.subjectName.trim()) {
      setFormError('กรุณาระบุรหัสวิชาและชื่อวิชา');
      return;
    }
    const filtered = state.schedule.filter(
      (s) => !(s.day === editingSlot.day && s.period === editingSlot.period)
    );
    onUpdateSchedule([...filtered, editingSlot]);
    setEditingSlot(null);
  };

  const handleClearSlot = () => {
    if (!editingSlot) return;
    onUpdateSchedule(
      state.schedule.filter(
        (s) => !(s.day === editingSlot.day && s.period === editingSlot.period)
      )
    );
    setEditingSlot(null);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateScheduleImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold text-[#742B90]">
            PROFILE · ตารางสอนภาคเรียนที่ 1–2 / 2568
          </div>
          <h2 className="mt-1 text-2xl font-bold text-black">
            ตารางสอน {state.profile.fullName}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {readOnly
              ? 'ตารางปฏิบัติการสอนและกิจกรรมพัฒนาผู้เรียน (แสดงผลแบบอ่านอย่างเดียว)'
              : 'คลิกที่ช่องคาบเรียนใดก็ได้เพื่อเพิ่มหรือแก้ไขรายวิชา หรือแนบภาพต้นฉบับตารางสอน'}
          </p>
        </div>

        {!readOnly && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#742B90] bg-white px-4 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA] whitespace-nowrap shrink-0">
            <Upload className="h-4 w-4" />
            <span>แนบไฟล์ภาพตารางสอน</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" />
          </label>
        )}
      </div>

      {/* Optional attached schedule image preview */}
      {state.scheduleReferenceUrl && (
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-black">ภาพอ้างอิงตารางสอน</span>
            {!readOnly && (
              <button
                type="button"
                onClick={() => onUpdateScheduleImage('')}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                นำภาพอ้างอิงออก
              </button>
            )}
          </div>
          <img
            src={state.scheduleReferenceUrl}
            alt="ตารางสอนต้นฉบับ 2.jpg"
            className="max-h-96 w-full rounded-lg border border-zinc-200 object-contain bg-zinc-50"
          />
        </div>
      )}

      {/* Structured 2.jpg Timetable Grid */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full min-w-[980px] border-collapse text-xs">
          <thead>
            <tr className="bg-[#742B90] text-white">
              <th className="w-24 border-r border-white/20 px-3 py-3 text-left font-semibold whitespace-nowrap">
                วัน / คาบ
              </th>
              {PERIODS.map((p) => (
                <th
                  key={p.num}
                  className="border-r border-white/20 px-2 py-3 text-center font-semibold last:border-r-0"
                >
                  <div className="tabular-nums whitespace-nowrap">คาบที่ {p.num}</div>
                  <div className="mt-0.5 font-mono text-[11px] font-normal text-white/85 tabular-nums whitespace-nowrap">
                    {p.time}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {DAYS.map((day) => (
              <tr key={day} className="divide-x divide-zinc-200">
                <td className="bg-zinc-50 px-3 py-4 font-bold text-black whitespace-nowrap">{day}</td>
                {PERIODS.map((p) => {
                  const slot = getSlot(day, p.num);
                  return (
                    <td key={p.num} className="p-1.5 align-top">
                      {readOnly ? (
                        <div
                          className={`flex min-h-[86px] w-full flex-col justify-between rounded-lg p-2 text-left ${
                            slot
                              ? slot.isActivity
                                ? 'border border-zinc-300 bg-zinc-100 text-black'
                                : 'border border-[#742B90]/25 bg-[#F7F1FA] text-black'
                              : 'border border-dashed border-zinc-200 bg-white text-zinc-300'
                          }`}
                        >
                          {slot ? (
                            <>
                              <div className="font-mono text-[11px] font-bold text-[#742B90] truncate">
                                {slot.subjectCode}
                              </div>
                              <div className="line-clamp-2 text-[11px] font-medium leading-snug text-black">
                                {slot.subjectName}
                              </div>
                              <div className="flex items-center justify-between gap-1 text-[10px] text-zinc-600 tabular-nums">
                                <span className="truncate">{slot.classroom}</span>
                                <span className="shrink-0">{slot.room}</span>
                              </div>
                            </>
                          ) : (
                            <span className="m-auto text-[11px]">—</span>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditCell(day, p.num, p.time)}
                          title={slot ? `${slot.subjectCode} ${slot.subjectName}` : 'เพิ่มคาบเรียน'}
                          className={`flex min-h-[86px] w-full flex-col justify-between rounded-lg p-2 text-left transition-colors ${
                            slot
                              ? slot.isActivity
                                ? 'border border-zinc-300 bg-zinc-100 text-black hover:border-[#742B90]'
                                : 'border border-[#742B90]/25 bg-[#F7F1FA] text-black hover:border-[#742B90]'
                              : 'border border-dashed border-zinc-200 bg-white text-zinc-400 hover:border-[#742B90] hover:text-[#742B90]'
                          }`}
                        >
                          {slot ? (
                            <>
                              <div className="font-mono text-[11px] font-bold text-[#742B90] truncate">
                                {slot.subjectCode}
                              </div>
                              <div className="line-clamp-2 text-[11px] font-medium leading-snug text-black">
                                {slot.subjectName}
                              </div>
                              <div className="flex items-center justify-between gap-1 text-[10px] text-zinc-600 tabular-nums">
                                <span className="truncate">{slot.classroom}</span>
                                <span className="shrink-0">{slot.room}</span>
                              </div>
                            </>
                          ) : (
                            <span className="m-auto text-[11px]">+ เพิ่มคาบ</span>
                          )}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit cell modal */}
      {editingSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveSlot}
            className="w-full max-w-md space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
          >
            <h3 className="text-base font-bold text-black">
              แก้ไขตารางสอน · วัน{editingSlot.day} คาบที่ {editingSlot.period} ({editingSlot.timeRange})
            </h3>
            {formError && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{formError}</div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700">รหัสวิชา / กิจกรรม</label>
                <input
                  type="text"
                  value={editingSlot.subjectCode}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, subjectCode: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">ห้องเรียน</label>
                <input
                  type="text"
                  value={editingSlot.room}
                  onChange={(e) => setEditingSlot({ ...editingSlot, room: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">ชื่อรายวิชา / กิจกรรม</label>
              <input
                type="text"
                value={editingSlot.subjectName}
                onChange={(e) =>
                  setEditingSlot({ ...editingSlot, subjectName: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700">ชั้นเรียน</label>
                <input
                  type="text"
                  value={editingSlot.classroom}
                  onChange={(e) => setEditingSlot({ ...editingSlot, classroom: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-medium text-black">
                  <input
                    type="checkbox"
                    checked={Boolean(editingSlot.isActivity)}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, isActivity: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#742B90]"
                  />
                  คาบกิจกรรม / PLC
                </label>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleClearSlot}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                ลบคาบนี้
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-black"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
                >
                  บันทึก
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

interface WorkloadViewProps {
  workload: WorkloadItem[];
  onUpdateWorkload: (items: WorkloadItem[]) => void;
  readOnly?: boolean;
}

export const WorkloadView: React.FC<WorkloadViewProps> = ({
  workload,
  onUpdateWorkload,
  readOnly = false,
}) => {
  const [newCategory, setNewCategory] = useState('1. งานสอนตามตารางสอน');
  const [newTitle, setNewTitle] = useState('');
  const [newHours, setNewHours] = useState('2');
  const [newDetail, setNewDetail] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<WorkloadItem | null>(null);

  const totalHours = workload.reduce((sum, item) => sum + item.hoursPerWeek, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setError('กรุณาระบุชื่องานในภาระงาน');
      return;
    }
    const hrs = Number(newHours);
    if (Number.isNaN(hrs) || hrs <= 0) {
      setError('กรุณาระบุจำนวนชั่วโมงต่อสัปดาห์ให้ถูกต้อง');
      return;
    }
    setError('');
    onUpdateWorkload([
      ...workload,
      {
        id: `wl-${Date.now()}`,
        category: newCategory,
        taskTitle: newTitle.trim(),
        hoursPerWeek: hrs,
        detail: newDetail.trim() || '-',
      },
    ]);
    setNewTitle('');
    setNewDetail('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold text-[#742B90]">PROFILE · ภาระงานครู คศ.3</div>
          <h2 className="mt-1 text-2xl font-bold text-black">
            สรุปภาระงานตามมาตรฐานตำแหน่ง (ก.ค.ศ.)
          </h2>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-[#F7F1FA] px-4 py-2 text-sm font-bold text-[#742B90] tabular-nums">
          <Clock className="h-4 w-4" />
          <span>รวม {totalHours} ชั่วโมง / สัปดาห์</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700">
              <th className="px-5 py-3">หมวดภาระงาน</th>
              <th className="px-4 py-3">รายการปฏิบัติงาน</th>
              <th className="px-4 py-3">รายละเอียด</th>
              <th className="px-4 py-3 text-right">ชม./สัปดาห์</th>
              {!readOnly && <th className="px-4 py-3 text-right">จัดการ</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {workload.map((item) => (
              <tr key={item.id} className="hover:bg-zinc-50">
                <td className="px-5 py-3.5 font-medium text-[#742B90]">{item.category}</td>
                <td className="px-4 py-3.5 font-semibold text-black">{item.taskTitle}</td>
                <td className="px-4 py-3.5 text-xs text-zinc-600">{item.detail}</td>
                <td className="px-4 py-3.5 text-right font-mono font-semibold text-black tabular-nums">
                  {item.hoursPerWeek}
                </td>
                {!readOnly && (
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`ลบภาระงาน ${item.taskTitle}`}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!readOnly && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
        >
        <h3 className="text-sm font-bold text-black">เพิ่มรายการภาระงาน</h3>
        {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
          >
            <option>1. งานสอนตามตารางสอน</option>
            <option>2. งานส่งเสริมและสนับสนุนการจัดการเรียนรู้</option>
            <option>3. งานพัฒนาตนเองและวิชาชีพ (PLC)</option>
            <option>4. งานตอบสนองนโยบายและจุดเน้นโรงเรียน</option>
          </select>
          <input
            type="text"
            placeholder="ชื่องาน / รายวิชา"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
          />
          <input
            type="text"
            placeholder="รายละเอียดเพิ่มเติม"
            value={newDetail}
            onChange={(e) => setNewDetail(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              step="0.5"
              value={newHours}
              onChange={(e) => setNewHours(e.target.value)}
              className="w-24 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
            >
              <Plus className="h-4 w-4" />
              เพิ่ม
            </button>
          </div>
        </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบรายการภาระงาน"
        description={`ต้องการลบรายการ "${deleteTarget?.taskTitle ?? ''}" ออกจากตารางภาระงานหรือไม่?`}
        confirmLabel="ลบรายการ"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onUpdateWorkload(workload.filter((w) => w.id !== deleteTarget.id));
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
