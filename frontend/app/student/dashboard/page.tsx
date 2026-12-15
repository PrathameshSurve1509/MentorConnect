import ProtectedDashboard from "../../../components/ProtectedDashboard";

export default function StudentDashboard() {
  return <ProtectedDashboard requiredRole="STUDENT" />;
}