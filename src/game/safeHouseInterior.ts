import type { GameMapId } from './maps';
import { MAX_TOTAL_UPGRADE_LEVEL, isMaleHunter } from './rules';
import type {
  HouseInteriorSession,
  HouseLootSpot,
  HouseSpotRewardKind,
  HouseSurvivorProfile,
  HunterId,
  UpgradeKey,
  UpgradeLevels,
} from './types';

export interface HouseInteriorRoomTemplate {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  spots: Array<{
    id: string;
    label: string;
    hint: string;
    xPct: number;
    yPct: number;
  }>;
}

export const HOUSE_INTERIOR_ROOMS: HouseInteriorRoomTemplate[] = [
  {
    id: 'living',
    title: 'Apartman Oturma Odası',
    subtitle: 'Mum ışığında sessiz bir sığınak — rafları ve çantaları incele.',
    imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
    spots: [
      {
        id: 'bookshelf',
        label: 'Eski Kitaplık',
        hint: 'Kitapların arasına gizlenmiş paket',
        xPct: 16,
        yPct: 50,
      },
      {
        id: 'coffee-table',
        label: 'Ahşap Sehpa',
        hint: 'Not defteri ve telsiz yanı',
        xPct: 52,
        yPct: 75,
      },
      {
        id: 'supply-pack',
        label: 'Sırt Çantası ve Sandık',
        hint: 'Dolap dibinde bırakılmış malzeme',
        xPct: 84,
        yPct: 68,
      },
    ],
  },
  {
    id: 'kitchen',
    title: 'Eski Mutfak Sığınağı',
    subtitle: 'Yağmur cama vururken fener ışığında erzak ve gizli eşyalar ara.',
    imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
    spots: [
      {
        id: 'oak-cabinet',
        label: 'Mutfak Dolabı',
        hint: 'Aralık kalmış meşe kapak',
        xPct: 32,
        yPct: 69,
      },
      {
        id: 'med-pouch',
        label: 'İlk Yardım Çantası',
        hint: 'Masadaki bez sağlık çantası',
        xPct: 67,
        yPct: 73,
      },
      {
        id: 'window-pack',
        label: 'Pencere Çantası',
        hint: 'Yağmurlu pencere önündeki çanta',
        xPct: 78,
        yPct: 47,
      },
    ],
  },
  {
    id: 'bedroom',
    title: 'Çatı Katı Yatak Odası',
    subtitle: 'Sıcak lamba ışığı altında terk edilmiş dolapları ve çekmeceleri yokla.',
    imageUrl: '/src/assets/images/house_interior_bedroom_1795702119114.jpg',
    spots: [
      {
        id: 'leather-satchel',
        label: 'Deri Evrak Çantası',
        hint: 'Sandalye üzerindeki ağır çanta',
        xPct: 22,
        yPct: 69,
      },
      {
        id: 'wardrobe',
        label: 'Antika Gardırop',
        hint: 'Kilitli ahşap dolap bölmesi',
        xPct: 46,
        yPct: 47,
      },
      {
        id: 'nightstand',
        label: 'Başucu Çekmecesi',
        hint: 'Lamba altındaki gizli çekmece',
        xPct: 62,
        yPct: 57,
      },
    ],
  },
];

