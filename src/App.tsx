import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardList,
  Database,
  FolderSync,
  LayoutDashboard,
  Menu,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import { INITIAL_CATEGORIES, INITIAL_KM_STATE } from './data/seedData';
import {
  KmCategory,
  KmDatabaseState,
  KmTopic,
  MediaAttachment,
  NavSection,
} from './types/km';
import {
  createKmGoogleDoc,
  deleteDriveFile,
} from './utils/googleWorkspace';
import { SchoolLogo } from './components/SchoolLogo';
import { DashboardView, ScheduleView, WorkloadView } from './components/HomeViews';
import { ProfileViews } from './components/ProfileViews';
import { TopicDetailView } from './components/TopicDetailView';
import { TopicEditView } from './components/TopicEditView';
import {
  DatabaseXlsxView,
  GoogleWorkspaceSyncView,
} from './components/DatabaseSyncViews';
import { GeminiSearchDrawer } from './components/GeminiSearchDrawer';

const STORAGE_KEY = 'nssc-km-k3-patchara-v1';

function loadInitialState(): KmDatabaseState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return INITIAL_KM_STATE;
    const parsed = JSON.parse(saved) as Partial<KmDatabaseState>;
    return {
      ...INITIAL_KM_STATE,
      ...parsed,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : INITIAL_CATEGORIES,
      profile: { ...INITIAL_KM_STATE.profile, ...(parsed.profile ?? {}) },
      sync: {
        ...INITIAL_KM_STATE.sync,
        ...(parsed.sync ?? {}),
        spreadsheetId:
          parsed.sync?.spreadsheetId?.trim() || INITIAL_KM_STATE.sync.spreadsheetId,
        appsScriptUrl: parsed.sync?.appsScriptUrl?.trim() || '',
      },
      topics:
        Array.isArray(parsed.topics) && parsed.topics.length > 0
          ? parsed.topics
          : INITIAL_KM_STATE.topics,
      schedule: Array.isArray(parsed.schedule)
        ? parsed.schedule
        : INITIAL_KM_STATE.schedule,
      workload: Array.isArray(parsed.workload)
        ? parsed.workload
        : INITIAL_KM_STATE.workload,
    };
  } catch {
    return INITIAL_KM_STATE;
  }
}

const PROFILE_MENU_ITEMS: Array<{
  section: NavSection;
  href: string;
  label: string;
  icon: 'user' | 'career' | 'subjects' | 'schedule' | 'workload';
}> = [
  { section: 'profile-personal', href: '#profile-personal', label: 'ประวัติส่วนตัว', icon: 'user' },
  { section: 'profile-career', href: '#profile-career', label: 'ประวัติการทำงาน', icon: 'career' },
  { section: 'profile-subjects', href: '#profile-subjects', label: 'รายวิชาที่สอน', icon: 'subjects' },
  { section: 'home-schedule', href: '#profile-schedule', label: 'ตารางสอน', icon: 'schedule' },
  { section: 'home-workload', href: '#profile-workload', label: 'ภาระงาน', icon: 'workload' },
];

const HASH_TO_SECTION: Record<string, NavSection> = {
  '#profile-personal': 'profile-personal',
  '#profile-career': 'profile-career',
  '#profile-subjects': 'profile-subjects',
  '#profile-schedule': 'home-schedule',
  '#profile-workload': 'home-workload',
};

