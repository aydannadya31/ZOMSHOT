import React, { useState } from 'react';
import { X, Users, Ghost, Plus, LogOut, Flag, Play } from 'lucide-react';
import type { ClanSummary, GhostRunRecord } from '../game/clansAndGhosts';

interface ClanAndGhostModalProps {
  open: boolean;
  onClose: () => void;
  myClan: ClanSummary | null;
  topClans: ClanSummary[];
  onCreateClan: (name: string, tag: string) => Promise<string | null>;
  onJoinClan: (clan: ClanSummary) => Promise<string | null>;
  onLeaveClan: () => Promise<void>;
  personalGhost: GhostRunRecord | null;
  publicGhosts: GhostRunRecord[];
  activeGhostRun: GhostRunRecord | null;
  onSelectGhostRun: (ghost: GhostRunRecord | null) => void;
  lang?: 'tr' | 'en';
}

export const ClanAndGhostModal: React.FC<ClanAndGhostModalProps> = ({
  open,
  onClose,
  myClan,
  topClans,
  onCreateClan,
  onJoinClan,
  onLeaveClan,
  personalGhost,
  publicGhosts,
  activeGhostRun,
  onSelectGhostRun,
  lang = 'tr',
}) => {
  const [tab, setTab] = useState<'clan' | 'ghost'>('clan');
  const [clanName, setClanName] = useState('');
  const [clanTag, setClanTag] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  if (!open) return null;
  const isTr = lang === 'tr';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setBusy(true);
    const err = await onCreateClan(clanName, clanTag);
    setBusy(false);
    if (err) {
      setErrMsg(err);
    } else {
      setClanName('');
      setClanTag('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E12]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/15 rounded-xl shadow-2xl overflow-hidden text-[#F4EFE6]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4EFE6]/10 bg-[#20262D]/70">
          <div>
            <h2 className="text-lg font-extrabold tracking-wide uppercase">
              {isTr ? 'Klan / Tim & Hayalet Yarışı' : 'Squads & Ghost Replay'}
            </h2>
            <p className="text-xs text-[#B6B0A4]">
              {isTr
                ? 'Ortak haftalık hedeflere katkı sağla veya rekor hayaletle yarış'
                : 'Contribute to weekly squad goals or race against recorded ghosts'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTr ? 'Kapat' : 'Close'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#20262D] hover:bg-[#2A313A] border border-[#F4EFE6]/12"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 flex gap-2 border-b border-[#F4EFE6]/10">
          <button
            type="button"
            onClick={() => setTab('clan')}
            className={`min-h-[44px] px-4 rounded-lg text-sm font-bold flex items-center gap-2 transition ${
              tab === 'clan'
                ? 'bg-[#FFC461] text-[#15191E]'
                : 'bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isTr ? 'Klan / Tim' : 'Squads'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ghost')}
            className={`min-h-[44px] px-4 rounded-lg text-sm font-bold flex items-center gap-2 transition ${
              tab === 'ghost'
                ? 'bg-[#66D9C3] text-[#15191E]'
                : 'bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            <Ghost className="w-4 h-4" />
            <span>{isTr ? 'Hayalet Yarışı' : 'Ghost Race'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {tab === 'clan' ? (
            <>
              {myClan ? (
                <div className="p-4 rounded-xl bg-[#20262D] border border-[#66D9C3]/40 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-extrabold text-[#66D9C3] uppercase">
                        {isTr ? 'AKTİF TİMİN' : 'YOUR SQUAD'}
                      </div>
                      <h3 className="text-lg font-extrabold text-[#F4EFE6]">
                        [{myClan.tag}] {myClan.name}
                      </h3>
                      <p className="text-xs text-[#B6B0A4]">
                        {myClan.memberCount} {isTr ? 'Üye' : 'Members'} ·{' '}
                        {myClan.totalScore.toLocaleString('tr-TR')} {isTr ? 'Toplam Skor' : 'Total Score'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onLeaveClan()}
                      className="min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-[#FF7465]/40 text-[#FF7465] text-xs font-bold flex items-center gap-1.5 hover:bg-[#FF7465]/15"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{isTr ? 'Ayrıl' : 'Leave'}</span>
                    </button>
                  </div>

                  {/* Weekly goal progress */}
                  <div className="space-y-1.5 pt-2 border-t border-[#F4EFE6]/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#B6B0A4] flex items-center gap-1.5">
                        <Flag className="w-3.5 h-3.5 text-[#FFC461]" />
                        {isTr ? 'Haftalık Tim Hedefi (Zombi Avı)' : 'Weekly Squad Goal (Kills)'}
                      </span>
                      <span className="font-bold text-[#FFC461]">
                        {myClan.weeklyKills.toLocaleString('tr-TR')} /{' '}
                        {myClan.weeklyGoalKills.toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-sm bg-[#15191E] overflow-hidden">
                      <div
                        className="h-full bg-[#FFC461]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((myClan.weeklyKills / Math.max(1, myClan.weeklyGoalKills)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleCreate}
                  className="p-4 rounded-xl bg-[#20262D] border border-[#F4EFE6]/12 space-y-3"
                >
                  <div className="text-sm font-bold text-[#F4EFE6]">
                    {isTr ? 'Yeni Tim Kur' : 'Create a New Squad'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={clanName}
                      onChange={(e) => setClanName(e.target.value)}
                      placeholder={isTr ? 'Tim Adı (örn. Gece Kurtları)' : 'Squad Name'}
                      maxLength={28}
                      className="sm:col-span-2 min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-[#F4EFE6]/15 text-sm text-[#F4EFE6] placeholder:text-[#B6B0A4]/60 focus:outline-none focus:border-[#FFC461]"
                    />
                    <input
                      type="text"
                      value={clanTag}
                      onChange={(e) => setClanTag(e.target.value.toUpperCase())}
                      placeholder={isTr ? 'Etiket (2-5)' : 'TAG (2-5)'}
                      maxLength={5}
                      className="min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-[#F4EFE6]/15 text-sm font-bold uppercase text-[#FFC461] placeholder:text-[#B6B0A4]/60 focus:outline-none focus:border-[#FFC461]"
                    />
                  </div>
                  {errMsg && <p className="text-xs text-[#FF7465] font-semibold">{errMsg}</p>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[44px] px-4 rounded-lg bg-[#FFC461] text-[#15191E] font-extrabold text-xs uppercase tracking-wide flex items-center gap-2 hover:bg-[#FFD27F] disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isTr ? 'Timi Oluştur' : 'Create Squad'}</span>
                  </button>
                </form>
              )}

              {/* Top Clans Leaderboard */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#B6B0A4]">
                  {isTr ? 'En İyi Timler' : 'Top Squads'}
                </h3>
                {topClans.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#20262D]/60 border border-[#F4EFE6]/10 text-xs text-[#B6B0A4]">
                    {isTr
                      ? 'Henüz kayıtlı bir tim yok. İlk timi sen kur!'
                      : 'No squads registered yet. Create the first squad!'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {topClans.map((c, idx) => {
                      const isMine = myClan?.id === c.id;
                      return (
                        <div
                          key={c.id}
                          className="p-3 rounded-lg bg-[#20262D] border border-[#F4EFE6]/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#F4EFE6] truncate">
                              #{idx + 1} <span className="text-[#FFC461]">[{c.tag}]</span> {c.name}
                            </div>
                            <div className="text-xs text-[#B6B0A4]">
                              {c.memberCount} {isTr ? 'Üye' : 'Members'} · {c.weeklyKills}{' '}
                              {isTr ? 'Av' : 'Kills'} · {c.totalScore.toLocaleString('tr-TR')} Skor
                            </div>
                          </div>
                          {!myClan && (
                            <button
                              type="button"
                              onClick={async () => {
                                const err = await onJoinClan(c);
                                if (err) setErrMsg(err);
                              }}
                              className="min-h-[44px] px-3.5 rounded-lg bg-[#66D9C3] text-[#15191E] text-xs font-extrabold uppercase shrink-0 hover:bg-[#7CE3D0]"
                            >
                              {isTr ? 'Katıl' : 'Join'}
                            </button>
                          )}
                          {isMine && (
                            <span className="text-xs font-extrabold text-[#66D9C3] shrink-0">
                              {isTr ? 'ÜYESİN' : 'JOINED'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-[#20262D] border border-[#F4EFE6]/12">
                <div>
                  <div className="text-xs uppercase text-[#B6B0A4] font-bold">
                    {isTr ? 'Seçili Hayalet Rakip' : 'Active Ghost Rival'}
                  </div>
                  <div className="text-sm font-extrabold text-[#66D9C3]">
                    {activeGhostRun
                      ? `${activeGhostRun.displayName} · ${activeGhostRun.finalScore.toLocaleString('tr-TR')} Skor`
                      : isTr
                        ? 'Kapalı (Serbest Koşu)'
                        : 'Off (Solo Run)'}
                  </div>
                </div>
                {activeGhostRun && (
                  <button
                    type="button"
                    onClick={() => onSelectGhostRun(null)}
                    className="min-h-[44px] px-3 rounded-lg bg-[#15191E] border border-[#F4EFE6]/15 text-xs font-bold text-[#B6B0A4] hover:text-[#F4EFE6]"
                  >
                    {isTr ? 'Kapat' : 'Disable'}
                  </button>
                )}
              </div>

              {/* Personal Best Ghost */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#B6B0A4]">
                  {isTr ? 'Kendi Rekor Hayaletin' : 'Your Personal Best Ghost'}
                </h3>
                {personalGhost ? (
                  <div className="p-3.5 rounded-xl bg-[#20262D] border border-[#FFC461]/30 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-[#F4EFE6]">{personalGhost.displayName}</div>
                      <div className="text-xs text-[#B6B0A4]">
                        {personalGhost.finalScore.toLocaleString('tr-TR')} Skor · Tur {personalGhost.finalRound} ·{' '}
                        {personalGhost.finalKills} Av ({personalGhost.durationSec}s)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectGhostRun(personalGhost)}
                      className="min-h-[44px] px-3.5 rounded-lg bg-[#FFC461] text-[#15191E] text-xs font-extrabold flex items-center gap-1.5 hover:bg-[#FFD27F]"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isTr ? 'Yarış' : 'Race'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#20262D]/60 border border-[#F4EFE6]/10 text-xs text-[#B6B0A4]">
                    {isTr
                      ? 'İlk turunu tamamladığında kişisel hayalet kaydın otomatik oluşur.'
                      : 'Complete a run to record your personal best ghost timeline.'}
                  </div>
                )}
              </div>

              {/* Public Leaderboard Ghosts */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#B6B0A4]">
                  {isTr ? 'Lider Tablosu Hayaletleri' : 'Leaderboard Ghosts'}
                </h3>
                {publicGhosts.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-[#20262D]/60 border border-[#F4EFE6]/10 text-xs text-[#B6B0A4]">
                    {isTr
                      ? 'Henüz herkese açık hayalet kaydı yok.'
                      : 'No public ghost runs uploaded yet.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {publicGhosts.map((g, i) => {
                      const selected =
                        activeGhostRun?.uid === g.uid && activeGhostRun?.finalScore === g.finalScore;
                      return (
                        <div
                          key={`${g.uid}_${i}`}
                          className="p-3 rounded-lg bg-[#20262D] border border-[#F4EFE6]/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#F4EFE6] truncate">
                              #{i + 1} {g.displayName}
                            </div>
                            <div className="text-xs text-[#B6B0A4]">
                              {g.finalScore.toLocaleString('tr-TR')} Skor · Tur {g.finalRound} · {g.durationSec}s
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectGhostRun(g)}
                            className={`min-h-[44px] px-3.5 rounded-lg text-xs font-extrabold shrink-0 ${
                              selected
                                ? 'bg-[#66D9C3] text-[#15191E]'
                                : 'bg-[#15191E] text-[#FFC461] border border-[#FFC461]/40 hover:bg-[#FFC461]/15'
                            }`}
                          >
                            {selected ? (isTr ? 'SEÇİLİ' : 'ACTIVE') : isTr ? 'Yarış' : 'Race'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
