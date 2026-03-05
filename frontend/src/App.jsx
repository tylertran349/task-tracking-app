import { useAuth } from "./context/AuthContext";
import AuthPage from "./components/AuthPage";
import TaskDashboard from "./components/TaskDashboard";

export default function App() {
  const { user } = useAuth();
  return user ? <TaskDashboard /> : <AuthPage />;
}
