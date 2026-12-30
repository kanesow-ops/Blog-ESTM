import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { AuthUser } from "@/domain/auth";
import { getCurrentUser } from "@/features/auth/auth-repository";
import { AccountNavigation } from "@/components/molecules/account-navigation/account-navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blog officiel de l'ESTM",
  description: "Actualités, projets et discussions de la communauté ESTM.",
};

export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  let user: AuthUser | undefined;
  try {
    const store = await cookies();
    const token = store.get("estm_session")?.value;
    if (token) {
      user = await getCurrentUser(token);
      if (!user) store.delete("estm_session");
    }
  } catch {
    user = undefined;
  }

  return (
    <html lang="fr">
      <body>
        <a href="#contenu" className="skip-link">Aller au contenu</a>
        <AccountNavigation user={user} />
        <div id="contenu" tabIndex={-1}>{children}</div>
      </body>
    </html>
  );
}
