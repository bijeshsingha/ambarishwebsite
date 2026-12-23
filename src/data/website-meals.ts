export const WEBSITE_MEAL_PLAN_CODES = ["EP", "CP", "MAP"] as const;
export type MealPlan = (typeof WEBSITE_MEAL_PLAN_CODES)[number];

export const DEFAULT_WEBSITE_MEAL_PLAN: MealPlan = "CP";
export const WEBSITE_BREAKFAST_OFFER = "Complimentary breakfast on all room types when you book on our website with CP or MAP.";

export const WEBSITE_MEAL_PLANS: Record<MealPlan, string> = {
  EP: "Room only",
  CP: "Room with complimentary breakfast",
  MAP: "Room with complimentary breakfast and dinner",
};
