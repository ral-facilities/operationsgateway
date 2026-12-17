import { expect, test } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url); // get the resolved path to the file
const __dirname = path.dirname(__filename); // get the name of the directory

test.beforeEach(async ({ page }) => {
  await page.goto('/');

  // add trace channel to the table so we can click on a trace
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .type('EFGHIX');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page
    .getByRole('checkbox', { name: 'Channel_EFGHIX', exact: true })
    .click();

  await page.getByRole('button', { name: 'Add Channels' }).click();
});

test('user can change the false colour parameters of an image', async ({
  page,
}) => {
  // open up popup
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByAltText('Channel_EFGHIX image', { exact: false }).first().click(),
  ]);
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);
  const colourbar = await popup.getByAltText('Colour bar');

  await popup.getByLabel('Colour Map').click();

  await popup.getByRole('option', { name: 'cividis' }).click();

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
      x: (sliderDims?.width ?? 0) * 0.4,
      y: sliderDims?.height ? sliderDims.height / 2 : 0,
    },
  });

  await expect(slider.nth(0)).toHaveValue('102');

  const ulSliderThumb = await popup
    .locator('.MuiSlider-thumb', {
      has: slider,
    })
    .nth(1);
  await ulSliderThumb.dragTo(SliderRoot, {
    targetPosition: {
      // moving the slider to the target value in %
      x: (sliderDims?.width ?? 0) * 0.8,
      y: sliderDims?.height ? sliderDims.height / 2 : 0,
    },
  });

  await expect(slider.nth(1)).toHaveValue('204');

  // blur to avoid focus tooltip appearing in snapshot
  await slider.nth(0).blur();
  await slider.nth(1).blur();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });
  await image.click();

  await expect(image).toHaveScreenshot({
    maxDiffPixels: 150,
  });

  await expect(colourbar).toHaveScreenshot();
});

test('user can change the false colour to use reverse', async ({ page }) => {
  // open up popup
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByAltText('Channel_EFGHIX image', { exact: false }).first().click(),
  ]);
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);
  const colourbar = await popup.getByAltText('Colour bar');

  await popup.getByLabel('Colour Map').click();

  await popup.getByRole('option', { name: 'cividis' }).click();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });
  await image.click();

  await expect(
    popup.getByRole('checkbox', { name: 'Reverse Colour' })
  ).not.toBeChecked();
  await popup.getByRole('checkbox', { name: 'Reverse Colour' }).click();
  await expect(
    popup.getByRole('checkbox', { name: 'Reverse Colour' })
  ).toBeChecked();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });
  await image.click();

  await expect(image).toHaveScreenshot({
    maxDiffPixels: 150,
  });

  await expect(colourbar).toHaveScreenshot();
});

test('user can disable false colour', async ({ page }) => {
  // open up popup
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByAltText('Channel_EFGHIX image', { exact: false }).first().click(),
  ]);
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);

  await expect(
    popup.getByRole('checkbox', { name: 'False colour' })
  ).toBeChecked();
  await popup.getByRole('checkbox', { name: 'False colour' }).click();
  await expect(
    popup.getByRole('checkbox', { name: 'False colour' })
  ).not.toBeChecked();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await image.click();

  await expect(image).toHaveScreenshot({
    maxDiffPixels: 150,
  });
});

