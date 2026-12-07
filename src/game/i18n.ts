import type { GameLanguage, HordeFrequency, ZombieSpawnRate } from './settings';
import type { HunterId, UpgradeKey } from './types';

export interface Translations {
  // General & Title
  pageTitle: string;
  bestScore: string;
  titleSubtitle: string;
  selectCharacter: string;
  huntersTab: string;
  survivorsTab: string;
  selectedBadge: string;
  activeBadge: string;
  startGame: string;
  settings: string;
  featureInfiniteCity: string;
  featureTwoMinRounds: string;
  featureSurpriseChests: string;
  featureDailyMissions: string;
  controlsHint: string;

  // Google Auth & Cloud Save
  googleSignIn: string;
  googleSigningIn: string;
  googleSignInHint: string;
  signedInAs: string;
  cloudSynced: string;
  cloudSyncing: string;
  signOut: string;
  guestMode: string;
  topScores: string;
  noLeaderboardYet: string;
  leaderboardLoading: string;
  leaderboardOffline: string;
  leaderboardError: string;
  leaderboardRetry: string;
  leaderboardUnverifiedNote: string;
  leaderboardGuestNotice: string;
  leaderboardNextRefreshLabel: string;
  leaderboardRefreshing: string;
  leaderboardPrivacyTitle: string;
  leaderboardOptInLabel: string;
  leaderboardOptInDesc: string;
  leaderboardNicknameLabel: string;
  leaderboardNicknamePlaceholder: string;
  leaderboardPhotoLabel: string;
  leaderboardPhotoDesc: string;
  leaderboardRemoveBtn: string;
  leaderboardRemovedMsg: string;
  authPopupClosed: string;
  authErrorGeneric: string;

  // Settings Modal
  settingsTitle: string;
  settingsSubtitle: string;
  vibrationLabel: string;
  vibrationDesc: string;
  musicLabel: string;
  musicDesc: string;
  sfxLabel: string;
  sfxDesc: string;
  bloodFilterLabel: string;
  bloodFilterDesc: string;
  lowEffectsLabel: string;
  lowEffectsDesc: string;
  hordeFrequencyLabel: string;
  hordeFrequencyDesc: string;
  hordeFrequencyOptions: Record<HordeFrequency, string>;
  hordeFrequencyHints: Record<HordeFrequency, string>;
  zombieSpawnRateLabel: string;
  zombieSpawnRateDesc: string;
  zombieSpawnRateOptions: Record<ZombieSpawnRate, string>;
  zombieSpawnRateHints: Record<ZombieSpawnRate, string>;
  languageLabel: string;
  languageDesc: string;
  toggleOn: string;
  toggleOff: string;
  closeSettings: string;
  resetGameLabel: string;
  resetGameDesc: string;
  resetGameBtn: string;
  resetGameConfirmPrompt: string;
  resetGameConfirmBtn: string;
  resetGameCancelBtn: string;

  // PWA & Android
  installApp: string;
  appInstalled: string;
  offlineBanner: string;
  iosInstallTip: string;
  androidApkLabel: string;
  androidApkDesc: string;
  androidApkBtn: string;

  // Daily Mission
  dailyMission: string;
  dailyMissionCompleted: string;
  dailyMissionRewardClaimed: string;
  progressLabel: string;
  nextMissionIn: string;
  dailyMissionToastTitle: string;
  coinsWord: string;

  // HUD
  livesLabel: string;
  hpLabel: string;
  shieldLabel: string;
  roundLabel: string;
  zoneLabel: string;
  scoreLabel: string;
  comboLabel: string;
  restingPaused: string;
  lifestealWarning: string;
  bossMainLabel: string;
  bossObjective: string;
  bossArmor: string;
  chestLabel: string;
  superProtection: string;
  superOrb: string;
  weaponBoost: string;
  speedBoost: string;
  flawlessYes: string;
  flawlessNo: string;
  fuelRamMode: string;
  driveHint: string;
  enterVehicle: string;
  exitVehicle: string;
  roofRestBanner: string;
  enterHouse: string;
  climbRoof: string;
  leaveRoof: string;
  placeBarricade: string;
  autoFireOn: string;
  autoFireOff: string;
  fireButton: string;
  muteLabel: string;
  unmuteLabel: string;
  pauseLabel: string;

  // Shop Modal
  roundCompleteHeader: string;
  shopHeading: string;
  goldLabel: string;
  roundZombies: string;
  totalScore: string;
  chooseNextHunter: string;
  switchHunterHint: string;
  levelWord: string;
  ultimateLevel: string;
  bossNextWarning: string;
  continueHint: string;
  enterBossRound: string;
  continueRound: string;
  upgradeNames: Record<UpgradeKey, string>;
  upgradeDescs: Record<UpgradeKey, string>;
  upgradeAction: (name: string) => string;
  starPromo: (n: number) => string;
  diamondPromo: (n: number) => string;
  orbPromo: string;

  // House Interior Modal
  safeHousePaused: string;
  houseSearchCount: string;
  searchedWord: string;
  searchGiftHint: string;
  survivorFound: string;
  femaleSurvivor: string;
  maleSurvivor: string;
  kissedBadge: string;
  strongerGiftTitle: string;
  strongerGiftSummary: string;
  kissSurvivorBtn: string;
  strongerGiftClaimed: string;
  emptyApartmentTitle: string;
  emptyApartmentDesc: string;
  exitBuildingBtn: string;
  exitBuildingHint: string;

  // Pause & Game Over
  pausedTitle: string;
  resumeBtn: string;
  saveRunBtn: string;
  saveRunSuccess: string;
  saveRunError: string;
  restartBtn: string;
  mainMenuBtn: string;
  allLivesLost: string;
  gameOverTitle: string;
  gameOverDesc: string;
  newRecord: string;
  finalScore: string;
  zombiesKilled: string;
  zonesExplored: string;
  playAgainBtn: string;

  // Hunter base labels
  hunterWeapon: Record<HunterId, string>;
  hunterPerk: Record<HunterId, string>;
  maleGenderLabel: string;
  femaleGenderLabel: string;
}

