export interface DailyMealItem {
  id: string;
  time: string;
  title: string;
  calories: number;
  protein_g: number;
  carbs_g?: number | null;
  fat_g?: number | null;
  sodium_mg?: number | null;
  potassium_mg?: number | null;
  image_url: string;
  note?: string;
}

export interface DailyFoodLog {
  date: string; // YYYY-MM-DD
  total_calories: number;
  total_protein: number;
  water_liters: number;
  walk_minutes: number;
  status: string; // on_track | in_progress | maintenance | empty
  notes: string;
  items: DailyMealItem[];
}

export const DAILY_TARGETS = {
  calories_min: 1600,
  calories_cap: 1700,
  protein_g: 160,
  water_liters: 3.5,
  walk_minutes: 60,
};

export const BASELINE_DAILY_FOODS: DailyFoodLog[] = [
  {
    date: "2026-12-19",
    total_calories: 1240,
    total_protein: 97,
    water_liters: 0,
    walk_minutes: 0,
    status: "in_progress",
    notes: "Weigh-in day: 134.7 kg (-5.0 kg vs Dec 12).",
    items: [
      {
        id: "2026-12-19-1",
        time: "11:00",
        title: "El Reef bread sandwich + 100g cottage cheese + 2 eggs (1 tbsp oil)",
        calories: 540,
        protein_g: 29,
        image_url: "/days/images/eggs-cottage-sandwich.jpg",
        note: "Breakfast",
      },
      {
        id: "2026-12-19-2",
        time: "11:32",
        title: "Latte",
        calories: 120,
        protein_g: 6,
        image_url: "/days/images/latte.jpg",
        note: "Coffee",
      },
      {
        id: "2026-12-19-3",
        time: "20:25",
        title: "Green salad (light oil) + 1/3 grilled chicken (~230g meat)",
        calories: 490,
        protein_g: 60,
        image_url: "/days/images/grilled-chicken-salad.jpg",
        note: "Dinner",
      },
      {
        id: "2026-12-19-4",
        time: "20:25",
        title: "Guava juice, no sugar (~300 ml)",
        calories: 90,
        protein_g: 2,
        image_url: "/days/images/guava-juice.jpg",
        note: "Drink",
      },
    ],
  },
  {
    date: "2026-12-18",
    total_calories: 1505,
    total_protein: 151,
    water_liters: 0,
    walk_minutes: 105,
    status: "on_track",
    notes: "Day 6 (48h Rescue Plan Day 1). Full Beni Suef loop walk: 7.23 km, ~9,398 steps, 105 min (Awqaf Towers -> El Talaea -> Ban El Rabee -> Full Corniche -> Abdel Salam Aref -> Awqaf Towers).",
    items: [
      {
        id: "2026-12-18-1",
        time: "08:50",
        title: "Hot Americano with 1 packet diet sugar",
        calories: 0,
        protein_g: 0,
        image_url: "/days/images/americano-real.jpg",
        note: "Morning coffee",
      },
      {
        id: "2026-12-18-2",
        time: "09:26",
        title: "Americano with 1 packet diet sugar + cinnamon",
        calories: 0,
        protein_g: 0,
        image_url: "/days/images/americano-real.jpg",
        note: "Corniche walk coffee",
      },
      {
        id: "2026-12-18-3",
        time: "11:03",
        title: "4 oat toast slices + 2-egg omelet + 1 tbsp oil",
        calories: 580,
        protein_g: 26,
        image_url: "/days/images/oat-toast-omelet.jpg",
        note: "Breakfast",
      },
      {
        id: "2026-12-18-4",
        time: "15:00",
        title: "3 grilled chicken breast pieces (~240g) + salad plate + clear vegetable soup broth",
        calories: 465,
        protein_g: 78,
        image_url: "/days/images/chicken-breast-soup.jpg",
        note: "Lunch",
      },
      {
        id: "2026-12-18-5",
        time: "21:00",
        title: "2 Wonderfit berry yogurt cups + 200g Dina Farms cottage cheese + 0.5 pack sugar-free jelly",
        calories: 460,
        protein_g: 47,
        image_url: "/foods/images/wonderfit-greek-blueberry.jpg",
        note: "Dinner",
      },
    ],
  },
  {
    date: "2026-12-17",
    total_calories: 2770,
    total_protein: 203,
    water_liters: 2.5,
    walk_minutes: 30,
    status: "maintenance",
    notes: "Maintenance day (0 deficit). Liquid calories and late meal at Cavello (22:30). Resisted late-night protein bar at 23:30.",
    items: [
      {
        id: "2026-12-17-1",
        time: "09:40",
        title: "Zero berry protein bar",
        calories: 210,
        protein_g: 15,
        image_url: "/days/images/zero-berry-bar.jpg",
        note: "Morning snack",
      },
      {
        id: "2026-12-17-2",
        time: "10:30",
        title: "2 oat toast sandwiches with turkey and eggs",
        calories: 580,
        protein_g: 42,
        image_url: "/days/images/turkey-egg-toast.jpg",
        note: "Breakfast",
      },
      {
        id: "2026-12-17-3",
        time: "14:00",
        title: "Latte",
        calories: 120,
        protein_g: 6,
        image_url: "/days/images/latte.jpg",
        note: "Coffee",
      },
      {
        id: "2026-12-17-4",
        time: "16:30",
        title: "Balance protein puffs",
        calories: 250,
        protein_g: 15,
        image_url: "/days/images/balance-protein-puffs.jpg",
        note: "Afternoon snack",
      },
      {
        id: "2026-12-17-5",
        time: "17:30",
        title: "Home lunch: grilled chicken, baked potato and zucchini, salad, guava juice",
        calories: 690,
        protein_g: 55,
        image_url: "/days/images/home-grilled-lunch.jpg",
        note: "Lunch",
      },
      {
        id: "2026-12-17-6",
        time: "22:30",
        title: "Cavello grilled chicken mushroom diet meal + sugar-free strawberry yogurt",
        calories: 920,
        protein_g: 70,
        image_url: "/days/images/chicken-mushroom-plate.jpg",
        note: "Late dinner",
      },
      {
        id: "2026-12-17-7",
        time: "23:30",
        title: "Tea with stevia",
        calories: 0,
        protein_g: 0,
        image_url: "/days/images/hot-tea.jpg",
        note: "Resisted late-night protein bar",
      },
    ],
  },
  {
    date: "2026-12-16",
    total_calories: 2740,
    total_protein: 160,
    water_liters: 2.5,
    walk_minutes: 30,
    status: "maintenance",
    notes: "Maintenance day (0 deficit). Ate outside at Nile Thai restaurant.",
    items: [
      {
        id: "2026-12-16-1",
        time: "19:30",
        title: "Nile Thai restaurant meal (daily total logged)",
        calories: 2740,
        protein_g: 160,
        image_url: "/days/images/thai-dinner.jpg",
        note: "Summary entry for the day",
      },
    ],
  },
  {
    date: "2026-12-15",
    total_calories: 1650,
    total_protein: 155,
    water_liters: 3.5,
    walk_minutes: 60,
    status: "on_track",
    notes: "Day 3 of cut. Strong adherence (~3,300 kcal cumulative deficit across Days 1 to 3).",
    items: [
      {
        id: "2026-12-15-1",
        time: "All day",
        title: "On-plan cut meals (logged as daily total)",
        calories: 1650,
        protein_g: 155,
        image_url: "/days/images/clean-cut-plate.jpg",
        note: "Hit calorie cap, protein, 3.5 L water, and 60 min walk",
      },
    ],
  },
  {
    date: "2026-12-14",
    total_calories: 1650,
    total_protein: 155,
    water_liters: 3.5,
    walk_minutes: 60,
    status: "on_track",
    notes: "Day 2 of cut. Strong adherence (~3,300 kcal cumulative deficit across Days 1 to 3).",
    items: [
      {
        id: "2026-12-14-1",
        time: "All day",
        title: "On-plan cut meals (logged as daily total)",
        calories: 1650,
        protein_g: 155,
        image_url: "/days/images/clean-cut-plate.jpg",
        note: "Hit calorie cap, protein, 3.5 L water, and 60 min walk",
      },
    ],
  },
  {
    date: "2026-12-13",
    total_calories: 1650,
    total_protein: 155,
    water_liters: 3.5,
    walk_minutes: 60,
    status: "on_track",
    notes: "Day 1 of cut. Strong adherence (~3,300 kcal cumulative deficit across Days 1 to 3).",
    items: [
      {
        id: "2026-12-13-1",
        time: "All day",
        title: "On-plan cut meals (logged as daily total)",
        calories: 1650,
        protein_g: 155,
        image_url: "/days/images/clean-cut-plate.jpg",
        note: "Hit calorie cap, protein, 3.5 L water, and 60 min walk",
      },
    ],
  },
];
