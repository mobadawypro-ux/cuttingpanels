import {Capacitor} from '@capacitor/core';
import {Directory, Encoding, Filesystem} from '@capacitor/filesystem';
import {CutItem, EdgeBanding, MaterialSheet, Project} from '../types/cutting';

export const PROJECTS_STORAGE_KEY = 'panel_cut_android_pwa_projects_v1';
export const ACTIVE_PROJECT_STORAGE_KEY = 'panel_cut_android_pwa_active_v1';
const NATIVE_STORAGE_FILE = 'panel_cut_storage_v1.json';

export interface StoredAppState {
  projects: Project[];
  activeProjectId?: string;
  syncThemeWithWood?: boolean;
}

export const MATERIAL_SWATCHES = [
  {name: 'خشب طبيعي', color: '#D9C3A8'},
  {name: 'جوزي دافئ', color: '#B8946E'},
  {name: 'أبيض سادة', color: '#EFECE6'},
  {name: 'رمادي عصري', color: '#C5C8CC'},
  {name: 'أخضر زيتوني', color: '#BFD1C4'},
  {name: 'أزرق رمادي', color: '#C3D3E5'},
];

export const CURRENCY_OPTIONS = ['ج.م', 'ر.س', 'د.إ', 'د.ك', 'د.أ', '$'];

export function createEdges(all = true): EdgeBanding {
  return {top: all, bottom: all, left: all, right: all};
}

export function createUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultCarpenterItems(): CutItem[] {
  const raw: Array<{w: number; h: number; qty: number; note: string}> = [
    {w: 33, h: 149.5, qty: 1, note: 'ورقة النجار (يمين 1)'},
    {w: 40, h: 137.5, qty: 1, note: 'ورقة النجار (يمين 2)'},
    {w: 40, h: 82.5, qty: 1, note: 'ورقة النجار (يمين 10)'},
    {w: 33, h: 82, qty: 1, note: 'ورقة النجار (يمين 8)'},
    {w: 45, h: 70, qty: 1, note: 'ورقة النجار (يمين 3)'},
    {w: 39, h: 70, qty: 1, note: 'ورقة النجار (يمين 4)'},
    {w: 36, h: 70, qty: 1, note: 'ورقة النجار (يسار 9)'},
    {w: 35, h: 70, qty: 2, note: 'ورقة النجار (يمين 12 + يسار 8)'},
    {w: 34.5, h: 70, qty: 2, note: 'ورقة النجار (يمين 6 و 13)'},
    {w: 34, h: 70, qty: 1, note: 'ورقة النجار (يمين 5)'},
    {w: 33, h: 70, qty: 2, note: 'ورقة النجار (يمين 9 و 11)'},
    {w: 32, h: 70, qty: 1, note: 'إضافة (صافي 31.5×69.5)'},
    {w: 30, h: 70, qty: 4, note: 'ورقة النجار (يمين 7 و 14 + يسار 6 و 7)'},
    {w: 28, h: 70, qty: 1, note: 'ورقة النجار (يمين 15)'},
    {w: 55, h: 24.5, qty: 4, note: 'ورقة النجار (يسار 1 و 5)'},
    {w: 53, h: 24, qty: 4, note: 'ورقة النجار (يسار 2 و 3)'},
    {w: 53, h: 23, qty: 1, note: 'ورقة النجار (يسار 4)'},
  ];

  return raw.map((r, i) => ({
    id: `base_${i + 1}`,
    w: r.w,
    h: r.h,
    qty: r.qty,
    grain: 'length',
    edges: createEdges(true),
    note: r.note,
  }));
}

export function createBlankItem(): CutItem {
  return {
    id: createUid('item'),
    w: '',
    h: '',
    qty: 1,
    grain: 'length',
    edges: createEdges(true),
    note: '',
  };
}

export function createMaterialSheet(
  name: string,
  options?: Partial<MaterialSheet>
): MaterialSheet {
  return {
    id: createUid('mat'),
    name,
    woodCode: options?.woodCode ?? '',
    swatchColor: options?.swatchColor ?? '#D4B690',
    boardW: options?.boardW ?? 122,
    boardH: options?.boardH ?? 244,
    boardGrain: options?.boardGrain ?? 'length',
    allowance: options?.allowance ?? 0,
    boardPrice: options?.boardPrice ?? 0,
    edgePricePerMeter: options?.edgePricePerMeter ?? 0,
    cuttingFeePerBoard: options?.cuttingFeePerBoard ?? 0,
    edgeWastePct: options?.edgeWastePct ?? 10,
    items: options?.items ?? [createBlankItem()],
    cutPieceKeys: options?.cutPieceKeys ?? [],
  };
}

export function createInitialProjects(): Project[] {
  const defaultMaterial = createMaterialSheet('الخامة الأساسية', {
    woodCode: '',
    swatchColor: '#D9C3A8',
    boardW: 122,
    boardH: 244,
    boardGrain: 'length',
    allowance: 0,
    boardPrice: 0,
    edgePricePerMeter: 0,
    cuttingFeePerBoard: 0,
    edgeWastePct: 10,
    items: [createBlankItem()],
    cutPieceKeys: [],
  });

  return [
    {
      id: createUid('proj'),
      name: 'مشروع جديد',
      clientName: '',
      currency: 'ج.م',
      updatedAt: Date.now(),
      materials: [defaultMaterial],
    },
  ];
}

function isUntouchedLegacySample(projects: Project[]): boolean {
  if (projects.length !== 1) return false;
  const p = projects[0];
  if (
    p.id !== 'proj_default_1' ||
    p.name !== 'مطبخ — ورقة النجار' ||
    p.clientName !== 'مشروع تجريبي' ||
    p.materials.length !== 1
  ) {
    return false;
  }
  const m = p.materials[0];
  return (
    m.name === 'ضلف خشبي (ورقة النجار)' &&
    m.items.length === 17 &&
    (m.cutPieceKeys?.length ?? 0) === 0
  );
}

export function loadProjectsFromStorage(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (isUntouchedLegacySample(parsed)) {
          return createInitialProjects();
        }
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and fall back to blank initial project
  }
  return createInitialProjects();
}

export function saveProjectsToStorage(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadAppStateFromPhone(): Promise<StoredAppState | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const result = await Filesystem.readFile({
      path: NATIVE_STORAGE_FILE,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    if (typeof result.data !== 'string' || !result.data.trim()) return null;
    const parsed = JSON.parse(result.data) as StoredAppState;
    if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
      return null;
    }
    if (isUntouchedLegacySample(parsed.projects)) {
      return {
        ...parsed,
        projects: createInitialProjects(),
      };
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function saveAppStateToPhone(state: StoredAppState): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Filesystem.writeFile({
      path: NATIVE_STORAGE_FILE,
      data: JSON.stringify(state),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
  } catch {
    // Ignore native storage errors
  }
}