export const MAP_INTERIOR_ROOMS: Record<GameMapId, HouseInteriorRoomTemplate[]> = {
  standard: HOUSE_INTERIOR_ROOMS,
  industrial_foundry: [
    {
      id: 'foundry-control',
      title: 'Dökümhane Kontrol Odası',
      subtitle: 'Kızgın fırın uğultusunun ardında çelik dolapları ve alet sandıklarını tara.',
      imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
      spots: [
        { id: 'steel-locker', label: 'Çelik Alet Dolabı', hint: 'Kaynak tezgahı yanındaki ağır kasa', xPct: 20, yPct: 46 },
        { id: 'forge-crate', label: 'Kazan Yedek Sandığı', hint: 'Cüruf tüpü arkasına saklanmış kutu', xPct: 56, yPct: 70 },
        { id: 'control-desk', label: 'Vardiya Kontrol Masası', hint: 'Şalter paneli altındaki gizli göz', xPct: 82, yPct: 58 },
      ],
    },
    {
      id: 'foundry-workshop',
      title: 'Kazan Dairesi Sığınağı',
      subtitle: 'Kıvılcım ve duman altında terk edilmiş mühimmat ve mühendislik zulası ara.',
      imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
      spots: [
        { id: 'boiler-shelf', label: 'Boru Hattı Rafı', hint: 'Basınç valflerinin ardındaki çanta', xPct: 28, yPct: 62 },
        { id: 'welder-case', label: 'Kaynakçı Çantası', hint: 'Demir masa üzerindeki kilitli çanta', xPct: 64, yPct: 74 },
        { id: 'shift-bunk', label: 'Vardiya Ranzası', hint: 'Ranza altındaki metal mühimmat kutusu', xPct: 76, yPct: 45 },
      ],
    },
  ],
  toxic_harbor: [
    {
      id: 'harbor-biolab',
      title: 'Liman Karantina Laboratuvarı',
      subtitle: 'Biyo-tehlike lambalarının altında mühürlü kargo sandıklarını ve tıbbi dolapları incele.',
      imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
      spots: [
        { id: 'bio-cabinet', label: 'Karantina İlaç Dolabı', hint: 'Mühürlü serum ve zırh paketi', xPct: 24, yPct: 52 },
        { id: 'cargo-manifest', label: 'Konteyner Gümrük Kasası', hint: 'Rıhtım konşimento masasının altı', xPct: 60, yPct: 68 },
        { id: 'hazmat-pack', label: 'Hazmat Acil Çantası', hint: 'Hava kilidi köşesindeki sarı çanta', xPct: 80, yPct: 44 },
      ],
    },
    {
      id: 'harbor-depot',
      title: 'Rıhtım Depo Kumanda Odası',
      subtitle: 'Liman sisinin ardındaki depoda kaçakçı zulalarını ve tıbbi kitleri bul.',
      imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
      spots: [
        { id: 'dock-crate', label: 'Mühürlü İskele Sandığı', hint: 'Halatların altına gizlenmiş kasa', xPct: 18, yPct: 64 },
        { id: 'radio-bench', label: 'Telsiz Kulesi Masası', hint: 'Deniz radarı yanındaki paket', xPct: 54, yPct: 56 },
        { id: 'med-locker', label: 'Revir Dolabı', hint: 'Acil müdahale bölmesi', xPct: 82, yPct: 70 },
      ],
    },
  ],
  frozen_outpost: [
    {
      id: 'arctic-dome',
      title: 'Kutup Araştırma Kubbesi',
      subtitle: 'Buz fırtınasından korunaklı termal üste kriyo-kasaları ve keşif çantalarını ara.',
      imageUrl: '/src/assets/images/house_interior_bedroom_1795702119114.jpg',
      spots: [
        { id: 'cryo-chest', label: 'Kriyo-Termal Sandık', hint: 'Isıtıcı jeneratörün yanındaki kutu', xPct: 22, yPct: 48 },
        { id: 'radar-console', label: 'Kutup Radar Konsolu', hint: 'Uydu terminali altındaki gizli bölme', xPct: 58, yPct: 66 },
        { id: 'polar-pack', label: 'Buzul Keşif Çantası', hint: 'Kar botlarının yanındaki termal çanta', xPct: 80, yPct: 54 },
      ],
    },
    {
      id: 'arctic-bunk',
      title: 'Termal Kutup Sığınağı',
      subtitle: 'Buz tutmuş camların ardında sıcak jeneratör odasındaki ikmal paketlerini topla.',
      imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
      spots: [
        { id: 'heater-rack', label: 'Termal İkmal Rafı', hint: 'Sıcak hava menfezi yanındaki kutu', xPct: 26, yPct: 60 },
        { id: 'lab-freezer', label: 'Numune Dolabı', hint: 'Kilitli biyoloji kaseti', xPct: 64, yPct: 48 },
        { id: 'expedition-trunk', label: 'Keşif Sandığı', hint: 'Yatakhanedeki ağır metal sandık', xPct: 78, yPct: 72 },
      ],
    },
  ],
  crimson_desert: [
    {
      id: 'desert-bunker',
      title: 'Kızıl Kanyon Karargahı',
      subtitle: 'Kum fırtınasının dinmediği taş sığınakta cephanelik sandıklarını ve harita masasını yokla.',
      imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
      spots: [
        { id: 'ammo-crate', label: 'Kanyon Cephanelik Sandığı', hint: 'Kum torbalarının ardındaki kasa', xPct: 20, yPct: 58 },
        { id: 'convoy-satchel', label: 'Konvoy Harita Çantası', hint: 'Taş tezgah üzerindeki deri çanta', xPct: 56, yPct: 70 },
        { id: 'water-cache', label: 'Gizli Vaha Zulası', hint: 'Kil testilerin arkasına saklanmış kutu', xPct: 82, yPct: 50 },
      ],
    },
    {
      id: 'desert-vault',
      title: 'Eski Kervansaray Mahzeni',
      subtitle: 'Serin kumtaşı kemerlerin altında eski yağmacıların bıraktığı ekipmanları bul.',
      imageUrl: '/src/assets/images/house_interior_bedroom_1795702119114.jpg',
      spots: [
        { id: 'caravan-chest', label: 'Kervan Demir Sandığı', hint: 'Kilim köşesindeki ağır sandık', xPct: 24, yPct: 66 },
        { id: 'sand-locker', label: 'Keşifçi Dolabı', hint: 'Tozlu rafların üst gözü', xPct: 52, yPct: 46 },
        { id: 'camp-cot', label: 'Karargah Yatağı Altı', hint: 'Örtü altına gizlenmiş silah paketi', xPct: 76, yPct: 64 },
      ],
    },
  ],
  obsidian_citadel: [
    {
      id: 'citadel-sanctum',
      title: 'Obsidyen Kale Mahzeni',
      subtitle: 'Volkanik mangalların kızıl parıltısında kadim silah sunaklarını ve demir sandıkları tara.',
      imageUrl: '/src/assets/images/house_interior_bedroom_1795702119114.jpg',
      spots: [
        { id: 'obsidian-coffer', label: 'Obsidyen Hazine Sandığı', hint: 'Rünlü taş sütunun dibindeki kasa', xPct: 22, yPct: 52 },
        { id: 'alchemy-altar', label: 'Simya ve İksir Tezgahı', hint: 'Kızıl iksir şişelerinin yanındaki paket', xPct: 58, yPct: 68 },
        { id: 'warlord-rack', label: 'Muhafız Zırh Askılığı', hint: 'Kara demir kalkanların ardındaki zula', xPct: 82, yPct: 48 },
      ],
    },
    {
      id: 'citadel-forge',
      title: 'Volkanik Muhafız Odası',
      subtitle: 'Lav damarlarının ısıttığı bazalt odalarda kale muhafızlarının gizli cephanesini keşfet.',
      imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
      spots: [
        { id: 'basalt-vault', label: 'Bazalt Kasa Bölmesi', hint: 'Duvar oyuğundaki mühürlü kutu', xPct: 26, yPct: 62 },
        { id: 'brazier-pack', label: 'Köz Ocağı Çantası', hint: 'Demir mangalın yanındaki ağır çanta', xPct: 62, yPct: 54 },
        { id: 'citadel-chest', label: 'Kale Sığınak Sandığı', hint: 'Taş karyola dibindeki zırh kutusu', xPct: 78, yPct: 72 },
      ],
    },
  ],
  ancient_jungle: [
    {
      id: 'jungle-shrine',
      title: 'Maya Orman Tapınağı Sığınağı',
      subtitle: 'Sarmaşıklarla kaplı taş sunakların arasında keşif sandıklarını ve şifalı iksir keselerini tara.',
      imageUrl: '/src/assets/images/map_ancient_jungle_1796381946372.jpg',
      spots: [
        { id: 'moss-altar', label: 'Yosunlu Taş Sunak', hint: 'Oyma taş kapağın altındaki kutu', xPct: 24, yPct: 52 },
        { id: 'explorer-satchel', label: 'Kaşif Sırt Çantası', hint: 'Banyan köklerinin yanındaki çanta', xPct: 58, yPct: 68 },
        { id: 'spring-cache', label: 'Pınar Başı Sandığı', hint: 'Turkuaz suyun kenarındaki ahşap kasa', xPct: 80, yPct: 58 },
      ],
    },
    {
      id: 'jungle-treehouse',
      title: 'Banyan Gözetleme Barınağı',
      subtitle: 'Yağmur ormanı kanopisinin altında bambu raflarda saklanan hayatta kalma malzemelerini topla.',
      imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
      spots: [
        { id: 'bamboo-rack', label: 'Bambu Malzeme Rafı', hint: 'Halatların ardındaki çelik kutu', xPct: 22, yPct: 56 },
        { id: 'herb-pouch', label: 'Şifalı Bitki Çantası', hint: 'Ahşap masadaki ilk yardım kesesi', xPct: 56, yPct: 72 },
        { id: 'hunter-crate', label: 'Orman Avcısı Kasası', hint: 'Köşedeki su geçirmez mühimmat kutusu', xPct: 82, yPct: 50 },
      ],
    },
  ],
  cursed_swamp: [
    {
      id: 'swamp-stilt-cabin',
      title: 'Bataklık Kazıklı Kulübesi',
      subtitle: 'Gaz lambasının titrek ışığında nemli ahşap sandıkları ve bataklık feneri zulalarını yokla.',
      imageUrl: '/src/assets/images/map_cursed_swamp_1796381948766.jpg',
      spots: [
        { id: 'marsh-trunk', label: 'Su Geçirmez Avcı Sandığı', hint: 'Tahta döşeme altındaki gizli göz', xPct: 24, yPct: 60 },
        { id: 'wisp-lantern-shelf', label: 'Fenerci Rafı', hint: 'Parlayan şişelerin yanındaki paket', xPct: 58, yPct: 52 },
        { id: 'boatman-pack', label: 'Kayıkçı Çantası', hint: 'İskele kapısının ardındaki ağır çanta', xPct: 80, yPct: 68 },
      ],
    },
    {
      id: 'swamp-dock-house',
      title: 'Sisli İskele Barınağı',
      subtitle: 'Dışarıdaki bataklık sisi koyulaşırken eski balıkçı dolaplarını ve ağ sandıklarını incele.',
      imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
      spots: [
        { id: 'net-locker', label: 'Balıkçı Dolabı', hint: 'Ağların arkasına gizlenmiş zırh kutusu', xPct: 28, yPct: 64 },
        { id: 'bayou-medkit', label: 'Bataklık Panzehir Çantası', hint: 'Masa üzerindeki yeşil mühürlü kutu', xPct: 62, yPct: 70 },
        { id: 'cypress-box', label: 'Selvi Sandığı', hint: 'Kiriş altındaki demir kilitli sandık', xPct: 78, yPct: 46 },
      ],
    },
  ],
  sunken_temple: [
    {
      id: 'temple-oasis-hall',
      title: 'Altın Vaha Tapınak Odası',
      subtitle: 'Meşale ışığında parlayan hiyeroglif duvarların dibindeki kadim hazine sandıklarını aç.',
      imageUrl: '/src/assets/images/map_sunken_temple_1796381949152.jpg',
      spots: [
        { id: 'pharaoh-coffer', label: 'Firavun Altın Sandığı', hint: 'Mozaik kaidenin üzerindeki ağır sandık', xPct: 24, yPct: 56 },
        { id: 'oasis-amphora', label: 'Vaha Testisi Zulası', hint: 'Turkuaz kanalın yanındaki gizli bölme', xPct: 56, yPct: 68 },
        { id: 'solar-relic', label: 'Güneş Muhafızı Dolabı', hint: 'Sütun arkasına saklanmış ekipman paketi', xPct: 82, yPct: 48 },
      ],
    },
    {
      id: 'temple-scribe-chamber',
      title: 'Kumtaşı Yazıcı Mahzeni',
      subtitle: 'Güneş fırtınasından korunaklı taş odada antik haritaları ve arkeolog sandıklarını incele.',
      imageUrl: '/src/assets/images/house_interior_bedroom_1795702119114.jpg',
      spots: [
        { id: 'arch-trunk', label: 'Arkeolog Sandığı', hint: 'Taş duvarın dibindeki deri kasa', xPct: 22, yPct: 64 },
        { id: 'gold-urn', label: 'Altın Süslemeli Kavanoz', hint: 'Rafın üst gözündeki gizli kasa', xPct: 52, yPct: 48 },
        { id: 'desert-pack', label: 'Keşif Ekibi Çantası', hint: 'Kandil altındaki dolu erzak çantası', xPct: 76, yPct: 66 },
      ],
    },
  ],
  crystal_cavern: [
    {
      id: 'cavern-miner-outpost',
      title: 'Yeraltı Kristal Madenci Üssü',
      subtitle: 'Ametist damarlarının mor ışığında jeolog kasalarını ve enerji hücrelerini tara.',
      imageUrl: '/src/assets/images/map_crystal_cavern_1796381950112.jpg',
      spots: [
        { id: 'crystal-case', label: 'Kristal Numune Kasası', hint: 'Parlayan kuvars sütununun dibindeki kutu', xPct: 24, yPct: 54 },
        { id: 'drill-locker', label: 'Madenci Ekipman Dolabı', hint: 'Tünel girişindeki çelik dolap', xPct: 58, yPct: 68 },
        { id: 'spore-jar', label: 'Işıklı Mantar Kutusu', hint: 'Mavi mantarların yanındaki mühürlü çanta', xPct: 80, yPct: 52 },
      ],
    },
    {
      id: 'cavern-geode-vault',
      title: 'Derin Geode Sığınağı',
      subtitle: 'Yeraltı sarsıntılarından izole kristal odada unutulmuş yüksek teknoloji kitleri bul.',
      imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
      spots: [
        { id: 'resonance-pack', label: 'Rezonans Akü Sandığı', hint: 'Jeneratör yanındaki parlak kasa', xPct: 20, yPct: 58 },
        { id: 'cave-medkit', label: 'Yeraltı Kurtarma Çantası', hint: 'Kaya tezgah üzerindeki kırmızı çanta', xPct: 54, yPct: 72 },
        { id: 'amethyst-box', label: 'Ametist Zırh Bölmesi', hint: 'Sarkıt arkasındaki kilitli bölme', xPct: 82, yPct: 48 },
      ],
    },
  ],
  meteor_crater: [
    {
      id: 'crater-drop-pod',
      title: 'Yörünge İniş Kapsülü',
      subtitle: 'Anti-yerçekimi kalkanlı uzay kapsülünün içinde acil durum silah ve plazma dolaplarını ara.',
      imageUrl: '/src/assets/images/map_meteor_crater_1796381951257.jpg',
      spots: [
        { id: 'orbital-armory', label: 'Yörünge Silah Dolabı', hint: 'Kapsül kapısı yanındaki titanyum bölme', xPct: 24, yPct: 54 },
        { id: 'plasma-cell', label: 'Plazma Enerji Kasası', hint: 'Kontrol konsolunun altındaki mavi kasa', xPct: 58, yPct: 68 },
        { id: 'eva-kit', label: 'Kozmik Hayatta Kalma Kiti', hint: 'Hava kilidi köşesindeki acil çanta', xPct: 80, yPct: 50 },
      ],
    },
    {
      id: 'crater-research-pod',
      title: 'Krater Bilim Modülü',
      subtitle: 'Dışarıda kozmik fırtına eserken meteor laboratuvarındaki zırh ve kalkan kitlerini topla.',
      imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
      spots: [
        { id: 'meteor-locker', label: 'Meteor Analiz Dolabı', hint: 'Örnek haznesi yanındaki çelik kasa', xPct: 26, yPct: 62 },
        { id: 'grav-pack', label: 'Yerçekimi Denge Çantası', hint: 'Masa üzerindeki mor mühürlü çanta', xPct: 60, yPct: 70 },
        { id: 'beacon-trunk', label: 'Sinyal Verici Sandığı', hint: 'Anten panelinin dibindeki ağır sandık', xPct: 80, yPct: 46 },
      ],
    },
  ],
};

