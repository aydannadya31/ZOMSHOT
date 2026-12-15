import React, { useState } from 'react';
import { RotateCcw, Sliders, Smartphone, Vibrate, X } from 'lucide-react';
import {
  DEFAULT_MOBILE_CONTROL_LAYOUT,
  sanitizeMobileControlLayout,
  scaleHapticPattern,
  type AutoAimAssistLevel,
  type HapticIntensityLevel,
  type MobileControlLayout,
} from '../game/mobileControls';
import { triggerHaptic, type GameLanguage } from '../game/settings';

interface MobileControlEditorModalProps {
  open?: boolean;
  layout: MobileControlLayout;
  language?: GameLanguage;
  onSave: (layout: MobileControlLayout) => void;
  onClose: () => void;
}

export const MobileControlEditorModal: React.FC<MobileControlEditorModalProps> = ({
  open = true,
  layout,
  language = 'tr',
  onSave,
  onClose,
}) => {
  const isEn = language !== 'tr';
  const [draft, setDraft] = useState<MobileControlLayout>(() =>
    sanitizeMobileControlLayout(layout)
  );

  if (!open) return null;

  const update = (patch: Partial<MobileControlLayout>) => {
    setDraft((prev) => sanitizeMobileControlLayout({ ...prev, ...patch }));
  };

  const handleTestVibrate = () => {
    const pattern = scaleHapticPattern([30, 35, 55], draft.hapticIntensity);
    if (pattern !== null) {
      triggerHaptic(pattern, true);
    }
  };

  const leftSideIsJoystick = draft.handedness === 'right';

  return (
    <div
      data-testid="mobile-control-editor-modal"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0C0F13]/85 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-[680px] flex-col overflow-hidden rounded-[16px] border border-[#303945] bg-[#15191E] shadow-[0_24px_60px_rgba(0,0,0,0.72)]">
        <div className="flex items-center justify-between border-b border-[#2A323D] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-[#66D9C3]" />
            <div>
              <h2
                className="text-xl font-extrabold uppercase tracking-[0.05em] text-[#F4EFE6]"
                style={{ fontFamily: '"Barlow Condensed", sans-serif' }}
              >
                {isEn ? 'Mobile Control Layout Editor' : 'Mobil Kontrol Düzeni Editörü'}
              </h2>
              <p className="text-[11px] text-[#B6B0A4]">
                {isEn
                  ? 'Customize thumbstick side, scale, position, auto-aim & haptics'
                  : 'Joystick tarafı, boyut, konum, nişan desteği ve titreşimi ayarla'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Kapat'}
            className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#2F3844] bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Interactive Live Layout Preview */}
          <div className="relative h-44 w-full overflow-hidden rounded-[12px] border border-[#2D3642] bg-[#0F1318]">
            <div className="absolute left-3 top-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7D8794]">
              {isEn ? 'LIVE HUD PREVIEW' : 'CANLI EKRAN ÖNİZLEMESİ'}
            </div>

            {/* Joystick Preview */}
            <div
              className="absolute bottom-4 flex items-center justify-center rounded-full border-2 border-[#66D9C3]/70 bg-[#66D9C3]/15 text-[10px] font-bold uppercase text-[#66D9C3]"
              style={{
                width: `${Math.round(72 * draft.joystickScale)}px`,
                height: `${Math.round(72 * draft.joystickScale)}px`,
                left: leftSideIsJoystick ? `${20 + draft.joystickOffsetX * 0.45}px` : undefined,
                right: !leftSideIsJoystick ? `${20 + draft.joystickOffsetX * 0.45}px` : undefined,
                transform: `translateY(${draft.joystickOffsetY * 0.4}px)`,
              }}
            >
              {isEn ? 'MOVE' : 'YÜRÜ'}
            </div>

            {/* Fire Pad Preview */}
            <div
              className="absolute bottom-4 flex items-center justify-center rounded-full border-2 border-[#FFC461]/80 bg-[#FFC461]/20 text-[10px] font-bold uppercase text-[#FFC461]"
              style={{
                width: `${Math.round(72 * draft.fireButtonScale)}px`,
                height: `${Math.round(72 * draft.fireButtonScale)}px`,
                right: leftSideIsJoystick ? `${20 - draft.fireOffsetX * 0.45}px` : undefined,
                left: !leftSideIsJoystick ? `${20 - draft.fireOffsetX * 0.45}px` : undefined,
                transform: `translateY(${draft.fireOffsetY * 0.4}px)`,
              }}
            >
              {isEn ? 'FIRE' : 'ATEŞ'}
            </div>
          </div>

          {/* Handedness & Auto-Aim & Haptics Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#B6B0A4]">
                {isEn ? 'Handedness' : 'El Düzeni'}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {(['right', 'left'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => update({ handedness: side })}
                    className={`min-h-[44px] rounded-[8px] border text-xs font-bold uppercase transition ${
                      draft.handedness === side
                        ? 'border-[#FFC461] bg-[#FFC461]/18 text-[#FFC461]'
                        : 'border-[#303945] bg-[#15191E] text-[#B6B0A4]'
                    }`}
                  >
                    {side === 'right' ? (isEn ? 'Right' : 'Sağ El') : isEn ? 'Left' : 'Sol El'}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#B6B0A4]">
                {isEn ? 'Auto-Aim Assist' : 'Oto-Nişan Desteği'}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {(['off', 'normal', 'strong'] as AutoAimAssistLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => update({ autoAimAssist: lvl })}
                    className={`min-h-[44px] rounded-[8px] border text-[11px] font-bold uppercase transition ${
                      draft.autoAimAssist === lvl
                        ? 'border-[#66D9C3] bg-[#66D9C3]/18 text-[#66D9C3]'
                        : 'border-[#303945] bg-[#15191E] text-[#B6B0A4]'
                    }`}
                  >
                    {lvl === 'off'
                      ? isEn
                        ? 'Off'
                        : 'Kapalı'
                      : lvl === 'normal'
                        ? 'Normal'
                        : isEn
                          ? 'Strong'
                          : 'Güçlü'}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-[#B6B0A4]">
                <span>{isEn ? 'Haptics' : 'Titreşim'}</span>
                <button
                  type="button"
                  onClick={handleTestVibrate}
                  className="inline-flex items-center gap-1 text-[10px] text-[#66D9C3] hover:underline"
                >
                  <Vibrate className="h-3.5 w-3.5" />
                  {isEn ? 'Test' : 'Test'}
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {(['off', 'light', 'strong'] as HapticIntensityLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => update({ hapticIntensity: lvl })}
                    className={`min-h-[44px] rounded-[8px] border text-[11px] font-bold uppercase transition ${
                      draft.hapticIntensity === lvl
                        ? 'border-[#FFC461] bg-[#FFC461]/18 text-[#FFC461]'
                        : 'border-[#303945] bg-[#15191E] text-[#B6B0A4]'
                    }`}
                  >
                    {lvl === 'off'
                      ? isEn
                        ? 'Off'
                        : 'Kapalı'
                      : lvl === 'light'
                        ? isEn
                          ? 'Light'
                          : 'Hafif'
                        : isEn
                          ? 'Strong'
                          : 'Güçlü'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#F4EFE6]">
                <span className="flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-[#66D9C3]" />
                  {isEn ? 'Joystick Scale' : 'Joystick Boyutu'}
                </span>
                <span className="text-[#66D9C3]">{Math.round(draft.joystickScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={draft.joystickScale}
                onChange={(e) => update({ joystickScale: Number(e.target.value) })}
                className="mt-2.5 w-full accent-[#66D9C3]"
              />
            </label>

            <label className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#F4EFE6]">
                <span className="flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-[#FFC461]" />
                  {isEn ? 'Fire Pad Scale' : 'Ateş Tuşu Boyutu'}
                </span>
                <span className="text-[#FFC461]">{Math.round(draft.fireButtonScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={draft.fireButtonScale}
                onChange={(e) => update({ fireButtonScale: Number(e.target.value) })}
                className="mt-2.5 w-full accent-[#FFC461]"
              />
            </label>

            <label className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#F4EFE6]">
                <span>{isEn ? 'Joystick Horizontal Offset' : 'Joystick Yatay Konum'}</span>
                <span className="text-[#B6B0A4]">{draft.joystickOffsetX}px</span>
              </div>
              <input
                type="range"
                min={-40}
                max={80}
                step={4}
                value={draft.joystickOffsetX}
                onChange={(e) => update({ joystickOffsetX: Number(e.target.value) })}
                className="mt-2.5 w-full accent-[#66D9C3]"
              />
            </label>

            <label className="rounded-[10px] border border-[#2B333F] bg-[#20262D] p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#F4EFE6]">
                <span>{isEn ? 'Fire Pad Vertical Offset' : 'Ateş Tuşu Dikey Konum'}</span>
                <span className="text-[#B6B0A4]">{draft.fireOffsetY}px</span>
              </div>
              <input
                type="range"
                min={-80}
                max={40}
                step={4}
                value={draft.fireOffsetY}
                onChange={(e) => update({ fireOffsetY: Number(e.target.value) })}
                className="mt-2.5 w-full accent-[#FFC461]"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#2A323D] bg-[#181D23] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_MOBILE_CONTROL_LAYOUT })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#303945] bg-[#20262D] px-3.5 text-xs font-bold uppercase tracking-[0.06em] text-[#B6B0A4] hover:text-[#F4EFE6]"
          >
            <RotateCcw className="h-4 w-4" />
            {isEn ? 'Reset' : 'Sıfırla'}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-[10px] border border-[#303945] bg-[#20262D] px-4 text-xs font-bold uppercase tracking-[0.06em] text-[#B6B0A4]"
            >
              {isEn ? 'Cancel' : 'Vazgeç'}
            </button>
            <button
              type="button"
              data-testid="mobile-control-editor-save"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="min-h-[44px] rounded-[10px] bg-[#FFC461] px-5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#15191E] hover:bg-[#ffd07d]"
            >
              {isEn ? 'Save Layout' : 'Düzeni Kaydet'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