export const App: React.FC = () => {
  const [state, setState] = useState<KmDatabaseState>(loadInitialState);
  const [activeSection, setActiveSection] = useState<NavSection>(() => {
    if (typeof window !== 'undefined' && window.location.hash in HASH_TO_SECTION) {
      return HASH_TO_SECTION[window.location.hash];
    }
    return 'home-dashboard';
  });
  const [activeTopicId, setActiveTopicId] = useState<string>(INITIAL_KM_STATE.topics[0].id);
  const [isEditingTopic, setIsEditingTopic] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchDrawerOpen, setSearchDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string>('');

  const appsScriptUrl = state.sync.appsScriptUrl.trim();
  const isAppsScriptConnected = Boolean(appsScriptUrl);

  useEffect(() => {
    const syncFromHash = () => {
      const mapped = HASH_TO_SECTION[window.location.hash];
      if (mapped) {
        setActiveSection(mapped);
        setIsEditingTopic(false);
      }
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded on large local base64 attachments
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const navigateToSection = (section: NavSection) => {
    setActiveSection(section);
    setIsEditingTopic(false);
    setMobileMenuOpen(false);
    const matchedProfile = PROFILE_MENU_ITEMS.find((item) => item.section === section);
    if (matchedProfile) {
      window.history.replaceState(null, '', matchedProfile.href);
    } else if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const openTopic = (topicId: string, editMode = false) => {
    setActiveTopicId(topicId);
    setActiveSection('topic-view');
    setIsEditingTopic(editMode);
    setMobileMenuOpen(false);
  };

  const activeTopic: KmTopic =
    state.topics.find((t) => t.id === activeTopicId) ?? state.topics[0];

  const handleSaveTopic = (updated: KmTopic, previousId?: string) => {
    const targetId = previousId ?? updated.id;
    setState((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => (t.id === targetId ? updated : t)),
    }));
    if (activeTopicId === targetId) {
      setActiveTopicId(updated.id);
    }
    setIsEditingTopic(false);
    showToast(`บันทึกข้อมูล "${updated.menuTitle}" (ID: ${updated.id}) เรียบร้อยแล้ว`);
  };

  const handleCreateTopic = (newTopic: KmTopic) => {
    setState((prev) => ({
      ...prev,
      topics: [...prev.topics, newTopic],
    }));
    showToast(`เพิ่มเมนู "${newTopic.menuTitle}" (ID: ${newTopic.id}) แล้ว`);
  };

  const handleDeleteTopic = (topicId: string) => {
    setState((prev) => {
      const remaining = prev.topics.filter((t) => t.id !== topicId);
      if (activeTopicId === topicId && remaining.length > 0) {
        setActiveTopicId(remaining[0].id);
      }
      return {
        ...prev,
        topics: remaining,
      };
    });
    showToast('ลบเมนูออกจากฐานข้อมูลแล้ว');
  };

  const handleSaveCategories = (
    categories: KmCategory[],
    reassignedTopics?: KmTopic[]
  ) => {
    setState((prev) => ({
      ...prev,
      categories,
      topics: reassignedTopics ?? prev.topics,
    }));
    showToast('อัปเดตหมวดหมู่เมนูเรียบร้อยแล้ว');
  };

  const handleDeleteAttachment = async (att: MediaAttachment) => {
    if (att.driveFileId && isAppsScriptConnected) {
      try {
        await deleteDriveFile(appsScriptUrl, att.driveFileId);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'ไม่สามารถลบไฟล์บน Google Drive ได้'
        );
      }
    }
    setState((prev) => ({
      ...prev,
      topics: prev.topics.map((t) =>
        t.id === activeTopic.id
          ? {
              ...t,
              attachments: t.attachments.filter((a) => a.id !== att.id),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : t
      ),
    }));
    showToast(`ลบไฟล์ "${att.name}" แล้ว`);
  };

  const handleCreateGoogleDoc = async (topic: KmTopic) => {
    try {
      const created = await createKmGoogleDoc(
        appsScriptUrl,
        topic,
        state.profile.fullName,
        state.sync.driveFolderId
      );
      setState((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topic.id
            ? {
                ...t,
                workspaceLinks: {
                  ...t.workspaceLinks,
                  docsUrl: created.documentUrl,
                },
              }
            : t
        ),
      }));
      showToast('สร้างเอกสารรายงานใน Google Docs ผ่าน Apps Script เรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'สร้าง Google Docs ไม่สำเร็จ');
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-3 py-5 text-sm">
      <div className="space-y-6">
        {/* HOME */}
        <div>
          <div className="px-3 text-xs font-bold tracking-wide text-[#742B90]">HOME</div>
          <ul className="mt-1.5 space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => navigateToSection('home-dashboard')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  activeSection === 'home-dashboard'
                    ? 'bg-[#742B90] text-white'
                    : 'text-black hover:bg-[#F7F1FA] hover:text-[#742B90]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                <span>Dashboard</span>
              </button>
            </li>
          </ul>
        </div>

        {/* PROFILE */}
        <div>
          <div className="px-3 text-xs font-bold tracking-wide text-[#742B90]">PROFILE</div>
          <ul className="mt-1.5 space-y-0.5">
            {PROFILE_MENU_ITEMS.map((item) => {
              const selected = activeSection === item.section;
              const Icon =
                item.icon === 'user'
                  ? UserIcon
                  : item.icon === 'schedule'
                  ? Calendar
                  : item.icon === 'workload'
                  ? ClipboardList
                  : BookOpen;
              return (
                <li key={item.section}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSection(item.section);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-[#742B90] text-white'
                        : 'text-black hover:bg-[#F7F1FA] hover:text-[#742B90]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Dynamic Categories & Menus */}
        {[...state.categories]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((dom) => {
            const items = state.topics.filter((t) => t.domainId === dom.id);
            return (
              <div key={dom.id}>
                <div className="px-3 text-xs font-bold leading-snug text-[#742B90]">
                  {dom.title}
                  <span className="block text-[11px] font-medium text-zinc-500">
                    {dom.indicatorsLabel} ({items.length})
                  </span>
                </div>
                <ul className="mt-1.5 space-y-0.5">
                  {items.map((item) => {
                    const selected =
                      activeSection === 'topic-view' && activeTopicId === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => openTopic(item.id, false)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                            selected
                              ? 'bg-[#742B90] font-semibold text-white'
                              : 'text-zinc-800 hover:bg-[#F7F1FA] hover:text-[#742B90]'
                          }`}
                        >
                          <span className="truncate">{item.menuTitle}</span>
                          <span
                            className={`font-mono text-[10px] tabular-nums shrink-0 ${
                              selected ? 'text-white/85' : 'text-zinc-400'
                            }`}
                          >
                            {item.evidenceRows.length}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

        {/* Database & Google Integration */}
        <div>
          <div className="px-3 text-xs font-bold tracking-wide text-[#742B90]">
            ฐานข้อมูล &amp; เชื่อมต่อระบบ
          </div>
          <ul className="mt-1.5 space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => navigateToSection('database-xlsx')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  activeSection === 'database-xlsx'
                    ? 'bg-[#742B90] text-white'
                    : 'text-black hover:bg-[#F7F1FA] hover:text-[#742B90]'
                }`}
              >
                <Database className="h-4 w-4 shrink-0" />
                <span>ฐานข้อมูล Google Sheets (6 ชีต)</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigateToSection('workspace-sync')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  activeSection === 'workspace-sync'
                    ? 'bg-[#742B90] text-white'
                    : 'text-black hover:bg-[#F7F1FA] hover:text-[#742B90]'
                }`}
              >
                <FolderSync className="h-4 w-4 shrink-0" />
                <span>Google Sheets &amp; Drive</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-6 border-t border-zinc-200 px-3 pt-4 text-[11px] text-zinc-500">
        <div>โรงเรียนนครสวรรค์ · สพม.นว.</div>
        <button
          type="button"
          onClick={() => setSearchDrawerOpen(true)}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#742B90] hover:underline"
        >
          <Search className="h-3.5 w-3.5" />
          <span>สืบค้นเกณฑ์ PA/KM ออนไลน์</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white no-print">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="เปิดเมนูนำทาง"
              className="rounded-lg p-2 text-black hover:bg-zinc-100 lg:hidden shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('home-dashboard')}
              className="flex min-w-0 items-center gap-2 text-left"
            >
              <SchoolLogo className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
              <span className="font-display truncate text-sm font-bold tracking-tight text-[#742B90] sm:text-lg whitespace-nowrap">
                KM ครูพัชรา ทาเอื้อ โรงเรียนนครสวรรค์
              </span>
            </button>
          </div>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-700"
          >
            <button
              type="button"
              onClick={() => navigateToSection('home-dashboard')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#742B90] ${
                activeSection.startsWith('home-') ? 'font-bold text-[#742B90]' : ''
              }`}
            >
              หน้าหลัก
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('profile-personal')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#742B90] ${
                activeSection.startsWith('profile-') ? 'font-bold text-[#742B90]' : ''
              }`}
            >
              ประวัติครู
            </button>
            {[...state.categories]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .slice(0, 3)
              .map((cat, idx) => {
                const firstInCat = state.topics.find((t) => t.domainId === cat.id);
                const domainMatch = cat.title.match(/^(ด้านที่\s+\S+)/);
                const shortTitle = domainMatch
                  ? domainMatch[1]
                  : cat.title.split(/\s+/).slice(0, 2).join(' ') || `หมวด ${idx + 1}`;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      if (firstInCat) {
                        openTopic(firstInCat.id, false);
                      } else {
                        navigateToSection('database-xlsx');
                      }
                    }}
                    className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#742B90] ${
                      activeSection === 'topic-view' && activeTopic.domainId === cat.id
                        ? 'font-bold text-[#742B90]'
                        : ''
                    }`}
                  >
                    {shortTitle}
                  </button>
                );
              })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateToSection('database-xlsx')}
              className="rounded-lg bg-[#742B90] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#581E6E] whitespace-nowrap shrink-0 sm:px-4"
            >
              <span className="sm:hidden">ฐานข้อมูล</span>
              <span className="hidden sm:inline">ฐานข้อมูล Google Sheets (6 ชีต)</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Container */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[272px] shrink-0 border-r border-zinc-200 bg-zinc-50/70 lg:block no-print">
          <div className="sticky top-16 h-[calc(100vh-4rem)]">{SidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 h-full w-72 bg-white shadow-xl">
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 bg-white p-5 sm:p-8">
          {PROFILE_MENU_ITEMS.some((item) => item.section === activeSection) && (
            <div className="mb-6 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="px-2 text-xs font-bold tracking-wider text-[#742B90]">
                  PROFILE
                </span>
                <nav
                  aria-label="แถบเมนู PROFILE"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {PROFILE_MENU_ITEMS.map((item) => {
                    const active = activeSection === item.section;
                    return (
                      <a
                        key={item.section}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSection(item.section);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#742B90] text-white'
                            : 'bg-white text-black border border-zinc-200 hover:border-[#742B90] hover:text-[#742B90]'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>
              </div>
            </div>
          )}

          {activeSection === 'home-dashboard' && (
            <DashboardView
              state={state}
              onSelectTopic={(id) => openTopic(id, false)}
              onNavigate={navigateToSection}
              onUpdateBanner={(url) => {
                setState((prev) => ({ ...prev, headerBannerUrl: url }));
                showToast('อัปเดตภาพหัวเว็บเรียบร้อยแล้ว');
              }}
            />
          )}

          {activeSection === 'home-schedule' && (
            <ScheduleView
              state={state}
              onUpdateSchedule={(slots) => {
                setState((prev) => ({ ...prev, schedule: slots }));
                showToast('อัปเดตตารางสอนเรียบร้อยแล้ว');
              }}
              onUpdateScheduleImage={(url) =>
                setState((prev) => ({ ...prev, scheduleReferenceUrl: url }))
              }
            />
          )}

          {activeSection === 'home-workload' && (
            <WorkloadView
              workload={state.workload}
              onUpdateWorkload={(items) => {
                setState((prev) => ({ ...prev, workload: items }));
                showToast('อัปเดตภาระงานเรียบร้อยแล้ว');
              }}
            />
          )}

          {activeSection === 'profile-personal' && (
            <ProfileViews
              mode="personal"
              profile={state.profile}
              onUpdateProfile={(next) =>
                setState((prev) => ({ ...prev, profile: next }))
              }
            />
          )}

          {activeSection === 'profile-career' && (
            <ProfileViews
              mode="career"
              profile={state.profile}
              onUpdateProfile={(next) =>
                setState((prev) => ({ ...prev, profile: next }))
              }
            />
          )}

          {activeSection === 'profile-subjects' && (
            <ProfileViews
              mode="subjects"
              profile={state.profile}
              onUpdateProfile={(next) =>
                setState((prev) => ({ ...prev, profile: next }))
              }
            />
          )}

          {activeSection === 'topic-view' &&
            (isEditingTopic ? (
              <TopicEditView
                key={`edit-${activeTopic.id}`}
                topic={activeTopic}
                categories={state.categories}
                existingTopicIds={state.topics.map((t) => t.id)}
                appsScriptUrl={appsScriptUrl}
                driveFolderId={state.sync.driveFolderId}
                onSave={handleSaveTopic}
                onCancel={() => setIsEditingTopic(false)}
                onDeleteAttachment={handleDeleteAttachment}
              />
            ) : (
              <TopicDetailView
                key={`view-${activeTopic.id}`}
                topic={activeTopic}
                teacherName={state.profile.fullName}
                isAppsScriptConnected={isAppsScriptConnected}
                onEdit={() => setIsEditingTopic(true)}
                onOpenSearchAssistant={() => setSearchDrawerOpen(true)}
                onDeleteAttachment={handleDeleteAttachment}
                onCreateGoogleDoc={handleCreateGoogleDoc}
              />
            ))}

          {activeSection === 'database-xlsx' && (
            <DatabaseXlsxView
              state={state}
              onSelectTopic={(id) => openTopic(id, false)}
              onEditTopic={(id) => openTopic(id, true)}
              onSaveCategories={handleSaveCategories}
              onCreateTopic={handleCreateTopic}
              onUpdateTopic={handleSaveTopic}
              onDeleteTopic={handleDeleteTopic}
              onUpdateSchedule={(schedule) =>
                setState((prev) => ({ ...prev, schedule }))
              }
              onUpdateWorkload={(workload) =>
                setState((prev) => ({ ...prev, workload }))
              }
              onUpdateProfile={(profile) =>
                setState((prev) => ({ ...prev, profile }))
              }
              onImportDatabase={(imported) => {
                setState((prev) => ({
                  ...prev,
                  categories: imported.categories,
                  topics: imported.topics,
                  schedule: imported.schedule,
                  workload: imported.workload,
                  profile: imported.profile,
                }));
                if (
                  imported.topics.length > 0 &&
                  !imported.topics.some((t) => t.id === activeTopicId)
                ) {
                  setActiveTopicId(imported.topics[0].id);
                }
                showToast('นำเข้าข้อมูลฐานข้อมูลจากไฟล์ .xlsx เรียบร้อยแล้ว');
              }}
              onNavigateWorkspaceSync={() => navigateToSection('workspace-sync')}
              onUpdateSyncMeta={(spreadsheetId, driveFolderId, appsScriptUrlNext, lastSyncedAt) =>
                setState((prev) => ({
                  ...prev,
                  sync: {
                    ...prev.sync,
                    spreadsheetId,
                    driveFolderId,
                    appsScriptUrl: appsScriptUrlNext,
                    lastSyncedAt: lastSyncedAt ?? prev.sync.lastSyncedAt,
                  },
                }))
              }
              onPullDatabase={(pulled, lastSyncedAt) => {
                setState((prev) => ({
                  ...prev,
                  categories: pulled.categories,
                  topics: pulled.topics,
                  schedule: pulled.schedule,
                  workload: pulled.workload,
                  profile: pulled.profile,
                  sync: { ...prev.sync, lastSyncedAt },
                }));
                if (
                  pulled.topics.length > 0 &&
                  !pulled.topics.some((t) => t.id === activeTopicId)
                ) {
                  setActiveTopicId(pulled.topics[0].id);
                }
                showToast('ดึงฐานข้อมูลจาก Google Sheets สำเร็จ');
              }}
            />
          )}

          {activeSection === 'workspace-sync' && (
            <GoogleWorkspaceSyncView
              state={state}
              onUpdateSyncMeta={(spreadsheetId, driveFolderId, appsScriptUrlNext, lastSyncedAt) =>
                setState((prev) => ({
                  ...prev,
                  sync: {
                    ...prev.sync,
                    spreadsheetId,
                    driveFolderId,
                    appsScriptUrl: appsScriptUrlNext,
                    lastSyncedAt: lastSyncedAt ?? prev.sync.lastSyncedAt,
                  },
                }))
              }
              onPullDatabase={(pulled, lastSyncedAt) => {
                setState((prev) => ({
                  ...prev,
                  categories: pulled.categories,
                  topics: pulled.topics,
                  schedule: pulled.schedule,
                  workload: pulled.workload,
                  profile: pulled.profile,
                  sync: { ...prev.sync, lastSyncedAt },
                }));
                if (
                  pulled.topics.length > 0 &&
                  !pulled.topics.some((t) => t.id === activeTopicId)
                ) {
                  setActiveTopicId(pulled.topics[0].id);
                }
                showToast('ดึงฐานข้อมูลจาก Google Sheets สำเร็จ');
              }}
            />
          )}

        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-zinc-50 px-6 py-4 text-xs text-zinc-600 no-print">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <span>
            ระบบจัดการความรู้ (KM) ครู คศ.3 · {state.profile.fullName} · {state.profile.schoolName}
          </span>
          <span>พัฒนาเพื่อการประเมิน ว9/2564 (PA) และระบบจัดการความรู้ครู คศ.3</span>
        </div>
      </footer>

      {/* Gemini Search Grounding Drawer */}
      <GeminiSearchDrawer
        open={searchDrawerOpen}
        contextTitle={
          activeSection === 'topic-view' ? activeTopic.menuTitle : undefined
        }
        onClose={() => setSearchDrawerOpen(false)}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-black px-4 py-3 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
