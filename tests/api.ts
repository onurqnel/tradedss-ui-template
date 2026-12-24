import type { BrowserContext, Request } from "@playwright/test";

// A stand-in for the application's API at the browser's /api, for one browser context: the routes
// of the /api contract (README), one account, and an input for each refusal the Login page names.
// The sign-in lives in a real `session` cookie, as the contract sets it, so clearing the
// context's cookies ends it. A test that holds or fails a request routes it on its page first and
// falls back to this one.

export const account = {
  email: "owner@example.invalid",
  password: "a long test password",
};

// The input each refusal answers: an address, or a sign-up's password.
export const refusing = {
  busy: "busy@example.invalid", // over_request_rate_limit, signing in or up
  broken: "broken@example.invalid", // a 500 without a code, signing in or up
  closed: "closed@example.invalid", // signup_disabled
  taken: "taken@example.invalid", // user_already_exists
  weak: "weak", // weak_password
};

const cookie = "Path=/api; HttpOnly; Secure; SameSite=Strict";

// The sign-in a request's cookie holds, if any.
async function heldSignIn(request: Request) {
  const header = (await request.allHeaders())["cookie"] ?? "";
  return /(?:^|;\s*)session=([^;]+)/.exec(header)?.[1];
}

export async function fakeApi(context: BrowserContext) {
  const signedIn = new Set<string>();
  let issued = 0;
  await context.route("**/api/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const asked = `${request.method()} ${pathname}`;
    const refuse = (status: number, detail: string) =>
      route.fulfill({ status, json: { detail } });
    const held = await heldSignIn(request);
    if (asked === "GET /api/session")
      return held !== undefined && signedIn.has(held)
        ? route.fulfill({ status: 204 })
        : refuse(401, "not signed in");
    if (asked === "POST /api/logout") {
      if (held !== undefined) signedIn.delete(held);
      return route.fulfill({
        status: 204,
        headers: { "set-cookie": `session=; Max-Age=0; ${cookie}` },
      });
    }
    if (asked !== "POST /api/login" && asked !== "POST /api/signup")
      return refuse(404, "no such route");
    // the contract takes the email and the password alone
    const body: unknown = request.postDataJSON();
    if (
      typeof body !== "object" ||
      body === null ||
      Object.keys(body).sort().join() !== "email,password"
    )
      return refuse(422, "not an email and a password alone");
    const { email, password } = body as { email: string; password: string };
    if (email === refusing.busy) return refuse(429, "over_request_rate_limit");
    if (email === refusing.broken)
      return route.fulfill({ status: 500, body: "Internal Server Error" });
    if (asked === "POST /api/signup") {
      if (email === refusing.closed) return refuse(422, "signup_disabled");
      if (email === refusing.taken) return refuse(422, "user_already_exists");
      if (password === refusing.weak) return refuse(422, "weak_password");
      return route.fulfill({ status: 204 });
    }
    if (email !== account.email || password !== account.password)
      return refuse(400, "invalid_credentials");
    issued += 1;
    const token = `token-${issued}`;
    signedIn.add(token);
    return route.fulfill({
      status: 204,
      headers: {
        "set-cookie": `session=${token}; Max-Age=34560000; ${cookie}`,
      },
    });
  });
}
