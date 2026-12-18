import { expect, test } from '@playwright/test';

test('should be able to export a CSV of scalar and string info for all rows', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('radio', { name: 'Unlimited' }).click();

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('209');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('checkbox', { name: 'Temperature' }).click();
  await page.getByRole('checkbox', { name: 'Relative humidity' }).click();

  await page.getByRole('button', { name: 'Add Channels' }).click();

  // export

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByRole('dialog', { name: 'Export Data' })).toBeVisible();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20230605080000_to_20230606120000.csv'
  );
});

test('should be able to export a HDF file of images and waveforms for selected rows', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('PA1-CAM');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  for (const row of await page.getByRole('checkbox').all()) await row.check();

  await page.getByRole('button', { name: 'Add Channels' }).click();

  // select rows

  await page
    .getByRole('row')
    .filter({ has: page.getByText('2023-06-05 08:00:00') })
    .getByRole('checkbox', { name: 'select row' })
    .check();

  await page
    .getByRole('row')
    .filter({ has: page.getByText('2023-06-05 08:03:00') })
    .getByRole('checkbox', { name: 'select row' })
    .check();

  // export

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByRole('dialog', { name: 'Export Data' })).toBeVisible();

  await page.getByRole('radio', { name: 'Selected Rows' }).check();

  await page.getByRole('checkbox', { name: 'Export as HDF' }).check();

  await page.getByRole('checkbox', { name: 'Images', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Waveform CSVs' }).check();
  await page.getByRole('checkbox', { name: 'Waveform Images' }).check();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByText('Generating export data...')).toBeVisible();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20230605080000_to_20230605080300.h5'
  );

  await expect(page.getByText('Generating export data...')).not.toBeVisible();
});

test('should be able to export a CSV of float images and vectors for visible rows', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('Compressor output wavefront coefficients');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('Compressor output wavefront image');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();

  await page.getByRole('button', { name: 'Add Channels' }).click();

  // export

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByRole('dialog', { name: 'Export Data' })).toBeVisible();

  await page.getByRole('radio', { name: 'Visible Rows' }).check();

  await page.getByRole('checkbox', { name: 'Float Images' }).check();
  await page.getByRole('checkbox', { name: 'Vector CSVs' }).check();
  await page.getByRole('checkbox', { name: 'Vector Images' }).check();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByText('Generating export data...')).toBeVisible();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe('20230605080300.zip');

  await expect(page.getByText('Generating export data...')).not.toBeVisible();
});

test('should be able to export a Image channel', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('PA1-CAM');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  for (const row of await page.getByRole('checkbox').all()) await row.check();

  await page.getByRole('button', { name: 'Add Channels' }).click();

  await page.getByRole('button', { name: 'PM-201-PA1-CAM-2 menu' }).click();

  await page.getByRole('menuitem', { name: 'Export' }).click();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByText('Generating export data...')).toBeVisible();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20230605080000_to_20230606120000_PM-201-PA1-CAM-2.zip'
  );
});

test('should be able to export a waveform channel', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('PA1-CAM');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  for (const row of await page.getByRole('checkbox').all()) await row.check();

  await page.getByRole('button', { name: 'Add Channels' }).click();
  await page.getByRole('button', { name: 'PM-201-PA1-PD menu' }).click();

  await page.getByRole('menuitem', { name: 'Export' }).click();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByText('Generating export data...')).toBeVisible();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20230605080000_to_20230606120000_PM-201-PA1-PD.zip'
  );
});

test('should be able to export a vector channel', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('Compressor output wavefront coefficients');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();
  await page.getByRole('button', { name: 'Add Channels' }).click();

  await page
    .getByRole('button', {
      name: 'CM-202-CVC-WFS-COEF menu',
    })
    .click();

  await page.getByRole('menuitem', { name: 'Export' }).click();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  // use toBeAttached rather than toBeVisible as this export is very quick
  // and so the toBeVisible check sometimes fails as the dialogue is fading out
  await expect(page.getByText('Generating export data...')).toBeAttached();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20230605080300_CM-202-CVC-WFS-COEF.zip'
  );
});

test('should be able to export a float image channel', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2023-06-05 08:00');
  await page.getByLabel('to, date-time input').fill('2023-06-06 12:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('Compressor output wavefront image');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();
  await page.getByRole('button', { name: 'Add Channels' }).click();

  await page
    .getByRole('button', {
      name: 'CM-202-CVC-WFS menu',
    })
    .click();

  await page.getByRole('menuitem', { name: 'Export' }).click();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByText('Generating export data...')).toBeVisible();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20230605080300_CM-202-CVC-WFS.zip'
  );
});

test('should be able to export an image_series channel', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2026-10-07 00:00');
  await page.getByLabel('to, date-time input').fill('2026-10-08 00:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('series');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();
  await page.getByRole('button', { name: 'Add Channels' }).click();

  await page
    .getByRole('button', {
      name: 'TEST_IMAGE_SERIES menu',
    })
    .click();

  await page.getByRole('menuitem', { name: 'Export' }).click();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByText('Generating export data...')).toBeVisible();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe(
    '20261007133738_TEST_IMAGE_SERIES.zip'
  );
});

test('should be able to export an image_series channel via the export dialogue', async ({
  page,
}) => {
  await page.goto('/');

  await page.getByLabel('from, date-time input').fill('2026-10-07 00:00');
  await page.getByLabel('to, date-time input').fill('2026-10-08 00:00');

  await page.getByRole('button', { name: 'Search', exact: true }).click();

  // add channels
  await page.getByRole('button', { name: 'Data channels' }).click();

  await page
    .getByRole('combobox', { name: 'Search data channels' })
    .fill('series');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Add this channel' }).click();
  await page.getByRole('button', { name: 'Add Channels' }).click();

  // export

  await page.getByRole('button', { name: 'Export' }).click();

  await expect(page.getByRole('dialog', { name: 'Export Data' })).toBeVisible();

  await page.getByRole('checkbox', { name: 'Image Series' }).check();

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Export' }).click();

  const downloadedCSV = await downloadPromise;
  expect(downloadedCSV.suggestedFilename()).toBe('20261007133738.zip');
});
