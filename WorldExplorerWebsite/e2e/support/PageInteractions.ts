import { expect, Page } from '@playwright/test';

/*
 * The interactions which the testcases apply to a page before its screenshot is taken. They are shared by the testcases of the
 * desktop and of the smartphone, so that both check the same states of the pages.
 */

/*
 * Selects a country by the keyboard and not by a click of the pointer: a click hits whatever is rendered at the
 * clicked position, which depends on the exact geometry of the globe, while the keyboard addresses the country itself.
 */
export async function selectCountry(page: Page, name: string): Promise<void> {
    await page.locator(`path.country[aria-label="${name}"]`).focus();
    await page.keyboard.press('Enter');
    // The properties of the country are shown as soon as the country-data is loaded, which happens independently of the selection.
    await page.locator('.country-popup .country-facts').waitFor();
}

/* Rotates the globe by the arrow-keys, which rotate it by a fixed angle per press and are therefore reproducible. */
export async function rotateGlobe(page: Page, key: string, numberOfPresses: number): Promise<void> {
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
export async function zoomIn(page: Page, numberOfPresses: number): Promise<void> {
    for (let press = 0; press < numberOfPresses; press++) {
        await pressButton(page, 'Zoom in');
    }
}

/* Opens the tab with the table by the keyboard (for the same reason as pressButton) and waits until the table is shown. */
export async function openTableTab(page: Page): Promise<void> {
    await page.getByRole('tab', { name: 'Table' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('app-country-table table').waitFor();
}

/* Opens the menu. Its opening-animation is awaited by expectPageToLookLikeBaseline like every other effect of an interaction. */
export async function openMenu(page: Page): Promise<void> {
    await pressButton(page, 'Open the menu');
    await page.locator('mat-sidenav.mat-drawer-opened').waitFor();
}

/*
 * Chooses the highlight "Population" in the dropdown of the menu by the keyboard (for the same reason as pressButton): the
 * dropdown opens with the active option "None", and "Population" is the second option below it. It waits until the legend is
 * shown and the countries are colored, which requires the country-data.
 */
export async function highlightPopulation(page: Page): Promise<void> {
    await openMenu(page);
    await page.locator('mat-sidenav mat-select').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('listbox').waitFor();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.getByRole('listbox').waitFor({ state: 'detached' });
    await expect(page.locator('mat-sidenav .highlight-legend')).toHaveText('Red: smallest population, blue: largest population');
    await page.locator('path.country.highlighted').first().waitFor();
}

/* Opens the dialog "Data-sources" by its entry in the menu (by the keyboard, for the same reason as pressButton) and waits until its tab "Data" is shown. */
export async function openDataSources(page: Page): Promise<void> {
    await openMenu(page);
    await page.locator('mat-sidenav').getByRole('button', { name: 'Data-sources' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('app-data-sources-dialog table.data-origins').waitFor();
}

/* Opens the dialog "Data-sources" and its tab "Sources" and waits until the table of the sources is shown. */
export async function openSourcesOfDataSources(page: Page): Promise<void> {
    await openDataSources(page);
    await page.getByRole('tab', { name: 'Sources' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('app-data-sources-dialog table.data-sources').waitFor();
}

/* The address of the imprint with which the testcases configure the application; the domain is reserved for examples. */
const exampleImprintUrl = 'https://example.com/imprint';

/*
 * Lets the application start with a runtime-configuration which has an imprint, as the container-image does when its
 * environment-variable "ImprintUrl" is set; the file which is delivered with the application has none. It has to be called
 * before the page is opened, because the application loads the configuration when it starts.
 */
export async function configureImprint(page: Page): Promise<void> {
    await page.route('**/assets/RuntimeConfiguration.json', (route) => route.fulfill({ json: { imprintUrl: exampleImprintUrl } }));
}

/*
 * Checks that the opened menu shows the link to the imprint which configureImprint configured, with its text, or that it shows no
 * link to an imprint. This is checked explicitly and not only by the screenshot: the entry is a short text on a background which
 * is only slightly darker than the menu, so its presence changes fewer pixels than the screenshot-comparison tolerates.
 */
export async function expectImprintLinkInMenu(page: Page): Promise<void> {
    const imprintLink = page.locator('mat-sidenav').getByRole('link', { name: 'Impressum' });
    await expect(imprintLink).toBeVisible();
    await expect(imprintLink).toHaveAttribute('href', exampleImprintUrl);
}

export async function expectNoImprintLinkInMenu(page: Page): Promise<void> {
    await expect(page.locator('mat-sidenav').getByRole('link')).toHaveCount(0);
}
