import { test } from '@playwright/test';
import { configureImprint, expectImprintLinkInMenu, expectNoImprintLinkInMenu, highlightPopulation, openDataSources, openMenu, openSourcesOfDataSources, openTableTab, rotateGlobe, selectCountry, zoomIn } from './support/PageInteractions';
import { expectPageToLookLikeBaseline, noInteraction } from './support/VisualRegression';

/*
 * The pages are checked in both color-schemes, because the dark one is not a variation of a few colors of the light one:
 * every color-token of the theme has its own value there. A regression which only shows up in the dark scheme - an element
 * which keeps a bright background and becomes unreadable, for example - would stay unnoticed otherwise. The color-scheme is
 * set by the setting of the (emulated) operating-system, because the default mode of the application is "system". The
 * checks in the dark scheme are limited to the states which show the most different elements.
 */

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
        await expectNoImprintLinkInMenu(page);
    });

    test('looks like the baseline-screenshot when the menu of an installation with an imprint is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await configureImprint(page);
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-with-opened-menu-and-imprint', openMenu);
        await expectImprintLinkInMenu(page);
    });

    test('looks like the baseline-screenshot when the countries are highlighted by their population', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-with-population-highlighted', highlightPopulation);
    });

    test('looks like the baseline-screenshot when the dialog with the data-sources is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-with-data-sources', openDataSources);
    });

    test('looks like the baseline-screenshot when the tab with the sources of the dialog with the data-sources is opened', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await expectPageToLookLikeBaseline(page, '/', 'light-globe-page-with-sources-of-data-sources', openSourcesOfDataSources);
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
