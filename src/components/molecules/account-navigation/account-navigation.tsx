import Link from "next/link";
import type { AuthUser } from "@/domain/auth";
import styles from "./account-navigation.module.css";

type AccountNavigationProps = {
  user: AuthUser | undefined;
};

export function AccountNavigation({ user }: AccountNavigationProps) {
  return (
    <nav className={styles.nav} aria-label="Compte">
      <Link href="/">Blog ESTM</Link>
      {user ? (
        <div className={styles.account}>
          <span>{user.displayName}</span>
          <Link href="/nouveau-sujet">Nouveau sujet</Link>
          <form action="/api/auth/logout" method="post">
            <button type="submit">Se déconnecter</button>
          </form>
        </div>
      ) : (
        <div className={styles.account}>
          <Link href="/inscription">Créer un compte</Link>
          <Link href="/connexion">Se connecter</Link>
        </div>
      )}
    </nav>
  );
}
