import Category from '@mui/icons-material/Category';
import type { PayloadAction } from '@reduxjs/toolkit';
import { createSelector, createSlice } from '@reduxjs/toolkit';
import { staticChannels } from '../../api/channels';
import { columnIconMappings, DataType, DATATYPES } from '../../app.types';
import { TimeframeRange } from '../../search/components/timeframe.component';
import {
  AuthTypesType,
  InitialChannelsConfigType,
  MaxShotType,
  OperationsGatewaySettings,
  RoundingConfigType,
  settings,
  type WorkingHours,
} from '../../settings';
import { AppDispatch, RootState } from '../store';

export const defaultMaxShotOptions: MaxShotType[] = [
  { value: 50, default: true },
  { value: 1000 },
  { value: 'Unlimited' },
];

interface URLs {
  apiUrl: string;
}

// Define a type for the slice state
interface ConfigState {
  urls: URLs;
  recordLimitWarning: number;
  maxShots: MaxShotType[];
  initialChannels: InitialChannelsConfigType;
  pluginHost: string;
  settingsLoaded: boolean;
  workingHours: WorkingHours;
  plotAxisSigFigs?: string;
  dataTypes?: string[];
  authTypes: AuthTypesType;
  roundingConfig: RoundingConfigType;
  presetTimeframes: TimeframeRange[];
  exportTypes: DataType[];
  disableRefreshControls?: boolean;
  enableTags?: boolean;
}

// Define the initial state using that type
export const initialState: ConfigState = {
  urls: {
    apiUrl: '',
  },
  recordLimitWarning: -1,
  maxShots: defaultMaxShotOptions,
  initialChannels: { timestamp: { removable: false, sticky: true } },
  pluginHost: '',
  settingsLoaded: false,
  workingHours: { start: 9, end: 18 },
  dataTypes: undefined,
  authTypes: ['local', 'FedID'],
  roundingConfig: {
    source: 'column_definitions',
    precisionMeaning: 'EPAC',
  },
  presetTimeframes: [
    { value: 10, timescale: 'minutes' },
    { value: 24, timescale: 'hours' },
    { value: 7, timescale: 'days' },
  ],
  exportTypes: [...DATATYPES],
  enableTags: false,
};

export const configSlice = createSlice({
  name: 'config',
  // `createSlice` will infer the state type from the `initialState` argument
  initialState,
  reducers: {
    settingsLoaded: (state) => {
      state.settingsLoaded = true;
    },
    // Use the PayloadAction type to declare the contents of `action.payload`
    loadPluginHostSetting: (state, action: PayloadAction<string>) => {
      state.pluginHost = action.payload;
    },
    loadUrls: (state, action: PayloadAction<URLs>) => {
      state.urls = action.payload;
    },
    loadRecordLimitWarningSetting: (state, action: PayloadAction<number>) => {
      state.recordLimitWarning = action.payload;
    },
    loadMaxShotsSetting: (state, action: PayloadAction<MaxShotType[]>) => {
      state.maxShots = action.payload;
    },
    loadInitialChannelsSetting: (
      state,
      action: PayloadAction<InitialChannelsConfigType>
    ) => {
      state.initialChannels = action.payload;
    },
    loadWorkingHoursSetting: (state, action: PayloadAction<WorkingHours>) => {
      state.workingHours = action.payload;
    },
    loadPlotAxisSigFigsSetting: (
      state,
      action: PayloadAction<string | undefined>
    ) => {
      state.plotAxisSigFigs = action.payload;
    },
    loadDataTypesSetting: (
      state,
      action: PayloadAction<OperationsGatewaySettings['dataTypes']>
    ) => {
      state.dataTypes = action.payload?.map((d) => d.value);
    },
    loadAuthTypesSetting: (state, action: PayloadAction<AuthTypesType>) => {
      state.authTypes = action.payload;
    },
    loadRoundingConfigSetting: (
      state,
      action: PayloadAction<RoundingConfigType>
    ) => {
      state.roundingConfig = action.payload;
    },
    loadPresetTimeframesSetting: (
      state,
      action: PayloadAction<TimeframeRange[]>
    ) => {
      state.presetTimeframes = action.payload;
    },
    loadExportTypesSetting: (state, action: PayloadAction<DataType[]>) => {
      state.exportTypes = action.payload;
    },
    loadDisableRefreshControlsSetting: (
      state,
      action: PayloadAction<boolean>
    ) => {
      state.disableRefreshControls = action.payload;
    },
    loadEnableTagsSetting: (state, action: PayloadAction<boolean>) => {
      state.enableTags = action.payload;
    },
  },
});

