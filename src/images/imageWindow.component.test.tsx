import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_WINDOW_VARS } from '../app.types';
import { WindowConfigType } from '../state/slices/windowSlice';
import { renderComponentWithProviders } from '../testUtils';
import ImageWindow from './imageWindow.component';

vi.mock('../windows/windowPortal.component', async () => {
  const ReactMock = await vi.importActual('react');
  return {
    // @ts-expect-error Type wont be known due to method of import
    default: ReactMock.forwardRef(({ children }, _ref) => (
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      <mock-WindowPortal>{children}</mock-WindowPortal>
    )),
  };
});

vi.mock('./imageView.component', async (importOriginal) => ({
  ...(await importOriginal()),
  default: () => (
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    <mock-ImageView data-testid="mock-image-view" />
  ),
}));

vi.mock('./imagePlot.component', async (importOriginal) => {
  return {
    ...(await importOriginal),
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    XImagePlot: () => <mock-XImagePlot data-testid="mock-x-image-plot" />,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    YImagePlot: () => <mock-YImagePlot data-testid="mock-y-image-plot" />,
  };
});

describe('Image Window component', () => {
  let testImageConfig: WindowConfigType;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    testImageConfig = {
      id: '1',
      open: true,
      type: 'image',
      channelName: 'CHANNEL_BCDEF',
      recordId: '4',
      title: 'Test title',
      ...DEFAULT_WINDOW_VARS,
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const createView = () => {
    return renderComponentWithProviders(
      <ImageWindow
        onClose={vi.fn()}
        imageConfig={testImageConfig}
        imageWindowRef={{ current: null }}
      />
    );
  };

  it('renders image window correctly', () => {
    createView();

    expect(screen.getByTestId('mock-image-view')).toBeVisible();
  });

  it('renders float image window correctly', () => {
    testImageConfig.type = 'float_image';
    createView();

    expect(screen.getByTestId('mock-image-view')).toBeVisible();
  });

  it('renders image series window correctly', () => {
    testImageConfig = {
      ...testImageConfig,
      channelName: 'Channel_EFGHIX',
      recordId: '13',
      type: 'image_series',
      frameCount: 10,
      frameIndex: 0,
    };
    createView();

    expect(screen.getByTestId('mock-image-view')).toBeVisible();
    expect(screen.getByText('Frame 1 of 10')).toBeVisible();
  });

  it('dispatches updateWindow with new frame when using the image series controls', async () => {
    testImageConfig = {
      ...testImageConfig,
      channelName: 'Channel_EFGHIX',
      type: 'image_series',
      recordId: '13',
      frameCount: 10,
      frameIndex: 5,
    };
    const { store } = createView();

    await user.click(screen.getByRole('button', { name: 'Next frame' }));
    expect(store.getState().windows).toStrictEqual({
      '1': {
        ...testImageConfig,
        frameIndex: 6,
      },
    });

    await user.click(screen.getByRole('button', { name: 'Go to last frame' }));
    expect(store.getState().windows).toStrictEqual({
      '1': {
        ...testImageConfig,
        frameIndex: 9,
      },
    });

    await user.click(screen.getByRole('button', { name: 'Previous frame' }));
    expect(store.getState().windows).toStrictEqual({
      '1': {
        ...testImageConfig,
        frameIndex: 4,
      },
    });

    await user.click(screen.getByRole('button', { name: 'Go to first frame' }));
    expect(store.getState().windows).toStrictEqual({
      '1': {
        ...testImageConfig,
        frameIndex: 0,
      },
    });

    await user.click(screen.getByRole('combobox', { name: 'Go to frame' }));
    await user.click(await screen.findByRole('option', { name: '2' }));
    expect(store.getState().windows).toStrictEqual({
      '1': {
        ...testImageConfig,
        frameIndex: 1,
      },
    });
  });

  it('renders intensity plots correctly', async () => {
    const user = userEvent.setup();
    createView();

    expect(screen.getByTestId('mock-x-image-plot')).not.toBeVisible();
    expect(screen.getByTestId('mock-y-image-plot')).not.toBeVisible();

    await user.click(
      screen.getByRole('checkbox', { name: 'Centroid / Cross Hairs' })
    );

    // use waitFor to wait for the api calls to complete
    await waitFor(() =>
      expect(screen.getByTestId('mock-x-image-plot')).toBeVisible()
    );
    expect(screen.getByTestId('mock-y-image-plot')).toBeVisible();
  });

  it('renders correctly while image is loading', () => {
    createView();
    expect(
      screen.getByRole('progressbar', { name: 'Image loading' })
    ).toBeVisible();
    expect(
      screen.getByRole('progressbar', { name: 'Image fetching' })
    ).toBeVisible();
  });

  it('reset view button is visible and interactable', async () => {
    createView();

    await user.click(screen.getByRole('button', { name: 'Reset View' }));
  });

  it('dispatches updateWindow when new thumbnail is clicked', async () => {
    const { store } = createView();

    // wait for thumbnails to load
    await waitForElementToBeRemoved(
      () => screen.queryByRole('progressbar', { name: 'Image loading' }),
      {
        timeout: 5000,
      }
    );

    const images = await screen.findAllByRole('img');
    await user.click(images[1]);

    expect(store.getState().windows).toStrictEqual({
      '1': {
        id: '1',
        open: true,
        type: 'image',
        channelName: 'CHANNEL_BCDEF',
        recordId: '5',
        title: 'Image CHANNEL_BCDEF 5',
        bitDepth: 16,
        ...DEFAULT_WINDOW_VARS,
      },
    });
  });

  it('dispatches updateWindow when new thumbnail is clicked (with new bit depth & frame count)', async () => {
    testImageConfig = {
      ...testImageConfig,
      channelName: 'CHANNEL_EFGHIX',
      type: 'image_series',
      recordId: '13',
      bitDepth: 16,
      frameCount: 20,
      frameIndex: 0,
    };
    const user = userEvent.setup();
    const { store } = createView();

    // wait for thumbnails to load
    await waitForElementToBeRemoved(
      () => screen.queryByRole('progressbar', { name: 'Image loading' }),
      {
        timeout: 5000,
      }
    );

    const image_series_thumbnails = await screen.findAllByRole('img', {
      name: /image_series/,
    });
    await user.click(image_series_thumbnails[1]);

    expect(store.getState().windows).toStrictEqual({
      '1': {
        ...testImageConfig,
        recordId: '14',
        bitDepth: 8,
        frameCount: 10,
        title: 'Image CHANNEL_EFGHIX 14',
      },
    });
  });
});