const TR: Translations = {
  pageTitle: 'Zomshot — Sonsuz Şehir Zombi Hayatta Kalma',
  bestScore: 'En İyi Puan',
  titleSubtitle:
    'Sonsuz genişleyen harabe şehirde zombileri avla, sürpriz sandıkları aç ve her 2 dakikanın sonunda altınlarınla silah, can, hız ve kalkanını geliştir.',
  selectCharacter: 'Karakterini Seç',
  huntersTab: 'Ana Avcılar',
  survivorsTab: 'Özel Karakterler (10)',
  selectedBadge: 'Seçili',
  activeBadge: 'Aktif',
  startGame: 'Oyuna Başla',
  settings: 'Ayarlar',
  featureInfiniteCity: 'Sonsuz Şehir',
  featureTwoMinRounds: '2 Dakikalık Turlar',
  featureSurpriseChests: 'Sürpriz Sandıklar',
  featureDailyMissions: 'Günlük Görevler',
  controlsHint:
    'WASD / Joystick Hareket · Fare / Ateş Saldırı · B Barikat · F Araç / Mola · P Duraklat · M Ses',

  googleSignIn: 'Google ile Giriş Yap',
  googleSigningIn: 'Bağlanıyor...',
  googleSignInHint: 'Puanlarını, en iyi rekorunu ve ayarlarını bulutta kaydet.',
  signedInAs: 'Kayıtlı Hesap',
  cloudSynced: 'Bulut Kaydı Aktif',
  cloudSyncing: 'Kaydediliyor...',
  signOut: 'Çıkış',
  guestMode: 'Misafir Modu',
  topScores: 'Liderlik Tablosu',
  noLeaderboardYet: 'Henüz kayıtlı skor yok — ilk rekoru sen kır!',
  leaderboardLoading: 'Liderlik tablosu yükleniyor...',
  leaderboardOffline: 'Çevrimdışısın — liderlik tablosu internet bağlantısı gerektirir.',
  leaderboardError: 'Liderlik tablosu şu an yüklenemedi.',
  leaderboardRetry: 'Tekrar Dene',
  leaderboardUnverifiedNote: 'İstemci Puanı (Doğrulanmamış)',
  leaderboardGuestNotice: 'Tabloda yer almak için Google ile giriş yapıp ayarlardan paylaşımı açın.',
  leaderboardNextRefreshLabel: 'Sonraki güncelleme',
  leaderboardRefreshing: 'Güncelleniyor...',
  leaderboardPrivacyTitle: 'Liderlik Tablosu Gizliliği',
  leaderboardOptInLabel: 'Skorumu Herkese Açık Tabloda Paylaş',
  leaderboardOptInDesc: 'Yalnızca açık olduğunda takma adın ve puanın genel liderlik tablosunda yayınlanır',
  leaderboardNicknameLabel: 'Oyun İçi Takma Ad',
  leaderboardNicknamePlaceholder: 'Örn. GölgeAvcı (boşsa Avcı #XXXX)',
  leaderboardPhotoLabel: 'Google Profil Fotoğrafını Göster',
  leaderboardPhotoDesc: 'Kapalıysa genel tabloda profil fotoğrafın yerine baş harf gösterilir',
  leaderboardRemoveBtn: 'Kaydımı Tablodan Kaldır',
  leaderboardRemovedMsg: 'Liderlik tablosundaki kaydın kaldırıldı.',
  authPopupClosed: 'Giriş penceresi kapatıldı. Misafir olarak oynayabilir veya tekrar deneyebilirsin.',
  authErrorGeneric: 'Google girişi tamamlanamadı. Lütfen tekrar dene.',

  settingsTitle: 'Oyun Ayarları',
  settingsSubtitle: 'Ses, titreşim ve dil tercihlerini oyuna başlamadan özelleştir.',
  vibrationLabel: 'Titreşim',
  vibrationDesc: 'Ateş, hasar ve patlamalarda dokunsal geri bildirim',
  musicLabel: 'Müzik',
  musicDesc: 'Post-apokaliptik ortam müziği',
  sfxLabel: 'Efekt Sesleri',
  sfxDesc: 'Silah, zombi hırlaması, araç ve patlama efektleri',
  bloodFilterLabel: 'Kan ve Tehlike Filtresi',
  bloodFilterDesc: 'Zombi Sürüsü sırasında kenarlardan akan kan izleri, kırmızı sis ve kalp atışı vinyeti',
  lowEffectsLabel: 'Düşük Efekt Modu',
  lowEffectsDesc: 'Ekran sarsıntısı, ağır sis ve fazla parçacıkları kapatır; temel savaş sinyallerini korur',
  hordeFrequencyLabel: 'Zombi Sürüsü Sıklığı',
  hordeFrequencyDesc: 'Zombi Sürüsü etkinliklerinin tur içinde ne sıklıkla tetikleneceğini belirle',
  hordeFrequencyOptions: {
    low: 'Düşük',
    medium: 'Orta',
    high: 'Yüksek',
  },
  hordeFrequencyHints: {
    low: 'Nadir · ~54sn',
    medium: 'Dengeli · ~32sn',
    high: 'Yoğun · ~18sn',
  },
  zombieSpawnRateLabel: 'Zombi Doğma Sıklığı',
  zombieSpawnRateDesc: 'Haritadaki zombi yoğunluğunu ve doğma hızını istediğin gibi azalt veya artır',
  zombieSpawnRateOptions: {
    low: 'Az',
    normal: 'Normal',
    high: 'Yoğun',
    extreme: 'Kaotik',
  },
  zombieSpawnRateHints: {
    low: '0.65x',
    normal: '1.0x',
    high: '1.45x',
    extreme: '1.95x',
  },
  languageLabel: 'Dil Seçimi',
  languageDesc: 'Oyun arayüzü için tercih ettiğin dili seç',
  toggleOn: 'Açık',
  toggleOff: 'Kapalı',
  closeSettings: 'Kaydet ve Kapat',
  resetGameLabel: 'Oyunu Sıfırla',
  resetGameDesc: 'Tüm ilerlemeyi, puanları, altınları, TL bakiyesini, açık haritaları ve kayıtlı oyunları sıfırlar',
  resetGameBtn: 'Oyunu Sıfırla',
  resetGameConfirmPrompt: 'Tüm oyun ilerlemen kalıcı olarak silinecek ve 1. turdan sıfırlanacak. Emin misin?',
  resetGameConfirmBtn: 'Evet, Sıfırla',
  resetGameCancelBtn: 'Vazgeç',

  installApp: 'Uygulamayı Yükle (Android / Web)',
  appInstalled: 'Uygulama Yüklü',
  offlineBanner: 'Çevrimdışı mod — yerel olarak oynamaya devam edebilirsin',
  iosInstallTip: 'Paylaş > Ana Ekrana Ekle ile uygulamayı yükleyebilirsin.',
  androidApkLabel: 'Android APK (Son Sürüm)',
  androidApkDesc: 'En güncel Zomshot Android APK dosyasını doğrudan indir ve yükle',
  androidApkBtn: 'APK İndir',

  dailyMission: 'Günün Görevi',
  dailyMissionCompleted: '✓ Günlük Görev Tamamlandı',
  dailyMissionRewardClaimed: 'Bonus altın ödülü kazanıldı',
  progressLabel: 'İlerleme',
  nextMissionIn: 'Yeni görev',
  dailyMissionToastTitle: 'GÜNLÜK GÖREV TAMAMLANDI!',
  coinsWord: 'Altın',

  livesLabel: 'Can Hakkı',
  hpLabel: 'Can',
  shieldLabel: 'Kalkan',
  roundLabel: 'Tur',
  zoneLabel: 'Bölge',
  scoreLabel: 'Puan',
  comboLabel: 'Kombo',
  restingPaused: 'Mola · Süre Duraklatıldı',
  lifestealWarning: 'Hızlı + Can Çalan Zombiler',
  bossMainLabel: 'ANA BOSS',
  bossObjective: 'Boss’u Yok Et veya 2 Dakika Dayan',
  bossArmor: 'Zırh',
  chestLabel: 'Sandık',
  superProtection: 'Süper Koruma',
  superOrb: '✦ Süper Küre',
  weaponBoost: 'Aşırı Güç',
  speedBoost: 'Turbo Hız',
  flawlessYes: 'Bu tur hasarsız ✓',
  flawlessNo: 'Bu tur hasar alındı',
  fuelRamMode: 'Benzin · Zombi Ezme Modu',
  driveHint: 'WASD / Oklarla Sür · Zombilere Çarp',
  enterVehicle: 'Araca Bin (F)',
  exitVehicle: 'Araçtan İn (F)',
  roofRestBanner: 'Çatıda Moladasın · Ev İçine Girip Sürpriz Hediye ve Yaşayan Arayabilirsin',
  enterHouse: 'Ev İçine Gir (E)',
  climbRoof: 'Çatıya Çık · Mola Ver (F)',
  leaveRoof: 'Çatıdan İn (F)',
  placeBarricade: 'Barikat Kur (B)',
  autoFireOn: 'Oto-Ateş: Açık',
  autoFireOff: 'Oto-Ateş: Kapalı',
  fireButton: 'ATEŞ',
  muteLabel: 'Sesi Kapat (M)',
  unmuteLabel: 'Sesi Aç (M)',
  pauseLabel: 'Oyunu Duraklat (P)',

  roundCompleteHeader: 'Tamamlandı',
  shopHeading: 'İkmal ve Geliştirme Mağazası',
  goldLabel: 'Altın',
  roundZombies: 'Tur Zombisi',
  totalScore: 'Toplam Puan',
  chooseNextHunter: 'Sonraki Tur Avcısını Seç',
  switchHunterHint: 'Her tur öncesi karakter değiştirebilirsin',
  levelWord: 'Seviye',
  ultimateLevel: '✦ Son Gelişim Seviyesi',
  bossNextWarning: 'Sıradaki Tur: ANA BOSS TURU! Boss’u yok et veya süre bitene kadar dayan.',
  continueHint: 'Kalkanın yenilenir ve keşfettiğin şehirde yeni tur başlar.',
  enterBossRound: 'Boss Turuna Gir',
  continueRound: 'Oyuna Devam Et',
  upgradeNames: {
    weapon: 'Silah',
    health: 'Can',
    speed: 'Hız',
    shield: 'Kalkan',
  },
  upgradeDescs: {
    weapon: 'Hasar, saçma adedi ve atış hızını yükseltir.',
    health: 'Maksimum canı artırır ve anında iyileştirir.',
    speed: 'Koşu hızını ve çevikliği yükseltir.',
    shield: 'Hasar emen kalkanı ve yenilenme hızını güçlendirir.',
  },
  upgradeAction: (name) => `${name} Geliştir`,
  starPromo: (n) => `★ ${n}. Yıldızı Al`,
  diamondPromo: (n) => `◆ ${n}. Mavi Elması Al`,
  orbPromo: '✦ Süper Renkli Küre Al',

  safeHousePaused: 'Güvenli Ev · Süre Duraklatıldı',
  houseSearchCount: 'Ev İçi Arama',
  searchedWord: 'Arandı',
  searchGiftHint: 'Ara · Sürpriz Hediye',
  survivorFound: 'Evde Yaşayan İnsan Bulundu',
  femaleSurvivor: 'Kadın Sığınmacı',
  maleSurvivor: 'Erkek Sığınmacı',
  kissedBadge: 'Hediye Alındı',
  strongerGiftTitle: 'Daha Güçlü Sürpriz Hediye',
  strongerGiftSummary: '+2 Seviye Geliştirme · Yüksek Coin · Tam Can & Kalkan · 24sn Süper Koruma',
  kissSurvivorBtn: 'Hediye İste',
  strongerGiftClaimed: 'Güçlü Sürpriz Hediye Alındı!',
  emptyApartmentTitle: 'Sessiz Boş Daire',
  emptyApartmentDesc:
    'Bu evde şu an kimse saklanmıyor ama dolaplarda ve çantalarda işine yarayacak sürpriz hediyeler kalmış olabilir.',
  exitBuildingBtn: 'Binadan Çık',
  exitBuildingHint: 'Çıkışta çevredeki zombiler temizlenir ve güvenli şekilde sokağa inersin.',

  pausedTitle: 'Oyun Duraklatıldı',
  resumeBtn: 'Devam Et',
  saveRunBtn: 'Oyunumu Kaydet (Sonra Devam Et)',
  saveRunSuccess: 'Oyun kaydedildi! Çıksan bile ana menüden devam edebilirsin.',
  saveRunError: 'Kayıt başarısız! Tarayıcı depolama alanı dolu veya engelli.',
  restartBtn: 'Yeniden Başla',
  mainMenuBtn: 'Ana Menü',
  allLivesLost: 'Tüm Can Hakları Bitti',
  gameOverTitle: 'Oyun Bitti',
  gameOverDesc: '3 can hakkın tükendi. Tekrar başladığında oyun 1. turdan en başa sıfırlanır.',
  newRecord: 'Yeni En İyi Rekor!',
  finalScore: 'Son Puan',
  zombiesKilled: 'Vurulan Zombi',
  zonesExplored: 'Keşfedilen Bölge',
  playAgainBtn: 'Tekrar Oyna',

  hunterWeapon: {
    male: 'Pompalı Tüfek',
    female: 'Nişancı Tüfeği',
    female2: 'Zırhlı Karabina',
    male3: 'Süngülü Pompalı',
    male2: 'Taktik Karabina',
    female3: 'Akıncı Tüfeği',
  },
  hunterPerk: {
    male: 'Geniş saçma · +10 Kalkan',
    female: 'Hızlı delici atış · +%7 Hız',
    female2: '+15 Can · +15 Kalkan · Delici',
    male3: '+30 Can · +20 Kalkan · Ağır Saçma',
    male2: '+10 Can · Seri Atış · Dengeli',
    female3: '+%14 Hız · En Seri Delici Atış',
  },
  maleGenderLabel: 'Erkek',
  femaleGenderLabel: 'Kadın',
};