export const {
  settingsLoaded,
  loadPluginHostSetting,
  loadUrls,
  loadRecordLimitWarningSetting,
  loadMaxShotsSetting,
  loadInitialChannelsSetting,
  loadWorkingHoursSetting,
  loadPlotAxisSigFigsSetting,
  loadDataTypesSetting,
  loadAuthTypesSetting,
  loadRoundingConfigSetting,
  loadPresetTimeframesSetting,
  loadExportTypesSetting,
  loadDisableRefreshControlsSetting,
  loadEnableTagsSetting,
} = configSlice.actions;

export const selectUrls = (state: RootState) => state.config.urls;
export const selectRecordLimitWarning = (state: RootState) =>
  state.config.recordLimitWarning;
export const selectMaxShots = (state: RootState) => state.config.maxShots;
const selectInitialChannelConfig = (state: RootState) =>
  state.config.initialChannels;
export const selectNonRemovableChannels = createSelector(
  selectInitialChannelConfig,
  (initialChannels) => {
    return Object.entries(initialChannels).reduce(
      (filtered, [channelName, channelOptions]) => {
        if (!channelOptions.removable) {
          filtered.push(channelName);
        }
        return filtered;
      },
      [] as string[]
    );
  }
);
export const selectStickyChannels = createSelector(
  selectInitialChannelConfig,
  (initialChannels) => {
    return Object.entries(initialChannels).reduce(
      (filtered, [channelName, channelOptions]) => {
        if (channelOptions.sticky) {
          filtered.push(channelName);
        }
        return filtered;
      },
      [] as string[]
    );
  }
);
export const selectWorkingHours = (state: RootState) =>
  state.config.workingHours;
export const selectPlotAxisSigFigs = (state: RootState) =>
  state.config.plotAxisSigFigs;
export const selectDataTypes = (state: RootState) => state.config.dataTypes;
export const selectAuthTypes = (state: RootState) => state.config.authTypes;
export const selectRoundingConfig = (state: RootState) =>
  state.config.roundingConfig;
export const selectPresetTimeframesConfig = (state: RootState) =>
  state.config.presetTimeframes;
export const selectExportTypesConfig = (state: RootState) =>
  state.config.exportTypes;
export const selectDisableRefreshControlsConfig = (state: RootState) =>
  state.config.disableRefreshControls;
export const selectEnableTagsConfig = (state: RootState) =>
  state.config.enableTags;

// Defining a thunk
export const configureApp = () => async (dispatch: AppDispatch) => {
  const settingsResult = await settings;
  if (settingsResult) {
    dispatch(
      loadUrls({
        apiUrl: settingsResult['apiUrl'],
      })
    );

    dispatch(
      loadRecordLimitWarningSetting(settingsResult['recordLimitWarning'])
    );

    dispatch(loadMaxShotsSetting(settingsResult['maxShots']));

    dispatch(
      loadInitialChannelsSetting(
        settingsResult['initialChannels'] ?? initialState.initialChannels
      )
    );

    if (settingsResult['pluginHost'] !== undefined) {
      dispatch(loadPluginHostSetting(settingsResult['pluginHost']));
    }

    if (settingsResult['workingHours'] !== undefined) {
      dispatch(loadWorkingHoursSetting(settingsResult['workingHours']));
    }

    if (settingsResult['plotAxisSigFigs'] !== undefined) {
      dispatch(loadPlotAxisSigFigsSetting(settingsResult['plotAxisSigFigs']));
    }

    if (settingsResult['presetTimeframes'] !== undefined) {
      dispatch(loadPresetTimeframesSetting(settingsResult['presetTimeframes']));
    }

    const dataTypes = settingsResult['dataTypes'];
    // if data types are defined, initialise everything to do with data types properly
    if (Array.isArray(dataTypes) && dataTypes.length > 0) {
      dispatch(loadDataTypesSetting(dataTypes));
      // change active_area to read as data type
      staticChannels['active_area'].name = 'Data Type';
      columnIconMappings.set('active_area', <Category />);
      // set type of shot number channel to string
      staticChannels['shotnum'].type = 'string';
    }

    const authTypes = settingsResult.authTypes;
    if (typeof authTypes !== 'undefined') {
      dispatch(loadAuthTypesSetting(authTypes));
    }

    if (settingsResult['roundingConfig'] !== undefined) {
      dispatch(loadRoundingConfigSetting(settingsResult['roundingConfig']));
    }

    if (settingsResult['exportTypes'] !== undefined) {
      dispatch(loadExportTypesSetting(settingsResult['exportTypes']));
    }

    if (settingsResult['disableRefreshControls'] !== undefined) {
      dispatch(
        loadDisableRefreshControlsSetting(
          settingsResult['disableRefreshControls']
        )
      );
    }

    if (settingsResult['enableTags'] !== undefined) {
      dispatch(loadEnableTagsSetting(settingsResult['enableTags']));
      if (settingsResult.enableTags) {
        staticChannels['tags'] = {
          systemName: 'tags',
          name: 'Tags',
          type: 'string[]',
          path: '/system',
        };
      }
    }

    dispatch(settingsLoaded());
  }
};

export default configSlice.reducer;
