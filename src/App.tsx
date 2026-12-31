import { ScanPage } from '@/features/scan/pages/ScanPage'
import { PantryPage } from '@/features/pantry/pages/PantryPage'
import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { HomePage } from '@/features/home/pages/HomePage'
import { NutritionPage } from '@/features/nutrition/pages/NutritionPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { RecipesPage } from '@/features/recipes/pages/RecipesPage'
import { MealPlanPage } from '@/features/mealplan/pages/MealPlanPage'
import { GuestOnlyRoute, ProtectedRoute } from '@/shared/components/ProtectedRoute'
import './App.css'
import '@/shared/styles/polish.css'

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/recipes" element={<RecipesPage />} />
        <Route path="/meal-plan" element={<MealPlanPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/nutrition" element={<NutritionPage />} />
        <Route path="/pantry" element={<PantryPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