const EN: Translations = {
  pageTitle: 'Zomshot — Endless City Zombie Survival',
  bestScore: 'Best Score',
  titleSubtitle:
    'Hunt zombies across an endless ruined city, open surprise supply chests, and upgrade your weapon, health, speed, and shield every 2 minutes.',
  selectCharacter: 'Choose Your Character',
  huntersTab: 'Lead Hunters',
  survivorsTab: 'Custom Characters (10)',
  selectedBadge: 'Selected',
  activeBadge: 'Active',
  startGame: 'Start Game',
  settings: 'Settings',
  featureInfiniteCity: 'Endless City',
  featureTwoMinRounds: '2-Minute Rounds',
  featureSurpriseChests: 'Surprise Chests',
  featureDailyMissions: 'Daily Missions',
  controlsHint:
    'WASD / Joystick Move · Mouse / Fire Shoot · B Barricade · F Vehicle / Roof · P Pause · M Audio',

  googleSignIn: 'Sign in with Google',
  googleSigningIn: 'Signing in...',
  googleSignInHint: 'Save your scores, best records, and settings to the cloud.',
  signedInAs: 'Signed In',
  cloudSynced: 'Cloud Save Active',
  cloudSyncing: 'Syncing...',
  signOut: 'Sign Out',
  guestMode: 'Guest Mode',
  topScores: 'Leaderboard',
  noLeaderboardYet: 'No scores yet — set the first record!',
  leaderboardLoading: 'Loading leaderboard...',
  leaderboardOffline: 'Offline — leaderboard requires an internet connection.',
  leaderboardError: 'Unable to load leaderboard right now.',
  leaderboardRetry: 'Retry',
  leaderboardUnverifiedNote: 'Unverified Client Score',
  leaderboardGuestNotice: 'Sign in with Google and opt in via Settings to appear on the leaderboard.',
  leaderboardNextRefreshLabel: 'Next update',
  leaderboardRefreshing: 'Updating...',
  leaderboardPrivacyTitle: 'Leaderboard Privacy',
  leaderboardOptInLabel: 'Publish My Score Publicly',
  leaderboardOptInDesc: 'Only shares your nickname and score on the public leaderboard when enabled',
  leaderboardNicknameLabel: 'Public Game Nickname',
  leaderboardNicknamePlaceholder: 'e.g. NightHunter (defaults to Avcı #XXXX)',
  leaderboardPhotoLabel: 'Show Google Profile Photo',
  leaderboardPhotoDesc: 'When off, only an initial avatar is displayed publicly',
  leaderboardRemoveBtn: 'Remove My Entry',
  leaderboardRemovedMsg: 'Your leaderboard entry has been removed.',
  authPopupClosed: 'Sign-in window closed. Play as guest or try again.',
  authErrorGeneric: 'Google sign-in failed. Please try again.',

  settingsTitle: 'Game Settings',
  settingsSubtitle: 'Customize vibration, music, sound effects, and language before playing.',
  vibrationLabel: 'Vibration',
  vibrationDesc: 'Haptic feedback on shots, hits, and explosions',
  musicLabel: 'Music',
  musicDesc: 'Post-apocalyptic ambient soundtrack',
  sfxLabel: 'Sound Effects',
  sfxDesc: 'Firearms, zombie growls, vehicles, and explosions',
  bloodFilterLabel: 'Blood & Danger Filter',
  bloodFilterDesc: 'Inward-flowing blood trails, crimson mist, and heartbeat vignette during Zombie Hordes',
  lowEffectsLabel: 'Low-Effects Mode',
  lowEffectsDesc: 'Disables screen shake, heavy fog, and extra particles while keeping core combat signals',
  hordeFrequencyLabel: 'Zombie Horde Frequency',
  hordeFrequencyDesc: 'Choose how often Zombie Horde events trigger during each round',
  hordeFrequencyOptions: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
  },
  hordeFrequencyHints: {
    low: 'Rare · ~54s',
    medium: 'Balanced · ~32s',
    high: 'Intense · ~18s',
  },
  zombieSpawnRateLabel: 'Zombie Spawn Rate',
  zombieSpawnRateDesc: 'Decrease or increase zombie density and spawn frequency across maps',
  zombieSpawnRateOptions: {
    low: 'Low',
    normal: 'Normal',
    high: 'High',
    extreme: 'Extreme',
  },
  zombieSpawnRateHints: {
    low: '0.65x',
    normal: '1.0x',
    high: '1.45x',
    extreme: '1.95x',
  },
  languageLabel: 'Language',
  languageDesc: 'Choose your preferred game interface language',
  toggleOn: 'On',
  toggleOff: 'Off',
  closeSettings: 'Save & Close',
  resetGameLabel: 'Reset Game',
  resetGameDesc: 'Clears all progress, scores, coins, TL wallet, unlocked maps, and saved runs',
  resetGameBtn: 'Reset Game',
  resetGameConfirmPrompt: 'All game progress will be permanently erased and reset to Round 1. Are you sure?',
  resetGameConfirmBtn: 'Yes, Reset',
  resetGameCancelBtn: 'Cancel',

  installApp: 'Install App (Android / Web)',
  appInstalled: 'App Installed',
  offlineBanner: 'Offline mode — you can keep playing locally',
  iosInstallTip: 'Tap Share > Add to Home Screen to install.',
  androidApkLabel: 'Android APK (Latest)',
  androidApkDesc: 'Download and install the latest Zomshot Android APK directly',
  androidApkBtn: 'Download APK',

  dailyMission: 'Daily Mission',
  dailyMissionCompleted: '✓ Daily Mission Complete',
  dailyMissionRewardClaimed: 'Bonus coin reward claimed',
  progressLabel: 'Progress',
  nextMissionIn: 'Next mission',
  dailyMissionToastTitle: 'DAILY MISSION COMPLETE!',
  coinsWord: 'Coins',

  livesLabel: 'Lives',
  hpLabel: 'Health',
  shieldLabel: 'Shield',
  roundLabel: 'Round',
  zoneLabel: 'Sector',
  scoreLabel: 'Score',
  comboLabel: 'Combo',
  restingPaused: 'Resting · Timer Paused',
  lifestealWarning: 'Fast + Lifesteal Zombies',
  bossMainLabel: 'MAIN BOSS',
  bossObjective: 'Defeat the Boss or Survive 2 Minutes',
  bossArmor: 'Armor',
  chestLabel: 'Chest',
  superProtection: 'Super Shield',
  superOrb: '✦ Super Orb',
  weaponBoost: 'Overdrive',
  speedBoost: 'Turbo Speed',
  flawlessYes: 'No damage taken ✓',
  flawlessNo: 'Damage taken this round',
  fuelRamMode: 'Fuel · Zombie Ram Mode',
  driveHint: 'WASD / Arrows Drive · Ram Zombies',
  enterVehicle: 'Enter Car (F)',
  exitVehicle: 'Exit Car (F)',
  roofRestBanner: 'Safe on Rooftop · Enter the House for Surprise Gifts & Survivors',
  enterHouse: 'Enter House (E)',
  climbRoof: 'Climb Roof · Rest (F)',
  leaveRoof: 'Leave Roof (F)',
  placeBarricade: 'Barricade (B)',
  autoFireOn: 'Auto-Fire: On',
  autoFireOff: 'Auto-Fire: Off',
  fireButton: 'FIRE',
  muteLabel: 'Mute Audio (M)',
  unmuteLabel: 'Unmute Audio (M)',
  pauseLabel: 'Pause Game (P)',

  roundCompleteHeader: 'Completed',
  shopHeading: 'Supply & Upgrade Shop',
  goldLabel: 'Coins',
  roundZombies: 'Round Kills',
  totalScore: 'Total Score',
  chooseNextHunter: 'Choose Next Round Hunter',
  switchHunterHint: 'Switch character before every round',
  levelWord: 'Level',
  ultimateLevel: '✦ Final Evolution Tier',
  bossNextWarning: 'Next Up: MAIN BOSS ROUND! Destroy the Boss or survive until the timer ends.',
  continueHint: 'Your shield refills and the next round begins in your city.',
  enterBossRound: 'Enter Boss Round',
  continueRound: 'Continue',
  upgradeNames: {
    weapon: 'Weapon',
    health: 'Health',
    speed: 'Speed',
    shield: 'Shield',
  },
  upgradeDescs: {
    weapon: 'Increases damage, pellet count, and fire rate.',
    health: 'Raises max health and heals immediately.',
    speed: 'Boosts movement speed and agility.',
    shield: 'Strengthens shield capacity and recharge rate.',
  },
  upgradeAction: (name) => `Upgrade ${name}`,
  starPromo: (n) => `★ Claim Star ${n}`,
  diamondPromo: (n) => `◆ Claim Blue Diamond ${n}`,
  orbPromo: '✦ Claim Super Prismatic Orb',

  safeHousePaused: 'Safe House · Timer Paused',
  houseSearchCount: 'House Search',
  searchedWord: 'Searched',
  searchGiftHint: 'Search · Surprise Gift',
  survivorFound: 'Living Survivor Found',
  femaleSurvivor: 'Female Survivor',
  maleSurvivor: 'Male Survivor',
  kissedBadge: 'Gift Claimed',
  strongerGiftTitle: 'Stronger Surprise Gift',
  strongerGiftSummary: '+2 Upgrade Levels · High Coins · Full HP & Shield · 24s Super Protection',
  kissSurvivorBtn: 'Ask for Gift',
  strongerGiftClaimed: 'Stronger Surprise Gift Claimed!',
  emptyApartmentTitle: 'Quiet Empty Apartment',
  emptyApartmentDesc:
    'Nobody is sheltering here right now, but useful surprise gifts may still be hidden inside the furniture.',
  exitBuildingBtn: 'Exit Building',
  exitBuildingHint: 'Nearby zombies are cleared when you step back onto the street safely.',

  pausedTitle: 'Game Paused',
  resumeBtn: 'Resume',
  saveRunBtn: 'Save Game (Continue Later)',
  saveRunSuccess: 'Game saved! You can resume anytime from the main menu.',
  saveRunError: 'Save failed! Browser storage is full or blocked.',
  restartBtn: 'Restart',
  mainMenuBtn: 'Main Menu',
  allLivesLost: 'All Lives Depleted',
  gameOverTitle: 'Game Over',
  gameOverDesc: 'All 3 lives are gone. Starting again resets your run back to Round 1.',
  newRecord: 'New High Score!',
  finalScore: 'Final Score',
  zombiesKilled: 'Zombies Slain',
  zonesExplored: 'Sectors Explored',
  playAgainBtn: 'Play Again',

  hunterWeapon: {
    male: 'Combat Shotgun',
    female: 'Marksman Rifle',
    female2: 'Armored Carbine',
    male3: 'Bayonet Shotgun',
    male2: 'Tactical Carbine',
    female3: 'Raider Carbine',
  },
  hunterPerk: {
    male: 'Wide spread · +10 Shield',
    female: 'Fast piercing rounds · +7% Speed',
    female2: '+15 HP · +15 Shield · Piercing',
    male3: '+30 HP · +20 Shield · Heavy Buckshot',
    male2: '+10 HP · Rapid Fire · Balanced',
    female3: '+14% Speed · Fastest Piercing Fire',
  },
  maleGenderLabel: 'Male',
  femaleGenderLabel: 'Female',
};

