import { expect, Page } from '@playwright/test';
import { saveLayoutOfPage } from './PageLayout';

/*
 * Elements whose content changes without a change of the layout. They are masked in every screenshot because
 * otherwise every release would invalidate all baseline-screenshots. The version in the menu contains the id of
 * the commit, so it even changes with every commit.
 */
const selectorsOfVolatileElements: string[] = ['.application-version'];

/*
 * Something a testcase does with the page after it was opened and before its screenshot is taken, for example
 * selecting a country.
 */
export type PageInteraction = (page: Page) => Promise<void>;

/* The interaction of a testcase which checks a page in the state in which it is opened. */
export const noInteraction: PageInteraction = async () => { /* The page is checked as it is opened. */ };

/*
 * Opens the given route, applies the given interaction and compares the resulting screenshot with the
 * baseline-screenshot which belongs to the current browser and operating-system.
 * The comparison-tolerance is defined centrally in playwright.config.ts.
 */
export async function expectPageToLookLikeBaseline(page: Page, route: string, baselineName: string, interaction: PageInteraction): Promise<void> {
    await openPageInReproducibleState(page, route);
    await interaction(page);
    await waitUntilPageIsSettled(page);
    await expect(page).toHaveScreenshot(`${baselineName}.png`, {
        fullPage: true,
        caret: 'hide',
        animations: 'disabled',
        mask: selectorsOfVolatileElements.map((selector) => page.locator(selector))
    });
    /*
     * The screenshot above is only compared with the baseline of the same browser, which can not detect that a
     * page looks different in one browser than in the others. The geometry of the page is therefore written
     * down additionally; it is compared across the browsers after the run (see saveLayoutOfPage).
     */
    await saveLayoutOfPage(page, baselineName, selectorsOfVolatileElements);
}

/*
 * The font which is used on every page. A page which is rendered before this font is available looks completely
 * different, so a screenshot which is taken at that moment does not differ from its baseline by a few pixels but
 * by a large part of the image. The font is delivered with the application, so it is available immediately; the
 * check is kept nevertheless, because it makes a missing font fail with a clear message instead of with a
 * difference of the whole page, which would look like a regression of the user-interface.
 */
const requiredFont: string = '16px Roboto';

/*
 * Navigates to the given route and waits until the page is rendered completely.
 * Without this waiting the screenshots would be flaky.
 */
async function openPageInReproducibleState(page: Page, route: string): Promise<void> {
    await page.goto(route, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    /*
     * Waiting for "document.fonts.ready" alone is not sufficient: it also resolves if the loading of a font
     * failed. Therefore it is checked explicitly that the required font is really usable now.
     */
    await page.waitForFunction((font: string) => document.fonts.check(font), requiredFont);
    /*
     * Every page starts with the globe, whose layers of the elevation are computed after the elevation-model is loaded. That
     * takes a moment after the network is idle, so it is waited until they are drawn; otherwise a screenshot could show the
     * globe without them.
     */
    await page.locator('path.elevation-layer').first().waitFor({ state: 'attached' });
}

/*
 * Waits until every animation which an interaction started is finished (for example the opening of the menu). The browsers
 * finish an animation at different moments, so without this waiting the screenshot and the layout depend on the timing.
 */
async function waitUntilPageIsSettled(page: Page): Promise<void> {
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState === 'finished'));
}
