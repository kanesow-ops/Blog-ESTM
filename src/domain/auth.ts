export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  role: "member" | "super_admin";
};