const DE: Translations = {
  pageTitle: 'Zomshot — Endlose Stadt Zombie-Überleben',
  bestScore: 'Bestpunktzahl',
  titleSubtitle:
    'Jage Zombies in einer endlosen Ruinenstadt, öffne Überraschungskisten und verbessere alle 2 Minuten Waffe, Leben, Tempo und Schild.',
  selectCharacter: 'Wähle deinen Charakter',
  huntersTab: 'Hauptjäger',
  survivorsTab: 'Eigene Charaktere (10)',
  selectedBadge: 'Gewählt',
  activeBadge: 'Aktiv',
  startGame: 'Spiel starten',
  settings: 'Einstellungen',
  featureInfiniteCity: 'Endlose Stadt',
  featureTwoMinRounds: '2-Minuten-Runden',
  featureSurpriseChests: 'Überraschungskisten',
  featureDailyMissions: 'Tagesmissionen',
  controlsHint:
    'WASD / Joystick Bewegung · Maus / Feuer Angriff · B Barrikade · F Fahrzeug / Dach · P Pause · M Ton',

  googleSignIn: 'Mit Google anmelden',
  googleSigningIn: 'Anmeldung...',
  googleSignInHint: 'Speichere Punkte, Rekorde und Einstellungen sicher in der Cloud.',
  signedInAs: 'Angemeldet',
  cloudSynced: 'Cloud-Speicher aktiv',
  cloudSyncing: 'Speichert...',
  signOut: 'Abmelden',
  guestMode: 'Gastmodus',
  topScores: 'Bestenliste',
  noLeaderboardYet: 'Noch keine Punkte — stell den ersten Rekord auf!',
  leaderboardLoading: 'Bestenliste wird geladen...',
  leaderboardOffline: 'Offline — Bestenliste erfordert eine Internetverbindung.',
  leaderboardError: 'Bestenliste konnte derzeit nicht geladen werden.',
  leaderboardRetry: 'Erneut versuchen',
  leaderboardUnverifiedNote: 'Ungeprüfte Client-Punktzahl',
  leaderboardGuestNotice: 'Melde dich mit Google an und aktiviere die Freigabe in den Einstellungen.',
  leaderboardNextRefreshLabel: 'Nächste Aktualisierung',
  leaderboardRefreshing: 'Wird aktualisiert...',
  leaderboardPrivacyTitle: 'Datenschutz der Bestenliste',
  leaderboardOptInLabel: 'Punktzahl öffentlich teilen',
  leaderboardOptInDesc: 'Veröffentlicht deinen Spitznamen und Punktestand nur wenn aktiviert',
  leaderboardNicknameLabel: 'Öffentlicher Spitzname',
  leaderboardNicknamePlaceholder: 'z.B. SchattenJäger',
  leaderboardPhotoLabel: 'Google-Profilbild anzeigen',
  leaderboardPhotoDesc: 'Wenn deaktiviert, wird nur ein Initialen-Symbol angezeigt',
  leaderboardRemoveBtn: 'Meinen Eintrag entfernen',
  leaderboardRemovedMsg: 'Dein Bestenlisten-Eintrag wurde entfernt.',
  authPopupClosed: 'Anmeldefenster geschlossen. Spiele als Gast oder versuche es erneut.',
  authErrorGeneric: 'Google-Anmeldung fehlgeschlagen. Bitte erneut versuchen.',

  settingsTitle: 'Spieleinstellungen',
  settingsSubtitle: 'Passe Vibration, Musik, Soundeffekte und Sprache vor dem Start an.',
  vibrationLabel: 'Vibration',
  vibrationDesc: 'Haptisches Feedback bei Schüssen, Treffern und Explosionen',
  musicLabel: 'Musik',
  musicDesc: 'Postapokalyptische Hintergrundmusik',
  sfxLabel: 'Soundeffekte',
  sfxDesc: 'Schüsse, Zombie-Knurren, Fahrzeuge und Explosionen',
  bloodFilterLabel: 'Blut- & Gefahrenfilter',
  bloodFilterDesc: 'Einwärts fließende Blutspuren, roter Nebel und Herzschlag-Vignette bei Zombie-Horden',
  lowEffectsLabel: 'Niedrige Effekte',
  lowEffectsDesc: 'Deaktiviert Kamerawackeln, schweren Nebel und extra Partikel; Kampfsignale bleiben klar',
  hordeFrequencyLabel: 'Zombie-Horden-Häufigkeit',
  hordeFrequencyDesc: 'Bestimme, wie oft Zombie-Horden-Events pro Runde ausgelöst werden',
  hordeFrequencyOptions: {
    low: 'Niedrig',
    medium: 'Mittel',
    high: 'Hoch',
  },
  hordeFrequencyHints: {
    low: 'Selten · ~54s',
    medium: 'Normal · ~32s',
    high: 'Intensiv · ~18s',
  },
  zombieSpawnRateLabel: 'Zombie-Spawn-Rate',
  zombieSpawnRateDesc: 'Reduziere oder erhöhe die Zombie-Dichte und Spawn-Geschwindigkeit nach Wunsch',
  zombieSpawnRateOptions: {
    low: 'Wenig',
    normal: 'Normal',
    high: 'Hoch',
    extreme: 'Extrem',
  },
  zombieSpawnRateHints: {
    low: '0.65x',
    normal: '1.0x',
    high: '1.45x',
    extreme: '1.95x',
  },
  languageLabel: 'Sprache',
  languageDesc: 'Wähle deine bevorzugte Spielsprache',
  toggleOn: 'An',
  toggleOff: 'Aus',
  closeSettings: 'Speichern & Schließen',
  resetGameLabel: 'Spiel zurücksetzen',
  resetGameDesc: 'Löscht alle Fortschritte, Punkte, Münzen, TL-Guthaben, freigeschalteten Karten und Spielstände',
  resetGameBtn: 'Spiel zurücksetzen',
  resetGameConfirmPrompt: 'Dein gesamter Spielfortschritt wird dauerhaft gelöscht und auf Runde 1 zurückgesetzt. Sicher?',
  resetGameConfirmBtn: 'Ja, zurücksetzen',
  resetGameCancelBtn: 'Abbrechen',

  installApp: 'App installieren (Android / Web)',
  appInstalled: 'App installiert',
  offlineBanner: 'Offline-Modus — du kannst lokal weiterspielen',
  iosInstallTip: 'Teilen > Zum Home-Bildschirm hinzufügen zum Installieren.',
  androidApkLabel: 'Android APK (Aktuell)',
  androidApkDesc: 'Lade die neueste Zomshot Android-APK direkt herunter und installiere sie',
  androidApkBtn: 'APK Laden',

  dailyMission: 'Tagesmission',
  dailyMissionCompleted: '✓ Tagesmission abgeschlossen',
  dailyMissionRewardClaimed: 'Bonus-Münzen erhalten',
  progressLabel: 'Fortschritt',
  nextMissionIn: 'Neue Mission',
  dailyMissionToastTitle: 'TAGESMISSION ABGESCHLOSSEN!',
  coinsWord: 'Münzen',

  livesLabel: 'Leben',
  hpLabel: 'Energie',
  shieldLabel: 'Schild',
  roundLabel: 'Runde',
  zoneLabel: 'Sektor',
  scoreLabel: 'Punkte',
  comboLabel: 'Kombo',
  restingPaused: 'Pause · Zeit angehalten',
  lifestealWarning: 'Schnelle + Lebensraub-Zombies',
  bossMainLabel: 'HAUPTBOSS',
  bossObjective: 'Besiege den Boss oder überlebe 2 Minuten',
  bossArmor: 'Rüstung',
  chestLabel: 'Kiste',
  superProtection: 'Superschutz',
  superOrb: '✦ Superkugel',
  weaponBoost: 'Überladung',
  speedBoost: 'Turbo-Tempo',
  flawlessYes: 'Kein Schaden genommen ✓',
  flawlessNo: 'Schaden in dieser Runde',
  fuelRamMode: 'Benzin · Zombie-Rammmodus',
  driveHint: 'WASD / Pfeile Fahren · Zombies rammen',
  enterVehicle: 'Einsteigen (F)',
  exitVehicle: 'Aussteigen (F)',
  roofRestBanner: 'Sicher auf dem Dach · Betritt das Haus für Geschenke & Überlebende',
  enterHouse: 'Haus betreten (E)',
  climbRoof: 'Aufs Dach · Pause (F)',
  leaveRoof: 'Vom Dach steigen (F)',
  placeBarricade: 'Barrikade (B)',
  autoFireOn: 'Auto-Feuer: An',
  autoFireOff: 'Auto-Feuer: Aus',
  fireButton: 'FEUER',
  muteLabel: 'Ton aus (M)',
  unmuteLabel: 'Ton an (M)',
  pauseLabel: 'Spiel pausieren (P)',

  roundCompleteHeader: 'Abgeschlossen',
  shopHeading: 'Versorgungs- & Upgrade-Shop',
  goldLabel: 'Münzen',
  roundZombies: 'Runden-Kills',
  totalScore: 'Gesamtpunkte',
  chooseNextHunter: 'Jäger für nächste Runde',
  switchHunterHint: 'Charakter vor jeder Runde wechselbar',
  levelWord: 'Stufe',
  ultimateLevel: '✦ Höchste Entwicklungsstufe',
  bossNextWarning: 'Nächste Runde: HAUPTBOSS! Besiege den Boss oder halte bis zum Ende durch.',
  continueHint: 'Dein Schild lädt sich auf und die nächste Runde startet.',
  enterBossRound: 'Boss-Runde starten',
  continueRound: 'Weiter spielen',
  upgradeNames: {
    weapon: 'Waffe',
    health: 'Leben',
    speed: 'Tempo',
    shield: 'Schild',
  },
  upgradeDescs: {
    weapon: 'Erhöht Schaden, Streuung und Feuerrate.',
    health: 'Erhöht maximales Leben und heilt sofort.',
    speed: 'Steigert Laufgeschwindigkeit und Agilität.',
    shield: 'Verstärkt Schildkapazität und Regeneration.',
  },
  upgradeAction: (name) => `${name} verbessern`,
  starPromo: (n) => `★ Stern ${n} freischalten`,
  diamondPromo: (n) => `◆ Blauer Diamant ${n}`,
  orbPromo: '✦ Super-Farbkugel erhalten',

  safeHousePaused: 'Schutzhaus · Zeit pausiert',
  houseSearchCount: 'Haussuche',
  searchedWord: 'Durchsucht',
  searchGiftHint: 'Suchen · Überraschung',
  survivorFound: 'Überlebende Person gefunden',
  femaleSurvivor: 'Überlebende',
  maleSurvivor: 'Überlebender',
  kissedBadge: 'Geschenk erhalten',
  strongerGiftTitle: 'Stärkeres Überraschungsgeschenk',
  strongerGiftSummary: '+2 Upgrade-Stufen · Viele Münzen · Volles Leben & Schild · 24s Schutz',
  kissSurvivorBtn: 'Um Geschenk bitten',
  strongerGiftClaimed: 'Starkes Geschenk erhalten!',
  emptyApartmentTitle: 'Stille leere Wohnung',
  emptyApartmentDesc:
    'Hier versteckt sich gerade niemand, aber in Schränken und Taschen liegen noch nützliche Geschenke.',
  exitBuildingBtn: 'Gebäude verlassen',
  exitBuildingHint: 'Beim Verlassen werden Zombies in der Nähe sicher entfernt.',

  pausedTitle: 'Spiel pausiert',
  resumeBtn: 'Fortsetzen',
  saveRunBtn: 'Spiel speichern (Später fortsetzen)',
  saveRunSuccess: 'Spiel gespeichert! Du kannst jederzeit im Hauptmenü fortsetzen.',
  saveRunError: 'Speichern fehlgeschlagen! Browser-Speicher ist voll oder blockiert.',
  restartBtn: 'Neu starten',
  mainMenuBtn: 'Hauptmenü',
  allLivesLost: 'Alle Leben verbraucht',
  gameOverTitle: 'Spiel vorbei',
  gameOverDesc: 'Alle 3 Leben sind aufgebraucht. Ein Neustart beginnt wieder bei Runde 1.',
  newRecord: 'Neuer Rekord!',
  finalScore: 'Endpunktzahl',
  zombiesKilled: 'Besiegte Zombies',
  zonesExplored: 'Erkundete Sektoren',
  playAgainBtn: 'Nochmal spielen',

  hunterWeapon: {
    male: 'Schrotflinte',
    female: 'Präzisionsgewehr',
    female2: 'Panzer-Karabiner',
    male3: 'Bajonett-Schrotflinte',
    male2: 'Taktik-Karabiner',
    female3: 'Plünderer-Karabiner',
  },
  hunterPerk: {
    male: 'Breite Streuung · +10 Schild',
    female: 'Schnelle Schüsse · +7% Tempo',
    female2: '+15 Leben · +15 Schild · Durchschlag',
    male3: '+30 Leben · +20 Schild · Schwere Streuung',
    male2: '+10 Leben · Schnellfeuer · Ausgewogen',
    female3: '+14% Tempo · Höchste Feuerrate',
  },
  maleGenderLabel: 'Männlich',
  femaleGenderLabel: 'Weiblich',
};

