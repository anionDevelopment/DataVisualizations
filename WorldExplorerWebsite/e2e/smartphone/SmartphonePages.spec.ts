import { expect, Page, test } from '@playwright/test';
import { configureImprint, expectImprintLinkInMenu, expectNoImprintLinkInMenu, highlightPopulation, openDataSources, openMenu, openSourcesOfDataSources, openTableTab, selectCountry, zoomIn } from '../support/PageInteractions';
import { expectPageToLookLikeBaseline, noInteraction, PageInteraction } from '../support/VisualRegression';

/*
 * The pages on a smartphone which is held upright (see the projects of the smartphone in playwright.config.ts). There the
 * compact layout is active, which is a different layout and not the desktop-layout in a smaller size, so it has its own
 * baseline-screenshots. Their names start with "smartphone-", so that they are never compared with a screenshot of the desktop
 * when the browsers are compared with each other.
 *
 * A screenshot alone does not show everything which makes a page unusable on a smartphone: a page which is a few pixels wider
 * or higher than the screen looks fine in a screenshot of the whole page, but it can be moved sideways or scrolled by the finger,
 * and a touch-gesture on the globe does not scroll the page (it rotates the globe), so content below the screen is hard to reach.
 * Therefore every testcase additionally checks that the page fits into the screen.
 */

/* Checks that the page fits into the screen, so that it can neither be moved sideways nor be scrolled. */
async function expectPageToFitIntoScreen(page: Page): Promise<void> {
    const size = await page.evaluate(() => ({
        pageWidth: document.documentElement.scrollWidth,
        pageHeight: document.documentElement.scrollHeight,
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight
    }));
    expect(size.pageWidth, 'The page is wider than the screen, so it can be moved sideways.').toBeLessThanOrEqual(size.screenWidth);
    expect(size.pageHeight, 'The page is higher than the screen, so it has to be scrolled.').toBeLessThanOrEqual(size.screenHeight);
}

/* Checks that both zoom-buttons are completely on the screen, so that the globe can always be zoomed out again. */
async function expectZoomButtonsToBeOnScreen(page: Page): Promise<void> {
    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeInViewport({ ratio: 1 });
}

/* Checks a page of the smartphone: its screenshot and that it fits into the screen. */
async function expectSmartphonePageToLookLikeBaseline(page: Page, baselineName: string, interaction: PageInteraction): Promise<void> {
    await expectPageToLookLikeBaseline(page, '/', `smartphone-${baselineName}`, interaction);
    await expectPageToFitIntoScreen(page);
}

test.describe('Globe-page on a smartphone', () => {

    test('looks like the baseline-screenshot initially', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page', noInteraction);
        await expectZoomButtonsToBeOnScreen(page);
    });

    test('looks like the baseline-screenshot when a country is selected', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-with-selected-country', (page) => selectCountry(page, 'Germany'));
        // The popup is docked below the globe; it must not cover the zoom-buttons.
        await expectZoomButtonsToBeOnScreen(page);
    });

    test('looks like the baseline-screenshot when the globe is zoomed in', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-zoomed-in', (page) => zoomIn(page, 3));
        await expectZoomButtonsToBeOnScreen(page);
    });

    test('looks like the baseline-screenshot when the menu is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-with-opened-menu', openMenu);
        await expectNoImprintLinkInMenu(page);
    });

    test('looks like the baseline-screenshot when the menu of an installation with an imprint is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await configureImprint(page);
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-with-opened-menu-and-imprint', openMenu);
        await expectImprintLinkInMenu(page);
    });

    test('looks like the baseline-screenshot when the countries are highlighted by their population', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-with-population-highlighted', highlightPopulation);
    });

    test('looks like the baseline-screenshot when the dialog with the data-sources is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-with-data-sources', openDataSources);
    });

    test('looks like the baseline-screenshot when the tab with the sources of the dialog with the data-sources is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-globe-page-with-sources-of-data-sources', openSourcesOfDataSources);
    });

    test('looks like the baseline-screenshot in the dark color-scheme', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await expectSmartphonePageToLookLikeBaseline(page, 'dark-globe-page', noInteraction);
    });

    test('looks like the baseline-screenshot in the dark color-scheme when a country is selected', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await expectSmartphonePageToLookLikeBaseline(page, 'dark-globe-page-with-selected-country', (page) => selectCountry(page, 'Germany'));
    });
});

test.describe('Table-page on a smartphone', () => {

    test('looks like the baseline-screenshot when the tab with the table is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectSmartphonePageToLookLikeBaseline(page, 'light-table-page', openTableTab);
    });

    test('looks like the baseline-screenshot in the dark color-scheme when the tab with the table is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await expectSmartphonePageToLookLikeBaseline(page, 'dark-table-page', openTableTab);
    });
});
