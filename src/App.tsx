import { useEffect, useSyncExternalStore } from "react";

import { AuroraBackground } from "@/components/ui/aurora-background";
import { cn } from "@/lib/utils";

import { column, underHeader } from "./decoration";
import { MenuLayout } from "./menu";
import { Login } from "./pages/login";
import { route, routes } from "./routes";
import { SignInGuard } from "./signin";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function useHash() {
  return useSyncExternalStore(subscribe, () => window.location.hash);
}

export function App() {
  const { path, page, query } = route(useHash());

  // a new view starts at the top; a new query on the same page does not
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  return (
    <div className="min-h-svh">
      <AuroraBackground />
      <MenuLayout path={path}>
        {page.protected ? (
          <SignInGuard login={<Login signUp={false} standingIn />}>
            {page.show(query)}
          </SignInGuard>
        ) : (
          // a full-window page, its top under the floating header
          <div className={underHeader}>{page.show(query)}</div>
        )}
        <footer className="glass mt-auto flex h-[10svh] items-center">
          <div
            className={cn(
              column,
              "flex w-full flex-wrap items-center gap-x-4 gap-y-2 text-sm text-foreground/70 sm:gap-x-6 sm:text-base",
            )}
          >
            <p>© sieve</p>
            <nav aria-label="Site" className="ml-auto flex gap-x-4 sm:gap-x-6">
              {routes
                .filter((footed) => footed.footer)
                .map(({ address, name }) => (
                  <a
                    key={address}
                    href={`#/${address}`}
                    className="transition hover:text-foreground"
                  >
                    {name}
                  </a>
                ))}
            </nav>
          </div>
        </footer>
      </MenuLayout>
    </div>
  );
}
