import ProtectedDashboard from "../../../components/ProtectedDashboard";

export default function MentorDashboard() {
  return <ProtectedDashboard requiredRole="MENTOR" />;
}