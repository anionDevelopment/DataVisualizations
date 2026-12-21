import { defineConfig } from '@playwright/test';

/*
 * Configuration for the visual-regression-tests.
 *
 * The baseline-screenshots are stored per browser and per operating-system because the
 * rendering-result of a page depends on both. Baselines for a new combination have to be
 * generated once by running the update-command (see the ReadMe.md of this codeunit).
 */
export const applicationPort = 4200;
export const applicationUrl = `http://localhost:${applicationPort}`;

/*
 * Amount of pixels a screenshot is allowed to differ from its baseline.
 * The value is a compromise: it is small enough to detect real layout- and color-changes
 * (which usually affect several thousand pixels) but large enough to tolerate the
 * antialiasing-noise which occurs when the same page is rendered twice.
 * With the viewports defined below one screenshot has at least 1280*720=921600 pixels on a desktop
 * (so 250 pixels are about 0.03 percent of the image) and 390*664=258960 pixels on a smartphone
 * (about 0.1 percent).
 */
export const maximalAmountOfDifferentPixels = 250;

/* The testcases which check the pages on a smartphone; all other testcases check them on a desktop. */
const smartphoneTestcases = '**/smartphone/**';

/*
 * A usual smartphone which is held upright. The viewport is the one which playwright defines for an iPhone 14
 * (6.1 inches, the size of many current smartphones): the part of the screen which remains for the page when the
 * status-bar and the address-bar of the browser are shown. It is written down here and not taken from the
 * device-list of playwright, so that an update of playwright can not change it unnoticed. The scale-factor of the device is 1 and not the one of the real device (3) for the
 * same reason as on the desktop: a reproducible screenshot of a manageable size. "isMobile" makes the browser behave
 * like a mobile browser (the viewport-meta-tag applies and the scrollbars overlay the content), "hasTouch" enables
 * the touch-events.
 */
const smartphone = {
    viewport: { width: 390, height: 664 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
};

export default defineConfig({
    testDir: './e2e',
    outputDir: './Other/Artifacts/VisualRegressionTestResults',
    snapshotPathTemplate: './Other/Resources/VisualRegressionBaselines/{projectName}/{platform}/{arg}{ext}',
    fullyParallel: true,
    retries: 0,
    reporter: [
        ['list'],
        ['html', { outputFolder: './Other/Artifacts/VisualRegressionTestReport', open: 'never' }]
    ],
    expect: {
        toHaveScreenshot: {
            maxDiffPixels: maximalAmountOfDifferentPixels
        }
    },
    use: {
        baseURL: applicationUrl,
        /* A fixed viewport, scale-factor, color-scheme and timezone are required to get reproducible screenshots. */
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
        colorScheme: 'light',
        timezoneId: 'UTC',
        locale: 'en-US'
    },
    /*
     * Every testcase of the desktop is executed once per desktop-browser and every testcase of the smartphone once per
     * smartphone-browser defined here. The testcases are separated by their folder, because a page of the smartphone is a
     * different layout and not the same page in another size.
     */
    projects: [
        { name: 'chromium', testIgnore: smartphoneTestcases, use: { browserName: 'chromium' } },
        { name: 'firefox', testIgnore: smartphoneTestcases, use: { browserName: 'firefox' } },
        { name: 'webkit', testIgnore: smartphoneTestcases, use: { browserName: 'webkit' } },
        /*
         * The engines of the two browsers which are used on smartphones: chromium for Chrome on Android, webkit for Safari on iOS
         * (where every browser uses webkit). Firefox is not checked as smartphone: playwright can not emulate a mobile Firefox
         * (it does not support "isMobile" for it), and a desktop-Firefox in a small window behaves like no real smartphone.
         */
        { name: 'chromium-smartphone', testMatch: smartphoneTestcases, use: { browserName: 'chromium', ...smartphone } },
        { name: 'webkit-smartphone', testMatch: smartphoneTestcases, use: { browserName: 'webkit', ...smartphone } }
    ],
    webServer: {
        command: 'npm run start',
        url: applicationUrl,
        /* Building and serving the application takes a while, especially on the first run. */
        timeout: 600000,
        reuseExistingServer: true
    }
});
