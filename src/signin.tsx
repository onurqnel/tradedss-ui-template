import { useSyncExternalStore, type ReactNode } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { column, inset, underHeader } from "./decoration";
import { Failed, useLoad } from "./load";

// The sign-in: whether this browser is signed in, as the API last said, and the sign-in guard
// that stands before every protected page. Only a production build has one; the API keeps the
// sign-in in its own HttpOnly cookie, which page code never sees (the /api contract, README).

// What the API last said in this page's life: signed in, not, or not asked yet (null).
let signedIn: boolean | null = null;
const listeners = new Set<() => void>();

// Whether the API's last answer in this browser found a sign-in: no secret, only the guess the
// guard's skeleton goes by until the API first answers.
const hint = "signed-in";

function hinted() {
  try {
    return localStorage.getItem(hint) !== null;
  } catch {
    return false;
  }
}

function settle(value: boolean) {
  try {
    if (value) localStorage.setItem(hint, "1");
    else localStorage.removeItem(hint);
  } catch {
    // a private window keeps no guess: the Login page's skeleton
  }
  if (signedIn === value) return;
  signedIn = value;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// A request to the API, relative so it stays on the page's own origin; an answer of 401 ends
// the sign-in wherever it comes from. Every other answer is the caller's to read.
export async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    ...init,
  });
  if (response.status === 401) settle(false);
  return response;
}

// Whether this browser is signed in, by `GET /api/session`; any answer but 204 or 401 fails.
export async function askSignIn() {
  const response = await api("/api/session");
  void response.body?.cancel();
  if (response.status === 204) settle(true);
  else if (response.status !== 401)
    throw new Error("The sign-in check failed.");
  return response.status === 204;
}

const refusalSchema = z.strictObject({ detail: z.string() });

// null when the API took the request, else the code it refused it with: "" when it named none or
// the request failed.
async function refusal(request: Promise<Response>) {
  try {
    const response = await request;
    if (response.ok) return null;
    const answer = refusalSchema.safeParse(await response.json());
    return answer.success ? answer.data.detail : "";
  } catch {
    return "";
  }
}

// The forms send the email and the password alone.
function post(path: string, body?: { email: string; password: string }) {
  return api(path, {
    method: "POST",
    ...(body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email, password: body.password }),
    }),
  });
}

export async function signIn(email: string, password: string) {
  const code = await refusal(post("/api/login", { email, password }));
  if (code === null) settle(true);
  return code;
}

// A new account; it starts no sign-in.
export function signUp(email: string, password: string) {
  return refusal(post("/api/signup", { email, password }));
}

// The sign-in ends here whatever the API answers.
async function signOut() {
  await refusal(post("/api/logout"));
  settle(false);
}

// A shape in place of words or numbers while the API has not answered; the words are a screen
// reader's.
function Block({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block max-w-full animate-pulse rounded-md bg-foreground/10 motion-reduce:animate-none",
        className,
      )}
    />
  );
}

// The protected page's shape: the Log out control over the Dashboard's card.
function DashboardSkeleton() {
  return (
    <output
      aria-busy="true"
      className={cn(column, "flex w-full flex-col gap-6 pt-6 pb-8 sm:pb-10")}
    >
      <span className="sr-only">Loading your dashboard</span>
      <Block className="h-9 w-24 self-end" />
      <Card>
        <CardContent className="flex min-h-48 flex-col items-center justify-center gap-3">
          <Block className="h-6 w-40" />
          <Block className="h-4 w-72" />
        </CardContent>
      </Card>
    </output>
  );
}

// The Login page's shape: its heading over the grid, the form's title left of the divider and
// its fields right of it (`pages/login.tsx`).
function SignInSkeleton() {
  return (
    <output
      aria-busy="true"
      className={cn(
        underHeader,
        "flex min-h-svh flex-col justify-center gap-10 pt-32 pb-16",
      )}
    >
      <span className="sr-only">Loading sign-in</span>
      <div className="mx-(--gutter) flex flex-col items-center gap-6 px-4">
        <Block className="h-4 w-24" />
        <Block className="h-8 w-full max-w-md" />
      </div>
      <div className="border-y">
        <div className="mx-(--gutter) grid lg:grid-cols-2">
          <div className={cn(inset, "flex flex-col gap-3 py-10 sm:py-16")}>
            <Block className="h-10 w-40" />
            <Block className="h-4 w-32" />
            <Block className="mt-10 h-6 w-48" />
          </div>
          <div className="max-lg:border-t lg:border-l">
            {[0, 1].map((field) => (
              <div
                key={field}
                className={cn(inset, "flex flex-col gap-3 border-b py-6")}
              >
                <Block className="h-4 w-20" />
                <Block className="h-6 w-full" />
              </div>
            ))}
            <div className={cn(inset, "py-8")}>
              <Block className="h-7 w-28" />
            </div>
          </div>
        </div>
      </div>
    </output>
  );
}

function ProtectedPage({
  logOut,
  children,
}: {
  logOut: boolean;
  children: ReactNode;
}) {
  return (
    <main
      lang="en"
      className={cn(column, "flex w-full flex-col gap-6 pt-6 pb-8 sm:pb-10")}
    >
      {logOut && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              void signOut().then(() => {
                window.location.hash = "#/login";
              })
            }
          >
            Log out
          </Button>
        </div>
      )}
      {children}
    </main>
  );
}

// Before a protected page, in a production build: each opening asks the API whether the
// browser is signed in, and meanwhile shows what this page's life already knows. Signed in, the
// page under Log out; not, `login` at the page's address, which a sign-in then opens; not known
// yet, the skeleton of the page the browser's last answer led to, or the failed check and Try
// again. A development build has no sign-in and shows the page.
export function SignInGuard({
  login,
  children,
}: {
  login: ReactNode;
  children: ReactNode;
}) {
  const known = useSyncExternalStore(subscribe, () => signedIn);
  const [check, retry] = useLoad(
    askSignIn,
    import.meta.env.PROD ? "session" : null,
  );
  if (!import.meta.env.PROD)
    return <ProtectedPage logOut={false}>{children}</ProtectedPage>;
  if (known === true) return <ProtectedPage logOut>{children}</ProtectedPage>;
  if (known === false) return <div className={underHeader}>{login}</div>;
  if (check.state === "failed")
    return (
      <ProtectedPage logOut={false}>
        <Failed title="The sign-in check failed" retry={retry} />
      </ProtectedPage>
    );
  return hinted() ? <DashboardSkeleton /> : <SignInSkeleton />;
}
