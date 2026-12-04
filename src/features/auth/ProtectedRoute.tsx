import { useSyncExternalStore } from "react";
import { Navigate } from "react-router-dom";
import Layout from "../../shared/components/Layout";
import type { Role } from "../../shared/layout/roleMenus";
import { AuthContext, sessionUser, subscribe } from "./session";

export default function ProtectedRoute({ role }: { role: Role }) {
  const user = useSyncExternalStore(subscribe, sessionUser);
  if (!user) return <Navigate replace to="/login" />;
  if (user.area !== role) return <Navigate replace to="/access-denied" />;
  return (
    <AuthContext.Provider value={user}>
      <Layout role={role} />
    </AuthContext.Provider>
  );
}
