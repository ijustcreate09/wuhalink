import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { UserType } from "../types";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedTypes: UserType[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedTypes }) => {
  const { user } = useApp();
  const location = useLocation();

  if (!user) {
    // Redirect to login if not authenticated
    return <Navigate to="/" replace />;
  }

  // Check if user has sufficient access permission
  const hasAccess = allowedTypes.includes(user.type);

  if (!hasAccess) {
    // Intelligently redirect to their default home board rather than locking them out
    if (user.type === UserType.ADMIN) {
      return <Navigate to="/admin" replace />;
    } else if (user.type === UserType.DRIVER) {
      return <Navigate to="/driver" replace />;
    } else {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
