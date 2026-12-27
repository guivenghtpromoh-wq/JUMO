// Official JUMO studio assets generated for the storefront
export const JUMO_ASSETS = {
  heroLineup: '/src/assets/images/jumo_hero_lineup_1798335346355.jpg',
  wheyIsolate: '/src/assets/images/jumo_whey_isolate_1798335345730.jpg',
  wheyConcentrate: '/src/assets/images/jumo_whey_concentrate_1798335346083.jpg',
  caseinNight: '/src/assets/images/jumo_casein_night_1798335345895.jpg',
  plantProtein: '/src/assets/images/jumo_plant_protein_1798335345827.jpg',
  massGainer: '/src/assets/images/jumo_mass_gainer_1798335346126.jpg',
  officialLogoImg: '/assets/aistudio/16ed35ae06b2c2629741c425caa96d88_90704868.jpg',
} as const;

export interface SeedCategory {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface SeedProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  categoryId: string;
  categoryName: string;
  brandId: string;
  brandName: string;
  priceCents: number;
  compareAtCents?: number;
  proteinGramsPerServing: number;
  servingSizeGrams: number;
  servingsCount: number;
  caloriesPerServing: number;
  carbsGramsPerServing: number;
  fatGramsPerServing: number;
  sugarGramsPerServing: number;
  bcaaGramsPerServing: number;
  ingredients: string;
  allergens: string;
  manufacturerInfo: string;
  usageDirections: string;
  primaryImageUrl: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  variants: {
    id: string;
    sku: string;
    formatLabel: string;
    flavorLabel: string;
    priceCents: number;
    compareAtCents?: number;
    stockQuantity: number;
    lowStockThreshold: number;
  }[];
}

export const INITIAL_CATEGORIES: SeedCategory[] = [
  {
    id: 'whey-isolate',
    slug: 'whey-isolate',
    name: 'Whey Isolate',
    nameEn: 'Whey Isolate',
    description: 'Protéine filtrée à froid, pauvre en sucres et lipides.',
    imageUrl: JUMO_ASSETS.wheyIsolate,
    sortOrder: 1,
  },
  {
    id: 'whey-concentrate',
    slug: 'whey-concentrate',
    name: 'Whey Concentrate',
    nameEn: 'Whey Concentrate',
    description: 'Équilibre naturel entre profil aminé, goût et polyvalence.',
    imageUrl: JUMO_ASSETS.wheyConcentrate,
    sortOrder: 2,
  },
  {
    id: 'casein',
    slug: 'casein',
    name: 'Caséine',
    nameEn: 'Casein',
    description: 'Assimilation lente idéale pour la nuit et la récupération prolongée.',
    imageUrl: JUMO_ASSETS.caseinNight,
    sortOrder: 3,
  },
  {
    id: 'plant-protein',
    slug: 'plant-protein',
    name: 'Protéine Végétale',
    nameEn: 'Plant Protein',
    description: 'Mélange pois et avoine sans produits laitiers.',
    imageUrl: JUMO_ASSETS.plantProtein,
    sortOrder: 4,
  },
  {
    id: 'mass-gainer',
    slug: 'mass-gainer',
    name: 'Mass Gainer',
    nameEn: 'Mass Gainer',
    description: 'Apport calorique structuré pour la prise de masse.',
    imageUrl: JUMO_ASSETS.massGainer,
    sortOrder: 5,
  },
];

