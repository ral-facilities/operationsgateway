import { expect as baseExpect, test } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url); // get the resolved path to the file
const __dirname = path.dirname(__filename); // get the name of the directory

import type { Locator } from '@playwright/test';

export { test } from '@playwright/test';

export const expect = baseExpect.extend({
  async toHaveValueCloseTo(locator: Locator, expected: number, range: number) {
    const assertionName = 'toHaveValueCloseTo';
    let pass: boolean;

    const value = await locator.inputValue();

    pass = Math.abs(Number(value) - expected) <= range;

    if (this.isNot) {
      pass = !pass;
    }

    const message = pass
      ? () =>
          this.utils.matcherHint(assertionName, undefined, undefined, {
            isNot: this.isNot,
          }) +
          '\n\n' +
          `Locator: ${locator}\n` +
          `Expected: not ${this.utils.printExpected(`${expected} ± ${range}`)}\n` +
          `Received: ${this.utils.printReceived(value)}`
      : () =>
          this.utils.matcherHint(assertionName, undefined, undefined, {
            isNot: this.isNot,
          }) +
          '\n\n' +
          `Locator: ${locator}\n` +
          `Expected: ${this.utils.printExpected(`${expected} ± ${range}`)}\n` +
          `Received: ${this.utils.printReceived(value)}`;

    return {
      message,
      pass,
      name: assertionName,
      expected: `${expected} ± ${range}`,
      actual: value,
    };
  },
});

test.beforeEach(async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2026-10-07 00:00');
  await page.getByLabel('to, date-time input').fill('2026-10-08 00:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add trace channel to the table so we can click on a trace
  await page.getByRole('button', { name: 'Data channels' }).click();

  // check that channels have loaded before searching for our channels to add
  await expect(page.getByRole('button', { name: 'system' })).toBeVisible();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('series');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();

  await page.getByRole('button', { name: 'Add Channels' }).click();
});

test('user can navigate between frames of an image_series', async ({
  page,
}) => {
  // open up popup
  const popupPromise = page.waitForEvent('popup');
  await page
    .getByAltText('Test image series image_series', { exact: false })
    .first()
    .click();
  const popup = await popupPromise;
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);

  // wait until the first image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await expect(popup.getByText('Frame 1 of 10')).toBeVisible();
  await popup.getByRole('button', { name: 'Next frame' }).click();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await expect(popup.getByText('Frame 2 of 10')).toBeVisible();

  await expect(image).toHaveScreenshot({
    maxDiffPixels: 150,
  });

  await popup.getByRole('button', { name: 'Last frame' }).click();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await expect(popup.getByText('Frame 10 of 10')).toBeVisible();

  await expect(image).toHaveScreenshot({
    maxDiffPixels: 150,
  });
});

test('user can change the false colour parameters of an image', async ({
  page,
}) => {
  // open up popup
  const popupPromise = page.waitForEvent('popup');
  await page
    .getByAltText('Test image series image_series', { exact: false })
    .first()
    .click();
  const popup = await popupPromise;
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);
  const colourbar = await popup.getByAltText('Colour bar');

  // wait until the first image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await popup.getByLabel('Colour Map').click();

  await popup.getByRole('option', { name: 'cividis' }).click();

  await expect(
    popup.getByRole('checkbox', { name: 'Reverse Colour' })
  ).not.toBeChecked();
  await popup.getByRole('checkbox', { name: 'Reverse Colour' }).click();
  await expect(
    popup.getByRole('checkbox', { name: 'Reverse Colour' })
  ).toBeChecked();

  const slider = await popup.getByRole('slider', {
    name: 'Level Range',
  });

  const SliderRoot = await popup.locator('.MuiSlider-root', {
    has: slider,
  });

  const llSliderThumb = await popup
    .locator('.MuiSlider-thumb', {
      has: slider,
    })
    .nth(0);

  const sliderDims = await SliderRoot.boundingBox();

  await llSliderThumb.dragTo(SliderRoot, {
    targetPosition: {
      // moving the slider to the target value in %
      x: (sliderDims?.width ?? 0) * (1 / 3),
      y: sliderDims?.height ? sliderDims.height / 2 : 0,
    },
  });

  await expect(slider.nth(0)).toHaveValueCloseTo((1 / 3) * 65535, 20);

  const ulSliderThumb = await popup
    .locator('.MuiSlider-thumb', {
      has: slider,
    })
    .nth(1);
  await ulSliderThumb.dragTo(SliderRoot, {
    targetPosition: {
      // moving the slider to the target value in %
      x: (sliderDims?.width ?? 0) * (7 / 17),
      y: sliderDims?.height ? sliderDims.height / 2 : 0,
    },
  });

  await expect(slider.nth(1)).toHaveValueCloseTo((7 / 17) * 65535, 20);

  // blur to avoid focus tooltip appearing in snapshot
  await slider.nth(0).blur();
  await slider.nth(1).blur();

  // wait for new image to have loaded
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await expect(image).toHaveScreenshot({ maxDiffPixels: 150 });

  await expect(colourbar).toHaveScreenshot();
});