const FR: Translations = {
  pageTitle: 'Zomshot — Survie Zombie en Ville Infinie',
  bestScore: 'Meilleur Score',
  titleSubtitle:
    'Chassez les zombies dans une ville en ruines infinie, ouvrez des coffres surprises et améliorez arme, santé, vitesse et bouclier toutes les 2 minutes.',
  selectCharacter: 'Choisissez votre personnage',
  huntersTab: 'Chasseurs Principaux',
  survivorsTab: 'Personnages Perso (10)',
  selectedBadge: 'Choisi',
  activeBadge: 'Actif',
  startGame: 'Commencer',
  settings: 'Paramètres',
  featureInfiniteCity: 'Ville Infinie',
  featureTwoMinRounds: 'Manches de 2 min',
  featureSurpriseChests: 'Coffres Surprises',
  featureDailyMissions: 'Missions du Jour',
  controlsHint:
    'WASD / Joystick Déplacer · Souris / Tir · B Barricade · F Véhicule / Toit · P Pause · M Son',

  googleSignIn: 'Connexion avec Google',
  googleSigningIn: 'Connexion...',
  googleSignInHint: 'Sauvegardez vos scores, records et préférences dans le cloud.',
  signedInAs: 'Connecté',
  cloudSynced: 'Sauvegarde Cloud active',
  cloudSyncing: 'Synchronisation...',
  signOut: 'Déconnexion',
  guestMode: 'Mode Invité',
  topScores: 'Classement',
  noLeaderboardYet: 'Aucun score enregistré — soyez le premier !',
  leaderboardLoading: 'Chargement du classement...',
  leaderboardOffline: 'Hors ligne — le classement nécessite une connexion Internet.',
  leaderboardError: 'Impossible de charger le classement pour le moment.',
  leaderboardRetry: 'Réessayer',
  leaderboardUnverifiedNote: 'Score Client Non Vérifié',
  leaderboardGuestNotice: 'Connectez-vous avec Google et activez le partage dans les paramètres.',
  leaderboardNextRefreshLabel: 'Prochaine mise à jour',
  leaderboardRefreshing: 'Mise à jour...',
  leaderboardPrivacyTitle: 'Confidentialité du Classement',
  leaderboardOptInLabel: 'Publier mon score publiquement',
  leaderboardOptInDesc: 'Partage votre pseudo et score sur le classement uniquement si activé',
  leaderboardNicknameLabel: 'Pseudo Public',
  leaderboardNicknamePlaceholder: 'ex. ChasseurOmbre',
  leaderboardPhotoLabel: 'Afficher la photo Google',
  leaderboardPhotoDesc: 'Si désactivé, seule une initiale est affichée publiquement',
  leaderboardRemoveBtn: 'Retirer mon entrée',
  leaderboardRemovedMsg: 'Votre entrée a été retirée du classement.',
  authPopupClosed: 'Fenêtre fermée. Jouez en invité ou réessayez.',
  authErrorGeneric: 'Échec de la connexion Google. Veuillez réessayer.',

  settingsTitle: 'Paramètres du Jeu',
  settingsSubtitle: 'Configurez vibrations, musique, effets sonores et langue avant de jouer.',
  vibrationLabel: 'Vibration',
  vibrationDesc: 'Retour haptique lors des tirs, dégâts et explosions',
  musicLabel: 'Musique',
  musicDesc: 'Ambiance musicale post-apocalyptique',
  sfxLabel: 'Effets Sonores',
  sfxDesc: 'Tirs, grognements de zombies, véhicules et explosions',
  bloodFilterLabel: 'Filtre Sang & Danger',
  bloodFilterDesc: 'Coulées de sang vers le centre, brume rouge et vignette cardiaque pendant la Horde',
  lowEffectsLabel: 'Mode Effets Réduits',
  lowEffectsDesc: 'Désactive les secousses, le brouillard lourd et les particules superflues tout en gardant les signaux',
  hordeFrequencyLabel: 'Fréquence de la Horde',
  hordeFrequencyDesc: 'Choisissez la fréquence de déclenchement des événements Horde Zombi',
  hordeFrequencyOptions: {
    low: 'Faible',
    medium: 'Moyenne',
    high: 'Élevée',
  },
  hordeFrequencyHints: {
    low: 'Rare · ~54s',
    medium: 'Normal · ~32s',
    high: 'Intense · ~18s',
  },
  zombieSpawnRateLabel: 'Fréquence d’apparition',
  zombieSpawnRateDesc: 'Réduisez ou augmentez le nombre et la cadence d’apparition des zombies',
  zombieSpawnRateOptions: {
    low: 'Faible',
    normal: 'Normal',
    high: 'Élevé',
    extreme: 'Extrême',
  },
  zombieSpawnRateHints: {
    low: '0.65x',
    normal: '1.0x',
    high: '1.45x',
    extreme: '1.95x',
  },
  languageLabel: 'Langue',
  languageDesc: 'Sélectionnez la langue de l’interface',
  toggleOn: 'Activé',
  toggleOff: 'Désactivé',
  closeSettings: 'Enregistrer et Fermer',
  resetGameLabel: 'Réinitialiser le Jeu',
  resetGameDesc: 'Efface toute progression, scores, pièces, solde TL, cartes débloquées et parties sauvegardées',
  resetGameBtn: 'Réinitialiser',
  resetGameConfirmPrompt: 'Toute votre progression sera définitivement effacée et remise à la Manche 1. Continuer ?',
  resetGameConfirmBtn: 'Oui, réinitialiser',
  resetGameCancelBtn: 'Annuler',

  installApp: 'Installer l’App (Android / Web)',
  appInstalled: 'App Installée',
  offlineBanner: 'Mode hors ligne — vous pouvez continuer à jouer localement',
  iosInstallTip: 'Partager > Sur l’écran d’accueil pour installer.',
  androidApkLabel: 'APK Android (Dernière)',
  androidApkDesc: 'Téléchargez et installez directement la dernière version Android APK de Zomshot',
  androidApkBtn: 'Télécharger APK',

  dailyMission: 'Mission du Jour',
  dailyMissionCompleted: '✓ Mission du Jour Terminée',
  dailyMissionRewardClaimed: 'Récompense en pièces obtenue',
  progressLabel: 'Progression',
  nextMissionIn: 'Prochaine mission',
  dailyMissionToastTitle: 'MISSION DU JOUR TERMINÉE !',
  coinsWord: 'Pièces',

  livesLabel: 'Vies',
  hpLabel: 'Santé',
  shieldLabel: 'Bouclier',
  roundLabel: 'Manche',
  zoneLabel: 'Secteur',
  scoreLabel: 'Score',
  comboLabel: 'Combo',
  restingPaused: 'Repos · Chrono en pause',
  lifestealWarning: 'Zombies Rapides + Vol de Vie',
  bossMainLabel: 'BOSS PRINCIPAL',
  bossObjective: 'Vainquez le Boss ou survivez 2 minutes',
  bossArmor: 'Armure',
  chestLabel: 'Coffre',
  superProtection: 'Super Protection',
  superOrb: '✦ Super Orbe',
  weaponBoost: 'Surcharge',
  speedBoost: 'Vitesse Turbo',
  flawlessYes: 'Aucun dégât subi ✓',
  flawlessNo: 'Dégâts subis cette manche',
  fuelRamMode: 'Carburant · Mode Bélier',
  driveHint: 'WASD / Flèches Conduire · Percuter les zombies',
  enterVehicle: 'Monter (F)',
  exitVehicle: 'Descendre (F)',
  roofRestBanner: 'En sécurité sur le toit · Entrez dans la maison pour cadeaux et survivants',
  enterHouse: 'Entrer dans la Maison (E)',
  climbRoof: 'Monter sur le Toit (F)',
  leaveRoof: 'Quitter le Toit (F)',
  placeBarricade: 'Barricade (B)',
  autoFireOn: 'Tir Auto : Activé',
  autoFireOff: 'Tir Auto : Désactivé',
  fireButton: 'TIR',
  muteLabel: 'Couper le son (M)',
  unmuteLabel: 'Activer le son (M)',
  pauseLabel: 'Pause (P)',

  roundCompleteHeader: 'Terminée',
  shopHeading: 'Boutique d’Améliorations',
  goldLabel: 'Pièces',
  roundZombies: 'Zombies (Manche)',
  totalScore: 'Score Total',
  chooseNextHunter: 'Choisir le Chasseur Suivant',
  switchHunterHint: 'Changez de personnage avant chaque manche',
  levelWord: 'Niveau',
  ultimateLevel: '✦ Niveau Ultime',
  bossNextWarning: 'Suivant : MANCHE BOSS ! Éliminez le Boss ou survivez jusqu’à la fin.',
  continueHint: 'Votre bouclier se recharge et la manche suivante démarre.',
  enterBossRound: 'Affronter le Boss',
  continueRound: 'Continuer',
  upgradeNames: {
    weapon: 'Arme',
    health: 'Santé',
    speed: 'Vitesse',
    shield: 'Bouclier',
  },
  upgradeDescs: {
    weapon: 'Augmente dégâts, projectiles et cadence de tir.',
    health: 'Augmente la santé max et soigne immédiatement.',
    speed: 'Améliore vitesse de course et agilité.',
    shield: 'Renforce le bouclier et sa régénération.',
  },
  upgradeAction: (name) => `Améliorer ${name}`,
  starPromo: (n) => `★ Débloquer Étoile ${n}`,
  diamondPromo: (n) => `◆ Diamant Bleu ${n}`,
  orbPromo: '✦ Obtenir Super Orbe Colorée',

  safeHousePaused: 'Abri Sûr · Chrono en pause',
  houseSearchCount: 'Fouille de la Maison',
  searchedWord: 'Fouillé',
  searchGiftHint: 'Fouiller · Cadeau Surprise',
  survivorFound: 'Survivant Trouvé',
  femaleSurvivor: 'Survivante',
  maleSurvivor: 'Survivant',
  kissedBadge: 'Cadeau reçu',
  strongerGiftTitle: 'Cadeau Surprise Renforcé',
  strongerGiftSummary: '+2 Niveaux · Gros Bonus Pièces · Santé & Bouclier Max · 24s Protection',
  kissSurvivorBtn: 'Demander un cadeau',
  strongerGiftClaimed: 'Cadeau Renforcé Reçu !',
  emptyApartmentTitle: 'Appartement Vide et Calme',
  emptyApartmentDesc:
    'Personne ne s’abrite ici pour le moment, mais des cadeaux utiles se cachent peut-être dans les meubles.',
  exitBuildingBtn: 'Sortir du Bâtiment',
  exitBuildingHint: 'Les zombies proches sont dégagés pour sortir en toute sécurité.',

  pausedTitle: 'Jeu en Pause',
  resumeBtn: 'Reprendre',
  saveRunBtn: 'Sauvegarder (Continuer plus tard)',
  saveRunSuccess: 'Partie sauvegardée ! Reprenez à tout moment depuis le menu principal.',
  saveRunError: 'Échec de la sauvegarde ! Stockage du navigateur plein ou bloqué.',
  restartBtn: 'Recommencer',
  mainMenuBtn: 'Menu Principal',
  allLivesLost: 'Toutes les vies épuisées',
  gameOverTitle: 'Partie Terminée',
  gameOverDesc: 'Vos 3 vies sont épuisées. Recommencer réinitialise la partie à la manche 1.',
  newRecord: 'Nouveau Record !',
  finalScore: 'Score Final',
  zombiesKilled: 'Zombies Éliminés',
  zonesExplored: 'Secteurs Explorés',
  playAgainBtn: 'Rejouer',

  hunterWeapon: {
    male: 'Fusil à Pompe',
    female: 'Fusil de Précision',
    female2: 'Carabine Blindée',
    male3: 'Pompe à Baïonnette',
    male2: 'Carabine Tactique',
    female3: 'Carabine de Pilleur',
  },
  hunterPerk: {
    male: 'Tir dispersé · +10 Bouclier',
    female: 'Tirs perçants rapides · +7% Vitesse',
    female2: '+15 PV · +15 Bouclier · Perçant',
    male3: '+30 PV · +20 Bouclier · Tir Lourd',
    male2: '+10 PV · Cadence Rapide · Équilibré',
    female3: '+14% Vitesse · Cadence Maximale',
  },
  maleGenderLabel: 'Homme',
  femaleGenderLabel: 'Femme',
};

