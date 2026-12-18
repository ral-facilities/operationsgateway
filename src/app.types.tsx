import AccessTime from '@mui/icons-material/AccessTime';
import Numbers from '@mui/icons-material/Numbers';
import Place from '@mui/icons-material/Place';
import Science from '@mui/icons-material/Science';
import type { AxisType, Dash } from 'plotly.js';
import type { ImportSessionType } from './state/store';

export const MicroFrontendId = 'scigateway';
export const MicroFrontendToken = `${MicroFrontendId}:token`;
export const timeChannelName = 'timestamp';

export const PREFERRED_COLOUR_MAP_PREFERENCE_NAME = 'PREFERRED_COLOUR_MAP';
export const PREFERRED_NULLABLE_COLOUR_MAP_PREFERENCE_NAME =
  'PREFERRED_NULLABLE_COLOUR_MAP';
export const VECTOR_SKIP_PREFERENCE_NAME = 'VECTOR_SKIP';
export const VECTOR_LIMIT_PREFERENCE_NAME = 'VECTOR_LIMIT';

export interface Record {
  _id: string;
  metadata: RecordMetadata;
  // channels can be undefined when the user only has metadata channels selected
  // as with projection the channels object isn't returned
  // whereas we always query for timestamp and so metadata is always defined
  channels?: { [channel: string]: Channel | undefined };
}

export type ShotNumType = number | string;

export interface RecordRow {
  _id: string;
  timestamp: string;
  active_area: string;
  shotnum?: ShotNumType;
  active_experiment?: string;
  channelMetadata: { [channel: string]: ChannelMetadata };
  [channel: string]: unknown;
}

export interface ScalarMetadata {
  channel_dtype: 'scalar';
  units?: string;
}

export interface StringMetadata {
  channel_dtype: 'string';
  units?: string;
}

export interface ImageMetadata {
  channel_dtype: 'image';
  x_pixel_size?: number;
  x_pixel_units?: string;
  y_pixel_size?: number;
  y_pixel_units?: string;
  gain?: number;
  exposure_time_s?: number;
  bit_depth?: number;
}

export interface FloatImageMetadata {
  channel_dtype: 'float_image';
  x_pixel_size?: number;
  x_pixel_units?: string;
  y_pixel_size?: number;
  y_pixel_units?: string;
}

export interface VectorMetadata {
  channel_dtype: 'vector';
  units?: string;
  labels?: string[];
}

export interface WaveformMetadata {
  channel_dtype: 'waveform';
  x_units?: string;
  y_units?: string;
}

export interface ImageSeriesMetadata {
  channel_dtype: 'image_series';
  bit_depth?: number;
  frame_rate_hz?: number;
}

export interface RecordMetadata {
  epac_ops_data_version: string;
  timestamp: string;
  active_area: string;
  shotnum?: ShotNumType;
  active_experiment?: string;
  tags?: string[];
}

export const DATATYPES = [
  'scalar',
  'image',
  'waveform',
  'float_image',
  'vector',
  'string',
  'image_series',
] as const;

export type DataType = (typeof DATATYPES)[number] | 'string[]';

export interface FullCommonChannelMetadata {
  systemName: string;
  type: DataType;
  path: string;
  name?: string;
  description?: string;
  historical?: boolean;
}

export interface FullScalarChannelMetadata extends FullCommonChannelMetadata {
  type: 'scalar';
  precision?: number;
  notation?: 'scientific' | 'normal';
  units?: string;
}

export interface FullStringChannelMetadata extends FullCommonChannelMetadata {
  type: 'string';
}

export interface FullStringArrayChannelMetadata extends FullCommonChannelMetadata {
  type: 'string[]';
}

export interface FullImageChannelMetadata extends FullCommonChannelMetadata {
  type: 'image';
}

export interface FullFloatImageChannelMetadata extends FullCommonChannelMetadata {
  type: 'float_image';
}

export interface FullVectorChannelMetadata extends FullCommonChannelMetadata {
  type: 'vector';
  labels?: string[];
  units?: string;
}

export interface FullWaveformChannelMetadata extends FullCommonChannelMetadata {
  type: 'waveform';
  x_units?: string;
  y_units?: string;
}

