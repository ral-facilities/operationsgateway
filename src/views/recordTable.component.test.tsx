import {
  act,
  fireEvent,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { network } from 'virtual:msw';
import { DEFAULT_WINDOW_VARS } from '../app.types';
import { operators, type Token } from '../filtering/filterParser';
import recordsJson from '../mocks/records.json';
import { deselectColumn, selectColumn } from '../state/slices/tableSlice';
import { RootState } from '../state/store';
import { getInitialState, renderComponentWithProviders } from '../testUtils';
import RecordTable, {
  extractChannelsFromTokens,
} from './recordTable.component';

describe('Record Table', () => {
  let state: RootState;
  const openFilters = vi.fn();

  let uuidCount = 0;

  const createView = (initialState: Partial<RootState> = state) => {
    return renderComponentWithProviders(
      <RecordTable openFilters={openFilters} tableHeight="100px" />,
      {
        preloadedState: initialState,
      }
    );
  };

  beforeEach(() => {
    state = getInitialState();
    state.table = { ...state.table, selectedColumnIds: ['timestamp'] };

    vi.spyOn(global.crypto, 'randomUUID').mockImplementation(
      // @ts-expect-error Format is intentionally different to uuid v4
      () => `${++uuidCount}`
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly', async () => {
    const view = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    expect(view.asFragment()).toMatchSnapshot();
  });

  it('renders correctly while loading', () => {
    const view = createView();
    expect(view.asFragment()).toMatchSnapshot();
  });

  it('renders correctly while data count is zero', async () => {
    network.use(
      http.get('/records', () => HttpResponse.json([], { status: 200 })),
      http.get('/records/count', () => HttpResponse.json(0, { status: 200 }))
    );

    const view = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    expect(view.asFragment()).toMatchSnapshot();
  });

  describe('row selection', () => {
    it('can select all rows', async () => {
      const user = userEvent.setup();

      network.use(
        http.get('/records', () =>
          HttpResponse.json(recordsJson.slice(0, 3), { status: 200 })
        )
      );
      const { store } = createView({
        table: { ...state.table },
      });

      await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
        timeout: 5000,
      });

      expect(store.getState().selection.selectedRows).toEqual([]);

      await user.click(screen.getByLabelText('select all rows'));
      expect(store.getState().selection.selectedRows).toEqual(['1', '2', '3']);

      // Deselect all rows
      await user.click(screen.getByLabelText('select all rows'));
      expect(store.getState().selection.selectedRows).toEqual([]);
    });

    it('can select single and multiple rows', async () => {
      const user = userEvent.setup();
      network.use(
        http.get('/records', () =>
          HttpResponse.json(recordsJson, { status: 200 })
        )
      );
      const { store } = createView({
        table: { ...state.table },
      });
      await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
        timeout: 5000,
      });

      expect(store.getState().selection.selectedRows).toEqual([]);

      await user.click(screen.getAllByLabelText('select row')[0]);
      expect(store.getState().selection.selectedRows).toEqual(['1']);

      await user.click(screen.getAllByLabelText('select row')[1]);
      expect(store.getState().selection.selectedRows).toEqual(['1', '2']);

      // Deselect a row
      await user.click(screen.getAllByLabelText('select row')[0]);
      expect(store.getState().selection.selectedRows).toEqual(['2']);
    });
  });

  it('can sort columns and removes column sort when column is closed', async () => {
    const user = userEvent.setup();
    const { store } = createView({
      table: { ...state.table, selectedColumnIds: ['timestamp', 'shotnum'] },
    });

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    await user.click(screen.getByTestId('sort shotnum'));

    expect(screen.getByTestId('sort shotnum')).toHaveClass('Mui-active');

    const menuIcon = screen.getByLabelText('shotnum menu');
    fireEvent.click(menuIcon);

    const close = screen.getByText('Close');
    fireEvent.click(close);

    await waitFor(() => {
      expect(screen.queryByTestId('sort shotnum')).not.toBeInTheDocument();
    });

    await act(async () => {
      store.dispatch(selectColumn('shotnum'));
    });

    expect(screen.getByTestId('sort shotnum')).not.toHaveClass('Mui-active');
  });

  it('paginates correctly', async () => {
    state = { ...state, table: { ...state.table, resultsPerPage: 10 } };
    const user = userEvent.setup();
    createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    screen.getByText(`1–10 of ${recordsJson.length}`);

    await user.click(screen.getByLabelText('Go to next page'));

    screen.getByText(`11–${recordsJson.length} of ${recordsJson.length}`);

    const resultsPerPage = screen.getByRole('combobox', {
      name: 'Rows per page:',
    });
    await user.click(resultsPerPage);

    const listbox = within(screen.getByRole('listbox'));

    await user.click(listbox.getByText('25'));

    screen.getByText(`1–${recordsJson.length} of ${recordsJson.length}`);
  });

  it('adds columns in correct order on checkbox click', async () => {
    const { store } = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    act(() => {
      store.dispatch(selectColumn('shotnum'));
      store.dispatch(selectColumn('active_area'));
      store.dispatch(selectColumn('active_experiment'));
    });

    let columns = screen.getAllByRole('columnheader');

    await waitFor(() => {
      columns = screen.getAllByRole('columnheader');
      expect(columns.length).toEqual(5);
    });

    expect(columns[1]).toHaveTextContent('Time');
    expect(columns[2]).toHaveTextContent('Shot Number');
    expect(columns[3]).toHaveTextContent('Active Area');
    expect(columns[4]).toHaveTextContent('Active Experiment');

    // Remove middle column
    act(() => {
      store.dispatch(deselectColumn('active_area'));
    });

    await waitFor(() => {
      columns = screen.getAllByRole('columnheader');
      expect(columns.length).toEqual(4);
    });
    expect(columns[1]).toHaveTextContent('Time');
    expect(columns[2]).toHaveTextContent('Shot Number');
    expect(columns[3]).toHaveTextContent('Active Experiment');

    act(() => {
      store.dispatch(selectColumn('active_area'));
    });

    // Should expect the column previously in the middle to now be on the end
    await waitFor(() => {
      columns = screen.getAllByRole('columnheader');
      expect(columns.length).toEqual(5);
    });
    expect(columns[1]).toHaveTextContent('Time');
    expect(columns[2]).toHaveTextContent('Shot Number');
    expect(columns[3]).toHaveTextContent('Active Experiment');
    expect(columns[4]).toHaveTextContent('Active Area');
  });

  it('rounds numbers correctly in scalar columns', async () => {
    const recordToModifyIndex = recordsJson.findIndex(
      (record) => 'CHANNEL_DEFGH' in record.channels
    )!;
    const modifiedRecord = { ...recordsJson[recordToModifyIndex] };

    modifiedRecord.channels.CHANNEL_DEFGH!.data = 333.3;
    const modifiedRecords = [
      ...recordsJson.slice(0, recordToModifyIndex),
      modifiedRecord,
      ...recordsJson.slice(recordToModifyIndex + 1),
    ];
    network.use(
      http.get('/records', () =>
        HttpResponse.json(modifiedRecords, { status: 200 })
      )
    );

    createView({
      table: {
        ...state.table,
        selectedColumnIds: ['timestamp', 'CHANNEL_DEFGH'],
      },
    });

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    expect(screen.getByRole('cell', { name: '3.3e+2' })).toBeInTheDocument();
  });

  it('renders string channels correctly', async () => {
    createView({
      table: {
        ...state.table,
        selectedColumnIds: ['timestamp', 'CHANNEL_ABCDEX'],
      },
    });

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    expect(screen.getByRole('cell', { name: 'abcdex' })).toBeInTheDocument();
  });

  it("updates columns when a column's word wrap is toggled", async () => {
    createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    let menuIcon = screen.getByLabelText('timestamp menu');
    fireEvent.click(menuIcon);

    expect(screen.getByText('Turn word wrap on')).toBeInTheDocument();

    const wordWrap = screen.getByText('Turn word wrap on');
    fireEvent.click(wordWrap);

    menuIcon = screen.getByLabelText('timestamp menu');
    fireEvent.click(menuIcon);

    expect(screen.getByText('Turn word wrap off')).toBeInTheDocument();
  });

  it('opens trace window when a trace is clicked', async () => {
    const user = userEvent.setup();
    const { store } = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    act(() => {
      // CHANNEL_CDEFG is a waveform channel
      store.dispatch(selectColumn('CHANNEL_CDEFG'));
    });

    await user.click(
      (
        await screen.findAllByAltText('Channel_CDEFG waveform', {
          exact: false,
        })
      )[0]
    );

    expect(store.getState().windows).toEqual({
      [uuidCount]: {
        id: `${uuidCount}`,
        open: true,
        type: 'trace',
        recordId: '7',
        channelName: 'CHANNEL_CDEFG',
        title: 'Trace CHANNEL_CDEFG 7',
        xUnits: 'x',
        yUnits: 'y',
        ...DEFAULT_WINDOW_VARS,
      },
    });
  });

  it('opens image window when a image is clicked', async () => {
    const user = userEvent.setup();
    const { store } = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    act(() => {
      // Channel_BCDEF is a image channel
      store.dispatch(selectColumn('CHANNEL_BCDEF'));
    });

    await user.click(
      (
        await screen.findAllByAltText('Channel_BCDEF image', {
          exact: false,
        })
      )[0]
    );

    expect(store.getState().windows).toEqual({
      [uuidCount]: {
        id: `${uuidCount}`,
        open: true,
        type: 'image',
        recordId: '4',
        channelName: 'CHANNEL_BCDEF',
        title: 'Image CHANNEL_BCDEF 4',
        bitDepth: 12,
        ...DEFAULT_WINDOW_VARS,
      },
    });
  });

  it('opens image window when a float image is clicked', async () => {
    const user = userEvent.setup();
    const { store } = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    act(() => {
      // Channel_BCDEFX is a float_image channel
      store.dispatch(selectColumn('CHANNEL_BCDEFX'));
    });

    await user.click(
      (
        await screen.findAllByAltText('Channel_BCDEFX float_image', {
          exact: false,
        })
      )[0]
    );

    expect(store.getState().windows).toEqual({
      [uuidCount]: {
        id: `${uuidCount}`,
        open: true,
        type: 'float_image',
        recordId: '15',
        channelName: 'CHANNEL_BCDEFX',
        title: 'Image CHANNEL_BCDEFX 15',
        ...DEFAULT_WINDOW_VARS,
      },
    });
  });

  it('opens vector window when a vector thumbnail is clicked', async () => {
    const user = userEvent.setup();
    const { store } = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    act(() => {
      // CHANNEL_CDEFGX is a vector channel
      store.dispatch(selectColumn('CHANNEL_CDEFGX'));
    });

    await user.click(
      (
        await screen.findAllByAltText('Channel_CDEFGX vector', {
          exact: false,
        })
      )[0]
    );

    expect(store.getState().windows).toEqual({
      [uuidCount]: {
        id: `${uuidCount}`,
        open: true,
        type: 'vector',
        recordId: '14',
        channelName: 'CHANNEL_CDEFGX',
        title: 'Vector CHANNEL_CDEFGX 14',
        units: 'mm',
        labels: [
          'label1',
          'label2',
          'label3',
          'label4',
          'label5',
          'label6',
          'label7',
          'label8',
          'label9',
          'label10',
          'label11',
          'label12',
          'label13',
          'label14',
          'label15',
          'label16',
          'label17',
          'label18',
          'label19',
          'label20',
        ],
        ...DEFAULT_WINDOW_VARS,
      },
    });
  });

  it('opens image window when a vector thumbnail is clicked', async () => {
    const user = userEvent.setup();
    const { store } = createView();

    await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'), {
      timeout: 5000,
    });

    act(() => {
      // Channel_EFGHIX is an image_series channel
      store.dispatch(selectColumn('CHANNEL_EFGHIX'));
    });

    await user.click(
      (
        await screen.findAllByAltText('Channel_EFGHIX image_series', {
          exact: false,
        })
      )[0]
    );

    expect(store.getState().windows).toEqual({
      [uuidCount]: {
        id: `${uuidCount}`,
        open: true,
        type: 'image_series',
        frameCount: 10,
        frameIndex: 0,
        recordId: '13',
        channelName: 'CHANNEL_EFGHIX',
        title: 'Image CHANNEL_EFGHIX 13',
        ...DEFAULT_WINDOW_VARS,
      },
    });
  });

  it.todo('updates available columns when data from backend changes');
});

describe('extractChannelsFromTokens', () => {
  it('returns an array of unique channel values', () => {
    const timestampToken: Token = {
      type: 'channel',
      value: 'timestamp',
      label: 'Time',
    };
    const channelToken: Token = {
      type: 'channel',
      value: 'CHANNEL_1',
      label: 'Channel 1',
    };
    const expected = [timestampToken.value, channelToken.value];

    const firstFilter = [operators[0], timestampToken, operators[1]];
    const secondFilter = [operators[2], channelToken, operators[3]];
    const thirdFilter = [operators[4], channelToken, operators[5]];
    const testInput = [firstFilter, secondFilter, thirdFilter];

    const result = extractChannelsFromTokens(testInput);
    expect(result).toEqual(expected);
  });

  it('returns an empty array if no channels are present in the filters', () => {
    const result = extractChannelsFromTokens([[...operators]]);
    expect(result).toEqual([]);
  });
});
