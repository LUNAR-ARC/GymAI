import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout          from "./components/Layout";
import TrainerPage     from "./pages/TrainerPage";
import DieticianPage   from "./pages/DieticianPage";
import GymAssistantPage from "./pages/GymAssistantPage";
import HabitsPage      from "./pages/HabitsPage";
import BuddyPage       from "./pages/BuddyPage";
import PerformancePage from "./pages/PerformancePage";
import RecommenderPage from "./pages/RecommenderPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/trainer" replace />} />
          <Route path="trainer"     element={<TrainerPage />} />
          <Route path="dietician"   element={<DieticianPage />} />
          <Route path="assistant"   element={<GymAssistantPage />} />
          <Route path="habits"      element={<HabitsPage />} />
          <Route path="buddy"       element={<BuddyPage />} />
          <Route path="performance" element={<PerformancePage />} />
          <Route path="recommender" element={<RecommenderPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
