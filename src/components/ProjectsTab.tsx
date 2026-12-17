import React, {useState} from 'react';
import {
  Check,
  Copy,
  FileText,
  FolderPlus,
  Printer,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {CURRENCY_OPTIONS} from '../data/defaults';
import {calculateMaterialCosts, computeMaterialPack} from '../engine/packer';
import {Project} from '../types/cutting';

interface ProjectsTabProps {
  projects: Project[];
  activeProject: Project;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string, clientName: string, withSample: boolean) => void;
  onUpdateActiveProject: (patch: Partial<Pick<Project, 'name' | 'clientName' | 'currency'>>) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onShareWhatsApp: () => void;
  onCopyReport: () => void;
  onPrintPdf: () => void;
}

export const ProjectsTab: React.FC<ProjectsTabProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onCreateProject,
  onUpdateActiveProject,
  onDuplicateProject,
  onDeleteProject,
  onShareWhatsApp,
  onCopyReport,
  onPrintPdf,
}) => {
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newWithSample, setNewWithSample] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProject(newName.trim(), newClient.trim(), newWithSample);
    setNewName('');
    setNewClient('');
    setNewWithSample(false);
    setShowNewModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Saved Projects List (Home Screen) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-ink">
              اختيار المشروع ({projects.length})
            </h2>
            <p className="text-xs font-semibold text-ink-muted">
              اختر مشروعاً للعمل عليه أو أنشئ مشروعاً جديداً — جميع المشاريع محفوظة محلياً على هاتفك
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="min-h-[44px] px-4 rounded-xl bg-walnut text-white text-sm font-bold inline-flex items-center gap-1.5 hover:bg-walnut-dark transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            <span>مشروع جديد</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {projects.map((proj) => {
            const isActive = proj.id === activeProject.id;
            let totalBoards = 0;
            let totalPieces = 0;
            let totalCost = 0;

            proj.materials.forEach((m) => {
              const pk = computeMaterialPack(m);
              const cs = calculateMaterialCosts(m, pk);
              totalBoards += pk.boardsCount;
              totalPieces += pk.totalQty;
              totalCost += cs.totalCost;
            });

            const dateStr = new Date(proj.updatedAt).toLocaleDateString('ar-EG', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div
                key={proj.id}
                className={`rounded-2xl border p-4 transition flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-walnut-soft/50 border-walnut'
                    : 'bg-surface border-border-warm hover:border-walnut/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-ink leading-snug">{proj.name}</h3>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-walnut shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        نشط
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-semibold text-ink-muted">
                    {proj.clientName ? `${proj.clientName} · ` : ''}
                    {dateStr}
                  </div>

                  <div className="text-xs font-bold text-ink pt-1 tabular-nums">
                    {proj.materials.length} خامة · {totalBoards} لوح · {totalPieces} قطعة
                    {totalCost > 0
                      ? ` · ${Math.round(totalCost).toLocaleString('ar-EG')} ${proj.currency}`
                      : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border-warm/70">
                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id)}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-walnut text-white text-xs font-bold hover:bg-walnut-dark transition cursor-pointer"
                  >
                    {isActive ? 'متابعة المشروع' : 'فتح المشروع'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateProject(proj.id)}
                    className="min-h-[42px] px-3 rounded-xl border border-border-warm bg-surface text-ink text-xs font-bold inline-flex items-center gap-1.5 hover:bg-surface-subtle transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ</span>
                  </button>

                  {projects.length > 1 &&
                    (confirmDeleteId === proj.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(proj.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[42px] px-3 rounded-xl bg-danger text-white text-xs font-bold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[42px] px-2.5 rounded-xl bg-surface-subtle text-ink text-xs font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.id)}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-danger/20 bg-danger-soft text-danger hover:bg-red-100 transition cursor-pointer"
                        aria-label="حذف المشروع"
                        title="حذف المشروع"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Project Details Editor */}
      <section className="rounded-2xl bg-surface border border-border-warm p-4 space-y-3">
        <h3 className="text-sm font-extrabold text-ink">بيانات المشروع المفتوح حالياً</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">اسم المشروع</label>
            <input
              type="text"
              value={activeProject.name}
              onChange={(e) => onUpdateActiveProject({name: e.target.value})}
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-sm font-bold text-ink focus:outline-none focus:border-walnut"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">اسم العميل</label>
            <input
              type="text"
              placeholder="مثال: أ. محمود عبد الله"
              value={activeProject.clientName}
              onChange={(e) => onUpdateActiveProject({clientName: e.target.value})}
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-sm font-semibold text-ink focus:outline-none focus:border-walnut"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">العملة</label>
            <select
              value={activeProject.currency}
              onChange={(e) => onUpdateActiveProject({currency: e.target.value})}
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-sm font-bold text-ink focus:outline-none focus:border-walnut"
            >
              {CURRENCY_OPTIONS.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Export & Share Card */}
      <section className="rounded-2xl bg-surface border border-border-warm p-4 space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-ink">تصدير ومشاركة المشروع الحالي</h2>
          <p className="text-xs font-semibold text-ink-muted mt-0.5">
            أرسل كشف المقاسات والألواح والتكلفة مباشرة على واتساب أو احفظه كملف PDF للطباعة
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onShareWhatsApp}
            className="min-h-[48px] px-4 rounded-xl bg-workshop-green text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-95 active:scale-[0.98] transition cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>مشاركة عبر واتساب</span>
          </button>

          <button
            type="button"
            onClick={onPrintPdf}
            className="min-h-[48px] px-4 rounded-xl bg-walnut text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:bg-walnut-dark active:scale-[0.98] transition cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>طباعة / حفظ PDF</span>
          </button>

          <button
            type="button"
            onClick={onCopyReport}
            className="min-h-[48px] px-4 rounded-xl border border-border-warm bg-canvas text-ink text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-surface-subtle active:scale-[0.98] transition cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0 text-walnut" />
            <span>نسخ الكشف كنص</span>
          </button>
        </div>
      </section>

      {/* New Project Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface border border-border-warm p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-border-warm rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-ink">إنشاء مشروع جديد</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">اسم المشروع</label>
              <input
                type="text"
                required
                autoFocus
                placeholder="مثال: مطبخ مودرن / دولاب غرفة نوم"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-warm bg-canvas text-sm font-bold text-ink focus:outline-none focus:border-walnut"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                اسم العميل (اختياري)
              </label>
              <input
                type="text"
                placeholder="مثال: أ. كريم حسن"
                value={newClient}
                onChange={(e) => setNewClient(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-warm bg-canvas text-sm font-semibold text-ink focus:outline-none focus:border-walnut"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={newWithSample}
                onChange={(e) => setNewWithSample(e.target.checked)}
                className="w-5 h-5 accent-walnut rounded"
              />
              <span>تعبئة بقائمة الـ 29 قطعة الافتراضية للتجربة</span>
            </label>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-walnut text-white text-sm font-extrabold hover:bg-walnut-dark transition cursor-pointer"
            >
              إنشاء وفتح المشروع
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