test('user can change image via clicking on a thumbnail', async ({ page }) => {
  // open up popup
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByAltText('Channel_EFGHIX image', { exact: false }).first().click(),
  ]);
  await popup.setViewportSize({ width: 1920, height: 1080 });

  // create modified image to be queried when different thumbnail is selected
  await page.evaluate(async () => {
    const { msw } = window;

    const response = await fetch('/image-series/1/1/frames/0');
    const responseBlob = await response.blob();
    const url = window.URL.createObjectURL(responseBlob);

    msw.network.use(
      msw.http.get(
        '/image-series/:recordId/:channelName/frames/:frameIndex',
        async () => {
          const canvas = window.document.createElement('canvas');
          const context = canvas.getContext('2d');

          const result = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = function () {
              canvas.width = img.width;
              canvas.height = img.height;

              if (context) {
                // draw image
                context.drawImage(img, 0, 0, canvas.width, canvas.height);

                // set composite mode
                context.globalCompositeOperation = 'color';

                // draw color
                context.fillStyle = '#f00';
                context.fillRect(0, 0, canvas.width, canvas.height);

                canvas.toBlob(async (blob) => {
                  if (blob) {
                    const arrayBuffer = await blob.arrayBuffer();

                    resolve(
                      new msw.HttpResponse(arrayBuffer, {
                        headers: {
                          'Content-Length': arrayBuffer.byteLength.toString(),
                          'Content-Type': 'image/png',
                        },
                        status: 200,
                      })
                    );
                  } else {
                    reject();
                  }
                });
              } else {
                reject();
              }
            };
            img.onerror = reject;
            img.src = url;
          });

          return result;
        },
        {
          once: true,
        }
      )
    );
  });

  const canvas = await popup.getByTestId('overlay');

  await expect(popup.getByText('Frame 1 of 10')).toBeVisible();

  await popup
    .getByAltText('Channel_EFGHIX image_series', { exact: false })
    .last()
    .click();

  const image = await popup.getByAltText((await popup.title()).split(' - ')[1]);

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await image.click();
  await expect(popup.getByText('Frame 1 of 20')).toBeVisible();
  await expect(canvas).toHaveScreenshot({
    maxDiffPixels: 150,
  });
});

test('user can use crosshairs mode and view intensity graphs', async ({
  page,
}) => {
  // open up popup
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByAltText('Channel_EFGHIX image', { exact: false }).first().click(),
  ]);
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);
  // use image parent div as this is what crops the image to the correct size
  const imageDiv = await popup
    .locator('div', {
      has: image,
    })
    // last is to get the most specific div i.e. direct parent
    .last();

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
  await expect(charts.nth(0)).toBeVisible({ timeout: 10_000 });
  await expect(charts.nth(1)).toBeVisible();
  await expect(charts.nth(2)).toBeVisible();
  await expect(charts.nth(3)).toBeVisible();

  // see msw mock imageCrosshair.json
  const centroidPosition = [226, 187];
  const FWHMs = [61, 56];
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
    position: {
      x: 100,
      y: 300,
    },
  });

  await expect(popup.getByText('Position: (100, 300)')).toBeVisible();

  await expect(await popup.getByTestId('image-panel')).toHaveScreenshot({
    maxDiffPixels: 150,
    stylePath:
      // hide image controls panel & top buttons from the screenshot as it's not important
      path.join(__dirname, '..', 'screenshotIgnoreStyles.css'),
  });

  // check reset view goes back to the centroid
  await popup.locator('text=Reset View').click();

  await expect(
    popup.getByText(
      `Position: (${centroidPosition[0]}, ${centroidPosition[1]})`
    )
  ).toBeVisible();

  await expect(await popup.getByTestId('image-panel')).toHaveScreenshot({
    maxDiffPixels: 150,
    stylePath:
      // hide image controls panel & top buttons from the screenshot as it's not important
      path.join(__dirname, '..', 'screenshotIgnoreStyles.css'),
  });

  // can switch out of crosshairs mode and crosshair disappears
  await popup.getByRole('checkbox', { name: 'Centroid / Cross Hairs' }).click();
  await expect(
    popup.getByRole('checkbox', { name: 'Centroid / Cross Hairs' })
  ).not.toBeChecked();

  await expect(imageDiv).toHaveScreenshot({
    maxDiffPixels: 150,
  });

  await expect(charts.nth(0)).not.toBeVisible();
  await expect(charts.nth(1)).not.toBeVisible();
  await expect(charts.nth(2)).not.toBeVisible();
  await expect(charts.nth(3)).not.toBeVisible();
});

test('user can use frame controls to navigate through frames', async ({
  page,
}) => {
  // open up popup
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByAltText('Channel_EFGHIX image', { exact: false }).first().click(),
  ]);
  await popup.setViewportSize({ width: 1920, height: 1080 });

  const title = await popup.title();
  const imgAltText = title.split(' - ')[1];

  const image = await popup.getByAltText(imgAltText);

  await expect(popup.getByText('Frame 1 of 10')).toBeVisible();
  await popup.getByRole('button', { name: 'Next frame' }).click();

  // wait until the new image loads
  await popup
    .getByRole('progressbar', { name: 'Image fetching' })
    .waitFor({ state: 'hidden' });

  await expect(popup.getByText('Frame 2 of 10')).toBeVisible();

  await image.click();

  await expect(image).toHaveScreenshot({
    maxDiffPixels: 150,
  });
});
