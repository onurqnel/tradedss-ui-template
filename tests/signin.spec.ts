import { expect, test, type Page } from "@playwright/test";

import { account, fakeApi, refusing } from "./api";
import {
  apiRequests,
  expectSafeScreen,
  markLoading,
  sawLoading,
  watch,
  type Watched,
} from "./screen";

// The sign-in (`src/signin.tsx`) and the Login page (`src/pages/login.tsx`). A development build
// has none: its protected pages open as they are, and its forms send nothing. A production build
// (`vite build`, then `vite preview`) asks the API of the /api contract, faked here
// (`tests/api.ts`): its protected page needs a sign-in, which the Login page starts and the
// browser keeps in a cookie.

test("a development build has no sign-in: the Dashboard opens as it is, and the Login page checks its forms, sends nothing and says so", async ({
  page,
}) => {
  const watched = watch(page);
  await page.goto("/#/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
  await expectSafeScreen(page, watched);

  await page.goto("/#/login");
  const outcome = page.locator("form output");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password").fill("a password of some length");
  await page.getByRole("button", { name: "Sign in →" }).click();
  await expect(outcome).toHaveText(
    "This build has no sign-in. Nothing was sent.",
  );
  await expectSafeScreen(page, watched);

  // an empty Sign up names what each field misses, the box to tick included
  await page.getByRole("link", { name: "No account yet? Sign up →" }).click();
  await expect(page).toHaveURL(/#\/login\?signup$/);
  const signUp = page.getByRole("button", { name: "Sign up →" });
  await signUp.click();
  const name = page.getByLabel("Name");
  const repeat = page.getByLabel("Repeat password", { exact: true });
  const consent = page.getByRole("checkbox");
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Enter your name.");
  await expect(page.getByLabel("Email")).toHaveAccessibleDescription(
    "Enter your email address.",
  );
  await expect(
    page.getByLabel("New password", { exact: true }),
  ).toHaveAccessibleDescription("Choose a password.");
  await expect(repeat).toHaveAccessibleDescription("Enter the password again.");
  await expect(consent).toHaveAccessibleDescription("Confirm this to sign up.");
  await expectSafeScreen(page, watched);

  // a repeated password that differs is named, and the form says nothing until it matches
  await name.fill("Ada Lovelace");
  await page.getByLabel("Email").fill("ada@example.com");
  await page
    .getByLabel("New password", { exact: true })
    .fill("a password of some length");
  await repeat.fill("a password of other length");
  await consent.check();
  await signUp.click();
  await expect(repeat).toBeFocused();
  await expect(repeat).toHaveAccessibleDescription(
    "The passwords do not match.",
  );
  await expect(outcome).toHaveText("");
  await repeat.fill("a password of some length");
  await signUp.click();
  await expect(outcome).toHaveText(
    "This build has no sign-up. Nothing was sent.",
  );
  await expect(page.locator("[aria-invalid='true']")).toHaveCount(0);
  await expectSafeScreen(page, watched);
  expect(await apiRequests(page, watched)).toEqual([]);
});

test.describe("a production build", () => {
  test.use({ baseURL: "http://127.0.0.1:15174" });

  let watched: Watched;
  test.beforeEach(async ({ page, context }) => {
    watched = watch(page);
    await fakeApi(context);
  });

  const headline = "A headline that says what the product does";
  const signInSkeleton = "Loading sign-in";
  const dashboardSkeleton = "Loading your dashboard";

  function dashboard(page: Page) {
    return page.getByRole("heading", { level: 1, name: "Dashboard" });
  }

  function outcome(page: Page) {
    return page.locator("form output");
  }

  async function signIn(page: Page, password = account.password) {
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in →" }).click();
  }

  async function signUp(
    page: Page,
    email: string,
    password = "a new password",
  ) {
    await page.getByLabel("Name").fill("Ada Lovelace");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("New password", { exact: true }).fill(password);
    await page.getByLabel("Repeat password", { exact: true }).fill(password);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Sign up →" }).click();
  }

  async function expectSignInForm(page: Page) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your account, in one place.",
    );
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Sign in");
  }

  async function askedPaths(page: Page, seen: Watched) {
    return (await apiRequests(page, seen)).map((url) => new URL(url).pathname);
  }

  // Holds the page's next sign-in checks until the returned function runs.
  async function holdChecks(page: Page) {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/session", async (route) => {
      await held;
      await route.fallback();
    });
    return release;
  }

  // Opens the Dashboard by the hero's framed link, its sign-in check held until the returned
  // function runs.
  async function heroLinkHeld(page: Page) {
    const release = await holdChecks(page);
    const asked = page.waitForRequest("**/api/session");
    await page.goto("/");
    await page.getByRole("link", { name: "Sign in" }).click();
    await asked;
    return release;
  }

  // The skeleton whose screen-reader words these are is on screen, busy, and neither the Login
  // page nor a protected page is.
  async function expectSkeleton(page: Page, words: string) {
    const skeleton = page.getByRole("status").filter({ hasText: words });
    await expect(skeleton).toBeVisible();
    await expect(skeleton).toHaveAttribute("aria-busy", "true");
    await expect(page.getByText(words)).toHaveClass(/\bsr-only\b/);
    await expect(page.locator("main")).toBeHidden();
    await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
    await expect(page.getByLabel("Password")).toHaveCount(0);
  }

  test("is titled sieve and declared English", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("sieve");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  const publicPages: [string, (page: Page) => Promise<void>][] = [
    [
      "/",
      (page) =>
        expect(page.getByRole("heading", { level: 1 })).toContainText(headline),
    ],
    [
      "/#/about",
      (page) =>
        expect(page.getByRole("log", { name: "Conversation" })).toBeVisible(),
    ],
    [
      "/#/terms",
      (page) =>
        expect(page.getByRole("heading", { level: 1 })).toHaveText("Terms"),
    ],
  ];

  for (const [address, loaded] of publicPages) {
    test(`${address} loads and asks the API for nothing`, async ({ page }) => {
      await page.goto(address);
      await loaded(page);
      expect(await apiRequests(page, watched)).toEqual([]);
      await expectSafeScreen(page, watched);
    });
  }

  for (const [address, form] of [
    ["/#/login", "Sign in"],
    ["/#/login?signup", "Sign up"],
  ]) {
    test(`${address} asks the API once whether the browser is signed in, and shows its form to one that is not`, async ({
      page,
    }) => {
      await page.goto(address!);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(form!);
      expect(await askedPaths(page, watched)).toEqual(["/api/session"]);
      await expectSafeScreen(page, watched);
    });
  }

  test("#/dashboard asks the API once, and without a sign-in shows the Login page at its address", async ({
    page,
  }) => {
    await page.goto("/#/dashboard");
    await expectSignInForm(page);
    expect(new URL(page.url()).hash).toBe("#/dashboard");
    expect(await askedPaths(page, watched)).toEqual(["/api/session"]);
    await expect(dashboard(page)).toHaveCount(0);
    await expectSafeScreen(page, watched);
  });

  test("the hero's link without a sign-in shows the sign-in skeleton and no protected page until the API answers, then the form", async ({
    page,
  }) => {
    const release = await heroLinkHeld(page);
    await expectSkeleton(page, signInSkeleton);
    await expectSafeScreen(page, watched);
    release();
    await expectSignInForm(page);
    await expect(
      page.getByRole("status").filter({ hasText: signInSkeleton }),
    ).toHaveCount(0);
    await expectSafeScreen(page, watched);
  });

  test("a signed-in browser shows the dashboard skeleton until the API answers, then the Dashboard under Log out", async ({
    page,
    context,
  }) => {
    await page.goto("/#/login");
    await signIn(page);
    await expect(dashboard(page)).toBeVisible();
    const other = await context.newPage();
    const seen = watch(other);
    const release = await heroLinkHeld(other);
    await expectSkeleton(other, dashboardSkeleton);
    await expectSafeScreen(other, seen);
    release();
    await expect(dashboard(other)).toBeVisible();
    await expect(other.getByRole("button", { name: "Log out" })).toBeVisible();
    await expect(
      other.getByRole("status").filter({ hasText: dashboardSkeleton }),
    ).toHaveCount(0);
    await expectSafeScreen(other, seen);
  });

  test("a sign-in at a protected page's address opens that page there, and a new page of the same browser opens #/dashboard and #/login straight into it", async ({
    page,
    context,
  }) => {
    await page.goto("/#/dashboard");
    await expectSignInForm(page);
    await signIn(page);
    await expect(dashboard(page)).toBeVisible();
    expect(new URL(page.url()).hash).toBe("#/dashboard");
    await expectSafeScreen(page, watched);
    for (const address of ["/#/dashboard", "/#/login"]) {
      const other = await context.newPage();
      const seen = watch(other);
      await other.goto(address);
      await expect(dashboard(other)).toBeVisible();
      expect(new URL(other.url()).hash).toBe("#/dashboard");
      await expectSafeScreen(other, seen);
      await other.close();
    }
  });

  test("Log out leads to the Login page and ends the sign-in: a later #/dashboard shows the form, and its wait the sign-in skeleton", async ({
    page,
    context,
  }) => {
    await page.goto("/#/login");
    await signIn(page);
    await expect(dashboard(page)).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/#\/login$/);
    await expectSignInForm(page);
    expect(await context.cookies()).toEqual([]);
    await page.evaluate(() => {
      location.hash = "#/dashboard";
    });
    await expectSignInForm(page);
    await page.reload();
    await expectSignInForm(page);
    expect(new URL(page.url()).hash).toBe("#/dashboard");
    await expectSafeScreen(page, watched);
    const other = await context.newPage();
    const release = await heroLinkHeld(other);
    await expectSkeleton(other, signInSkeleton);
    release();
    await expectSignInForm(other);
  });

  test("a sign-in that has gone meets the Login page at the next protected view, which asks again behind the page it shows, with no skeleton", async ({
    page,
    context,
  }) => {
    await page.goto("/#/login");
    await signIn(page);
    await expect(dashboard(page)).toBeVisible();
    const other = await context.newPage();
    const seen = watch(other);
    await markLoading(other);
    await other.goto("/#/dashboard");
    await expect(dashboard(other)).toBeVisible();
    await context.clearCookies();
    await other.evaluate(() => {
      document.documentElement.removeAttribute("data-saw-loading");
      location.hash = "#/about";
    });
    await expect(
      other.getByRole("log", { name: "Conversation" }),
    ).toBeVisible();
    await other.evaluate(() => {
      location.hash = "#/dashboard";
    });
    await expectSignInForm(other);
    expect(new URL(other.url()).hash).toBe("#/dashboard");
    expect(await askedPaths(other, seen)).toEqual([
      "/api/session",
      "/api/session",
    ]);
    expect(await sawLoading(other)).toBeNull();
    await expectSafeScreen(other, seen);
  });

  test("a sign-in check that fails or goes unanswered shows the failure and Try again, never the Login page, and Try again asks again", async ({
    page,
  }) => {
    let fail: "error" | "network" | null = "error";
    await page.route("**/api/session", (route) =>
      fail === "error"
        ? route.fulfill({ status: 500, body: "Internal Server Error" })
        : fail === "network"
          ? route.abort()
          : route.fallback(),
    );
    const failure = page.getByRole("heading", {
      level: 1,
      name: "The sign-in check failed",
    });
    const tryAgain = page.getByRole("button", { name: "Try again" });
    await page.goto("/#/dashboard");
    await expect(failure).toBeVisible();
    await expect(page.getByLabel("Password")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
    await expectSafeScreen(page, watched);
    fail = "network";
    await tryAgain.click();
    await expect(failure).toBeVisible();
    fail = null;
    await tryAgain.click();
    await expectSignInForm(page);
    expect(new URL(page.url()).hash).toBe("#/dashboard");
    await expectSafeScreen(page, watched);
  });

  test("a wrong password says so and every other refusal names itself, the Dashboard staying closed", async ({
    page,
    context,
  }) => {
    await page.goto("/#/login");
    await signIn(page, "a wrong password");
    await expect(outcome(page)).toHaveText("Wrong email or password.");
    for (const [email, message] of [
      [refusing.busy, "Too many tries. Wait a few minutes, then try again."],
      [refusing.broken, "Sign-in failed. Try again."],
    ]) {
      await page.getByLabel("Email").fill(email!);
      await page.getByRole("button", { name: "Sign in →" }).click();
      await expect(outcome(page)).toHaveText(message!);
    }
    expect(await context.cookies()).toEqual([]);
    await expectSafeScreen(page, watched);

    await page.goto("/#/login?signup");
    for (const [email, password, message] of [
      [refusing.closed, "a new password", "Sign-up is closed."],
      [
        refusing.taken,
        "a new password",
        "An account with this email exists. Sign in instead.",
      ],
      [
        "new@example.invalid",
        refusing.weak,
        "This password is too weak. Choose a stronger one.",
      ],
      [
        refusing.busy,
        "a new password",
        "Too many tries. Wait a few minutes, then try again.",
      ],
      [refusing.broken, "a new password", "Sign-up failed. Try again."],
    ]) {
      await signUp(page, email!, password!);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(
        "Sign up",
      );
      await expect(outcome(page)).toHaveText(message!);
    }
    expect(await context.cookies()).toEqual([]);
    await expectSafeScreen(page, watched);
  });

  test("an accepted sign-up sends the email and the password alone and opens Sign in in its place, with its address and a notice, starting no sign-in", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.goto("/#/login?signup");
    const sent = page.waitForRequest("**/api/signup");
    await signUp(page, "new@example.invalid");
    expect((await sent).postDataJSON()).toEqual({
      email: "new@example.invalid",
      password: "a new password",
    });
    await expectSignInForm(page);
    expect(new URL(page.url()).hash).toBe("#/login");
    await expect(outcome(page)).toHaveText("Sign-up successful.");
    await expect(page.getByLabel("Email")).toHaveValue("new@example.invalid");
    await expect(page.getByLabel("Password")).toHaveValue("");
    await expect(page.getByLabel("Password")).toBeFocused();
    // the notice describes the focused field; Chromium describes it by the status's text, while
    // Playwright's own description of an output is its label, so the reference is checked here
    await expect(page.getByLabel("Password")).toHaveAttribute(
      "aria-describedby",
      (await outcome(page).getAttribute("id"))!,
    );
    expect(await context.cookies()).toEqual([]);
    await expectSafeScreen(page, watched);
    await page.getByRole("button", { name: "Sign in →" }).click();
    await expect(outcome(page)).toHaveText("");
    await page.getByRole("link", { name: "No account yet? Sign up →" }).click();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Sign up");
    await expect(outcome(page)).toHaveText("");
    await expectSafeScreen(page, watched);
    // Back from the link's Sign up form reaches the Sign in form, which took the sign-up's place
    // in the history, then the landing
    await page.goBack();
    await expectSignInForm(page);
    await expect(outcome(page)).toHaveText("");
    await expect(page.getByLabel("Email")).toHaveValue("");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      headline,
    );
    await expectSafeScreen(page, watched);
  });
});
