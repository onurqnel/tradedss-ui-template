import type { ReactNode } from "react";

import { About } from "./pages/about";
import { Dashboard } from "./pages/dashboard";
import { Home } from "./pages/home";
import { Login } from "./pages/login";
import { Terms } from "./pages/terms";

// Every page once: its address after `#/`, its name, whether the menu and the footer link to
// it, whether it is a protected page, and what it shows given the address's query. The menu
// holds its pages two to a row in this order; hash addresses keep the back button working
// without a router package.
export type Page = {
  address: string;
  name: string;
  menu: boolean;
  footer: boolean;
  protected: boolean;
  show: (query: URLSearchParams) => ReactNode;
};

export const routes: readonly Page[] = [
  {
    address: "",
    name: "Home",
    menu: false,
    footer: true,
    protected: false,
    show: () => <Home />,
  },
  {
    address: "about",
    name: "About",
    menu: true,
    footer: true,
    protected: false,
    show: () => <About />,
  },
  {
    address: "terms",
    name: "Terms",
    menu: true,
    footer: true,
    protected: false,
    show: () => <Terms />,
  },
  {
    address: "dashboard",
    name: "Dashboard",
    menu: true,
    footer: true,
    protected: true,
    show: () => <Dashboard />,
  },
  {
    // Sign up at `#/login?signup`
    address: "login",
    name: "Login",
    menu: true,
    footer: false,
    protected: false,
    show: (query) => <Login signUp={query.has("signup")} />,
  },
];

// The page a hash names, its path (the address without its query) and its query; any other
// address shows Home. "", "#" and "#/" are one address.
export function route(hash: string) {
  const [path = "", query] = hash.replace(/^#\/?/, "").split("?");
  return {
    path,
    page: routes.find((page) => page.address === path) ?? routes[0]!,
    query: new URLSearchParams(query),
  };
}
