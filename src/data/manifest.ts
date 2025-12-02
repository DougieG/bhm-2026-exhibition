// ============================================
// Black History Month 2026 Virtual Exhibition
// Complete Garment Manifest
// ============================================

import type { GarmentAsset, RoomConfig, CountryCode } from '../types';

// Helper to generate asset paths
const assetPath = (country: CountryCode, id: string) => ({
  modelPath: `/assets/models/${country}/${id}.glb`,
  posterPath: `/assets/posters/${country}/${id}.png`,
  videoPath: `/assets/videos/${country}/${id}.mp4`,
});

// ============================================
// SOUTH AFRICA GARMENTS
// ============================================
export const southAfricaGarments: GarmentAsset[] = [
  {
    id: 'SA-1',
    title: 'Tswana Botswetsi (Seclusion Period) Heritage Dress',
    type: 'Dress',
    designer: 'Thebe Magugu',
    illustrator: 'Phathu Nembilwi',
    ...assetPath('sa', 'SA-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/70846cd34fa14f8fab5de08ad6f7093d/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'SA-2',
    title: 'Seana Marena (Chief\'s Blanket) and Mokorotlo (Hat) of the Kingdom of Lesotho',
    type: 'Blanket + Hat ensemble',
    notes: 'Associated with King Moshoeshoe II',
    ...assetPath('sa', 'SA-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/9b6def4067004628a47da258557a78f6/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'SA-3',
    title: 'Xhosa Women\'s Breast Cloth, Skirt, and Bracelet',
    period: '1964 & 1970',
    type: 'Multi-piece outfit',
    ...assetPath('sa', 'SA-3'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/5d7fe9a27f9044d2aa2d20ec9c187ab5/1/c/0?colorway=0&autoRotate=1',
  },
];

// ============================================
// NIGERIA GARMENTS
// ============================================
export const nigeriaGarments: GarmentAsset[] = [
  {
    id: 'NG-1',
    title: 'Men\'s Outfit with Adire Textile',
    designer: 'Adeju Thompson (Lagos Space Programme)',
    period: '2024',
    ...assetPath('ng', 'NG-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/3ed8c98f44004af19c59b025fcdb8939/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'NG-2',
    title: 'Jacket in Dakala Cloth inspired by Adire Textile',
    designer: 'Nkwo Onwuka (NKWO Design Studio)',
    period: '2019',
    ...assetPath('ng', 'NG-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/704bb990dac942dcb1e12eee785915ea/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'NG-3',
    title: 'Hausa Chief\'s Ceremonial Riga (Prestige Gown) and Wando (Trousers)',
    period: '1911 & early–mid 1900s',
    ...assetPath('ng', 'NG-3'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/2d4a6c2c9a6f488b99085f5054b46ab4/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'NG-4',
    title: 'Yoruba Chief\'s Slippers',
    period: 'Early 20th century',
    ...assetPath('ng', 'NG-4'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/455e3d9bc0e844ef9bcf07385663e4ba/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'NG-5',
    title: 'Yoruba Men\'s Gbariye Ceremonial Attire, Fila (Hat), and Bata (Shoes)',
    period: 'Late 19th–20th century',
    ...assetPath('ng', 'NG-5'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/1a61978328674393a1c28830cdeb0948/1/c/1?autoRotate=1',
  },
  {
    id: 'NG-6',
    title: 'Bata Ileke – Yoruba King\'s Slippers',
    period: 'Late 19th century',
    ...assetPath('ng', 'NG-6'),
  },
  {
    id: 'NG-7',
    title: 'Yoruba Women\'s Ceremonial Attire with Aso Oke (Woven with ethnic motifs)',
    period: 'Early 1900s',
    ...assetPath('ng', 'NG-7'),
  },
];

// ============================================
// CÔTE D'IVOIRE GARMENTS
// ============================================
export const coteIvoireGarments: GarmentAsset[] = [
  {
    id: 'CI-1',
    title: 'Dashiki Robe with "Angelina" Wax Print',
    notes: 'Design lineage from Vlisco "Angelina" print (1969)',
    ...assetPath('ci', 'CI-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/80e9f73c082d4d34a0d4923d6594287a/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'CI-2',
    title: 'Men\'s Dashiki Set fused Eurocentric and Rural Ivorian Styles',
    designer: 'Pathé Ouédraogo (Pathé\'O)',
    period: '2023',
    ...assetPath('ci', 'CI-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/b07091200de243d28c12c6ed6ddceafb/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'CI-3',
    title: 'Denim Set Tribute to Marie-Thérèse Houphouët-Boigny',
    designer: 'Jean-Yves Kouassi Yébiéyin & Gaston Ouedraogo (Djainin)',
    period: '2023',
    ...assetPath('ci', 'CI-3'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/1a19815593454c12817a37ea8353cb04/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'CI-4',
    title: 'Marie-Thérèse Houphouët-Boigny\'s White House State Dinner Dress',
    period: '1962',
    ...assetPath('ci', 'CI-4'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/390f9adc8c3646c09bd278ea3f1be3c3/1/c/0?colorway=0&autoRotate=1',
  },
];

// ============================================
// KENYA GARMENTS
// ============================================
export const kenyaGarments: GarmentAsset[] = [
  {
    id: 'KE-1',
    title: 'Jacket Inspired by Zanzibar Women\'s Kanga Wrapper',
    designer: 'Katungulu Mwendwa (Katush)',
    period: '2022',
    ...assetPath('ke', 'KE-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/47c86ce45acd4ec2a4f8058f9ae34e48/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'KE-2',
    title: 'Zanzibar Women\'s Kanga Wrapper (Handkerchief Print)',
    notes: 'Textile reference piece',
    ...assetPath('ke', 'KE-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/fd914120ead94c04936ad41b94778ca9/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'KE-3',
    title: 'Clogs of Swahili People',
    period: 'Late 19th century',
    ...assetPath('ke', 'KE-3'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/982282b09946437dbd5953c5eabca3ce/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'KE-4',
    title: 'Kikuyu Women\'s Traditional Outfit and Jewelry',
    period: 'Early 1900s (c. 1902–1906)',
    components: 'Dress + multiple jewelry items',
    ...assetPath('ke', 'KE-4'),
  },
];

// ============================================
// ETHIOPIA GARMENTS
// ============================================
export const ethiopiaGarments: GarmentAsset[] = [
  {
    id: 'ET-1',
    title: 'Dress using Ethiopia\'s Traditional Handwoven Techniques',
    designer: 'Liya Kebede (lemlem)',
    period: '2014',
    ...assetPath('et', 'ET-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/09233b0cd9df4c478bba854c0b664862/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ET-2',
    title: 'Emperor Tewodros II\'s Shirt and Trousers (Red Damask with Gold Embroidery)',
    period: '1869',
    ...assetPath('et', 'ET-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/3f687b6ef56046bba50fa31f40755467/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ET-3',
    title: 'Emperor Tewodros II\'s Golden Slippers',
    period: '1868',
    ...assetPath('et', 'ET-3'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/065284830d0b473883a8f9b801c0f52a/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ET-4',
    title: 'Queen Woyzaro Terunesh\'s Kabba (Cloak with Hood)',
    period: 'Mid 19th century',
    ...assetPath('et', 'ET-4'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/01bfea2720c041b8acc8660ec6949792/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ET-5',
    title: 'Queen Woyzaro Terunesh\'s Kamis (Wedding Dress)',
    period: '1860',
    ...assetPath('et', 'ET-5'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/ed5ec081ef7e4c9da2eb5c13297ec59d/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ET-6',
    title: 'Queen Woyzaro Terunesh\'s Silver Slippers',
    period: 'Mid 1800s',
    ...assetPath('et', 'ET-6'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/e80c0c0681ff4f729560f2f2f922b283/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ET-7',
    title: 'Prince Alemayehu\'s Robe and Necklace',
    period: '1868',
    ...assetPath('et', 'ET-7'),
  },
  {
    id: 'ET-8',
    title: 'Empress Zewditu\'s Royal Ceremonial Outfit',
    period: '1916–1930',
    ...assetPath('et', 'ET-8'),
  },
];

// ============================================
// GHANA GARMENTS
// ============================================
export const ghanaGarments: GarmentAsset[] = [
  {
    id: 'GH-1',
    title: 'Dress inspired by Kente Textile (Traditional Woven Motifs)',
    designer: 'Abrima Erwiah & Rosario Dawson (Studio 189)',
    period: '2024',
    ...assetPath('gh', 'GH-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/677bb14ca5444716892f26af350238a9/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'GH-2',
    title: 'Kente Wrapper (Traditional Woven Textile with Ethnic Motifs)',
    notes: 'Associated with President Kwame Nkrumah\'s 1957 independence speech',
    ...assetPath('gh', 'GH-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/14938fbd74da4f448e5c31a9bda78986/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'GH-3',
    title: 'Batakari – Hunter\'s Shirt with Amulets',
    designer: 'Akan artist',
    period: 'Early 20th century',
    ...assetPath('gh', 'GH-3'),
  },
  {
    id: 'GH-4',
    title: 'Batakari Minidress inspired from Ghana\'s Traditional Hunter\'s Shirt',
    designer: 'Aisha Ayensu (Christie Brown)',
    period: '2009',
    ...assetPath('gh', 'GH-4'),
  },
  {
    id: 'GH-5',
    title: 'Blue Zone Denim Jacket with Wax-Printed Textiles',
    designer: 'Kofi Ansah',
    period: 'Late 1980s',
    ...assetPath('gh', 'GH-5'),
  },
  {
    id: 'GH-6',
    title: 'Akwadzan (Female) Top with Wax-Printed Textiles',
    designer: 'Juliana Kweifio-Okai',
    period: '2016',
    ...assetPath('gh', 'GH-6'),
  },
];

// ============================================
// MALI GARMENTS
// ============================================
export const maliGarments: GarmentAsset[] = [
  {
    id: 'ML-1',
    title: 'Man\'s Ensemble inspired by Bogolanfini (Mud Cloth with Ethnic Motifs)',
    designer: 'Olubiyi Thomas',
    period: '2023',
    ...assetPath('ml', 'ML-1'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/2415e49810d3460fb42b8e54ccef445d/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ML-2',
    title: 'Multicolor Recycled Dress inspired by Bogolanfini',
    designer: 'Lamine Kouyaté (XULY.Bët)',
    period: '1994',
    ...assetPath('ml', 'ML-2'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/f65028ae387e4936b1b436c7cc6a8e63/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ML-3',
    title: 'Bogolanfini Wrapper and Armlet of Bamana People',
    period: 'Wrapper (1950–1960), Armlet (1910)',
    ...assetPath('ml', 'ML-3'),
    cloSetEmbedUrl: 'https://style.clo-set.com/embed/39cac7bda3b64598bc5b6b40077b7dae/1/c/0?colorway=0&autoRotate=1',
  },
  {
    id: 'ML-4',
    title: 'Hunter\'s Shirt – Bogolanfini Cloth',
    notes: 'Traditional Bamana textile',
    ...assetPath('ml', 'ML-4'),
  },
];

// ============================================
// ROOM CONFIGURATIONS
// ============================================
export const roomConfigs: Record<CountryCode, RoomConfig> = {
  sa: {
    id: 'room_sa',
    code: 'sa',
    name: 'South Africa',
    theme: 'Heritage garments from Tswana, Lesotho, Xhosa cultures',
    palette: ['#6B8E9F', '#C4A35A', '#8B4513'],
    moodDescription: 'Soft blues, ochres, earthy reds. Tall panels, woven textures, gentle curves.',
    garments: southAfricaGarments,
  },
  ng: {
    id: 'room_ng',
    code: 'ng',
    name: 'Nigeria',
    theme: 'Adire/Dakala textiles, Yoruba and Hausa ceremonial dress',
    palette: ['#1A237E', '#283593', '#FFFFFF'],
    moodDescription: 'Indigo, deep blues, white resist patterns. Rectilinear with bold pattern inlays.',
    garments: nigeriaGarments,
  },
  ci: {
    id: 'room_ci',
    code: 'ci',
    name: 'Côte d\'Ivoire',
    theme: 'Dashiki and modern Ivorian fashion, First Lady heritage',
    palette: ['#FF6D00', '#2E7D32', '#F5F5DC'],
    moodDescription: 'Vivid oranges, greens, elegant neutrals. Modern minimal forms and celebratory pattern walls.',
    garments: coteIvoireGarments,
  },
  ke: {
    id: 'room_ke',
    code: 'ke',
    name: 'Kenya',
    theme: 'Kanga prints, Swahili clogs, Kikuyu outfits',
    palette: ['#0277BD', '#A1887F', '#D7CCC8'],
    moodDescription: 'Coastal blues, warm terracotta, sandy beiges. Arches and doorways referencing coastal Swahili architecture.',
    garments: kenyaGarments,
  },
  et: {
    id: 'room_et',
    code: 'et',
    name: 'Ethiopia',
    theme: 'Royal garments, handwoven dresses, ceremonial outfits',
    palette: ['#FAFAFA', '#FFD700', '#B71C1C'],
    moodDescription: 'White, gold, deep reds. Tall arches, column-like forms, sacred atmosphere.',
    garments: ethiopiaGarments,
  },
  gh: {
    id: 'room_gh',
    code: 'gh',
    name: 'Ghana',
    theme: 'Kente, batakari hunter garments, modern denim fusion',
    palette: ['#FFD700', '#E65100', '#4CAF50', '#5D4037'],
    moodDescription: 'Bright multicolor Kente with grounded earth tones. Bold geometric pattern panels.',
    garments: ghanaGarments,
  },
  ml: {
    id: 'room_ml',
    code: 'ml',
    name: 'Mali',
    theme: 'Bogolanfini (mud cloth) and recycled fashion',
    palette: ['#212121', '#FAFAFA', '#8D6E63'],
    moodDescription: 'Black, white, ochre mud tones, high-contrast patterns. Monolithic walls with graphic mud-cloth motifs.',
    garments: maliGarments,
  },
};

// ============================================
// ALL GARMENTS FLAT LIST
// ============================================
export const allGarments: GarmentAsset[] = [
  ...southAfricaGarments,
  ...nigeriaGarments,
  ...coteIvoireGarments,
  ...kenyaGarments,
  ...ethiopiaGarments,
  ...ghanaGarments,
  ...maliGarments,
];

// Total: 36 garments across 7 countries
export const TOTAL_GARMENTS = allGarments.length;
export const COUNTRY_CODES: CountryCode[] = ['sa', 'ng', 'ci', 'ke', 'et', 'gh', 'ml'];