export interface FullImageSeriesChannelMetadata extends FullCommonChannelMetadata {
  type: 'image_series';
}

export type FullChannelMetadata =
  | FullScalarChannelMetadata
  | FullImageChannelMetadata
  | FullWaveformChannelMetadata
  | FullFloatImageChannelMetadata
  | FullVectorChannelMetadata
  | FullStringChannelMetadata
  | FullImageSeriesChannelMetadata
  | FullStringArrayChannelMetadata;

// Type guards because TS can't deal with nested discriminated unions
export const isChannelMetadataScalar = (
  c: FullChannelMetadata
): c is FullScalarChannelMetadata => c.type === 'scalar';
export const isChannelMetadataString = (
  c: FullChannelMetadata
): c is FullStringChannelMetadata => c.type === 'string';
export const isChannelMetadataStringArray = (
  c: FullChannelMetadata
): c is FullStringChannelMetadata => c.type === 'string[]';
export const isChannelMetadataImage = (
  c: FullChannelMetadata
): c is FullImageChannelMetadata => c.type === 'image';
export const isChannelMetadataFloatImage = (
  c: FullChannelMetadata
): c is FullFloatImageChannelMetadata => c.type === 'float_image';
export const isChannelMetadataVector = (
  c: FullChannelMetadata
): c is FullVectorChannelMetadata => c.type === 'vector';
export const isChannelMetadataWaveform = (
  c: FullChannelMetadata
): c is FullWaveformChannelMetadata => c.type === 'waveform';
export const isChannelMetadataImageSeries = (
  c: FullChannelMetadata
): c is FullImageSeriesChannelMetadata => c.type === 'image_series';

export type ChannelMetadata =
  | ScalarMetadata
  | ImageMetadata
  | WaveformMetadata
  | FloatImageMetadata
  | VectorMetadata
  | StringMetadata
  | ImageSeriesMetadata;

export interface ScalarChannel {
  metadata: ScalarMetadata;
  data: number;
}

export interface StringChannel {
  metadata: StringMetadata;
  data: string;
}

export interface ImageChannel {
  metadata: ImageMetadata;
  image_path: string;
  thumbnail: string;
}

export interface FloatImageChannel {
  metadata: FloatImageMetadata;
  image_path: string;
  thumbnail: string;
}

export interface VectorChannel {
  metadata: VectorMetadata;
  vector_path: string;
  thumbnail: string;
}

export interface WaveformChannel {
  metadata: WaveformMetadata;
  waveform_id: string;
  thumbnail: string;
}

export interface ImageSeriesChannel {
  metadata: ImageSeriesMetadata;
  shape: [frames: number, height: number, width: number];
  thumbnail: string;
}

export type Channel =
  | ScalarChannel
  | ImageChannel
  | WaveformChannel
  | FloatImageChannel
  | VectorChannel
  | StringChannel
  | ImageSeriesChannel;

// Type guards because TS can't deal with nested discriminated unions
export const isChannelScalar = (c: Channel | undefined): c is ScalarChannel =>
  c?.metadata?.channel_dtype === 'scalar';
export const isChannelString = (c: Channel | undefined): c is StringChannel =>
  c?.metadata?.channel_dtype === 'string';
export const isChannelImage = (c: Channel | undefined): c is ImageChannel =>
  c?.metadata?.channel_dtype === 'image';
export const isChannelFloatImage = (
  c: Channel | undefined
): c is FloatImageChannel => c?.metadata?.channel_dtype === 'float_image';
export const isChannelVector = (c: Channel | undefined): c is VectorChannel =>
  c?.metadata?.channel_dtype === 'vector';
export const isChannelWaveform = (
  c: Channel | undefined
): c is WaveformChannel => c?.metadata?.channel_dtype === 'waveform';
export const isChannelImageSeries = (
  c: Channel | undefined
): c is ImageSeriesChannel => c?.metadata?.channel_dtype === 'image_series';

export interface Waveform {
  x: number[];
  y: number[];
}

export interface Vector {
  data: number[];
}

export type Order = 'asc' | 'desc';

export interface SortType {
  [column: string]: Order;
}

export interface DateRange {
  fromDate?: string;
  toDate?: string;
}

export interface DateRangetoShotnumConverter {
  from?: string;
  to?: string;
  min?: ShotNumType;
  max?: ShotNumType;
}

