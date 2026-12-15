import type { RunSummary } from './types';

export interface RunCardExportOptions {
  playerName: string;
  hunterName: string;
  mapName: string;
  modeLabel: string;
  clanTag?: string | null;
  lang: 'tr' | 'en';
}

export function renderRunSummaryCardDataUrl(
  summary: RunSummary,
  options: RunCardExportOptions
): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isTr = options.lang === 'tr';

  // Background — Gece Devriyesi obsidian surface with subtle warm glow
  ctx.fillStyle = '#15191E';
  ctx.fillRect(0, 0, 1080, 640);

  const grad = ctx.createRadialGradient(860, 120, 40, 860, 120, 560);
  grad.addColorStop(0, summary.extractedVictory || summary.bossRushVictory ? 'rgba(102, 217, 195, 0.22)' : 'rgba(255, 196, 97, 0.18)');
  grad.addColorStop(1, 'rgba(21, 25, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 640);

  // Subtle tactical grid lines
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.04)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 1080; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 640);
    ctx.stroke();
  }
  for (let y = 40; y < 640; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // Outer hairline frame
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 1024, 584);

  // Header
  ctx.fillStyle = '#FFC461';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText('ZOMSHOT', 64, 96);

  ctx.fillStyle = '#B6B0A4';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${options.modeLabel.toUpperCase()}  ·  ${options.mapName.toUpperCase()}`,
    64,
    128
  );

  // Outcome stamp top-right
  const outcomeText = summary.bossRushVictory
    ? isTr
      ? 'BOSS RUSH ZAFERİ'
      : 'BOSS RUSH VICTORY'
    : summary.extractedVictory
      ? isTr
        ? 'TAHLİYE BAŞARILI'
        : 'EXTRACTED'
      : isTr
        ? 'OPERASYON RAPORU'
        : 'FIELD REPORT';
  ctx.textAlign = 'right';
  ctx.fillStyle = summary.bossRushVictory || summary.extractedVictory ? '#66D9C3' : '#FF7465';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(outcomeText, 1016, 94);

  const playerLine = options.clanTag
    ? `[${options.clanTag}] ${options.playerName}`
    : options.playerName;
  ctx.fillStyle = '#F4EFE6';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${playerLine} · ${options.hunterName}`, 1016, 126);
  ctx.textAlign = 'left';

  // Horizontal divider
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, 156);
  ctx.lineTo(1016, 156);
  ctx.stroke();

  // Giant score highlight
  ctx.fillStyle = '#B6B0A4';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(isTr ? 'TOPLAM SKOR' : 'FINAL SCORE', 64, 206);

  ctx.fillStyle = '#F4EFE6';
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(summary.score.toLocaleString('tr-TR'), 64, 294);

  // 4 Key Metric Cards
  const stats = [
    {
      label: isTr ? 'ULAŞILAN TUR' : 'ROUND',
      value: `${summary.round}`,
      accent: '#FFC461',
    },
    {
      label: isTr ? 'ZOMBİ ÖLDÜRME' : 'KILLS',
      value: summary.kills.toLocaleString('tr-TR'),
      accent: '#FF7465',
    },
    {
      label: isTr ? 'KAZANILAN COİN' : 'COINS EARNED',
      value: `+${summary.coins.toLocaleString('tr-TR')}`,
      accent: '#FFC461',
    },
    {
      label: isTr ? 'BOSS ÇEKİRDEĞİ' : 'BOSS CORES',
      value: `+${summary.bossCoresEarned ?? 0}`,
      accent: '#66D9C3',
    },
  ];

  const cardY = 348;
  const cardW = 224;
  const cardH = 144;
  const gap = 18;
  stats.forEach((st, idx) => {
    const x = 64 + idx * (cardW + gap);
    ctx.fillStyle = '#20262D';
    ctx.fillRect(x, cardY, cardW, cardH);
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, cardY, cardW, cardH);

    ctx.fillStyle = '#B6B0A4';
    ctx.font = '700 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.label, x + 20, cardY + 40);

    ctx.fillStyle = st.accent;
    ctx.font = '900 40px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.value, x + 20, cardY + 104);
  });

  // Footer strip
  ctx.fillStyle = '#B6B0A4';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  const dateStr = new Date().toLocaleDateString(isTr ? 'tr-TR' : 'en-US');
  ctx.fillText(
    isTr
      ? `Gece Devriyesi · Tur Özet Kartı · ${dateStr}`
      : `Night Patrol · Run Summary Card · ${dateStr}`,
    64,
    572
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#66D9C3';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    isTr ? `Sezon XP +${summary.seasonXpEarned ?? 0}` : `Season XP +${summary.seasonXpEarned ?? 0}`,
    1016,
    572
  );

  return canvas.toDataURL('image/png');
}

export function downloadRunSummaryCard(
  summary: RunSummary,
  options: RunCardExportOptions
): boolean {
  const dataUrl = renderRunSummaryCardDataUrl(summary, options);
  if (!dataUrl || typeof document === 'undefined') return false;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `zomshot-skor-${summary.score}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