/**
 * 5 distinct female survivors — encountered when playing as the male hunter (Kaan).
 */
export const FEMALE_SURVIVORS: HouseSurvivorProfile[] = [
  {
    id: 'defne',
    gender: 'female',
    name: 'Defne',
    role: 'Mimar · Sığınak Koruyucusu',
    imageUrl: './assets/aistudio/survivors/defne.png',
    greeting:
      'Sonunda yaşayan birini görmek ne güzel... Bu binayı haftalardır güçlendiriyordum, senin için ayırdığım özel bir zırh paketim var.',
    kissReply:
      'Elbette! Bu özel kalkan ve sağlık paketini senin için ayırdım, dışarıda kendine mutlaka dikkat et!',
    giftCategory: 'shield',
    secondaryCategory: 'health',
    giftTitle: 'Defne’nin Güçlü Zırh ve Şifa Paketi',
  },
  {
    id: 'selin',
    gender: 'female',
    name: 'Selin',
    role: 'Eczacı · İlaç Uzmanı',
    imageUrl: './assets/aistudio/survivors/selin.png',
    greeting:
      'Kapıyı tıklattığında çok korktum ama sensin... Çantamda yüksek doz adrenalin ve özel can serumları sakladım.',
    kissReply:
      'Buyur, hepsi senin için hazırlandı! Serumlar ve hız takviyesi artık senin!',
    giftCategory: 'health',
    secondaryCategory: 'speed',
    giftTitle: 'Selin’in Güçlü Adrenalin ve Serum Kiti',
  },
  {
    id: 'zeynep',
    gender: 'female',
    name: 'Zeynep',
    role: 'Sahra Doktoru',
    imageUrl: './assets/aistudio/survivors/zeynep.png',
    greeting:
      'Sıcak bir çay demlemiştim, tam zamanında geldin. Yaralılar için sakladığım en sağlam medikal kalkan bende.',
    kissReply:
      'Şehri kurtaran bir avcıya seve seve veririm. En güçlü iyileştirme ve koruma kalkanımı sana emanet ediyorum.',
    giftCategory: 'health',
    secondaryCategory: 'shield',
    giftTitle: 'Zeynep’in Sahra Şifa ve Koruma Sandığı',
  },
  {
    id: 'aylin',
    gender: 'female',
    name: 'Aylin',
    role: 'Silah Ustası · Mekanik',
    imageUrl: './assets/aistudio/survivors/aylin.png',
    greeting:
      'Silahının sesini sokaktan duydum! Burada özel namlu parçaları ve yüksek kaliteli cephane biriktirmiştim.',
    kissReply:
      'Al bakalım, atölyedeki en iyi parçalar bunlar! Bu özel modifiye parçalarıyla zombilere şans tanıma!',
    giftCategory: 'weapon',
    secondaryCategory: 'shield',
    giftTitle: 'Aylin’in Özel Modifiye Silah Sandığı',
  },
  {
    id: 'ece',
    gender: 'female',
    name: 'Ece',
    role: 'Şehir Kaşifi · Kurye',
    imageUrl: './assets/aistudio/survivors/ece.png',
    greeting:
      'Çatıdan indiğini görünce hemen feneri yaktım! Şehrin en gizli zulasından topladığım hız ve silah paketim hazır.',
    kissReply:
      'İşte gizli zulamın hediyesi! Bu güçlü paket seni gecenin en hızlı avcısı yapacak.',
    giftCategory: 'speed',
    secondaryCategory: 'weapon',
    giftTitle: 'Ece’nin Gizli Kaşif ve Silah Zulası',
  },
];

