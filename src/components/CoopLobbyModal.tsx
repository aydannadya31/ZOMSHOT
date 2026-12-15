import React, { useState } from 'react';
import { Copy, Play, LogOut, Shield, Users, X, PlusCircle, LogIn } from 'lucide-react';
import {
  COOP_MAX_PLAYERS,
  normalizeRoomCode,
  type CoopPlayerState,
  type CoopRoomInfo,
} from '../game/coopMultiplayer';
import { getGameMapSpec, type GameMapId } from '../game/maps';

interface CoopLobbyModalProps {
  open: boolean;
  isSignedIn: boolean;
  selfUid: string | null;
  selectedMapId: GameMapId;
  room: CoopRoomInfo | null;
  players: CoopPlayerState[];
  busy: boolean;
  errorMsg: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onSignIn: () => void;
  onClose: () => void;
}

export const CoopLobbyModal: React.FC<CoopLobbyModalProps> = ({
  open,
  isSignedIn,
  selfUid,
  selectedMapId,
  room,
  players,
  busy,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onLeaveRoom,
  onSignIn,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const isHost = Boolean(room && selfUid && room.hostUid === selfUid);
  const mapSpec = getGameMapSpec(room ? room.mapId : selectedMapId);

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Co-Op Çok Oyunculu Lobi"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#2C3540] bg-[#15191E] text-[#F4EFE6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A333D] px-5 py-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-[#66D9C3]" />
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-[#F4EFE6]">
                2–4 Kişilik Co-Op Ekip Lobisi
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                Gerçek zamanlı takım senkronizasyonu · Yakın durunca +%30 Sinerji Hasarı · [E] Kaldır · [H] İkmal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2E3843] bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {!isSignedIn ? (
            <div className="rounded-lg border border-[#34404D] bg-[#20262D] p-5 text-center">
              <p className="text-sm text-[#F4EFE6]">
                Gerçek zamanlı Co-Op odası kurmak veya arkadaşının 6 haneli oda koduna katılmak için Google hesabınla giriş yap.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#FFC461] px-5 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105"
              >
                <LogIn className="h-4 w-4" />
                Google ile Giriş Yap
              </button>
            </div>
          ) : !room ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-lg border border-[#2F3A46] bg-[#20262D] p-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#66D9C3]">
                    Yeni Ekip Kur
                  </div>
                  <p className="mt-1.5 text-sm text-[#B6B0A4]">
                    Seçili Harita: <strong className="text-[#F4EFE6]">{mapSpec.nameTr}</strong>
                  </p>
                  <p className="mt-1 text-xs text-[#B6B0A4]">
                    6 haneli oda kodu üretilir; 3 arkadaşın anında katılabilir.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onCreateRoom}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#66D9C3] px-4 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105 disabled:opacity-50"
                >
                  <PlusCircle className="h-4 w-4" />
                  {busy ? 'Oluşturuluyor...' : 'Oda Kur'}
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-[#2F3A46] bg-[#20262D] p-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#FFC461]">
                    Odaya Katıl
                  </div>
                  <p className="mt-1.5 text-xs text-[#B6B0A4]">
                    Arkadaşından aldığın 6 haneli oda kodunu gir:
                  </p>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="ÖRN: K9M4PX"
                    maxLength={6}
                    className="mt-2.5 min-h-[44px] w-full rounded-lg border border-[#3B4654] bg-[#15191E] px-3 text-center font-mono text-lg font-bold tracking-[0.28em] text-[#FFC461] placeholder:text-[#66707D] focus:border-[#FFC461] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy || joinCode.length !== 6}
                  onClick={() => onJoinRoom(joinCode)}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#FFC461] px-4 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105 disabled:opacity-45"
                >
                  <Users className="h-4 w-4" />
                  Odaya Bağlan
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#32404E] bg-[#20262D] p-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#B6B0A4]">
                    Aktif Oda Kodu · {mapSpec.nameTr}
                  </div>
                  <div className="mt-1 font-mono text-2xl font-black tracking-[0.25em] text-[#FFC461]">
                    {room.roomCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#3C4A59] bg-[#15191E] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F4EFE6] hover:border-[#FFC461]"
                >
                  <Copy className="h-4 w-4 text-[#FFC461]" />
                  {copied ? 'Kopyalandı!' : 'Kodu Kopyala'}
                </button>
              </div>

              <div className="rounded-lg border border-[#2C3540] bg-[#1B2027] p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#B6B0A4]">
                  <span>Ekip Kadrosu</span>
                  <span className="text-[#66D9C3]">
                    {players.length} / {COOP_MAX_PLAYERS} Avcı
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {players.map((pl) => (
                    <div
                      key={pl.uid}
                      className="flex items-center justify-between rounded-lg border border-[#2D3742] bg-[#20262D] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#F4EFE6]">
                          {pl.displayName}
                          {pl.uid === room.hostUid ? ' (Lider)' : ''}
                        </div>
                        <div className="text-[11px] text-[#B6B0A4]">
                          {pl.downed ? 'Yere Düştü' : 'Hazır'} · {pl.kills} Leş
                        </div>
                      </div>
                      <Shield
                        className={`h-4 w-4 shrink-0 ${
                          pl.downed ? 'text-[#FF7465]' : 'text-[#66D9C3]'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5B3532] bg-[#2A1B1C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#FF7465] hover:brightness-110"
                >
                  <LogOut className="h-4 w-4" />
                  Odadan Ayrıl
                </button>

                {isHost ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onStartMatch}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#66D9C3] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105 disabled:opacity-50"
                  >
                    <Play className="h-4 w-4" />
                    Ekiple Operasyonu Başlat
                  </button>
                ) : (
                  <div className="text-xs font-semibold text-[#FFC461]">
                    Oda lideri ({room.hostName}) oyunu başlattığında otomatik girilecek...
                  </div>
                )}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-[#FF7465]/50 bg-[#2C1A1B] px-3.5 py-2.5 text-xs font-semibold text-[#FF7465]">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