export const INITIAL_PRODUCTS: SeedProduct[] = [
  {
    id: 'jumo-pure-isolate',
    slug: 'jumo-pure-isolate',
    name: 'JUMO Pure Isolate',
    subtitle: 'Isolat de lactosérum microfiltré à froid',
    description:
      'Formule concentrée conçue pour apporter une source de protéines rapide après l’entraînement avec un profil maîtrisé en glucides et lipides. Solubilité homogène dans l’eau ou le lait.',
    categoryId: 'whey-isolate',
    categoryName: 'Whey Isolate',
    brandId: 'jumo',
    brandName: 'JUMO',
    priceCents: 4990,
    compareAtCents: 5690,
    proteinGramsPerServing: 27,
    servingSizeGrams: 30,
    servingsCount: 33,
    caloriesPerServing: 112,
    carbsGramsPerServing: 0.9,
    fatGramsPerServing: 0.4,
    sugarGramsPerServing: 0.6,
    bcaaGramsPerServing: 6.2,
    ingredients:
      'Isolat de protéines de lactosérum (lait), lécithine de tournesol (émulsifiant), arômes naturels, sel marin, édulcorant : sucralose.',
    allergens: 'Lait. Peut contenir des traces de soja et de gluten.',
    manufacturerInfo: 'Distribué par JUMO Nutrition. Conserver dans un endroit frais et sec, hors de portée des enfants.',
    usageDirections: 'Mélanger 1 dose (30 g) dans 250 ml d’eau fraîche immédiatement après l’effort ou entre deux repas.',
    primaryImageUrl: JUMO_ASSETS.wheyIsolate,
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: false,
    variants: [
      { id: 'iso-1kg-van', sku: 'JUMO-ISO-1K-VAN', formatLabel: '1 kg', flavorLabel: 'Vanille Nature', priceCents: 4990, compareAtCents: 5690, stockQuantity: 28, lowStockThreshold: 5 },
      { id: 'iso-1kg-cho', sku: 'JUMO-ISO-1K-CHO', formatLabel: '1 kg', flavorLabel: 'Chocolat Noir', priceCents: 4990, stockQuantity: 19, lowStockThreshold: 5 },
      { id: 'iso-2kg-van', sku: 'JUMO-ISO-2K-VAN', formatLabel: '2 kg', flavorLabel: 'Vanille Nature', priceCents: 8990, compareAtCents: 9990, stockQuantity: 12, lowStockThreshold: 4 },
      { id: 'iso-2kg-cho', sku: 'JUMO-ISO-2K-CHO', formatLabel: '2 kg', flavorLabel: 'Chocolat Noir', priceCents: 8990, stockQuantity: 0, lowStockThreshold: 4 },
    ],
  },
  {
    id: 'jumo-daily-whey',
    slug: 'jumo-daily-whey',
    name: 'JUMO Daily Whey',
    subtitle: 'Concentré de protéines polyvalent au quotidien',
    description:
      'Protéine de lactosérum équilibrée offrant une texture onctueuse et une digestibilité adaptée à un usage quotidien en shaker, porridge ou smoothie.',
    categoryId: 'whey-concentrate',
    categoryName: 'Whey Concentrate',
    brandId: 'jumo',
    brandName: 'JUMO',
    priceCents: 3890,
    proteinGramsPerServing: 24,
    servingSizeGrams: 30,
    servingsCount: 33,
    caloriesPerServing: 121,
    carbsGramsPerServing: 2.4,
    fatGramsPerServing: 1.8,
    sugarGramsPerServing: 1.5,
    bcaaGramsPerServing: 5.4,
    ingredients:
      'Concentré de protéines de lactosérum (lait), arômes, cacao maigre (selon saveur), émulsifiant : lécithine de tournesol, édulcorant : sucralose.',
    allergens: 'Lait.',
    manufacturerInfo: 'Distribué par JUMO Nutrition. Lot et date de durabilité minimale indiqués sur le pot.',
    usageDirections: 'Mélanger 1 dose (30 g) dans 250 ml d’eau ou de boisson lactée, 1 à 2 fois par jour selon vos besoins.',
    primaryImageUrl: JUMO_ASSETS.wheyConcentrate,
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: false,
    variants: [
      { id: 'whc-1kg-van', sku: 'JUMO-WHC-1K-VAN', formatLabel: '1 kg', flavorLabel: 'Vanille Crème', priceCents: 3890, stockQuantity: 34, lowStockThreshold: 6 },
      { id: 'whc-1kg-cho', sku: 'JUMO-WHC-1K-CHO', formatLabel: '1 kg', flavorLabel: 'Cacao Doux', priceCents: 3890, stockQuantity: 22, lowStockThreshold: 6 },
      { id: 'whc-2kg-van', sku: 'JUMO-WHC-2K-VAN', formatLabel: '2 kg', flavorLabel: 'Vanille Crème', priceCents: 6990, stockQuantity: 15, lowStockThreshold: 4 },
    ],
  },
  {
    id: 'jumo-night-casein',
    slug: 'jumo-night-casein',
    name: 'JUMO Night Casein',
    subtitle: 'Caséine micellaire à libération lente',
    description:
      'Protéine épaisse à digestion progressive pensée pour les collations espacées et la prise du soir avant le repos.',
    categoryId: 'casein',
    categoryName: 'Caséine',
    brandId: 'jumo',
    brandName: 'JUMO',
    priceCents: 4490,
    proteinGramsPerServing: 25,
    servingSizeGrams: 32,
    servingsCount: 28,
    caloriesPerServing: 118,
    carbsGramsPerServing: 1.9,
    fatGramsPerServing: 0.7,
    sugarGramsPerServing: 1.1,
    bcaaGramsPerServing: 5.1,
    ingredients:
      'Caséine micellaire (lait), poudre de cacao maigre, arômes naturels, épaississant : gomme xanthane, édulcorant : sucralose.',
    allergens: 'Lait.',
    manufacturerInfo: 'Distribué par JUMO Nutrition.',
    usageDirections: 'Délayer 1 dose (32 g) dans 300 ml d’eau ou de lait 30 minutes avant le coucher.',
    primaryImageUrl: JUMO_ASSETS.caseinNight,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
    variants: [
      { id: 'cas-900g-cho', sku: 'JUMO-CAS-900-CHO', formatLabel: '900 g', flavorLabel: 'Chocolat Intense', priceCents: 4490, stockQuantity: 16, lowStockThreshold: 4 },
      { id: 'cas-900g-van', sku: 'JUMO-CAS-900-VAN', formatLabel: '900 g', flavorLabel: 'Vanille Bourbon', priceCents: 4490, stockQuantity: 9, lowStockThreshold: 4 },
    ],
  },
  {
    id: 'jumo-plant-blend',
    slug: 'jumo-plant-blend',
    name: 'JUMO Plant Blend',
    subtitle: 'Protéine végétale pois & avoine',
    description:
      'Alliance complémentaire d’isolat de pois et de protéine d’avoine sans lactose, pour une texture souple et un apport équilibré en acides aminés.',
    categoryId: 'plant-protein',
    categoryName: 'Protéine Végétale',
    brandId: 'jumo',
    brandName: 'JUMO',
    priceCents: 4190,
    proteinGramsPerServing: 23,
    servingSizeGrams: 32,
    servingsCount: 28,
    caloriesPerServing: 124,
    carbsGramsPerServing: 2.8,
    fatGramsPerServing: 1.9,
    sugarGramsPerServing: 0.4,
    bcaaGramsPerServing: 4.3,
    ingredients:
      'Isolat de protéine de pois, protéine d’avoine sans gluten, arômes naturels, sel de mer, édulcorant : glycosides de stéviol.',
    allergens: 'Sans lait ni soja. Contient de l’avoine.',
    manufacturerInfo: 'Distribué par JUMO Nutrition.',
    usageDirections: 'Secouer 1 dose (32 g) dans 300 ml d’eau fraîche ou de boisson végétale.',
    primaryImageUrl: JUMO_ASSETS.plantProtein,
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: true,
    variants: [
      { id: 'plt-900g-van', sku: 'JUMO-PLT-900-VAN', formatLabel: '900 g', flavorLabel: 'Avoine Vanille', priceCents: 4190, stockQuantity: 21, lowStockThreshold: 5 },
      { id: 'plt-900g-nat', sku: 'JUMO-PLT-900-NAT', formatLabel: '900 g', flavorLabel: 'Nature Non Sucré', priceCents: 3990, stockQuantity: 11, lowStockThreshold: 5 },
    ],
  },
  {
    id: 'jumo-mass-structure',
    slug: 'jumo-mass-structure',
    name: 'JUMO Mass Structure',
    subtitle: 'Formule calorique glucides complexes & protéines',
    description:
      'Mélange conçu pour compléter les besoins énergétiques élevés grâce à une base d’avoine fine et de concentré de lactosérum.',
    categoryId: 'mass-gainer',
    categoryName: 'Mass Gainer',
    brandId: 'jumo',
    brandName: 'JUMO',
    priceCents: 5490,
    proteinGramsPerServing: 30,
    servingSizeGrams: 100,
    servingsCount: 25,
    caloriesPerServing: 382,
    carbsGramsPerServing: 56,
    fatGramsPerServing: 3.4,
    sugarGramsPerServing: 4.2,
    bcaaGramsPerServing: 6.0,
    ingredients:
      'Farine d’avoine complète, concentré de protéines de lactosérum (lait), poudre de cacao maigre, maltodextrine de maïs, arômes.',
    allergens: 'Lait, avoine (gluten).',
    manufacturerInfo: 'Distribué par JUMO Nutrition.',
    usageDirections: 'Mélanger 100 g dans 400 ml d’eau ou de lait après l’entraînement ou en collation.',
    primaryImageUrl: JUMO_ASSETS.massGainer,
    isFeatured: false,
    isBestSeller: true,
    isNewArrival: true,
    variants: [
      { id: 'mas-25kg-moc', sku: 'JUMO-MAS-25K-MOC', formatLabel: '2.5 kg', flavorLabel: 'Moka Chocolat', priceCents: 5490, stockQuantity: 14, lowStockThreshold: 3 },
      { id: 'mas-25kg-van', sku: 'JUMO-MAS-25K-VAN', formatLabel: '2.5 kg', flavorLabel: 'Vanille Avoine', priceCents: 5490, stockQuantity: 8, lowStockThreshold: 3 },
    ],
  },
];

export const INITIAL_SHIPPING_METHODS = [
  {
    id: 'standard',
    name: 'Livraison standard',
    description: 'Expédition suivie vers votre adresse.',
    delayLabel: '3 à 5 jours ouvrés',
    priceCents: 590,
    freeThresholdCents: 8000,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'express',
    name: 'Livraison express',
    description: 'Traitement prioritaire et livraison rapide.',
    delayLabel: '24 à 48 heures',
    priceCents: 1190,
    freeThresholdCents: 15000,
    isActive: true,
    sortOrder: 2,
  },
];