/**
 * 5 distinct male survivors — encountered when playing as the female hunter (Elif).
 */
export const MALE_SURVIVORS: HouseSurvivorProfile[] = [
  {
    id: 'emre',
    gender: 'male',
    name: 'Emre',
    role: 'İnşaat Mühendisi · Koruyucu',
    imageUrl: './assets/aistudio/survivors/emre.png',
    greeting:
      'İyi ki geldin, günlerdir tek bir dost yüz görmemiştim. Senin için güçlendirilmiş çelik kalkan ve ilk yardım çantası hazırladım.',
    kissReply:
      'İstemen yeterli! Bu özel koruma paketiyle dışarıda hep güvende kal!',
    giftCategory: 'shield',
    secondaryCategory: 'health',
    giftTitle: 'Emre’nin Güçlü Çelik Kalkan Paketi',
  },
  {
    id: 'kerem',
    gender: 'male',
    name: 'Kerem',
    role: 'Telsizci · Gece İzcisi',
    imageUrl: './assets/aistudio/survivors/kerem.png',
    greeting:
      'Telsizde adım seslerini takip ettim, kapıyı senin için araladım. Özel keskin nişancı mühimmatım ve çeviklik ekipmanım burada.',
    kissReply:
      'Bunu senin gibi bir avcı için saklamıştım! En özel mühimmatım ve hız ekipmanım artık seninle!',
    giftCategory: 'speed',
    secondaryCategory: 'weapon',
    giftTitle: 'Kerem’in Gece İzcisi Mühimmat Paketi',
  },
  {
    id: 'mert',
    gender: 'male',
    name: 'Mert',
    role: 'Eski Subay · Cephane Ustası',
    imageUrl: './assets/aistudio/survivors/mert.png',
    greeting:
      'Böyle cesur bir avcıyı bu dairede görmek büyük şans. Kilitli kasamda askeri sınıf silah ve zırh güçlendiricisi var.',
    kissReply:
      'Kasayı açtım, hepsi senin! Bu askeri güçlendirici paketle ana boss bile karşında duramayacak!',
    giftCategory: 'weapon',
    secondaryCategory: 'shield',
    giftTitle: 'Mert’in Askeri Cephane ve Zırh Kasası',
  },
  {
    id: 'burak',
    gender: 'male',
    name: 'Burak',
    role: 'Kimyager · Tıbbi Destek',
    imageUrl: './assets/aistudio/survivors/burak.png',
    greeting:
      'Sakin ol, burası tamamen güvenli. Evdeki malzemelerle özel iyileştirme serumu ve yüksek enerjili fişek hazırladım.',
    kissReply:
      'Memnuniyetle! Hazırladığım bütün formüller ve destek paketi senin olsun!',
    giftCategory: 'health',
    secondaryCategory: 'weapon',
    giftTitle: 'Burak’ın Özel Formül ve Silah Paketi',
  },
  {
    id: 'arda',
    gender: 'male',
    name: 'Arda',
    role: 'Kurye · Şehir Rehberi',
    imageUrl: './assets/aistudio/survivors/arda.png',
    greeting:
      'Yağmur altında çatıya çıktığını pencereden gördüm. Senin gibi biri için sakladığım en hızlı ekipman ve can kiti burada.',
    kissReply:
      'Hemen teslim ediyorum! Bu güçlü sürpriz hediye seni sokaklarda yenilmez kılacak!',
    giftCategory: 'speed',
    secondaryCategory: 'health',
    giftTitle: 'Arda’nın Güçlü Hız ve Can Kiti',
  },
];

