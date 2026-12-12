import React, {useState} from 'react';
import {Download, Smartphone, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-walnut text-white text-xs font-bold hover:bg-walnut-dark active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
        title="تثبيت التطبيق على شاشة الهاتف للعمل بدون إنترنت"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>تثبيت التطبيق</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface border border-border-warm p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-border-warm rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-ink font-bold text-base">
                <Smartphone className="w-5 h-5 text-walnut" />
                <span>تثبيت التطبيق على الهاتف (أوفلاين)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-ink leading-relaxed list-decimal pr-5">
                <li>
                  اضغط على زر <strong>المشاركة (Share)</strong> في أسفل متصفح Safari.
                </li>
                <li>
                  مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                </li>
                <li>
                  اضغط <strong>إضافة</strong> وسيعمل التطبيق كبرنامج مستقل بدون إنترنت.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-ink leading-relaxed list-decimal pr-5">
                <li>
                  افتح رابط التطبيق في متصفح <strong>Google Chrome</strong> على هاتف أندرويد.
                </li>
                <li>
                  اضغط على القائمة <strong>(⋮)</strong> أعلى المتصفح ثم اختر{' '}
                  <strong>تثبيت التطبيق</strong> أو <strong>الإضافة إلى الشاشة الرئيسية</strong>.
                </li>
                <li>
                  سيظهر التطبيق بأيقونة مستقلة على هاتفك ويعمل <strong>100% بدون إنترنت</strong> داخل الورشة.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-walnut text-white text-sm font-bold hover:bg-walnut-dark transition cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-ink text-white px-3.5 py-2 text-xs font-bold shadow-lg">
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
      <span>وضع أوفلاين — البيانات محفوظة محلياً على جهازك</span>
    </div>
  );
};
