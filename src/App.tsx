/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {App as CapApp} from '@capacitor/app';
import {Capacitor} from '@capacitor/core';
import {StatusBar, Style} from '@capacitor/status-bar';
import {
  Calculator,
  FolderKanban,
  LayoutGrid,
  Printer,
  Ruler,
  Share2,
  X,
} from 'lucide-react';
import {CostsTab} from './components/CostsTab';
import {DiagramsTab} from './components/DiagramsTab';
import {MaterialStrip} from './components/MaterialStrip';
import {PrintReport} from './components/PrintReport';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {ProjectsTab} from './components/ProjectsTab';
import {SizesTab} from './components/SizesTab';
import {
  ACTIVE_PROJECT_STORAGE_KEY,
  createDefaultCarpenterItems,
  createMaterialSheet,
  createUid,
  loadAppStateFromPhone,
  loadProjectsFromStorage,
  PROJECTS_STORAGE_KEY,
  saveAppStateToPhone,
  saveProjectsToStorage,
} from './data/defaults';
import {computeMaterialPack} from './engine/packer';
import {usePWAInstall} from './hooks/usePWAInstall';
import {AppTab, BoardGrain, MaterialSheet, Project} from './types/cutting';
import {DEFAULT_WORKSHOP_THEME, generateThemeFromWoodColor} from './utils/colorUtils';
import {
  buildWhatsAppReportText,
  copyReportToClipboard,
  shareTextViaWhatsApp,
} from './utils/exportShare';
import {printDocument} from './utils/nativePrint';

const THEME_SYNC_STORAGE_KEY = 'panel_cut_android_pwa_sync_theme_v1';

const NAV_TABS: Array<{id: AppTab; label: string; shortLabel: string; icon: React.FC<{className?: string}>}> = [
  {id: 'projects', label: 'المشاريع', shortLabel: 'المشاريع', icon: FolderKanban},
  {id: 'sizes', label: 'المقاسات', shortLabel: 'المقاسات', icon: Ruler},
  {id: 'diagrams', label: 'المخططات والقص', shortLabel: 'المخططات', icon: LayoutGrid},
  {id: 'costs', label: 'الشريط والتكلفة', shortLabel: 'التكلفة', icon: Calculator},
];

