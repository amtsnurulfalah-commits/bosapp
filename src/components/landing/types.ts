export type LandingViewerRole =
  | "guest"
  | "unassigned"
  | "invited"
  | "disabled"
  | "school_staff"
  | "school_admin"
  | "super_admin";

export interface LandingViewerContext {
  role: LandingViewerRole;
  isAuthenticated: boolean;
  dashboardHref: string;
  dashboardLabel: string;
}
