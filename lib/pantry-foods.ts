export interface PantryPortion {
  label: string;
  kcal: number;
  p: number;
  c: number;
  sugar: number;
  fiber: number;
  f: number;
  na: number;
  k: number;
}

export interface PantryFood {
  id: string;
  image: string;
  brand: string;
  name: string;
  ar: string;
  category: "Dairy" | "Sweets" | "Coffee" | "Drinks";
  badges: { text: string; tone: "green" | "gray" | "blue" | "orange" | "yellow" | "purple" }[];
  portions: PantryPortion[];
  mineralSource: string;
  note: string;
}

export const PANTRY_FOODS: PantryFood[] = [
  {
    id: "wonderfit-greek-blueberry",
    image: "/foods/images/wonderfit-greek-blueberry.jpg",
    brand: "Wonderfit",
    name: "Frozen Greek Yoghurt (Blueberries)",
    ar: "زبادي يوناني مجمد بالتوت الأزرق بدون سكر مضاف",
    category: "Dairy",
    badges: [
      { text: "No Added Sugar", tone: "green" },
      { text: "90 kcal cup", tone: "gray" },
    ],
    portions: [
      { label: "1 cup (180 ml)", kcal: 90, p: 6.0, c: 12.5, sugar: 4.5, fiber: 0.8, f: 2.0, na: 55, k: 210 },
    ],
    mineralSource: "~Na/K est. (Greek yogurt + blueberry)",
    note: "Frozen dessert cup with solid protein and potassium",
  },
  {
    id: "milkman-light-yoghurt",
    image: "/foods/images/milkman-light-yoghurt.jpg",
    brand: "The Milkman · Artisan Dairy",
    name: "Farm Fresh Pasteurized Light Yoghurt",
    ar: "زبادي لايت طبيعي مبستر",
    category: "Dairy",
    badges: [
      { text: "High Protein", tone: "green" },
      { text: "Light", tone: "blue" },
    ],
    portions: [
      { label: "1 jar (170 g)", kcal: 125, p: 8.2, c: 14.0, sugar: 9.0, fiber: 0.0, f: 3.3, na: 75, k: 270 },
    ],
    mineralSource: "~Na/K est. (USDA low-fat plain yogurt)",
    note: "Strong potassium-to-sodium ratio (~3.6:1)",
  },
  {
    id: "verde-jelly-raspberry",
    image: "/foods/images/verde-jelly-raspberry.jpg",
    brand: "Verde",
    name: "Keto Jelly (Raspberry, Stevia)",
    ar: "جيلي توت 100% كيتو محلّى بالستيفيا",
    category: "Sweets",
    badges: [
      { text: "100% Keto", tone: "green" },
      { text: "0g Sugar", tone: "green" },
    ],
    portions: [
      { label: "1 pack (20 g dry / ~300 ml)", kcal: 20, p: 2.0, c: 4.0, sugar: 0.0, fiber: 0.0, f: 0.0, na: 1, k: 5 },
    ],
    mineralSource: "Label Na (0.6 mg), ~K est.",
    note: "Halal beef gelatin + stevia, almost zero sodium",
  },
  {
    id: "verde-wafer-vanilla",
    image: "/foods/images/verde-wafer-vanilla.jpg",
    brand: "Verde",
    name: "Sugar Free Wafer (Vanilla Cream)",
    ar: "ويفر محشي بكريمة الفانيليا بدون سكر (3 قطع)",
    category: "Sweets",
    badges: [
      { text: "0% Sugar", tone: "green" },
      { text: "Stevia", tone: "gray" },
    ],
    portions: [
      { label: "3 pcs pack (22.5 g)", kcal: 105, p: 0.5, c: 12.0, sugar: 0.0, fiber: 1.2, f: 6.0, na: 0, k: 25 },
      { label: "1 piece (7.5 g)", kcal: 35, p: 0.2, c: 4.0, sugar: 0.0, fiber: 0.4, f: 2.0, na: 0, k: 8 },
    ],
    mineralSource: "Label Na (0 mg), ~K est.",
    note: "Toggle 3-piece pack vs single piece",
  },
  {
    id: "verde-sweet-hazelnut-choc",
    image: "/foods/images/verde-sweet-hazelnut-choc.jpg",
    brand: "Verde Sweet",
    name: "Classic Chocolate Bar (Hazelnut)",
    ar: "شوكولاتة كلاسيك بندق 0% سكر",
    category: "Sweets",
    badges: [
      { text: "0% Sugar", tone: "green" },
      { text: "3 pcs = 34 kcal", tone: "yellow" },
    ],
    portions: [
      { label: "3 squares (15 g)", kcal: 34, p: 1.0, c: 3.0, sugar: 0.0, fiber: 1.0, f: 2.5, na: 0, k: 70 },
      { label: "Full bar (90 g)", kcal: 204, p: 6.0, c: 18.0, sugar: 0.0, fiber: 6.0, f: 15.0, na: 0, k: 420 },
    ],
    mineralSource: "Label Na (0 mg), ~K est. (cocoa + hazelnut)",
    note: "18 squares per 90 g bar · cocoa and hazelnut rich in potassium",
  },
  {
    id: "city-cafe-creamy",
    image: "/foods/images/city-cafe-creamy.jpg",
    brand: "City Café",
    name: "Creamy 3-in-1 Instant Coffee Mix",
    ar: "سيتي كافيه كريمي 3×1 (19.8 جم)",
    category: "Coffee",
    badges: [
      { text: "12g Sugar", tone: "orange" },
      { text: "Liquid kcal", tone: "yellow" },
    ],
    portions: [
      { label: "1 sachet (19.8 g)", kcal: 85, p: 0.4, c: 15.4, sugar: 12.0, fiber: 0.4, f: 2.4, na: 53, k: 95 },
    ],
    mineralSource: "Label Na (53 mg), ~K est. (instant coffee)",
    note: "Watch added sugar (~10.1 g) during strict cut",
  },
  {
    id: "diet-lemon-lime-can",
    image: "/foods/images/diet-lemon-lime-can.jpg",
    brand: "Zero Sugar Soda",
    name: "Diet Lemon-Lime Soda Can (7UP Free / Zero)",
    ar: "كانز صودا ليمون دايت زيرو سكر",
    category: "Drinks",
    badges: [
      { text: "0 kcal", tone: "green" },
      { text: "0g Sugar", tone: "green" },
    ],
    portions: [
      { label: "1 can (330 ml)", kcal: 0, p: 0.0, c: 0.0, sugar: 0.0, fiber: 0.0, f: 0.0, na: 35, k: 0 },
    ],
    mineralSource: "~Na/K (regional zero lemon-lime formula)",
    note: "Zero-calorie fizzy drink (if V7 Diet: ~2 mg Na)",
  },
  {
    id: "nestle-pure-life-water",
    image: "/foods/images/nestle-pure-life-water.jpg",
    brand: "Nestlé Pure Life",
    name: "Natural Drinking Water",
    ar: "مياه نستله بيور لايف (صوت التكة أمان)",
    category: "Drinks",
    badges: [
      { text: "0 kcal", tone: "green" },
      { text: "Hydration", tone: "blue" },
    ],
    portions: [
      { label: "1 bottle (600 ml)", kcal: 0, p: 0.0, c: 0.0, sugar: 0.0, fiber: 0.0, f: 0.0, na: 14, k: 1 },
      { label: "Large (1.5 L)", kcal: 0, p: 0.0, c: 0.0, sugar: 0.0, fiber: 0.0, f: 0.0, na: 35, k: 2 },
    ],
    mineralSource: "Egypt mineral profile (~23 mg/L Na)",
    note: "Daily hydration target: 3.5 L",
  },
];
