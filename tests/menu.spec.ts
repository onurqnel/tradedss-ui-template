import { expect, test, type Locator, type Page } from "@playwright/test";

import { expectSafeScreen, watch, type Watched } from "./screen";

// The menu (`src/menu.tsx`): a toggle over every page that pulls the page's sheet down to show a
// panel of links, which a link closes at once. Its pages come from the route table
// (`src/routes.tsx`).

let watched: Watched;
test.beforeEach(({ page }) => {
  watched = watch(page);
});

function menuParts(page: Page) {
  const toggle = page.getByRole("button", { name: "Toggle navigation" });
  return {
    toggle,
    menu: page.getByRole("navigation", { name: "Sections" }),
    // the sheet holding the page, two levels above the footer that ends every page
    sheet: page.locator("footer").locator("xpath=../.."),
    // the height of the panel the toggle controls, a strip half a root em high while closed;
    // read in one step, as a new view remounts the panel under a new id
    strip: () =>
      toggle.evaluate(
        (button) =>
          document
            .getElementById(button.getAttribute("aria-controls") ?? "")
            ?.getBoundingClientRect().height,
      ),
    // The frames, over the second from `act` on, in which the panel stands between the heights
    // it starts and ends with, counted in the page: a layout animation draws dozens (about
    // 0.6 s), a change at once none, however slow the machine.
    midFrames: async (act: () => Promise<void>) => {
      const id = (await toggle.getAttribute("aria-controls")) ?? "";
      const [frames] = await Promise.all([
        page.evaluate(
          (id) =>
            new Promise<number>((resolve) => {
              const panel = document.getElementById(id);
              const heights: number[] = [];
              const start = performance.now();
              const tick = () => {
                heights.push(panel?.getBoundingClientRect().height ?? NaN);
                if (performance.now() - start < 1000)
                  return requestAnimationFrame(tick);
                const [low = NaN, high = NaN] = [
                  heights[0] ?? NaN,
                  heights.at(-1) ?? NaN,
                ].sort((a, b) => a - b);
                resolve(
                  heights.filter((h) => h > low + 1 && h < high - 1).length,
                );
              };
              requestAnimationFrame(tick);
            }),
          id,
        ),
        act(),
      ]);
      return frames;
    },
  };
}

// Whether the sheet is in a layout animation: motion moves it by a transform, `none` at rest.
function moving(sheet: Locator) {
  return () =>
    sheet.evaluate((element) => getComputedStyle(element).transform !== "none");
}

// Opens the menu by its toggle and waits until the sheet has come to rest.
async function openMenu(page: Page) {
  const { toggle, sheet, strip } = menuParts(page);
  const closed = (await strip()) ?? NaN;
  await toggle.click();
  await expect.poll(strip).toBeGreaterThan(closed + 200);
  await expect.poll(moving(sheet)).toBe(false);
}

function hero(page: Page) {
  return page.getByRole("heading", { level: 1 });
}

test("the menu pulls the page down to show its links and folds back, the focus following its toggle", async ({
  page,
}) => {
  const { toggle, menu, sheet, strip, midFrames } = menuParts(page);
  await page.goto("/");
  await expect(hero(page)).toBeVisible();
  // closed: one toggle, no links, the page on a sheet with round top corners below the strip
  await expect(sheet).toHaveCSS("border-top-left-radius", "40px");
  // the sheet has no colour of its own, so the page's Aurora is its ground
  await expect(page.locator('[class*="animate-aurora"]')).toHaveCount(1);
  await expect(sheet).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  // the glass footer that ends every page
  await expect(page.locator("footer")).toHaveCSS("backdrop-filter", /blur/);
  await expect(toggle).toHaveCount(1);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toHaveCount(0);
  const closed = await strip();
  expect(closed).toBeLessThanOrEqual(9);
  const closedTop = (await sheet.boundingBox())?.y ?? NaN;

  // a click pulls the sheet down in a layout animation; the panel's toggle takes the focus
  await toggle.click();
  await expect.poll(moving(sheet), { intervals: [20] }).toBe(true);
  await expect.poll(moving(sheet)).toBe(false);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toBeFocused();
  // Home is no menu page, so every link reads its own name
  await expect(menu.getByRole("link")).toHaveText([
    "About",
    "Terms",
    "Dashboard",
    "Login",
  ]);
  expect((await sheet.boundingBox())?.y).toBeGreaterThan(closedTop + 200);
  const open = await strip();
  await expectSafeScreen(page, watched);
  // the hidden header holds no stop: Tab goes from the panel's toggle to its first link
  await page.keyboard.press("Tab");
  await expect(menu.getByRole("link", { name: "About" })).toBeFocused();

  // the panel's toggle folds it back up and returns the focus
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(menu).toHaveCount(0);
  await expect.poll(moving(sheet)).toBe(false);
  expect((await sheet.boundingBox())?.y).toBe(closedTop);
  // the closed panel holds no stop either: Tab goes on into the page
  await page.keyboard.press("Tab");
  await expect(page.locator("main :focus")).toHaveCount(1);
  await expectSafeScreen(page, watched);

  // back from the page to the toggle, which opens the menu from the keyboard too
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect.poll(strip).toBe(open);

  // under reduced motion, which motion reads as a view opens, the panel opens and closes at
  // once
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(hero(page)).toBeVisible();
  expect(await midFrames(() => toggle.click())).toBe(0);
  await expect.poll(strip).toBe(open);
  await expect(toggle).toBeFocused();
  expect(await midFrames(() => page.keyboard.press("Enter"))).toBe(0);
  await expect.poll(strip).toBe(closed);
});

test("Terms, Login and Dashboard in the menu open their pages above the footer and Home the hero, the menu closing at once", async ({
  page,
}) => {
  const { toggle, menu, strip } = menuParts(page);
  const links = menu.getByRole("link");
  await page.goto("/");
  await expect(hero(page)).toBeVisible();
  const closed = await strip();
  await openMenu(page);
  await menu.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(/#\/terms$/);
  await expect.poll(strip).toBe(closed);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(hero(page)).toHaveText("Terms");
  // it fills the window, as the hero does, the glass footer a scroll down
  const footer = page.locator("footer");
  await expect(footer).toHaveCSS("backdrop-filter", /blur/);
  expect((await footer.boundingBox())!.y).toBeGreaterThanOrEqual(
    page.viewportSize()!.height,
  );
  await expectSafeScreen(page, watched);

  // on Terms its link reads Home
  await openMenu(page);
  await expect(links).toHaveText(["About", "Home", "Dashboard", "Login"]);
  await menu.getByRole("link", { name: "Login" }).click();
  await expect(page).toHaveURL(/#\/login$/);
  await expect.poll(strip).toBe(closed);
  await expect(hero(page)).toHaveText("Your account, in one place.");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  // Dashboard opens the protected page, which a development build shows without a sign-in
  await openMenu(page);
  await expect(links).toHaveText(["About", "Terms", "Dashboard", "Home"]);
  await menu.getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/#\/dashboard$/);
  await expect.poll(strip).toBe(closed);
  await expect(hero(page)).toHaveText("Dashboard");
  await expectSafeScreen(page, watched);

  // Home leads to the landing hero
  await openMenu(page);
  await expect(links).toHaveText(["About", "Terms", "Home", "Login"]);
  await menu.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole("main")).toHaveAttribute("lang", "en");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});
