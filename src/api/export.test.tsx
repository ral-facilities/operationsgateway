import { act, renderHook, waitFor } from '@testing-library/react';
import { MockInstance } from 'vitest';
import { RootState } from '../state/store';
import { getInitialState, hooksWrapperWithProviders } from '../testUtils';
import { ogApi } from './api';
import { useExportData } from './export';

describe('useExportData', () => {
  let state: RootState;
  const mockLinkClick = vi.fn();
  const mockLinkRemove = vi.fn();
  let mockLink: HTMLAnchorElement;
  let axiosGetSpy: MockInstance;

  beforeEach(() => {
    state = getInitialState();
    state = {
      ...getInitialState(),
      selection: {
        selectedRows: ['1', '2', '3'],
      },
      table: {
        ...getInitialState().table,
        selectedColumnIds: ['timestamp', 'ChannelA', 'ChannelB'],
        page: 1,
        resultsPerPage: 25,
        sort: { timestamp: 'desc' },
      },
      search: {
        ...getInitialState().search,
        searchParams: {
          ...getInitialState().search.searchParams,
          dateRange: {
            fromDate: '2022-10-17T00:00:00',
            toDate: '2022-11-04T23:59:59',
          },
          dataTypes: ['GS', 'GQ'],
          maxShots: 1000,
        },
      },
    };
    mockLink = {
      href: '',
      download: '',
      click: mockLinkClick,
      remove: mockLinkRemove,
      target: '',
      style: {},
    };

    document.originalCreateElement = document.createElement;
    document.body.originalAppendChild = document.body.appendChild;

    document.createElement = vi.fn().mockImplementation((tag) => {
      if (tag === 'a') return mockLink;
      else return document.originalCreateElement(tag);
    });
    document.body.appendChild = vi.fn().mockImplementation((node) => {
      if (!(node instanceof Node)) return mockLink;
      else return document.body.originalAppendChild(node);
    });

    axiosGetSpy = vi.spyOn(ogApi, 'get');
  });

  afterEach(() => {
    vi.clearAllMocks();
    document.createElement = document.originalCreateElement;
    document.body.appendChild = document.body.originalAppendChild;
  });

  it('sends axios request to export selected rows and returns successful response', async () => {
    const { result } = renderHook(() => useExportData(), {
      wrapper: hooksWrapperWithProviders(state),
    });

    expect(ogApi.get).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);

    await act(async () => {
      await result.current.mutateAsync({
        exportType: 'Selected Rows',
        dataToExport: {
          Scalars: true,
          Strings: true,
          Images: false,
          'Image Series': false,
          'Float Images': false,
          'Waveform CSVs': true,
          'Waveform Images': false,
          'Vector CSVs': false,
          'Vector Images': true,
        },
      });
    });

    const params = new URLSearchParams();
    params.append('order', 'metadata.timestamp desc');
    params.append('projection', 'metadata.timestamp');
    params.append('projection', 'channels.ChannelA');
    params.append('projection', 'channels.ChannelB');
    params.append(
      'conditions',
      JSON.stringify({
        $and: [
          {
            'metadata.timestamp': {
              $gte: '2022-10-17T00:00:00',
              $lte: '2022-11-04T23:59:59',
            },
          },
          {
            'metadata.active_area': {
              $in: ['GS', 'GQ'],
            },
          },
          { _id: { $in: ['1', '2', '3'] } },
        ],
        $or: [
          { 'channels.ChannelA': { $exists: true } },
          { 'channels.ChannelB': { $exists: true } },
        ],
      })
    );
    params.append('skip', '0');
    params.append('limit', '0');
    params.append('export_scalars', 'true');
    params.append('export_strings', 'true');
    params.append('export_images', 'false');
    params.append('export_image_series', 'false');
    params.append('export_float_images', 'false');
    params.append('export_waveform_csvs', 'true');
    params.append('export_waveform_images', 'false');
    params.append('export_vector_csvs', 'false');
    params.append('export_vector_images', 'true');

    expect(axiosGetSpy).toHaveBeenCalledWith('/export', {
      params,
      responseType: 'blob',
    });

    expect(mockLink.href).toContain('blob:');
    expect(mockLink.download).toEqual('scstwcvidownload.csv');
    expect(mockLink.style.display).toEqual('none');

    expect(mockLinkClick).toHaveBeenCalled();
    expect(mockLinkRemove).toHaveBeenCalled();
  });

  it('sends axios request to export selected rows and returns successful response (with functions) (as HDF)', async () => {
    const { result } = renderHook(() => useExportData(), {
      wrapper: hooksWrapperWithProviders({
        ...state,
        table: {
          ...state.table,
          selectedColumnIds: ['timestamp', 'ChannelA', 'ChannelB', 'a'],
        },
        functions: {
          appliedFunctions: [
            {
              id: '1',
              name: 'a',
              expression: [{ type: 'number', label: '1', value: '1' }],
              dataType: 'scalar',
              channels: ['CHANNEL_1', 'CHANNEL_2'],
            },
          ],
        },
      }),
    });

    expect(ogApi.get).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);

    await act(async () => {
      await result.current.mutateAsync({
        exportType: 'Selected Rows',
        dataToExport: {
          Scalars: true,
          Strings: true,
          Images: true,
          'Image Series': true,
          'Float Images': false,
          'Waveform CSVs': true,
          'Waveform Images': true,
          'Vector CSVs': true,
          'Vector Images': false,
        },
        exportAsHDF: true,
      });
    });

    const params = new URLSearchParams();
    params.append('order', 'metadata.timestamp desc');
    params.append('projection', 'metadata.timestamp');
    params.append('projection', 'channels.ChannelA');
    params.append('projection', 'channels.ChannelB');
    params.append('projection', 'channels.a');
    params.append('functions', JSON.stringify({ name: 'a', expression: '1' }));

    params.append(
      'conditions',
      JSON.stringify({
        $and: [
          {
            'metadata.timestamp': {
              $gte: '2022-10-17T00:00:00',
              $lte: '2022-11-04T23:59:59',
            },
          },
          {
            'metadata.active_area': {
              $in: ['GS', 'GQ'],
            },
          },
          { _id: { $in: ['1', '2', '3'] } },
        ],
        $or: [
          { 'channels.ChannelA': { $exists: true } },
          { 'channels.ChannelB': { $exists: true } },
          { 'channels.CHANNEL_1': { $exists: true } },
          { 'channels.CHANNEL_2': { $exists: true } },
        ],
      })
    );
    params.append('skip', '0');
    params.append('limit', '0');
    params.append('export_scalars', 'true');
    params.append('export_strings', 'true');
    params.append('export_images', 'true');
    params.append('export_image_series', 'true');
    params.append('export_float_images', 'false');
    params.append('export_waveform_csvs', 'true');
    params.append('export_waveform_images', 'true');
    params.append('export_vector_csvs', 'true');
    params.append('export_vector_images', 'false');
    params.append('export_hdf', 'true');

    expect(axiosGetSpy).toHaveBeenCalledWith('/export', {
      params,
      responseType: 'blob',
    });

    expect(mockLink.href).toContain('blob:');
    expect(mockLink.download).toEqual('scstimiswcwivcdownload.h5');
    expect(mockLink.style.display).toEqual('none');

    expect(mockLinkClick).toHaveBeenCalled();
    expect(mockLinkRemove).toHaveBeenCalled();
  });

  it('sends axios request to export all rows with custom export types and returns successful response', async () => {
    const { result } = renderHook(() => useExportData(), {
      wrapper: hooksWrapperWithProviders(state),
    });

    expect(ogApi.get).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);

    await act(async () => {
      await result.current.mutateAsync({
        exportType: 'All Rows',
        dataToExport: {},
      });
    });

    const params = new URLSearchParams();

    params.append('order', 'metadata.timestamp desc');
    params.append('projection', 'metadata.timestamp');
    params.append('projection', 'channels.ChannelA');
    params.append('projection', 'channels.ChannelB');
    params.append(
      'conditions',
      JSON.stringify({
        $and: [
          {
            'metadata.timestamp': {
              $gte: '2022-10-17T00:00:00',
              $lte: '2022-11-04T23:59:59',
            },
          },
          {
            'metadata.active_area': {
              $in: ['GS', 'GQ'],
            },
          },
        ],
        $or: [
          { 'channels.ChannelA': { $exists: true } },
          { 'channels.ChannelB': { $exists: true } },
        ],
      })
    );
    params.append('skip', '0');
    params.append('limit', '1000');
    params.append('export_scalars', 'false');
    params.append('export_strings', 'false');
    params.append('export_images', 'false');
    params.append('export_image_series', 'false');
    params.append('export_float_images', 'false');
    params.append('export_waveform_csvs', 'false');
    params.append('export_waveform_images', 'false');
    params.append('export_vector_csvs', 'false');
    params.append('export_vector_images', 'false');

    expect(axiosGetSpy).toHaveBeenCalledWith('/export', {
      params,
      responseType: 'blob',
    });

    expect(mockLink.href).toContain('blob:');
    expect(mockLink.download).toEqual('download.csv');
    expect(mockLink.style.display).toEqual('none');

    expect(mockLinkClick).toHaveBeenCalled();
    expect(mockLinkRemove).toHaveBeenCalled();
  });

  it('sends axios request to export all rows for a single channel and returns successful response', async () => {
    const { result } = renderHook(() => useExportData(), {
      wrapper: hooksWrapperWithProviders(state),
    });

    expect(ogApi.get).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);

    await act(async () => {
      await result.current.mutateAsync({
        exportType: 'All Rows',
        dataToExport: {
          Scalars: false,
          Strings: false,
          Images: true,
          'Image Series': false,
          'Float Images': false,
          'Waveform CSVs': false,
          'Waveform Images': true,
          'Vector CSVs': true,
          'Vector Images': true,
        },
        selectedColumn: 'ChannelA',
      });
    });

    const params = new URLSearchParams();

    params.append('order', 'metadata.timestamp desc');
    params.append('projection', 'channels.ChannelA');

    params.append(
      'conditions',
      JSON.stringify({
        $and: [
          {
            'metadata.timestamp': {
              $gte: '2022-10-17T00:00:00',
              $lte: '2022-11-04T23:59:59',
            },
          },
          {
            'metadata.active_area': {
              $in: ['GS', 'GQ'],
            },
          },
        ],
        $or: [{ 'channels.ChannelA': { $exists: true } }],
      })
    );
    params.append('skip', '0');
    params.append('limit', '1000');
    params.append('export_scalars', 'false');
    params.append('export_strings', 'false');
    params.append('export_images', 'true');
    params.append('export_image_series', 'false');
    params.append('export_float_images', 'false');
    params.append('export_waveform_csvs', 'false');
    params.append('export_waveform_images', 'true');
    params.append('export_vector_csvs', 'true');
    params.append('export_vector_images', 'true');

    expect(axiosGetSpy).toHaveBeenCalledWith('/export', {
      params,
      responseType: 'blob',
    });

    expect(mockLink.href).toContain('blob:');
    expect(mockLink.download).toEqual('imwivcvidownload.csv');
    expect(mockLink.style.display).toEqual('none');

    expect(mockLinkClick).toHaveBeenCalled();
    expect(mockLinkRemove).toHaveBeenCalled();
  });

  it('sends axios request to export visible rows and returns successful response', async () => {
    const { result } = renderHook(() => useExportData(), {
      wrapper: hooksWrapperWithProviders(state),
    });

    expect(ogApi.get).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);

    await act(async () => {
      await result.current.mutateAsync({
        exportType: 'Visible Rows',
        dataToExport: {
          Scalars: true,
          Strings: true,
          Images: false,
          'Image Series': false,
          'Float Images': false,
          'Waveform CSVs': false,
          'Waveform Images': false,
          'Vector CSVs': false,
          'Vector Images': false,
        },
      });
    });

    await waitFor(() => result.current.isSuccess);

    const params = new URLSearchParams();
    params.append('order', 'metadata.timestamp desc');
    params.append('projection', 'metadata.timestamp');
    params.append('projection', 'channels.ChannelA');
    params.append('projection', 'channels.ChannelB');
    params.append(
      'conditions',
      JSON.stringify({
        $and: [
          {
            'metadata.timestamp': {
              $gte: '2022-10-17T00:00:00',
              $lte: '2022-11-04T23:59:59',
            },
          },
          {
            'metadata.active_area': {
              $in: ['GS', 'GQ'],
            },
          },
        ],
        $or: [
          { 'channels.ChannelA': { $exists: true } },
          { 'channels.ChannelB': { $exists: true } },
        ],
      })
    );
    params.append('skip', '25');
    params.append('limit', '25');
    params.append('export_scalars', 'true');
    params.append('export_strings', 'true');
    params.append('export_images', 'false');
    params.append('export_image_series', 'false');
    params.append('export_float_images', 'false');
    params.append('export_waveform_csvs', 'false');
    params.append('export_waveform_images', 'false');
    params.append('export_vector_csvs', 'false');
    params.append('export_vector_images', 'false');

    expect(axiosGetSpy).toHaveBeenCalledWith('/export', {
      params,
      responseType: 'blob',
    });

    expect(mockLink.href).toContain('blob:');
    expect(mockLink.download).toEqual('scstdownload.csv');
    expect(mockLink.style.display).toEqual('none');

    expect(mockLinkClick).toHaveBeenCalled();
    expect(mockLinkRemove).toHaveBeenCalled();
  });

  it('sends axios request without skip and limit when maxShots is unlimited and exporting all rows', async () => {
    state.search.searchParams.maxShots = Infinity;

    const { result } = renderHook(() => useExportData(), {
      wrapper: hooksWrapperWithProviders(state),
    });

    expect(ogApi.get).not.toHaveBeenCalled();
    expect(result.current.isIdle).toBe(true);

    await act(async () => {
      await result.current.mutateAsync({
        exportType: 'All Rows',
        dataToExport: {
          Scalars: true,
          Strings: false,
          Images: false,
          'Image Series': false,
          'Float Images': false,
          'Waveform CSVs': false,
          'Waveform Images': false,
          'Vector CSVs': false,
          'Vector Images': false,
        },
      });
    });

    await waitFor(() => result.current.isSuccess);

    const params = new URLSearchParams();
    params.append('order', 'metadata.timestamp desc');
    params.append('projection', 'metadata.timestamp');
    params.append('projection', 'channels.ChannelA');
    params.append('projection', 'channels.ChannelB');
    params.append(
      'conditions',
      JSON.stringify({
        $and: [
          {
            'metadata.timestamp': {
              $gte: '2022-10-17T00:00:00',
              $lte: '2022-11-04T23:59:59',
            },
          },
          {
            'metadata.active_area': {
              $in: ['GS', 'GQ'],
            },
          },
        ],
        $or: [
          { 'channels.ChannelA': { $exists: true } },
          { 'channels.ChannelB': { $exists: true } },
        ],
      })
    );
    params.append('export_scalars', 'true');
    params.append('export_strings', 'false');
    params.append('export_images', 'false');
    params.append('export_image_series', 'false');
    params.append('export_float_images', 'false');
    params.append('export_waveform_csvs', 'false');
    params.append('export_waveform_images', 'false');
    params.append('export_vector_csvs', 'false');
    params.append('export_vector_images', 'false');

    expect(axiosGetSpy).toHaveBeenCalledWith('/export', {
      params,
      responseType: 'blob',
    });

    expect(mockLink.href).toContain('blob:');
    expect(mockLink.download).toEqual('scdownload.csv');
    expect(mockLink.style.display).toEqual('none');

    expect(mockLinkClick).toHaveBeenCalled();
    expect(mockLinkRemove).toHaveBeenCalled();
  });
});