test('user can disable false colour', async ({ page }) => {
  // open up popup
  const popupPromise = page.waitForEvent('popup');
  await page
    .getByAltText('Test image series image_series', { exact: false })
    .first()
    .click();
  const popup = await popupPromise;
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);

  await popup.getByRole('combobox', { name: 'Go to frame' }).click();
  await popup.getByRole('option', { name: '3' }).click();

  // wait until the first image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await expect(
    popup.getByRole('checkbox', { name: 'False colour' })
  ).toBeChecked();
  await popup.getByRole('checkbox', { name: 'False colour' }).click();
  await expect(
    popup.getByRole('checkbox', { name: 'False colour' })
  ).not.toBeChecked();

  // wait for new image to have loaded
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await image.click();

  await expect(image).toHaveScreenshot({ maxDiffPixels: 150 });
});

test('user can use crosshairs mode and view intensity graphs', async ({
  page,
}) => {
  // open up popup
  const popupPromise = page.waitForEvent('popup');
  await page
    .getByAltText('Test image series image_series', { exact: false })
    .first()
    .click();
  const popup = await popupPromise;
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);

  await popup.getByRole('combobox', { name: 'Go to frame' }).click();
  await popup.getByRole('option', { name: '3' }).click();

  // get into cross hairs mode
  await expect(
    popup.getByRole('checkbox', { name: 'Centroid / Cross Hairs' })
  ).not.toBeChecked();
  await popup.getByRole('checkbox', { name: 'Centroid / Cross Hairs' }).click();
  await expect(
    popup.getByRole('checkbox', { name: 'Centroid / Cross Hairs' })
  ).toBeChecked();

  const charts = await popup.locator('.plotly-chart');
  await expect(charts).toHaveCount(4);
  await expect(charts.nth(0)).toBeVisible({ timeout: 20_000 });
  await expect(charts.nth(1)).toBeVisible();
  await expect(charts.nth(2)).toBeVisible();
  await expect(charts.nth(3)).toBeVisible();

  const centroidPosition = [1090, 1372];
  const FWHMs = [528, 22];
  await expect(
    popup.getByText(
      `Position: (${centroidPosition[0]}, ${centroidPosition[1]})`
    )
  ).toBeVisible();
  await expect(popup.getByText(`X FWHM: ${FWHMs[0]}`)).toBeVisible();
  await expect(popup.getByText(`Y FWHM: ${FWHMs[1]}`)).toBeVisible();

  // expect crosshairs to be drawn on image at the centroid & intensity plots to be drawn & positioned correctly
  await expect(await popup.getByTestId('image-panel')).toHaveScreenshot({
    maxDiffPixels: 150,
    stylePath:
      // hide image controls panel & top buttons from the screenshot as it's not important
      path.join(__dirname, '..', 'screenshotIgnoreStyles.css'),
  });

  // check that clicking the image changes the crosshairs position & causes a data fetch
  await image.click({
    position: { x: 750, y: 300 },
  });

  await expect(popup.getByText('Position: (750, 300)')).toBeVisible();
  const newFWHMs = [14, 19];
  await expect(popup.getByText(`X FWHM: ${newFWHMs[0]}`)).toBeVisible();
  await expect(popup.getByText(`Y FWHM: ${newFWHMs[1]}`)).toBeVisible();

  await expect(await popup.getByTestId('image-panel')).toHaveScreenshot({
    maxDiffPixels: 150,
    stylePath:
      // hide image controls panel & top buttons from the screenshot as it's not important
      path.join(__dirname, '..', 'screenshotIgnoreStyles.css'),
  });
});

test('user can export a frame in an image_series', async ({ page }) => {
  // open up popup
  const popupPromise = page.waitForEvent('popup');
  await page
    .getByAltText('Test image series image_series', { exact: false })
    .first()
    .click();
  const popup = await popupPromise;
  await popup.setViewportSize({ width: 1920, height: 1080 });

  await popup.getByTestId('overlay');

  const title = await popup.title();
  const imageName = title.split(' - ')[1];

  const downloadImagePromise = page.waitForEvent('download');
  await popup
    .getByRole('button', { name: 'Export Image', exact: true })
    .click();

  const downloadedImage = await downloadImagePromise;
  expect(downloadedImage.suggestedFilename()).toBe(`${imageName}.png`);
});
