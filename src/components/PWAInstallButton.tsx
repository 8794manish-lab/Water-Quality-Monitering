import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const guideModal =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#0A2540]/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install AquaGuard on Phone"
          >
            <div className="w-full max-w-md max-h-[88vh] overflow-y-auto bg-white border border-[#DCE8F5] rounded-3xl p-5 sm:p-6 shadow-xl relative space-y-4">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="absolute right-4 top-4 min-w-[38px] min-h-[38px] rounded-xl hover:bg-[#F4F8FC] flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 pr-8">
                <div className="w-10 h-10 rounded-xl bg-[#0A2540] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0A2540]">Install AquaGuard on Phone</h3>
                  <p className="text-xs text-slate-500">
                    Free home-screen app · Works offline · No App Store needed
                  </p>
                </div>
              </div>

              {isIOS ? (
                <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-2 text-xs text-slate-700 leading-relaxed">
                  <p className="font-bold text-[#0A2540] flex items-center gap-1.5">
                    <Share className="w-4 h-4 text-[#0284C7]" />
                    <span>iPhone / iPad (Safari):</span>
                  </p>
                  <p>1. Open the shared AquaGuard link directly in Safari (not inside an embedded preview).</p>
                  <p>2. Tap the <strong>Share</strong> button at the bottom of Safari.</p>
                  <p>3. Scroll down and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    <p className="font-bold text-[#0A2540]">Android (Chrome / Edge / Samsung Internet):</p>
                    <p>1. Open the published/shared app link directly in <strong>Chrome</strong>.</p>
                    <p>2. Tap the <strong>⋮ Menu</strong> (top right) and select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                    <p>3. Tap <strong>Install</strong> to place the AquaGuard icon in your app drawer.</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F8FBFF] border border-[#E2EDF8] space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    <p className="font-bold text-[#0A2540]">iPhone / iPad (Safari):</p>
                    <p>1. Open the link in <strong>Safari</strong>, tap <strong>Share</strong>, then tap <strong>Add to Home Screen</strong>.</p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full min-h-[44px] px-4 rounded-xl border border-[#CBDCEB] bg-[#F8FBFF] hover:bg-[#E6F0FA] text-[#0A2540] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#0284C7]" />
          <span>{isInstallable ? 'Install AquaGuard App' : 'Install on Phone (Free)'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="min-h-[36px] px-2.5 sm:px-3 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0369A1] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Install AquaGuard on your phone home screen"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install</span>
        </button>
      )}
      {guideModal}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-[62px] right-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Local storage active</span>
    </div>
  );
};