const ES: Translations = {
  pageTitle: 'Zomshot — Supervivencia Zombi en Ciudad Infinita',
  bestScore: 'Mejor Puntuación',
  titleSubtitle:
    'Caza zombis en una ciudad en ruinas infinita, abre cofres sorpresa y mejora arma, salud, velocidad y escudo cada 2 minutos.',
  selectCharacter: 'Elige tu Personaje',
  huntersTab: 'Cazadores Principales',
  survivorsTab: 'Personajes Propios (10)',
  selectedBadge: 'Elegido',
  activeBadge: 'Activo',
  startGame: 'Empezar Juego',
  settings: 'Ajustes',
  featureInfiniteCity: 'Ciudad Infinita',
  featureTwoMinRounds: 'Rondas de 2 Min',
  featureSurpriseChests: 'Cofres Sorpresa',
  featureDailyMissions: 'Misiones Diarias',
  controlsHint:
    'WASD / Joystick Mover · Ratón / Disparo · B Barricada · F Vehículo / Techo · P Pausa · M Audio',

  googleSignIn: 'Iniciar sesión con Google',
  googleSigningIn: 'Conectando...',
  googleSignInHint: 'Guarda tus puntuaciones, récords y ajustes en la nube.',
  signedInAs: 'Sesión iniciada',
  cloudSynced: 'Guardado en la Nube Activo',
  cloudSyncing: 'Guardando...',
  signOut: 'Salir',
  guestMode: 'Modo Invitado',
  topScores: 'Clasificación',
  noLeaderboardYet: 'Aún no hay puntuaciones — ¡sé el primero!',
  leaderboardLoading: 'Cargando clasificación...',
  leaderboardOffline: 'Sin conexión — la clasificación requiere acceso a Internet.',
  leaderboardError: 'No se pudo cargar la clasificación ahora mismo.',
  leaderboardRetry: 'Reintentar',
  leaderboardUnverifiedNote: 'Puntuación de Cliente Sin Verificar',
  leaderboardGuestNotice: 'Inicia sesión con Google y activa el permiso en Ajustes para aparecer.',
  leaderboardNextRefreshLabel: 'Próxima actualización',
  leaderboardRefreshing: 'Actualizando...',
  leaderboardPrivacyTitle: 'Privacidad de la Clasificación',
  leaderboardOptInLabel: 'Publicar mi puntuación públicamente',
  leaderboardOptInDesc: 'Solo comparte tu apodo y puntuación si está activado',
  leaderboardNicknameLabel: 'Apodo Público',
  leaderboardNicknamePlaceholder: 'ej. CazadorSombra',
  leaderboardPhotoLabel: 'Mostrar foto de Google',
  leaderboardPhotoDesc: 'Si está desactivado, solo se muestra una inicial',
  leaderboardRemoveBtn: 'Quitar mi registro',
  leaderboardRemovedMsg: 'Tu registro se ha eliminado de la clasificación.',
  authPopupClosed: 'Ventana cerrada. Juega como invitado o inténtalo de nuevo.',
  authErrorGeneric: 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.',

  settingsTitle: 'Ajustes del Juego',
  settingsSubtitle: 'Configura vibración, música, efectos de sonido e idioma antes de empezar.',
  vibrationLabel: 'Vibración',
  vibrationDesc: 'Respuesta háptica en disparos, golpes y explosiones',
  musicLabel: 'Música',
  musicDesc: 'Banda sonora ambiental postapocalíptica',
  sfxLabel: 'Efectos de Sonido',
  sfxDesc: 'Disparos, gruñidos de zombis, vehículos y explosiones',
  bloodFilterLabel: 'Filtro de Sangre y Peligro',
  bloodFilterDesc: 'Rastros de sangre hacia el centro, niebla roja y viñeta de latido durante la Horda',
  lowEffectsLabel: 'Modo Efectos Bajos',
  lowEffectsDesc: 'Desactiva sacudidas, niebla densa y partículas extra manteniendo las señales de combate',
  hordeFrequencyLabel: 'Frecuencia de la Horda',
  hordeFrequencyDesc: 'Elige con qué frecuencia se activan los eventos de Horda Zombi en cada ronda',
  hordeFrequencyOptions: {
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
  },
  hordeFrequencyHints: {
    low: 'Rara · ~54s',
    medium: 'Normal · ~32s',
    high: 'Intensa · ~18s',
  },
  zombieSpawnRateLabel: 'Frecuencia de aparición',
  zombieSpawnRateDesc: 'Reduce o aumenta la densidad y velocidad de aparición de zombis',
  zombieSpawnRateOptions: {
    low: 'Baja',
    normal: 'Normal',
    high: 'Alta',
    extreme: 'Extrema',
  },
  zombieSpawnRateHints: {
    low: '0.65x',
    normal: '1.0x',
    high: '1.45x',
    extreme: '1.95x',
  },
  languageLabel: 'Idioma',
  languageDesc: 'Selecciona el idioma de la interfaz del juego',
  toggleOn: 'Activado',
  toggleOff: 'Desactivado',
  closeSettings: 'Guardar y Cerrar',
  resetGameLabel: 'Reiniciar Juego',
  resetGameDesc: 'Borra todo el progreso, puntuaciones, monedas, saldo TL, mapas desbloqueados y partidas guardadas',
  resetGameBtn: 'Reiniciar Juego',
  resetGameConfirmPrompt: 'Todo tu progreso se borrará permanentemente y volverás a la Ronda 1. ¿Estás seguro?',
  resetGameConfirmBtn: 'Sí, reiniciar',
  resetGameCancelBtn: 'Cancelar',

  installApp: 'Instalar App (Android / Web)',
  appInstalled: 'App Instalada',
  offlineBanner: 'Modo sin conexión — puedes seguir jugando localmente',
  iosInstallTip: 'Pulsa Compartir > Añadir a pantalla de inicio para instalar.',
  androidApkLabel: 'APK de Android (Última)',
  androidApkDesc: 'Descarga e instala directamente el último APK de Zomshot para Android',
  androidApkBtn: 'Descargar APK',

  dailyMission: 'Misión Diaria',
  dailyMissionCompleted: '✓ Misión Diaria Completada',
  dailyMissionRewardClaimed: 'Recompensa de monedas obtenida',
  progressLabel: 'Progreso',
  nextMissionIn: 'Nueva misión',
  dailyMissionToastTitle: '¡MISIÓN DIARIA COMPLETADA!',
  coinsWord: 'Monedas',

  livesLabel: 'Vidas',
  hpLabel: 'Salud',
  shieldLabel: 'Escudo',
  roundLabel: 'Ronda',
  zoneLabel: 'Sector',
  scoreLabel: 'Puntos',
  comboLabel: 'Combo',
  restingPaused: 'Descanso · Tiempo en Pausa',
  lifestealWarning: 'Zombis Rápidos + Robo de Vida',
  bossMainLabel: 'JEFE PRINCIPAL',
  bossObjective: 'Derrota al Jefe o sobrevive 2 minutos',
  bossArmor: 'Armadura',
  chestLabel: 'Cofre',
  superProtection: 'Súper Protección',
  superOrb: '✦ Súper Orbe',
  weaponBoost: 'Sobrecarga',
  speedBoost: 'Velocidad Turbo',
  flawlessYes: 'Sin daño en esta ronda ✓',
  flawlessNo: 'Daño recibido esta ronda',
  fuelRamMode: 'Combustible · Modo Atropello',
  driveHint: 'WASD / Flechas Conducir · Atropella Zombis',
  enterVehicle: 'Subir al Coche (F)',
  exitVehicle: 'Bajar del Coche (F)',
  roofRestBanner: 'Seguro en la Azotea · Entra a la Casa para Regalos y Supervivientes',
  enterHouse: 'Entrar en la Casa (E)',
  climbRoof: 'Subir al Techo (F)',
  leaveRoof: 'Bajar del Techo (F)',
  placeBarricade: 'Barricada (B)',
  autoFireOn: 'Auto-Disparo: Sí',
  autoFireOff: 'Auto-Disparo: No',
  fireButton: 'FUEGO',
  muteLabel: 'Silenciar (M)',
  unmuteLabel: 'Activar sonido (M)',
  pauseLabel: 'Pausar Juego (P)',

  roundCompleteHeader: 'Completada',
  shopHeading: 'Tienda de Suministros y Mejoras',
  goldLabel: 'Monedas',
  roundZombies: 'Zombis de Ronda',
  totalScore: 'Puntuación Total',
  chooseNextHunter: 'Elige Cazador para Siguiente Ronda',
  switchHunterHint: 'Puedes cambiar de personaje antes de cada ronda',
  levelWord: 'Nivel',
  ultimateLevel: '✦ Nivel de Evolución Final',
  bossNextWarning: '¡Siguiente: RONDA DE JEFE! Elimina al Jefe o resiste hasta el final.',
  continueHint: 'Tu escudo se recarga y comienza una nueva ronda en la ciudad.',
  enterBossRound: 'Entrar a Ronda Jefe',
  continueRound: 'Continuar',
  upgradeNames: {
    weapon: 'Arma',
    health: 'Salud',
    speed: 'Velocidad',
    shield: 'Escudo',
  },
  upgradeDescs: {
    weapon: 'Aumenta daño, proyectiles y cadencia de fuego.',
    health: 'Sube la salud máxima y cura al instante.',
    speed: 'Mejora velocidad de carrera y agilidad.',
    shield: 'Refuerza capacidad y regeneración del escudo.',
  },
  upgradeAction: (name) => `Mejorar ${name}`,
  starPromo: (n) => `★ Obtener Estrella ${n}`,
  diamondPromo: (n) => `◆ Diamante Azul ${n}`,
  orbPromo: '✦ Obtener Súper Orbe Colorido',

  safeHousePaused: 'Refugio Seguro · Tiempo en Pausa',
  houseSearchCount: 'Búsqueda en Casa',
  searchedWord: 'Revisado',
  searchGiftHint: 'Buscar · Regalo Sorpresa',
  survivorFound: 'Superviviente Encontrado',
  femaleSurvivor: 'Superviviente Mujer',
  maleSurvivor: 'Superviviente Hombre',
  kissedBadge: 'Regalo recibido',
  strongerGiftTitle: 'Regalo Sorpresa Más Fuerte',
  strongerGiftSummary: '+2 Niveles · Muchas Monedas · Salud y Escudo al Máx · 24s Protección',
  kissSurvivorBtn: 'Pedir regalo',
  strongerGiftClaimed: '¡Regalo Sorpresa Fuerte Recibido!',
  emptyApartmentTitle: 'Apartamento Vacío y Silencioso',
  emptyApartmentDesc:
    'No hay nadie refugiado ahora mismo, pero puede haber regalos sorpresa escondidos en los muebles.',
  exitBuildingBtn: 'Salir del Edificio',
  exitBuildingHint: 'Al salir se despejan los zombis cercanos para volver seguro a la calle.',

  pausedTitle: 'Juego en Pausa',
  resumeBtn: 'Reanudar',
  saveRunBtn: 'Guardar Partida (Seguir Después)',
  saveRunSuccess: '¡Partida guardada! Puedes continuar desde el menú principal.',
  saveRunError: '¡Error al guardar! El almacenamiento del navegador está lleno o bloqueado.',
  restartBtn: 'Reiniciar',
  mainMenuBtn: 'Menú Principal',
  allLivesLost: 'Sin Vidas Restantes',
  gameOverTitle: 'Fin del Juego',
  gameOverDesc: 'Se acabaron tus 3 vidas. Al reiniciar volverás a empezar desde la Ronda 1.',
  newRecord: '¡Nuevo Récord!',
  finalScore: 'Puntuación Final',
  zombiesKilled: 'Zombis Eliminados',
  zonesExplored: 'Sectores Explorados',
  playAgainBtn: 'Jugar de Nuevo',

  hunterWeapon: {
    male: 'Escopeta Táctica',
    female: 'Rifle de Precisión',
    female2: 'Carabina Blindada',
    male3: 'Escopeta con Bayoneta',
    male2: 'Carabina Táctica',
    female3: 'Carabina Asaltante',
  },
  hunterPerk: {
    male: 'Amplia dispersión · +10 Escudo',
    female: 'Disparo perforante rápido · +7% Vel.',
    female2: '+15 Vida · +15 Escudo · Perforante',
    male3: '+30 Vida · +20 Escudo · Perdigón Pesado',
    male2: '+10 Vida · Fuego Rápido · Equilibrado',
    female3: '+14% Vel. · Cadencia Máxima',
  },
  maleGenderLabel: 'Hombre',
  femaleGenderLabel: 'Mujer',
};

export const TRANSLATIONS: Record<GameLanguage, Translations> = {
  tr: TR,
  en: EN,
  de: DE,
  fr: FR,
  es: ES,
};

export function getTranslations(lang: GameLanguage): Translations {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.tr;
}
