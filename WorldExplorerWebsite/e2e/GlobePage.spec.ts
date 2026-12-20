import { Page, test } from '@playwright/test';
import { expectPageToLookLikeBaseline, noInteraction } from './support/VisualRegression';

/*
 * The pages are checked in both color-schemes, because the dark one is not a variation of a few colors of the light one:
 * every color-token of the theme has its own value there. A regression which only shows up in the dark scheme - an element
 * which keeps a bright background and becomes unreadable, for example - would stay unnoticed otherwise. The color-scheme is
 * set by the setting of the (emulated) operating-system, because the default mode of the application is "system". The
 * checks in the dark scheme are limited to the states which show the most different elements.
 */

/*
 * Selects a country by the keyboard and not by a click of the pointer: a click hits whatever is rendered at the
 * clicked position, which depends on the exact geometry of the globe, while the keyboard addresses the country itself.
 */
async function selectCountry(page: Page, name: string): Promise<void> {
    await page.locator(`path.country[aria-label="${name}"]`).focus();
    await page.keyboard.press('Enter');
    // The properties of the country are shown as soon as the country-data is loaded, which happens independently of the selection.
    await page.locator('.country-popup .country-facts').waitFor();
}

/* Rotates the globe by the arrow-keys, which rotate it by a fixed angle per press and are therefore reproducible. */
async function rotateGlobe(page: Page, key: string, numberOfPresses: number): Promise<void> {
    await page.locator('svg.globe').focus();
    for (let press = 0; press < numberOfPresses; press++) {
        await page.keyboard.press(key);
    }
}

/*
 * Presses the given button by the keyboard and not by a click of the pointer: Material shows a ripple-effect on a button
 * which is pressed by the pointer, and webkit keeps the elements of that effect longer than the other browsers, so the
 * page would not have the same layout in all browsers. The keyboard does not cause that effect.
 */
async function pressButton(page: Page, name: string): Promise<void> {
    await page.getByRole('button', { name }).focus();
    await page.keyboard.press('Enter');
}

/* Zooms in by the zoom-in-button, which changes the zoom by a fixed factor per press and is therefore reproducible. */
async function zoomIn(page: Page, numberOfPresses: number): Promise<void> {
    for (let press = 0; press < numberOfPresses; press++) {
        await pressButton(page, 'Zoom in');
    }
}

/* Opens the tab with the table by the keyboard (for the same reason as pressButton) and waits until the table is shown. */
async function openTableTab(page: Page): Promise<void> {
    await page.getByRole('tab', { name: 'Table' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('app-country-table table').waitFor();
}

/* Opens the menu. Its opening-animation is awaited by expectPageToLookLikeBaseline like every other effect of an interaction. */
async function openMenu(page: Page): Promise<void> {
    await pressButton(page, 'Open the menu');
    await page.locator('mat-sidenav.mat-drawer-opened').waitFor();
}

test.describe('Globe-page', () => {

    test('looks like the baseline-screenshot initially', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page', noInteraction);
    });

    test('looks like the baseline-screenshot when a country is selected', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-with-selected-country', (page) => selectCountry(page, 'Germany'));
    });

    test('looks like the baseline-screenshot when the globe is rotated', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-rotated', (page) => rotateGlobe(page, 'ArrowRight', 9));
    });

    test('looks like the baseline-screenshot when the globe is zoomed in', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-zoomed-in', (page) => zoomIn(page, 3));
    });

    test('looks like the baseline-screenshot when the menu is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-with-opened-menu', openMenu);
    });

    test('looks like the baseline-screenshot in the dark color-scheme', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await expectPageToLookLikeBaseline(page, '/', 'dark-globe-page', noInteraction);
    });

    test('looks like the baseline-screenshot in the dark color-scheme when a country is selected', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await expectPageToLookLikeBaseline(page, '/', 'dark-globe-page-with-selected-country', (page) => selectCountry(page, 'Germany'));
    });
});

test.describe('Table-page', () => {

    test('looks like the baseline-screenshot when the tab with the table is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-table-page', openTableTab);
    });

    test('looks like the baseline-screenshot in the dark color-scheme when the tab with the table is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await expectPageToLookLikeBaseline(page, '/', 'dark-table-page', openTableTab);
    });
});