export interface ShotnumRange {
  min?: ShotNumType;
  max?: ShotNumType;
}

export interface ExperimentParams {
  _id: string;
  end_date: string;
  experiment_id: string;
  part: number;
  start_date: string;
}

export interface SearchParams {
  dateRange: DateRange;
  shotnumRange: ShotnumRange;
  maxShots: number;
  experimentID: ExperimentParams | null;
  dataTypes?: string[];
}

export interface ColumnState {
  wordWrap?: boolean;
}

export const DEFAULT_WINDOW_VARS = {
  innerWidth: 600,
  innerHeight: 400,
  screenX: 200,
  screenY: 200,
};

export interface WindowConfig {
  id: string;
  open: boolean;
  title: string;
  innerWidth: number;
  innerHeight: number;
  screenX: number;
  screenY: number;
}

export type PlotType = 'scatter' | 'line';

export type XAxisScale = Extract<AxisType, 'linear' | 'log' | 'date'>;

export type YAxisScale = Extract<AxisType, 'linear' | 'log'>;

export type PlotDataset = {
  name: string;
  data: {
    [x: string]: number;
  }[];
};

export type SelectedPlotChannel = {
  name: string;
  units: string;
  displayName?: string;
  options: {
    visible: boolean;
    lineStyle: LineStyle;
    lineWidth?: number;
    markerStyle?: MarkerStyle;
    markerSize?: number;
    colour: string;
    yAxis: 'left' | 'right';
  };
};

export type LineStyle = Dash;
export type MarkerStyle =
  | 'circle'
  | 'cross-thin'
  | 'x-thin'
  | 'line-ew'
  | 'square'
  | 'diamond'
  | 'star'
  | 'asterisk'
  | 'triangle-up'
  | false;

// Update this whenever we have a new icon for a specific column
export const columnIconMappings = new Map()
  .set(timeChannelName, <AccessTime />)
  .set('shotnum', <Numbers />)
  .set('active_area', <Place />)
  .set('active_experiment', <Science />);

export interface Session {
  name: string;
  summary: string;
  auto_saved: boolean;
  session: ImportSessionType;
}

export interface SessionResponse {
  _id: string;
  name: string;
  summary: string;
  timestamp: string;
  auto_saved: boolean;
  session: ImportSessionType;
}

export interface SessionListItem {
  name: string;
  summary: string;
  auto_saved: boolean;
  timestamp: string;
  _id: string;
}

export interface FunctionToken {
  type: 'channel' | 'functionToken' | 'function' | 'number';
  value: string;
  label: string;
}

export interface FunctionOperator {
  name: string;
  symbol: string;
  details?: string;
}

export interface ValidateFunctionPost {
  name: string;
  expression: string;
}

export interface ValidateFunctionPostWithDeps extends ValidateFunctionPost {
  channels: string[];
  functions: string[];
}

export interface ValidateFunctionState {
  id: string;
  name: string;
  expression: FunctionToken[];
  dataType: DataType;
  channels: string[];
}

export interface APIFunctionState {
  functionsWithDeps: ValidateFunctionPostWithDeps[];
  functions: ValidateFunctionPost[];
}
export interface APIErrorResponse {
  type: string;
  loc: (string | number)[];
  msg: string;
  input: string;
}
export interface APIError {
  detail: string | APIErrorResponse[];
}

type AuthorisedRoutes = string[] | null;

export interface UserPost {
  _id: string;
  auth_type: string;
  sha256_password?: string;
  authorised_routes?: AuthorisedRoutes;
}

export interface UserPatch extends Pick<UserPost, '_id'> {
  updated_password?: string | null;
  add_authorised_routes?: AuthorisedRoutes;
  remove_authorised_routes?: AuthorisedRoutes;
}
export interface User extends Omit<UserPost, 'sha256_password'> {
  username: string; // username is the display name - _id is the what the backend needs for any user operations
}

export interface UsersDict {
  users: User[];
}

export interface FavouriteFilterPost {
  name: string;
  filter: string;
}

export type FavouriteFilterPatch = Partial<FavouriteFilterPost>;

export interface FavouriteFilter extends FavouriteFilterPost {
  _id: string;
}
