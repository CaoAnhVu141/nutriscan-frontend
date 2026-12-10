export interface EditableUserProfile {
    gender: 'male' | 'female' | 'other' | null
    birthDate: string | null
    heightCm: number | null
    weightKg: number | null
    activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | null
    spiceLevel: 'none' | 'mild' | 'medium' | 'hot' | null
    dietStyle: 'normal' | 'vegetarian' | 'vegan' | 'keto' | null
    weightGoal: 'lose_weight' | 'maintain' | 'gain_muscle' | null
    dailyCalorieGoal: number | null
    budgetPerMeal: number | null
}


export interface UserProfile extends EditableUserProfile {
    readonly age: number | null
    readonly suggestedDailyCalorie: number | null
}

export interface IngredientRestriction {
    id: number
    ingredientName: string
    restrictionType: 'allergic' | 'disliked'
}

export interface FavoriteCuisine {
    id: number
    cuisineName: string
}

export interface CurrentUser {
    id: number
    email: string
    fullName: string | null
    avatarUrl: string | null
    createdAt: string
    profile: UserProfile | null
    restrictions: IngredientRestriction[]
    favoriteCuisines: FavoriteCuisine[]
}