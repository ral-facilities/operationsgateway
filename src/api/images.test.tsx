import { renderHook, waitFor } from '@testing-library/react';
import colourMapsJson from '../mocks/colourMaps.json';
import imageCrosshairJson from '../mocks/imageCrosshair.json';

import { RootState } from '../state/store';
import {
  getInitialState,
  hooksWrapperWithProviders,
  waitForRequest,
} from '../testUtils';
import {
  useColourBar,
  useColourMaps,
  useFloatImage,
  useImage,
  useImageCrosshair,
  useImageSeriesCrosshair,
  useImageSeriesFrame,
} from './images';

describe('images api functions', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('useImage', () => {
    let params: URLSearchParams;

    let state: RootState;

    beforeEach(() => {
      params = new URLSearchParams();
      state = getInitialState();
    });

    it('sends request to fetch original image and returns successful response', async () => {
      const pendingRequest = waitForRequest('GET', '/images/1/TEST');

      const { result } = renderHook(() => useImage('1', 'TEST', true), {
        wrapper: hooksWrapperWithProviders(),
      });

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('original_image', 'true');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it('sends request to image from a function and returns successful response', async () => {
      state = {
        ...state,
        functions: {
          appliedFunctions: [
            {
              id: '1',
              name: 'b',
              expression: [
                {
                  type: 'channel',
                  label: 'CHANNEL_EFGHI',
                  value: 'CHANNEL_EFGHI',
                },
              ],
              dataType: 'image',
              channels: ['CHANNEL_EFGHI'],
            },
          ],
        },
      };
      const pendingRequest = waitForRequest('GET', '/images/1/TEST');

      const { result } = renderHook(() => useImage('1', 'TEST', true), {
        wrapper: hooksWrapperWithProviders(state),
      });

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('original_image', 'true');
      params.append(
        'functions',
        JSON.stringify({ name: 'b', expression: 'CHANNEL_EFGHI' })
      );

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams.toString()).toEqual(
        params.toString()
      );
    });

    it('sends request to fetch original image with empty false colour params and returns successful response', async () => {
      const pendingRequest = waitForRequest('GET', '/images/1/TEST');

      const { result } = renderHook(() => useImage('1', 'TEST', true, {}), {
        wrapper: hooksWrapperWithProviders(),
      });

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('original_image', 'true');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it('sends request to fetch false colour image and returns successful response', async () => {
      const pendingRequest = waitForRequest('GET', '/images/1/TEST');

      const { result } = renderHook(
        () =>
          useImage('1', 'TEST', true, {
            colourMap: 'red',
            lowerLevel: 5,
            upperLevel: 200,
          }),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('colourmap_name', 'red');
      params.set('lower_level', '5');
      params.set('upper_level', '200');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it('sends request to fetch false colour image with bit depth and returns successful response', async () => {
      const pendingRequest = waitForRequest('GET', '/images/1/TEST');

      const { result } = renderHook(
        () =>
          useImage(
            '1',
            'TEST',
            true,
            {
              colourMap: 'red',
              lowerLevel: 5,
              upperLevel: 200,
            },
            12
          ),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('colourmap_name', 'red');
      params.set('lower_level', '5');
      params.set('upper_level', '200');
      params.set('limit_bit_depth', '12');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });
  });

  describe('useFloatImage', () => {
    let params: URLSearchParams;

    beforeEach(() => {
      params = new URLSearchParams();
    });

    it('sends request to fetch float image and returns successful response', async () => {
      const { result } = renderHook(
        () => useFloatImage('1', 'TEST', undefined, true),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      expect(result.current.data).toContain('blob:');
    });

    it('sends request to fetch original image and returns successful response', async () => {
      const pendingRequest = waitForRequest('GET', '/images/float/1/TEST');

      const { result } = renderHook(
        () => useFloatImage('1', 'TEST', 'colourMap', true),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('colourmap_name', 'colourMap');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });
  });

  describe('useImageSeriesFrame', () => {
    let params: URLSearchParams;

    beforeEach(() => {
      params = new URLSearchParams();
    });

    it('sends request to fetch original image and returns successful response', async () => {
      const pendingRequest = waitForRequest(
        'GET',
        '/image-series/1/TEST/frames/0'
      );

      const { result } = renderHook(
        () => useImageSeriesFrame('1', 'TEST', 0, true),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('original_image', 'true');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it('sends request to fetch original image with empty false colour params and returns successful response', async () => {
      const pendingRequest = waitForRequest(
        'GET',
        '/image-series/1/TEST/frames/1'
      );

      const { result } = renderHook(
        () => useImageSeriesFrame('1', 'TEST', 1, true, {}),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('original_image', 'true');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it('sends request to fetch false colour image and returns successful response', async () => {
      const pendingRequest = waitForRequest(
        'GET',
        '/image-series/1/TEST/frames/0'
      );

      const { result } = renderHook(
        () =>
          useImageSeriesFrame('1', 'TEST', 0, true, {
            colourMap: 'red',
            lowerLevel: 5,
            upperLevel: 200,
          }),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('colourmap_name', 'red');
      params.set('lower_level', '5');
      params.set('upper_level', '200');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it('sends request to fetch false colour image with bit depth and returns successful response', async () => {
      const pendingRequest = waitForRequest(
        'GET',
        '/image-series/1/TEST/frames/0'
      );

      const { result } = renderHook(
        () =>
          useImageSeriesFrame(
            '1',
            'TEST',
            0,
            true,
            {
              colourMap: 'red',
              lowerLevel: 5,
              upperLevel: 200,
            },
            12
          ),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(
        () => {
          expect(result.current.isSuccess).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const request = await pendingRequest;

      params.set('colourmap_name', 'red');
      params.set('lower_level', '5');
      params.set('upper_level', '200');
      params.set('limit_bit_depth', '12');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });
  });

  describe('useColourBar', () => {
    let params: URLSearchParams;

    beforeEach(() => {
      params = new URLSearchParams();
    });

    it('sends request to fetch colourbar with bit depth and returns successful response', async () => {
      const pendingRequest = waitForRequest('GET', '/images/colour_bar');

      const { result } = renderHook(
        () =>
          useColourBar(
            {
              colourMap: 'red',
              lowerLevel: 5,
              upperLevel: 200,
            },
            true,
            8
          ),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBeTruthy();
      });

      const request = await pendingRequest;

      params.set('colourmap_name', 'red');
      params.set('lower_level', '5');
      params.set('upper_level', '200');
      params.set('limit_bit_depth', '8');

      expect(result.current.data).toContain('blob:');
      expect(new URL(request.url).searchParams).toEqual(params);
    });
  });

  describe('useColourMaps', () => {
    it('sends request to fetch colourmaps and returns successful response', async () => {
      const { result } = renderHook(() => useColourMaps(), {
        wrapper: hooksWrapperWithProviders(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBeTruthy();
      });

      expect(result.current.data).toEqual(colourMapsJson);
    });
  });

  describe('useImageCrosshair', () => {
    let params: URLSearchParams;
    let state: RootState;

    beforeEach(() => {
      params = new URLSearchParams();
      state = getInitialState();
    });

    it('sends request to fetch crosshair info for centroid and returns successful response', async () => {
      const { result } = renderHook(
        () => useImageCrosshair('1', 'TEST', undefined, true),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBeTruthy();
      });

      expect(result.current.data).toEqual(imageCrosshairJson);
    });

    it('sends request to fetch crosshair info for a function with position set and returns successful response', async () => {
      state = {
        ...state,
        functions: {
          appliedFunctions: [
            {
              id: '1',
              name: 'b',
              expression: [
                {
                  type: 'channel',
                  label: 'CHANNEL_EFGHI',
                  value: 'CHANNEL_EFGHI',
                },
              ],
              dataType: 'image',
              channels: ['CHANNEL_EFGHI'],
            },
          ],
        },
      };

      const pendingRequest = waitForRequest('GET', '/images/1/TEST/crosshair');

      const { result } = renderHook(
        () => useImageCrosshair('1', 'TEST', { x: 1, y: 2 }, true),
        {
          wrapper: hooksWrapperWithProviders(state),
        }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBeTruthy();
      });

      const request = await pendingRequest;

      params.append(
        'functions',
        JSON.stringify({ name: 'b', expression: 'CHANNEL_EFGHI' })
      );
      params.set('position', '[1,2]');

      expect(result.current.data).toEqual(imageCrosshairJson);
      expect(new URL(request.url).searchParams).toEqual(params);
    });

    it.todo(
      'sends axios request to fetch crosshair info and throws an appropriate error on failure'
    );
  });

  describe('useImageCrosshair', () => {
    let params: URLSearchParams;

    beforeEach(() => {
      params = new URLSearchParams();
    });

    it('sends request to fetch crosshair info for centroid and returns successful response', async () => {
      const { result } = renderHook(
        () => useImageSeriesCrosshair('1', 'TEST', 0, undefined, true),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBeTruthy();
      });

      expect(result.current.data).toEqual(imageCrosshairJson);
    });

    it('sends request to fetch crosshair info for a function with position set and returns successful response', async () => {
      const pendingRequest = waitForRequest(
        'GET',
        '/image-series/1/TEST/frames/2/crosshair'
      );

      const { result } = renderHook(
        () => useImageSeriesCrosshair('1', 'TEST', 2, { x: 1, y: 2 }, true),
        {
          wrapper: hooksWrapperWithProviders(),
        }
      );

      await waitFor(() => {
        expect(result.current.isSuccess).toBeTruthy();
      });

      const request = await pendingRequest;

      params.set('position', '[1,2]');

      expect(result.current.data).toEqual(imageCrosshairJson);
      expect(new URL(request.url).searchParams).toEqual(params);
    });
  });
});
