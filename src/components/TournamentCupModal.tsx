import React, { useEffect, useState } from 'react';
import { Award, Play, Trophy, X } from 'lucide-react';
import {
  LEAGUE_TIERS,
  fetchTournamentStandings,
  getActiveTournamentCup,
  type TournamentEntry,
} from '../game/tournamentCup';
import { getGameMapSpec } from '../game/maps';

interface TournamentCupModalProps {
  open: boolean;
  selfUid: string | null;
  onStartTournament: () => void;
  onClose: () => void;
}

export const TournamentCupModal: React.FC<TournamentCupModalProps> = ({
  open,
  selfUid,
  onStartTournament,
  onClose,
}) => {
  const [entries, setEntries] = useState<TournamentEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const cup = getActiveTournamentCup();
  const mapSpec = getGameMapSpec(cup.mapId);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchTournamentStandings(cup.cupId, 20)
      .then((list) => setEntries(list))
      .finally(() => setLoading(false));
  }, [open, cup.cupId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Hafta Sonu Lig ve Turnuva Kupası"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#2C3540] bg-[#15191E] text-[#F4EFE6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A333D] px-5 py-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#FFC461]" />
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
                {cup.titleTr} · 5 Dakikalık Sprint Ligi
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                Sabit Seed Harita: {mapSpec.nameTr} · Kod: {cup.cupId} · Herkes eşit şartta yarışır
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

        <div className="space-y-4 overflow-y-auto p-5">
          {/* 5-Tier League Ladder */}
          <div className="grid grid-cols-5 gap-1.5">
            {LEAGUE_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="rounded-lg border border-[#2D3641] bg-[#20262D] p-2.5 text-center"
              >
                <Award className="mx-auto h-4 w-4" style={{ color: tier.accentHex }} />
                <div className="mt-1 text-[11px] font-extrabold uppercase" style={{ color: tier.accentHex }}>
                  {tier.nameTr.replace(' Ligi', '')}
                </div>
                <div className="font-mono text-[10px] text-[#B6B0A4]">
                  {tier.minScore.toLocaleString('tr-TR')}+
                </div>
              </div>
            ))}
          </div>

          {/* Live Standings */}
          <div className="rounded-lg border border-[#2C3540] bg-[#1B2027] p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#B6B0A4]">
              <span>Haftalık Kupa Sıralaması</span>
              <span className="text-[#FFC461]">{entries.length} Katılımcı</span>
            </div>
            {loading ? (
              <div className="py-6 text-center text-xs text-[#B6B0A4]">Sıralama yükleniyor...</div>
            ) : entries.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#B6B0A4]">
                Bu haftanın ilk resmi skorunu sen kaydet! 5 dakikalık sabit-seed koşusuna katıl.
              </div>
            ) : (
              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {entries.map((entry, idx) => {
                  const tier = LEAGUE_TIERS.find((t) => t.id === entry.league) ?? LEAGUE_TIERS[0];
                  const isSelf = Boolean(selfUid && entry.uid === selfUid);
                  return (
                    <div
                      key={entry.uid}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        isSelf
                          ? 'border-[#66D9C3] bg-[#1E2E2F]'
                          : 'border-[#2A333E] bg-[#20262D]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 font-mono font-black text-[#FFC461]">#{idx + 1}</span>
                        <div>
                          <div className="font-bold text-[#F4EFE6]">{entry.displayName}</div>
                          <div className="text-[10px]" style={{ color: tier.accentHex }}>
                            {tier.nameTr} · {entry.kills} Leş
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-black text-[#F4EFE6]">
                        {entry.score.toLocaleString('tr-TR')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#2A333D] bg-[#1A1F26] px-5 py-3">
          <span className="text-xs text-[#B6B0A4]">Süre: 05:00 · Sabit Harita Seed</span>
          <button
            type="button"
            onClick={onStartTournament}
            className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#FFC461] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105"
          >
            <Play className="h-4 w-4" />
            Turnuvaya Gir (5:00)
          </button>
        </div>
      </div>
    </div>
  );
};