const UPGRADE_LABELS_TR: Record<UpgradeKey, string> = {
  weapon: 'Silah',
  health: 'Can',
  speed: 'Hız',
  shield: 'Kalkan',
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Enforces strict opposite-gender survivor matching:
 * Male hunter (Kaan) -> Female survivors; Female hunter (Elif) -> Male survivors.
 */
export function getOppositeGenderSurvivors(hunterId: HunterId): HouseSurvivorProfile[] {
  return isMaleHunter(hunterId) ? FEMALE_SURVIVORS : MALE_SURVIVORS;
}

/**
 * Deterministically creates a Safe-House interior session for a specific building.
 * The first building entered in a run (`visitIndex === 0`) always contains a living
 * survivor so players experience the survivor encounter right away; subsequent houses
 * have a ~72% chance and cycle cleanly across all 5 opposite-gender survivors.
 */
export function createHouseInteriorSession(
  buildingKey: string,
  hunterId: HunterId,
  visitIndex: number,
  mapId: GameMapId = 'standard'
): HouseInteriorSession {
  const seedKey =
    mapId === 'standard' ? `${buildingKey}:${hunterId}` : `${mapId}:${buildingKey}:${hunterId}`;
  const seed = hashString(seedKey);
  const templates = MAP_INTERIOR_ROOMS[mapId] ?? HOUSE_INTERIOR_ROOMS;
  const room = templates[seed % templates.length];

  const spotKindsPool: HouseSpotRewardKind[] = [
    'weapon',
    'health',
    'speed',
    'shield',
    'coins',
    'materials',
  ];

  // Guarantee at least one direct upgrade gift + coin/material variety across the 3 spots
  const spots: HouseLootSpot[] = room.spots.map((tpl, idx) => {
    let rewardKind: HouseSpotRewardKind;
    if (idx === 0) {
      const upgradeKeys: UpgradeKey[] = ['weapon', 'health', 'speed', 'shield'];
      rewardKind = upgradeKeys[(seed + visitIndex) % upgradeKeys.length];
    } else if (idx === 1) {
      rewardKind = (seed + idx) % 2 === 0 ? 'coins' : 'materials';
    } else {
      rewardKind = spotKindsPool[(seed + idx * 5 + visitIndex) % spotKindsPool.length];
    }
    return {
      ...tpl,
      rewardKind,
      searched: false,
      rewardSummary: null,
    };
  });

  const hasSurvivor = visitIndex === 0 ? true : (seed % 100) < 72;
  let survivor: HouseInteriorSession['survivor'] = null;
  if (hasSurvivor) {
    const roster = getOppositeGenderSurvivors(hunterId);
    const chosen = roster[(visitIndex + (seed % roster.length)) % roster.length];
    survivor = {
      ...chosen,
      kissed: false,
      rewardSummary: null,
    };
  }

  return {
    buildingKey,
    mapId,
    roomId: room.id,
    roomTitle: room.title,
    roomSubtitle: room.subtitle,
    imageUrl: room.imageUrl,
    spots,
    survivor,
    lastEventText: null,
    lastEventKind: null,
  };
}

export interface HouseLootOutcome {
  upgrades: UpgradeLevels;
  bonusCoins: number;
  hpHeal: number;
  shieldRestore: number;
  materialsGain: number;
  weaponBoostDuration: number;
  speedBoostDuration: number;
  protectionDuration: number;
  summaryText: string;
  toastType: UpgradeKey;
}

/**
 * Resolves a regular searchable hiding spot inside a Safe-House.
 */
export function resolveHouseSpotLoot(
  spot: HouseLootSpot,
  upgrades: UpgradeLevels,
  round: number
): HouseLootOutcome {
  const next: UpgradeLevels = { ...upgrades };
  const clampedRound = Math.max(1, Math.floor(round));

  if (spot.rewardKind === 'coins') {
    const bonusCoins = 28 + clampedRound * 7;
    return {
      upgrades: next,
      bonusCoins,
      hpHeal: 0,
      shieldRestore: 0,
      materialsGain: 0,
      weaponBoostDuration: 0,
      speedBoostDuration: 0,
      protectionDuration: 0,
      summaryText: `+${bonusCoins} Coin bulundu`,
      toastType: 'weapon',
    };
  }

  if (spot.rewardKind === 'materials') {
    const bonusCoins = 14 + clampedRound * 3;
    return {
      upgrades: next,
      bonusCoins,
      hpHeal: 25,
      shieldRestore: 15,
      materialsGain: 2,
      weaponBoostDuration: 0,
      speedBoostDuration: 0,
      protectionDuration: 0,
      summaryText: `+2 Barikat Malzemesi · +${bonusCoins} Coin · +25 Can`,
      toastType: 'shield',
    };
  }

  const key: UpgradeKey = spot.rewardKind;
  const upgraded = next[key] < MAX_TOTAL_UPGRADE_LEVEL;
  if (upgraded) {
    next[key] += 1;
  }
  const bonusCoins = upgraded ? 16 + clampedRound * 4 : 42 + clampedRound * 6;
  const hpHeal = key === 'health' ? 45 : 15;
  const shieldRestore = key === 'shield' ? 35 : 0;

  return {
    upgrades: next,
    bonusCoins,
    hpHeal,
    shieldRestore,
    materialsGain: 0,
    weaponBoostDuration: key === 'weapon' ? 10 : 0,
    speedBoostDuration: key === 'speed' ? 10 : 0,
    protectionDuration: upgraded ? 0 : 12,
    summaryText: upgraded
      ? `${UPGRADE_LABELS_TR[key]} +1 Seviye · +${bonusCoins} Coin`
      : `${UPGRADE_LABELS_TR[key]} Zirvede · +${bonusCoins} Coin · 12sn Koruma`,
    toastType: key,
  };
}

/**
 * Resolves the stronger surprise gift earned by kissing a sheltering survivor.
 * Strictly stronger than normal room loot: grants +2 upgrade levels across two stats,
 * generous bonus coins, full heal + shield refill, materials, and extended combat/protection buffs.
 */
export function resolveSurvivorKissGift(
  survivor: HouseSurvivorProfile,
  upgrades: UpgradeLevels,
  round: number
): HouseLootOutcome {
  const next: UpgradeLevels = { ...upgrades };
  const clampedRound = Math.max(1, Math.floor(round));
  const upgradedParts: string[] = [];

  const keys: UpgradeKey[] = [survivor.giftCategory, survivor.secondaryCategory];
  for (const k of keys) {
    if (next[k] < MAX_TOTAL_UPGRADE_LEVEL) {
      next[k] += 1;
      upgradedParts.push(`${UPGRADE_LABELS_TR[k]} +1`);
    }
  }

  const bonusCoins = 75 + clampedRound * 15 + (2 - upgradedParts.length) * 35;
  const upgradeText =
    upgradedParts.length > 0 ? `${upgradedParts.join(' & ')} · ` : 'Tam Zirve Bonus · ';

  return {
    upgrades: next,
    bonusCoins,
    hpHeal: 200,
    shieldRestore: 160,
    materialsGain: 2,
    weaponBoostDuration: 20,
    speedBoostDuration: 20,
    protectionDuration: 24,
    summaryText: `${upgradeText}+${bonusCoins} Coin · Tam Can/Kalkan · 24sn Süper Koruma`,
    toastType: survivor.giftCategory,
  };
}