export default function App() {
  const [projects, setProjects] = useState<Project[]>(() => loadProjectsFromStorage());
  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_PROJECT_STORAGE_KEY);
      if (savedId) return savedId;
    } catch {
      // Ignore storage read error
    }
    return '';
  });
  const [activeMaterialId, setActiveMaterialId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AppTab>('projects');
  const activeTabRef = useRef<AppTab>('projects');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const showPrintPreviewRef = useRef(false);
  const [nativeStorageReady, setNativeStorageReady] = useState(!Capacitor.isNativePlatform());
  const [syncThemeWithWood, setSyncThemeWithWood] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_SYNC_STORAGE_KEY);
      if (saved === 'false') return false;
    } catch {
      // Ignore
    }
    return true;
  });

  const {isInstalled} = usePWAInstall();

  // Hydrate saved projects from persistent phone internal storage on native Android
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cancelled = false;
    let hadLocalOnBoot = false;
    try {
      hadLocalOnBoot = !!localStorage.getItem(PROJECTS_STORAGE_KEY);
    } catch {
      hadLocalOnBoot = false;
    }

    loadAppStateFromPhone()
      .then((stored) => {
        if (cancelled) return;
        if (stored && !hadLocalOnBoot) {
          setProjects(stored.projects);
          if (stored.activeProjectId) {
            setActiveProjectId(stored.activeProjectId);
          }
          if (typeof stored.syncThemeWithWood === 'boolean') {
            setSyncThemeWithWood(stored.syncThemeWithWood);
          }
          saveProjectsToStorage(stored.projects);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setNativeStorageReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist projects immediately on change (both localStorage and phone internal storage)
  useEffect(() => {
    if (!nativeStorageReady) return;
    saveProjectsToStorage(projects);
    saveAppStateToPhone({
      projects,
      activeProjectId,
      syncThemeWithWood,
    });
  }, [projects, activeProjectId, syncThemeWithWood, nativeStorageReady]);

  const activeProject = useMemo(() => {
    return projects.find((p) => p.id === activeProjectId) || projects[0];
  }, [projects, activeProjectId]);

  useEffect(() => {
    if (activeProject && activeProject.id !== activeProjectId) {
      setActiveProjectId(activeProject.id);
    }
    if (activeProject) {
      try {
        localStorage.setItem(ACTIVE_PROJECT_STORAGE_KEY, activeProject.id);
      } catch {
        // Ignore
      }
    }
  }, [activeProject, activeProjectId]);

  const activeMaterial = useMemo(() => {
    if (!activeProject) return null;
    return (
      activeProject.materials.find((m) => m.id === activeMaterialId) ||
      activeProject.materials[0]
    );
  }, [activeProject, activeMaterialId]);

  useEffect(() => {
    if (activeMaterial && activeMaterial.id !== activeMaterialId) {
      setActiveMaterialId(activeMaterial.id);
    }
  }, [activeMaterial, activeMaterialId]);

  const activePack = useMemo(() => {
    if (!activeMaterial) return null;
    return computeMaterialPack(activeMaterial);
  }, [activeMaterial]);

  // Sync Android hardware back button with modals and in-app tab navigation
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    showPrintPreviewRef.current = showPrintPreview;
  }, [showPrintPreview]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle: {remove: () => Promise<void>} | null = null;
    CapApp.addListener('backButton', ({canGoBack}) => {
      if (showPrintPreviewRef.current) {
        setShowPrintPreview(false);
      } else if (activeTabRef.current !== 'projects') {
        setActiveTab('projects');
      } else if (canGoBack) {
        window.history.back();
      } else {
        CapApp.exitApp();
      }
    })
      .then((handle) => {
        listenerHandle = handle;
      })
      .catch(() => {
        // Ignore on unsupported platforms
      });
    return () => {
      listenerHandle?.remove().catch(() => {});
    };
  }, []);

  // Persist theme sync toggle and apply live wood-color theme across the entire app
  useEffect(() => {
    try {
      localStorage.setItem(THEME_SYNC_STORAGE_KEY, String(syncThemeWithWood));
    } catch {
      // Ignore
    }
  }, [syncThemeWithWood]);

  useEffect(() => {
    const theme =
      syncThemeWithWood && activeMaterial?.swatchColor
        ? generateThemeFromWoodColor(activeMaterial.swatchColor)
        : DEFAULT_WORKSHOP_THEME;

    const root = document.documentElement;
    root.style.setProperty('--color-canvas', theme.canvas);
    root.style.setProperty('--color-surface-subtle', theme.surfaceSubtle);
    root.style.setProperty('--color-border-warm', theme.borderWarm);
    root.style.setProperty('--color-walnut', theme.accent);
    root.style.setProperty('--color-walnut-dark', theme.accentDark);
    root.style.setProperty('--color-walnut-soft', theme.accentSoft);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.accent);
    }

    if (Capacitor.isNativePlatform()) {
      StatusBar.setOverlaysWebView({overlay: false}).catch(() => {});
      StatusBar.setStyle({style: Style.Dark}).catch(() => {});
      StatusBar.setBackgroundColor({color: theme.accent}).catch(() => {});
    }
  }, [syncThemeWithWood, activeMaterial?.swatchColor]);

  const notify = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const mutateActiveProject = (updater: (proj: Project) => Project) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id ? {...updater(p), updatedAt: Date.now()} : p
      )
    );
  };

  const handleUpdateMaterial = (patch: Partial<MaterialSheet>) => {
    if (!activeMaterial) return;
    mutateActiveProject((proj) => ({
      ...proj,
      materials: proj.materials.map((m) =>
        m.id === activeMaterial.id ? {...m, ...patch} : m
      ),
    }));
  };

  const handleAddMaterial = (
    name: string,
    woodCode: string,
    swatchColor: string,
    boardW: number,
    boardH: number,
    boardGrain: BoardGrain
  ) => {
    const newMat = createMaterialSheet(name, {
      woodCode,
      swatchColor,
      boardW,
      boardH,
      boardGrain,
      boardPrice: activeMaterial?.boardPrice || 0,
      edgePricePerMeter: activeMaterial?.edgePricePerMeter || 0,
      cuttingFeePerBoard: activeMaterial?.cuttingFeePerBoard || 0,
    });
    mutateActiveProject((proj) => ({
      ...proj,
      materials: [...proj.materials, newMat],
    }));
    setActiveMaterialId(newMat.id);
    notify(`تمت إضافة خامة «${name}»`);
  };

  const handleRenameMaterial = (
    id: string,
    name: string,
    woodCode: string,
    swatchColor: string
  ) => {
    mutateActiveProject((proj) => ({
      ...proj,
      materials: proj.materials.map((m) =>
        m.id === id ? {...m, name, woodCode, swatchColor} : m
      ),
    }));
    notify('تم تحديث بيانات الخامة');
  };

  const handleDeleteMaterial = (id: string) => {
    if (!activeProject || activeProject.materials.length <= 1) return;
    const remaining = activeProject.materials.filter((m) => m.id !== id);
    mutateActiveProject((proj) => ({
      ...proj,
      materials: remaining,
    }));
    setActiveMaterialId(remaining[0].id);
    notify('تم حذف الخامة');
  };

  const handleTogglePieceCut = (pieceKey: string) => {
    if (!activeMaterial) return;
    const cur = new Set(activeMaterial.cutPieceKeys || []);
    if (cur.has(pieceKey)) cur.delete(pieceKey);
    else cur.add(pieceKey);
    handleUpdateMaterial({cutPieceKeys: Array.from(cur)});
  };

  const handleSetBoardPiecesCut = (pieceKeys: string[], markCut: boolean) => {
    if (!activeMaterial) return;
    const cur = new Set(activeMaterial.cutPieceKeys || []);
    pieceKeys.forEach((k) => {
      if (markCut) cur.add(k);
      else cur.delete(k);
    });
    handleUpdateMaterial({cutPieceKeys: Array.from(cur)});
  };

  const handleResetAllCut = () => {
    handleUpdateMaterial({cutPieceKeys: []});
    notify('تم تصفير علامات القص لهذه الخامة');
  };

  const handleCreateProject = (name: string, clientName: string, withSample: boolean) => {
    const firstMat = createMaterialSheet(withSample ? 'ضلف خشبي (عينة)' : 'الخامة الأساسية', {
      swatchColor: '#D9C3A8',
      items: withSample ? createDefaultCarpenterItems() : undefined,
    });
    const newProj: Project = {
      id: createUid('proj'),
      name,
      clientName,
      currency: activeProject?.currency || 'ج.م',
      updatedAt: Date.now(),
      materials: [firstMat],
    };
    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newProj.id);
    setActiveMaterialId(firstMat.id);
    setActiveTab('sizes');
    notify(`تم إنشاء مشروع «${name}»`);
  };

  const handleDuplicateProject = (projectId: string) => {
    const src = projects.find((p) => p.id === projectId);
    if (!src) return;
    const cloned: Project = {
      ...JSON.parse(JSON.stringify(src)),
      id: createUid('proj'),
      name: `${src.name} (نسخة)`,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [cloned, ...prev]);
    setActiveProjectId(cloned.id);
    setActiveMaterialId(cloned.materials[0]?.id || '');
    notify('تم نسخ المشروع بنجاح');
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length <= 1) return;
    const next = projects.filter((p) => p.id !== projectId);
    setProjects(next);
    if (activeProjectId === projectId) {
      setActiveProjectId(next[0].id);
      setActiveMaterialId(next[0].materials[0]?.id || '');
    }
    notify('تم حذف المشروع');
  };

  const handleShareWhatsApp = async () => {
    if (!activeProject) return;
    const text = buildWhatsAppReportText(activeProject);
    const result = await shareTextViaWhatsApp(text);
    if (result === 'opened') {
      notify('جاري فتح واتساب بالكشف الجاهز');
    }
  };

  const handleCopyReport = async () => {
    if (!activeProject) return;
    const text = buildWhatsAppReportText(activeProject);
    const ok = await copyReportToClipboard(text);
    notify(ok ? 'تم نسخ كشف المشروع بالكامل للحافظة' : 'تعذر النسخ التلقائي');
  };

  const handlePrintPdf = () => {
    const jobName = activeProject?.name
      ? `تقرير تقطيع - ${activeProject.name}`
      : 'تقرير تقطيع الألواح';
    setShowPrintPreview(false);
    // Allow modal/UI to settle before invoking native Android PrintManager or browser print sheet
    requestAnimationFrame(() => {
      setTimeout(() => {
        printDocument(jobName).catch(() => {
          notify('تعذر فتح نافذة الطباعة على هذا الجهاز');
        });
      }, 120);
    });
  };

  if (!activeProject || !activeMaterial || !activePack) {
    return null;
  }

  return (
    <div className="app-shell min-h-dvh flex flex-col bg-canvas text-ink">
      {/* Compact Sticky Top App Bar (54px + safe-area top for Android EdgeToEdge) */}
      <header className="no-print sticky top-0 z-30 pt-safe bg-surface/95 backdrop-blur-md border-b border-border-warm">
        <div className="max-w-7xl mx-auto h-[54px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('projects')}
            className="text-base sm:text-lg font-extrabold text-walnut-dark tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            تقطيع ألواح
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-bold">
            {NAV_TABS.map((tab) => {
              const isCurrent = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isCurrent
                      ? 'text-walnut border-walnut'
                      : 'text-ink-muted border-transparent hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Install PWA on browser, or Share when standalone) */}
          <div className="flex items-center shrink-0">
            {!isInstalled ? (
              <PWAInstallButton />
            ) : (
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-walnut text-white text-xs font-bold hover:bg-walnut-dark active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>مشاركة الكشف</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="no-print flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-10 space-y-4">
        {/* Quiet Project Context Row + Material Switcher (hidden on project selection home screen) */}
        {activeTab !== 'projects' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab('projects')}
                className="text-right group cursor-pointer"
                title="اضغط للتبديل بين مشاريع العملاء"
              >
                <div className="text-base sm:text-xl font-extrabold text-ink group-hover:text-walnut transition-colors">
                  {activeProject.name}
                </div>
                <div className="text-xs font-semibold text-ink-muted">
                  {activeProject.clientName ? `${activeProject.clientName} · ` : ''}
                  {activeProject.materials.length} خامة · محفوظ محلياً على الجهاز
                </div>
              </button>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="text-xs font-extrabold text-walnut-dark tabular-nums">
                  {activePack.boardsCount} لوح · {activePack.totalQty} قطعة ·{' '}
                  {activePack.grossEdgeMeters.toFixed(1)} م شريط
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(true)}
                  className="min-h-[38px] px-3 rounded-xl border border-border-warm bg-surface text-ink text-xs font-bold inline-flex items-center gap-1.5 hover:bg-surface-subtle transition cursor-pointer whitespace-nowrap"
                  title="معاينة وطباعة تقرير التقطيع A4 / PDF"
                >
                  <Printer className="w-3.5 h-3.5 text-walnut" />
                  <span>طباعة / PDF</span>
                </button>
              </div>
            </div>

            <MaterialStrip
              materials={activeProject.materials}
              activeMaterialId={activeMaterial.id}
              onSelectMaterial={setActiveMaterialId}
              onAddMaterial={handleAddMaterial}
              onRenameMaterial={handleRenameMaterial}
              onDeleteMaterial={handleDeleteMaterial}
              syncThemeWithWood={syncThemeWithWood}
              onToggleSyncTheme={setSyncThemeWithWood}
            />
          </div>
        )}

        {/* Active View */}
        {activeTab === 'sizes' && (
          <SizesTab
            material={activeMaterial}
            pack={activePack}
            syncThemeWithWood={syncThemeWithWood}
            onToggleSyncTheme={setSyncThemeWithWood}
            onUpdateMaterial={handleUpdateMaterial}
            onGoToDiagrams={() => setActiveTab('diagrams')}
          />
        )}

        {activeTab === 'diagrams' && (
          <DiagramsTab
            projectName={activeProject.name}
            material={activeMaterial}
            pack={activePack}
            onTogglePieceCut={handleTogglePieceCut}
            onSetBoardPiecesCut={handleSetBoardPiecesCut}
            onResetAllCut={handleResetAllCut}
            onNotify={notify}
          />
        )}

        {activeTab === 'costs' && (
          <CostsTab
            project={activeProject}
            activeMaterial={activeMaterial}
            activePack={activePack}
            onUpdateMaterial={handleUpdateMaterial}
            onUpdateCurrency={(currency) =>
              mutateActiveProject((p) => ({...p, currency}))
            }
            onShareWhatsApp={handleShareWhatsApp}
            onPrintPdf={handlePrintPdf}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsTab
            projects={projects}
            activeProject={activeProject}
            onSelectProject={(id) => {
              const found = projects.find((p) => p.id === id);
              if (found) {
                setActiveProjectId(found.id);
                setActiveMaterialId(found.materials[0]?.id || '');
                setActiveTab('sizes');
                notify(`تم فتح مشروع «${found.name}»`);
              }
            }}
            onCreateProject={handleCreateProject}
            onUpdateActiveProject={(patch) =>
              mutateActiveProject((p) => ({...p, ...patch}))
            }
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onShareWhatsApp={handleShareWhatsApp}
            onCopyReport={handleCopyReport}
            onPrintPdf={handlePrintPdf}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Thumb-Zone Ergonomics) */}
      <nav
        aria-label="التنقل الرئيسي"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border-warm pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition cursor-pointer ${
                  isCurrent ? 'text-walnut font-extrabold' : 'text-ink-muted font-semibold'
                }`}
              >
                <Icon className={`w-5 h-5 ${isCurrent ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
                <span className="text-[11px] leading-tight whitespace-nowrap">
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="no-print fixed bottom-20 lg:bottom-6 right-4 z-50 rounded-xl bg-ink text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Interactive A4 Print Preview Modal */}
      {showPrintPreview && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex flex-col pt-safe pb-safe sm:p-4"
          onClick={() => setShowPrintPreview(false)}
        >
          <div
            className="flex flex-col h-full w-full max-w-4xl mx-auto bg-surface sm:rounded-2xl overflow-hidden shadow-2xl border border-border-warm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-surface border-b border-border-warm shrink-0">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-ink">
                  معاينة التقرير قبل الطباعة (A4 / PDF)
                </h3>
                <p className="text-xs font-semibold text-ink-muted">
                  تأكد من تفعيل «رسومات الخلفية / Background graphics» عند الحفظ كـ PDF إن لزم
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="min-h-[42px] px-4 rounded-xl bg-walnut text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 hover:bg-walnut-dark transition cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة / حفظ PDF الآن</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(false)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-surface-subtle text-ink cursor-pointer"
                  aria-label="إغلاق المعاينة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-surface-subtle p-3 sm:p-5">
              <div className="max-w-[794px] mx-auto bg-white shadow-md rounded-xl overflow-hidden border border-border-warm">
                <PrintReport project={activeProject} previewMode />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* A4 Full Print / PDF Report (visible only when printing) */}
      <PrintReport project={activeProject} />
    </div>
  );
}
