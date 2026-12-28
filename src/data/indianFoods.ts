export interface IndianFoodReference {
  id: string;
  name: string;
  servingDefinition: string;
  approxWeightG: number;
  weightState: 'raw_uncooked' | 'prepared_ready';
  energyKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: string;
  preparationAssumptions: string;
  dietTags: Array<'vegetarian' | 'eggetarian' | 'vegan'>;
}

export const INDIAN_FOOD_LIBRARY: IndianFoodReference[] = [
  {
    id: 'ifct-paneer',
    name: 'Paneer (Full-Fat)',
    servingDefinition: '100 g edible portion',
    approxWeightG: 100,
    weightState: 'prepared_ready',
    energyKcal: 258,
    proteinG: 18.9,
    carbsG: 12.4,
    fatG: 14.8,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Plain unspiced paneer; excludes oil/gravy added during cooking.',
    dietTags: ['vegetarian', 'eggetarian'],
  },
  {
    id: 'ifct-whole-egg',
    name: 'Whole Egg (Poultry)',
    servingDefinition: '100 g edible portion (~2 medium eggs)',
    approxWeightG: 100,
    weightState: 'raw_uncooked',
    energyKcal: 135,
    proteinG: 13.3,
    carbsG: 0,
    fatG: 9.2,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Raw edible portion; boiling adds no extra fat; frying adds cooking oil.',
    dietTags: ['eggetarian'],
  },
  {
    id: 'ifct-moong-dal',
    name: 'Moong Dal (Split Yellow, Dry)',
    servingDefinition: '100 g dry raw weight',
    approxWeightG: 100,
    weightState: 'raw_uncooked',
    energyKcal: 326,
    proteinG: 23.9,
    carbsG: 52.6,
    fatG: 1.4,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Dry uncooked weight (absorbs 2–3x water when boiled; tadka oil is extra).',
    dietTags: ['vegetarian', 'eggetarian', 'vegan'],
  },
  {
    id: 'usda-rolled-oats',
    name: 'Rolled Oats (Dry)',
    servingDefinition: '100 g dry weight',
    approxWeightG: 100,
    weightState: 'raw_uncooked',
    energyKcal: 379,
    proteinG: 13.2,
    carbsG: 66.0,
    fatG: 6.5,
    source: 'USDA FoodData Central / Standard Rolled Oats',
    preparationAssumptions: 'Dry uncooked base before adding water or milk.',
    dietTags: ['vegetarian', 'eggetarian', 'vegan'],
  },
  {
    id: 'ifct-atta',
    name: 'Whole Wheat Flour (Atta)',
    servingDefinition: '100 g dry flour (~3 medium rotis)',
    approxWeightG: 100,
    weightState: 'raw_uncooked',
    energyKcal: 320,
    proteinG: 10.6,
    carbsG: 64.2,
    fatG: 1.5,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Dry flour weight; excludes ghee/butter applied after cooking.',
    dietTags: ['vegetarian', 'eggetarian', 'vegan'],
  },
  {
    id: 'ifct-curd',
    name: 'Curd / Dahi (Plain)',
    servingDefinition: '100 g (~1 small katori)',
    approxWeightG: 100,
    weightState: 'prepared_ready',
    energyKcal: 60,
    proteinG: 3.1,
    carbsG: 4.7,
    fatG: 3.3,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Plain unsweetened dairy curd without added sugar.',
    dietTags: ['vegetarian', 'eggetarian'],
  },
  {
    id: 'ifct-banana',
    name: 'Banana (Robusta, Ripe)',
    servingDefinition: '100 g peeled edible portion (~1 medium)',
    approxWeightG: 100,
    weightState: 'prepared_ready',
    energyKcal: 105,
    proteinG: 1.2,
    carbsG: 23.6,
    fatG: 0.3,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Fresh peeled fruit.',
    dietTags: ['vegetarian', 'eggetarian', 'vegan'],
  },
  {
    id: 'ifct-peanuts',
    name: 'Peanuts / Groundnuts (Raw)',
    servingDefinition: '100 g raw kernels',
    approxWeightG: 100,
    weightState: 'raw_uncooked',
    energyKcal: 520,
    proteinG: 23.7,
    carbsG: 17.3,
    fatG: 39.6,
    source: 'ICMR-NIN IFCT 2017',
    preparationAssumptions: 'Raw shelled kernels; dry roasting concentrates weight slightly by moisture loss.',
    dietTags: ['vegetarian', 'eggetarian', 'vegan'],
  },
];

export interface MealIdea {
  id: string;
  title: string;
  diet: 'vegetarian' | 'eggetarian' | 'vegan';
  prepMinutes: number;
  budget: 'low' | 'moderate';
  timing: 'pre_workout' | 'post_workout' | 'any_meal';
  description: string;
}

export const FLEXIBLE_MEAL_IDEAS: MealIdea[] = [
  {
    id: 'meal-oats-curd',
    title: 'Oats + Curd / Milk + Banana + Peanuts',
    diet: 'vegetarian',
    prepMinutes: 5,
    budget: 'low',
    timing: 'pre_workout',
    description: 'Quick 5-minute breakfast or pre-evening-gym carbohydrate + protein bowl.',
  },
  {
    id: 'meal-paneer-roti',
    title: 'Grilled/Bhurji Paneer + 2 Whole Wheat Rotis + Salad',
    diet: 'vegetarian',
    prepMinutes: 20,
    budget: 'moderate',
    timing: 'post_workout',
    description: 'Balanced post-workout Indian dinner with a clear protein anchor and fibre.',
  },
  {
    id: 'meal-eggs-dal',
    title: '2–3 Boiled Eggs + Moong Dal Bowl + Cucumber',
    diet: 'eggetarian',
    prepMinutes: 15,
    budget: 'low',
    timing: 'post_workout',
    description: 'High-protein, low-prep evening meal using staples.',
  },
  {
    id: 'meal-moong-chilla',
    title: 'Moong Dal Chilla + Peanut Chutney',
    diet: 'vegan',
    prepMinutes: 20,
    budget: 'low',
    timing: 'any_meal',
    description: 'Plant-based protein meal using soaked split yellow moong dal.',
  },
];
