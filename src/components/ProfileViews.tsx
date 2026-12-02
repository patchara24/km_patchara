import React, { useState } from 'react';
import { Briefcase, BookOpen, Check, Edit3, Mail, Phone, Plus, Trash2, Upload } from 'lucide-react';
import { CareerRecord, TaughtSubject, TeacherProfile } from '../types/km';
import { ConfirmDialog } from './ConfirmDialog';

interface ProfileViewsProps {
  mode: 'personal' | 'career' | 'subjects';
  profile: TeacherProfile;
  onUpdateProfile: (next: TeacherProfile) => void;
  readOnly?: boolean;
}

export const ProfileViews: React.FC<ProfileViewsProps> = ({
  mode,
  profile,
  onUpdateProfile,
  readOnly = false,
}) => {
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [draft, setDraft] = useState<TeacherProfile>(profile);
  const [savedNotice, setSavedNotice] = useState('');

  // Career add form
  const [careerPeriod, setCareerPeriod] = useState('');
  const [careerPos, setCareerPos] = useState('');
  const [careerDept, setCareerDept] = useState('');
  const [careerSchool, setCareerSchool] = useState('โรงเรียนนครสวรรค์');
  const [deleteCareer, setDeleteCareer] = useState<CareerRecord | null>(null);

  // Subject add form
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subGrade, setSubGrade] = useState('');
  const [subCredits, setSubCredits] = useState('1.0');
  const [subHours, setSubHours] = useState('2');
  const [deleteSub, setDeleteSub] = useState<TaughtSubject | null>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const updated = { ...profile, avatarUrl: reader.result };
        setDraft(updated);
        onUpdateProfile(updated);
      }
    };
    reader.readAsDataURL(file);
  };

  if (mode === 'personal') {
    const handleSavePersonal = (e: React.FormEvent) => {
      e.preventDefault();
      if (!draft.fullName.trim()) return;
      onUpdateProfile(draft);
      setEditingPersonal(false);
      setSavedNotice('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
      setTimeout(() => setSavedNotice(''), 3000);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold text-[#742B90]">PROFILE · ประวัติส่วนตัว</div>
            <h2 className="mt-1 text-2xl font-bold text-black">{profile.fullName}</h2>
            <p className="mt-0.5 text-sm text-zinc-600">
              {profile.academicStanding} · {profile.schoolName}
            </p>
          </div>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                setDraft(profile);
                setEditingPersonal(!editingPersonal);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#742B90] px-4 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA] whitespace-nowrap shrink-0"
            >
              <Edit3 className="h-4 w-4" />
              <span>{editingPersonal ? 'ยกเลิกการแก้ไข' : 'แก้ไขประวัติส่วนตัว'}</span>
            </button>
          )}
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            <Check className="h-4 w-4" />
            {savedNotice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center">
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="mx-auto h-44 w-44 rounded-xl border border-zinc-200 object-cover"
            />
            {!readOnly && (
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-black hover:border-[#742B90] hover:text-[#742B90]">
                <Upload className="h-3.5 w-3.5" />
                <span>อัปโหลดรูปโปรไฟล์ใหม่</span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="sr-only" />
              </label>
            )}
            <h3 className="mt-4 text-lg font-bold text-black">{profile.fullName}</h3>
            <p className="text-sm font-medium text-[#742B90]">{profile.academicStanding}</p>
            <p className="mt-1 text-xs text-zinc-600">{profile.subjectGroup}</p>
            <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 text-left text-xs text-zinc-700">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#742B90]" />
                <span>{profile.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#742B90]" />
                <span className="tabular-nums">{profile.phone}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-6 lg:col-span-2">
            {!readOnly && editingPersonal ? (
              <form onSubmit={handleSavePersonal} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700">ชื่อ-นามสกุล</label>
                    <input
                      type="text"
                      value={draft.fullName}
                      onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700">วิทยฐานะ</label>
                    <input
                      type="text"
                      value={draft.academicStanding}
                      onChange={(e) => setDraft({ ...draft, academicStanding: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700">กลุ่มสาระการเรียนรู้</label>
                    <input
                      type="text"
                      value={draft.subjectGroup}
                      onChange={(e) => setDraft({ ...draft, subjectGroup: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700">อีเมลติดต่อ</label>
                    <input
                      type="email"
                      value={draft.email}
                      onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">สังกัด</label>
                  <input
                    type="text"
                    value={draft.affiliation}
                    onChange={(e) => setDraft({ ...draft, affiliation: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    วุฒิการศึกษา (บรรทัดละ 1 รายการ)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.education.join('\n')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        education: e.target.value.split('\n').filter(Boolean),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">คติประจำใจในการสอน</label>
                  <textarea
                    rows={2}
                    value={draft.motto}
                    onChange={(e) => setDraft({ ...draft, motto: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPersonal(false)}
                    className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-black"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#742B90] px-5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
                  >
                    บันทึกข้อมูล
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-bold text-[#742B90]">ข้อมูลตำแหน่งและสังกัด</h4>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3">
                      <dt className="text-xs text-zinc-500">สถานศึกษา</dt>
                      <dd className="mt-0.5 font-semibold text-black">{profile.schoolName}</dd>
                    </div>
                    <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3">
                      <dt className="text-xs text-zinc-500">สังกัด</dt>
                      <dd className="mt-0.5 font-semibold text-black">{profile.affiliation}</dd>
                    </div>
                    <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3">
                      <dt className="text-xs text-zinc-500">ตำแหน่ง</dt>
                      <dd className="mt-0.5 font-semibold text-black">
                        {profile.position} · {profile.academicStanding}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3">
                      <dt className="text-xs text-zinc-500">กลุ่มสาระการเรียนรู้</dt>
                      <dd className="mt-0.5 font-semibold text-black">{profile.subjectGroup}</dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-[#742B90]">ประวัติการศึกษา</h4>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-zinc-800">
                    {profile.education.map((edu, idx) => (
                      <li key={idx}>{edu}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-zinc-200 bg-[#F7F1FA] p-4">
                  <div className="text-xs font-semibold text-[#742B90]">
                    อุดมการณ์และคติประจำใจในการจัดการเรียนรู้
                  </div>
                  <p className="mt-1 text-sm font-medium text-black">“{profile.motto}”</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'career') {
    const handleAddCareer = (e: React.FormEvent) => {
      e.preventDefault();
      if (!careerPeriod.trim() || !careerPos.trim()) return;
      onUpdateProfile({
        ...profile,
        careerHistory: [
          {
            id: `car-${Date.now()}`,
            period: careerPeriod.trim(),
            position: careerPos.trim(),
            department: careerDept.trim() || profile.subjectGroup,
            school: careerSchool.trim() || profile.schoolName,
          },
          ...profile.careerHistory,
        ],
      });
      setCareerPeriod('');
      setCareerPos('');
      setCareerDept('');
    };

    return (
      <div className="space-y-6">
        <div className="border-b border-zinc-200 pb-4">
          <div className="text-xs font-semibold text-[#742B90]">PROFILE · ประวัติการทำงาน</div>
          <h2 className="mt-1 text-2xl font-bold text-black">
            ประวัติการรับราชการและวิทยฐานะ · {profile.fullName}
          </h2>
        </div>

        <div className="space-y-4">
          {profile.careerHistory.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F7F1FA] text-[#742B90]">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#742B90] tabular-nums">
                    {item.period}
                  </div>
                  <h3 className="mt-0.5 text-base font-bold text-black">{item.position}</h3>
                  <p className="mt-1 text-sm text-zinc-600">
                    {item.department} · {item.school}
                  </p>
                </div>
              </div>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setDeleteCareer(item)}
                  aria-label={`ลบประวัติ ${item.position}`}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {!readOnly && (
          <form
            onSubmit={handleAddCareer}
            className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3"
          >
          <h3 className="text-sm font-bold text-black">เพิ่มประวัติการทำงาน</h3>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="ช่วงปี (เช่น พ.ศ. 2566–ปัจจุบัน)"
              value={careerPeriod}
              onChange={(e) => setCareerPeriod(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
              required
            />
            <input
              type="text"
              placeholder="ตำแหน่ง / วิทยฐานะ"
              value={careerPos}
              onChange={(e) => setCareerPos(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
              required
            />
            <input
              type="text"
              placeholder="กลุ่มสาระฯ / ฝ่ายงาน"
              value={careerDept}
              onChange={(e) => setCareerDept(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="สถานศึกษา"
                value={careerSchool}
                onChange={(e) => setCareerSchool(e.target.value)}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
              >
                <Plus className="h-4 w-4" />
                เพิ่ม
              </button>
            </div>
          </div>
          </form>
        )}

        <ConfirmDialog
          open={Boolean(deleteCareer)}
          title="ยืนยันการลบประวัติการทำงาน"
          description={`ต้องการลบรายการ "${deleteCareer?.position ?? ''}" หรือไม่?`}
          onCancel={() => setDeleteCareer(null)}
          onConfirm={() => {
            if (deleteCareer) {
              onUpdateProfile({
                ...profile,
                careerHistory: profile.careerHistory.filter((c) => c.id !== deleteCareer.id),
              });
            }
            setDeleteCareer(null);
          }}
        />
      </div>
    );
  }

  // mode === 'subjects'
  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subCode.trim() || !subName.trim()) return;
    onUpdateProfile({
      ...profile,
      taughtSubjects: [
        ...profile.taughtSubjects,
        {
          id: `sub-${Date.now()}`,
          code: subCode.trim(),
          name: subName.trim(),
          gradeLevel: subGrade.trim() || 'ม.4',
          credits: Number(subCredits) || 1.0,
          hoursPerWeek: Number(subHours) || 2,
          semester: 'ภาคเรียนที่ 1–2 / 2568',
        },
      ],
    });
    setSubCode('');
    setSubName('');
    setSubGrade('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="text-xs font-semibold text-[#742B90]">PROFILE · รายวิชาที่สอน</div>
        <h2 className="mt-1 text-2xl font-bold text-black">
          รายวิชาที่รับผิดชอบการสอน · {profile.fullName}
        </h2>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-[#742B90] text-xs font-semibold text-white">
              <th className="px-5 py-3">รหัสวิชา</th>
              <th className="px-4 py-3">ชื่อรายวิชา</th>
              <th className="px-4 py-3">ระดับชั้น</th>
              <th className="px-4 py-3 text-right">หน่วยกิต</th>
              <th className="px-4 py-3 text-right">ชม./สัปดาห์</th>
              <th className="px-4 py-3">ภาคเรียน</th>
              {!readOnly && <th className="px-5 py-3 text-right">จัดการ</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {profile.taughtSubjects.map((sub) => (
              <tr key={sub.id} className="hover:bg-zinc-50">
                <td className="px-5 py-3.5 font-mono font-bold text-[#742B90]">{sub.code}</td>
                <td className="px-4 py-3.5 font-semibold text-black">
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-zinc-400" />
                    {sub.name}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-zinc-700">{sub.gradeLevel}</td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-black">
                  {sub.credits.toFixed(1)}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-black">
                  {sub.hoursPerWeek}
                </td>
                <td className="px-4 py-3.5 text-xs text-zinc-600">{sub.semester}</td>
                {!readOnly && (
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteSub(sub)}
                      aria-label={`ลบรายวิชา ${sub.name}`}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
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
          onSubmit={handleAddSubject}
          className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3"
        >
        <h3 className="text-sm font-bold text-black">เพิ่มรายวิชาที่สอน</h3>
        <div className="grid gap-3 sm:grid-cols-5">
          <input
            type="text"
            placeholder="รหัสวิชา (เช่น ว31103)"
            value={subCode}
            onChange={(e) => setSubCode(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
            required
          />
          <input
            type="text"
            placeholder="ชื่อรายวิชา"
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black sm:col-span-2"
            required
          />
          <input
            type="text"
            placeholder="ระดับชั้น (เช่น ม.4/1–4/6)"
            value={subGrade}
            onChange={(e) => setSubGrade(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={subCredits}
              onChange={(e) => setSubCredits(e.target.value)}
              aria-label="หน่วยกิต"
              className="w-16 rounded-lg border border-zinc-300 px-2 py-2 text-sm text-black tabular-nums"
            />
            <input
              type="number"
              min="1"
              value={subHours}
              onChange={(e) => setSubHours(e.target.value)}
              aria-label="ชั่วโมงต่อสัปดาห์"
              className="w-16 rounded-lg border border-zinc-300 px-2 py-2 text-sm text-black tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center rounded-lg bg-[#742B90] px-3 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(deleteSub)}
        title="ยืนยันการลบรายวิชา"
        description={`ต้องการลบรายวิชา "${deleteSub?.code ?? ''} ${deleteSub?.name ?? ''}" หรือไม่?`}
        onCancel={() => setDeleteSub(null)}
        onConfirm={() => {
          if (deleteSub) {
            onUpdateProfile({
              ...profile,
              taughtSubjects: profile.taughtSubjects.filter((s) => s.id !== deleteSub.id),
            });
          }
          setDeleteSub(null);
        }}
      />
    </div>
  );
};
