import {
  UseQueryResult,
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { APIFunctionState } from '../app.types';
import { useAppSelector } from '../state/hooks';
import { selectQueryParams } from '../state/slices/searchSlice';
import { ogApi } from './api';

export interface FalseColourParams {
  colourMap?: string;
  lowerLevel?: number;
  upperLevel?: number;
}

export interface ColourMapsParams {
  [category: string]: string[] | undefined;
}

export const fetchImage = async (
  recordId: string,
  channelName: string,
  functionsState: APIFunctionState,
  falseColourParams?: FalseColourParams,
  limitBitDepth?: number
): Promise<string> => {
  const params = new URLSearchParams();

  if (falseColourParams) {
    const { colourMap, lowerLevel, upperLevel } = falseColourParams;

    if (typeof colourMap !== 'undefined')
      params.set('colourmap_name', colourMap);
    if (typeof lowerLevel !== 'undefined')
      params.set('lower_level', lowerLevel.toString());
    if (typeof upperLevel !== 'undefined')
      params.set('upper_level', upperLevel.toString());
  }

  if (!falseColourParams || params.toString().length === 0)
    params.set('original_image', 'true');

  if (typeof limitBitDepth === 'number')
    params.set('limit_bit_depth', limitBitDepth.toString());

  functionsState.functions.forEach((func) => {
    params.append('functions', JSON.stringify(func));
  });

  return ogApi
    .get(`/images/${recordId}/${channelName}`, {
      params,
      responseType: 'blob',
    })
    .then((response) => {
      return URL.createObjectURL(response.data);
    });
};

export const fetchFloatImage = async (
  recordId: string,
  channelName: string,
  colourMap?: string
): Promise<string> => {
  const params = new URLSearchParams();

  if (typeof colourMap !== 'undefined') params.set('colourmap_name', colourMap);

  return ogApi
    .get(`/images/float/${recordId}/${channelName}`, {
      params,
      responseType: 'blob',
    })
    .then((response) => {
      return URL.createObjectURL(response.data);
    });
};

export const fetchImageSeriesFrame = async (
  recordId: string,
  channelName: string,
  frameIndex: number,
  falseColourParams?: FalseColourParams,
  limitBitDepth?: number
): Promise<string> => {
  const params = new URLSearchParams();

  if (falseColourParams) {
    const { colourMap, lowerLevel, upperLevel } = falseColourParams;

    if (typeof colourMap !== 'undefined')
      params.set('colourmap_name', colourMap);
    if (typeof lowerLevel !== 'undefined')
      params.set('lower_level', lowerLevel.toString());
    if (typeof upperLevel !== 'undefined')
      params.set('upper_level', upperLevel.toString());
  }

  if (!falseColourParams || params.toString().length === 0)
    params.set('original_image', 'true');

  if (typeof limitBitDepth === 'number')
    params.set('limit_bit_depth', limitBitDepth.toString());

  return ogApi
    .get(`/image-series/${recordId}/${channelName}/frames/${frameIndex}`, {
      params,
      responseType: 'blob',
    })
    .then((response) => {
      return URL.createObjectURL(response.data);
    });
};

export const fetchColourBar = async (
  falseColourParams: FalseColourParams,
  limitBitDepth?: number
): Promise<string> => {
  const params = new URLSearchParams();
  const { colourMap, lowerLevel, upperLevel } = falseColourParams;

  if (colourMap) params.set('colourmap_name', colourMap);
  if (lowerLevel) params.set('lower_level', lowerLevel.toString());
  if (upperLevel) params.set('upper_level', upperLevel.toString());

  if (typeof limitBitDepth === 'number')
    params.set('limit_bit_depth', limitBitDepth.toString());

  return ogApi
    .get(`/images/colour_bar`, {
      params,
      responseType: 'blob',
    })
    .then((response) => {
      return URL.createObjectURL(response.data);
    });
};

export const fetchColourMaps = async (): Promise<ColourMapsParams> => {
  return ogApi.get(`/images/colourmap_names`).then((response) => {
    return response.data;
  });
};

export interface CrosshairDimensionType {
  position: number;
  intensity: { x: number[]; y: number[] };
  fwhm: number;
}

interface CrosshairResponse {
  row: CrosshairDimensionType;
  column: CrosshairDimensionType;
}

export const fetchCrosshair = async (
  recordId: string,
  channelName: string,
  functionsState: APIFunctionState,
  position?: { x: number; y: number }
): Promise<CrosshairResponse> => {
  const params = new URLSearchParams();

  functionsState.functions.forEach((func) => {
    params.append('functions', JSON.stringify(func));
  });
  if (position) params.set('position', `[${position.x},${position.y}]`);

  return ogApi
    .get(`/images/${recordId}/${channelName}/crosshair`, {
      params,
    })
    .then((response) => {
      return response.data;
    });
};

export const fetchImageSeriesCrosshair = async (
  recordId: string,
  channelName: string,
  frameIndex: number,
  position?: { x: number; y: number }
): Promise<CrosshairResponse> => {
  const params = new URLSearchParams();

  if (position) params.set('position', `[${position.x},${position.y}]`);

  return ogApi
    .get(
      `/image-series/${recordId}/${channelName}/frames/${frameIndex}/crosshair`,
      {
        params,
      }
    )
    .then((response) => {
      return response.data;
    });
};

export const useImage = (
  recordId: string,
  channelName: string,
  enabled: boolean,
  falseColourParams?: FalseColourParams,
  limitBitDepth?: number
): UseQueryResult<string, AxiosError> => {
  const { functions } = useAppSelector(selectQueryParams);
  return useQuery({
    queryKey: [
      'images',
      recordId,
      channelName,
      functions,
      falseColourParams,
      limitBitDepth,
    ],
    queryFn: () => {
      return fetchImage(
        recordId,
        channelName,
        functions,
        falseColourParams,
        limitBitDepth
      );
    },
    enabled,
    // set to display old image whilst new one is loading
    placeholderData: keepPreviousData,
  });
};

export const useColourBar = (
  falseColourParams: FalseColourParams,
  enabled: boolean,
  limitBitDepth?: number
): UseQueryResult<string, AxiosError> => {
  return useQuery({
    queryKey: ['colourbar', falseColourParams, limitBitDepth],
    queryFn: () => {
      return fetchColourBar(falseColourParams, limitBitDepth);
    },
    enabled,
    // set to display old colour bar whilst new one is loading
    placeholderData: keepPreviousData,
  });
};

export const useColourMaps = (): UseQueryResult<
  ColourMapsParams,
  AxiosError
> => {
  return useQuery({
    queryKey: ['colourmaps'],
    queryFn: () => {
      return fetchColourMaps();
    },
  });
};

export const useImageCrosshair = (
  recordId: string,
  channelName: string,
  position: { x: number; y: number } | undefined,
  enabled: boolean
): UseQueryResult<CrosshairResponse, AxiosError> => {
  const { functions } = useAppSelector(selectQueryParams);

  return useQuery({
    queryKey: ['imageCrosshair', recordId, channelName, position, functions],
    queryFn: () => {
      return fetchCrosshair(recordId, channelName, functions, position);
    },
    enabled,
  });
};

export const useFloatImage = (
  recordId: string,
  channelName: string,
  colourMap?: string,
  enabled: boolean = false
): UseQueryResult<string, AxiosError> => {
  return useQuery({
    queryKey: ['floatImages', recordId, channelName, colourMap],
    queryFn: () => {
      return fetchFloatImage(recordId, channelName, colourMap);
    },
    enabled,
    // set to display old image whilst new one is loading
    placeholderData: keepPreviousData,
  });
};

export const useImageSeriesFrame = (
  recordId: string,
  channelName: string,
  frameIndex: number,
  enabled: boolean,
  falseColourParams?: FalseColourParams,
  limitBitDepth?: number
): UseQueryResult<string, AxiosError> => {
  return useQuery({
    queryKey: [
      'images',
      recordId,
      channelName,
      frameIndex,
      falseColourParams,
      limitBitDepth,
    ],
    queryFn: () => {
      return fetchImageSeriesFrame(
        recordId,
        channelName,
        frameIndex,
        falseColourParams,
        limitBitDepth
      );
    },
    enabled,
    // set to display old image whilst new one is loading
    placeholderData: keepPreviousData,
  });
};

export const useImageSeriesCrosshair = (
  recordId: string,
  channelName: string,
  frameIndex: number,
  position: { x: number; y: number } | undefined,
  enabled: boolean
): UseQueryResult<CrosshairResponse, AxiosError> => {
  return useQuery({
    queryKey: ['imageCrosshair', recordId, channelName, position, frameIndex],
    queryFn: () => {
      return fetchImageSeriesCrosshair(
        recordId,
        channelName,
        frameIndex,
        position
      );
    },
    enabled,
  });
};
