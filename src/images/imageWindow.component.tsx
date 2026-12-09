import NavigateBefore from '@mui/icons-material/NavigateBefore';
import NavigateNext from '@mui/icons-material/NavigateNext';
import SkipNext from '@mui/icons-material/SkipNext';
import SkipPrevious from '@mui/icons-material/SkipPrevious';

import {
  Backdrop,
  ButtonGroup,
  CircularProgress,
  FormControl,
  Grid2 as Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from '@mui/material';
import React from 'react';
import {
  useFloatImage,
  useImage,
  useImageCrosshair,
  useImageSeriesCrosshair,
  useImageSeriesFrame,
} from '../api/images';
import { useAppDispatch } from '../state/hooks';
import { WindowConfigType, updateWindow } from '../state/slices/windowSlice';
import ThumbnailSelector from '../windows/thumbnailSelector.component';
import {
  ImageButtons,
  imageButtonsHeight,
} from '../windows/windowButtons.component';
import WindowPortal from '../windows/windowPortal.component';
import ImageControlsPanel, {
  calculateUpperRangeFromBitDepth,
} from './imageControlsPanel.component';
import { XImagePlot, YImagePlot } from './imagePlot.component';
import ImageView from './imageView.component';
import { useScrollSync } from './useScrollSync';

interface ImageWindowProps {
  onClose: () => void;
  imageConfig: WindowConfigType;
  imageWindowRef: React.RefObject<WindowPortal>;
}

const ImageWindow = (props: ImageWindowProps) => {
  const { onClose, imageConfig, imageWindowRef } = props;
  const { channelName, recordId, title } = imageConfig;

  // Type guard to check if imageConfig is of type 'image' or 'image_series'
  const bitDepth =
    imageConfig.type === 'image' || imageConfig.type === 'image_series'
      ? imageConfig.bitDepth
      : undefined;
  const frameIndex = 'frameIndex' in imageConfig ? imageConfig.frameIndex : 0;
  const frameCount = 'frameCount' in imageConfig ? imageConfig.frameCount : 0;

  const dispatch = useAppDispatch();

  const [colourMap, setColourMap] = React.useState<string | undefined>(
    undefined
  );
  const [lowerLevel, setLowerLevel] = React.useState<number | undefined>(0);
  const [upperLevel, setUpperLevel] = React.useState<number | undefined>(
    calculateUpperRangeFromBitDepth(bitDepth)
  );
  const [crosshairsMode, setCrosshairsMode] = React.useState(false);
  const [crosshair, setCrosshair] = React.useState<
    { x: number; y: number } | undefined
  >(undefined);

  const {
    data: imageData,
    isLoading: imageLoadingStatus,
    isFetching: isImageFetching,
  } = useImage(
    recordId,
    channelName,
    imageConfig.type === 'image',
    {
      colourMap: colourMap,
      lowerLevel: lowerLevel,
      upperLevel: upperLevel,
    },
    bitDepth
  );

  const {
    data: floatImageData,
    isLoading: floatImageLoadingStatus,
    isFetching: isFloatImageFetching,
  } = useFloatImage(
    recordId,
    channelName,
    colourMap,
    imageConfig.type === 'float_image'
  );

  const {
    data: imageSeriesData,
    isLoading: imageSeriesLoadingStatus,
    isFetching: isImageSeriesFetching,
  } = useImageSeriesFrame(
    recordId,
    channelName,
    frameIndex,
    imageConfig.type === 'image_series',
    {
      colourMap: colourMap,
      lowerLevel: lowerLevel,
      upperLevel: upperLevel,
    },
    bitDepth
  );

  // Set the values accordingly
  const image =
    imageConfig.type === 'image'
      ? imageData
      : imageConfig.type === 'float_image'
        ? floatImageData
        : imageSeriesData;
  const imageLoading =
    imageConfig.type === 'image'
      ? imageLoadingStatus
      : imageConfig.type === 'float_image'
        ? floatImageLoadingStatus
        : imageSeriesLoadingStatus;
  const imageFetching =
    imageConfig.type === 'image'
      ? isImageFetching
      : imageConfig.type === 'float_image'
        ? isFloatImageFetching
        : isImageSeriesFetching;

  const { data: imageCrosshairData } = useImageCrosshair(
    recordId,
    channelName,
    crosshair,
    crosshairsMode && imageConfig.type === 'image'
  );

  const { data: imageSeriesCrosshairData } = useImageSeriesCrosshair(
    recordId,
    channelName,
    frameIndex,
    crosshair,
    crosshairsMode && imageConfig.type === 'image_series'
  );

  const crosshairData =
    imageConfig.type === 'image'
      ? imageCrosshairData
      : imageSeriesCrosshairData;

  React.useEffect(() => {
    if (crosshairsMode && crosshairData && typeof crosshair === 'undefined') {
      setCrosshair({
        x: crosshairData.column.position,
        y: crosshairData.row.position,
      });

      // initialise scroll of image container to match plots
      // need to do this as chrome doesn't remember the scroll position of the image
      // when toggling in and out of crosshairs mode (firefox does)
      if (imageContainerRef.current && xPlotContainerRef.current)
        imageContainerRef.current.scrollLeft =
          xPlotContainerRef.current.scrollLeft;
      if (imageContainerRef.current && yPlotContainerRef.current)
        imageContainerRef.current.scrollTop =
          yPlotContainerRef.current.scrollTop;
    } else if (!crosshairsMode) {
      // reset when we switch out of the mode
      setCrosshair(undefined);
    }
  }, [crosshair, crosshairData, crosshairsMode]);

  const [viewFlag, setViewFlag] = React.useState<boolean>(false);

  const resetView = React.useCallback(() => {
    setViewFlag((viewFlag) => !viewFlag);
    // reset back to centroid
    setCrosshair(undefined);
  }, []);

  const updateImageConfig = React.useCallback(
    (
      newRecordId?: string,
      newBitDepth?: number,
      newFrameIndex?: number,
      newFrameCount?: number
    ) => {
      const configToSave: WindowConfigType = {
        // ensures that whenever we save the plot, it won't open up a new window
        // if we always set open to true, a "new" plot config will be saved, with open = true
        // this would open up a new window, which we don't want
        ...imageConfig,
        ...(typeof newRecordId !== 'undefined'
          ? {
              recordId: newRecordId,
              title: `Image ${imageConfig.channelName} ${newRecordId}`,
              bitDepth: newBitDepth,
            }
          : {}),
        ...(typeof newFrameCount !== 'undefined'
          ? {
              frameCount: newFrameCount,
            }
          : {}),
        ...(typeof newFrameIndex !== 'undefined'
          ? {
              frameIndex: newFrameIndex,
            }
          : {}),
      };
      dispatch(updateWindow(configToSave));
      setCrosshair(undefined);
    },
    [imageConfig, dispatch]
  );

  const [imageDims, setImageDims] = React.useState({ width: 0, height: 0 });

  const yPlotContainerRef = React.useRef<HTMLDivElement | null>(null);
  const xPlotContainerRef = React.useRef<HTMLDivElement | null>(null);
  const imageContainerRef = React.useRef<HTMLDivElement | null>(null);

  const refsX = React.useMemo(() => [xPlotContainerRef, imageContainerRef], []);
  const refsY = React.useMemo(() => [yPlotContainerRef, imageContainerRef], []);

  useScrollSync(refsX, 'x');
  useScrollSync(refsY, 'y');

  return (
    <WindowPortal
      ref={imageWindowRef}
      title={title}
      onClose={onClose}
      innerWidth={imageConfig.innerWidth}
      innerHeight={imageConfig.innerHeight}
      screenX={imageConfig.screenX}
      screenY={imageConfig.screenY}
    >
      <Grid
        container
        direction="row"
        id="image-window"
        sx={(theme) => ({
          position: 'relative',
          height: '100%',
          backgroundColor: theme.palette.background.default,
        })}
        spacing={1}
        wrap="nowrap"
      >
        <Grid container size="auto">
          <ThumbnailSelector
            channelName={channelName}
            recordId={recordId}
            changeWindowConfig={updateImageConfig}
          />
        </Grid>
        <Grid
          container
          direction="column"
          wrap="nowrap"
          size="auto"
          spacing={1}
        >
          <Grid container direction="row" mt={1}>
            {imageConfig.type === 'image_series' && (
              <Grid>
                <ButtonGroup
                  variant="contained"
                  sx={{ maxHeight: imageButtonsHeight }}
                  size="small"
                >
                  <IconButton
                    onClick={() => updateImageConfig(undefined, undefined, 0)}
                    disabled={frameIndex === 0}
                    size="small"
                    aria-label="Go to first frame"
                  >
                    <SkipPrevious fontSize="small" />
                  </IconButton>
                  <IconButton
                    onClick={() =>
                      updateImageConfig(undefined, undefined, frameIndex - 1)
                    }
                    disabled={frameIndex === 0}
                    size="small"
                    aria-label="Previous frame"
                  >
                    <NavigateBefore fontSize="small" />
                  </IconButton>
                  <Typography
                    sx={{ mt: 0.4 }}
                  >{`Frame ${frameIndex + 1} of ${frameCount}`}</Typography>
                  <FormControl
                    sx={{
                      ml: 0.5,
                      minWidth: 90,
                    }}
                  >
                    <InputLabel id="frame-select-label">Go to frame</InputLabel>
                    <Select
                      labelId="frame-select-label"
                      value={frameIndex}
                      label="Go to frame"
                      autoWidth
                      sx={{
                        ml: 0.5,
                        maxHeight: imageButtonsHeight,
                      }}
                      onChange={(e) =>
                        updateImageConfig(
                          undefined,
                          undefined,
                          e.target.value as number
                        )
                      }
                    >
                      {Array.from(Array(frameCount).keys()).map((frame) => (
                        <MenuItem key={frame} value={frame}>
                          {frame + 1}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <IconButton
                    onClick={() =>
                      updateImageConfig(undefined, undefined, frameIndex + 1)
                    }
                    disabled={frameIndex === frameCount - 1}
                    size="small"
                    aria-label="Next frame"
                  >
                    <NavigateNext fontSize="small" />
                  </IconButton>
                  <IconButton
                    onClick={() =>
                      updateImageConfig(undefined, undefined, frameCount - 1)
                    }
                    disabled={frameIndex === frameCount - 1}
                    size="small"
                    aria-label="Go to last frame"
                  >
                    <SkipNext fontSize="small" />
                  </IconButton>
                </ButtonGroup>
              </Grid>
            )}
            {imageFetching && (
              <Grid>
                <CircularProgress
                  id="image-fetching-indicator"
                  aria-label="Image fetching"
                  sx={{
                    maxHeight: imageButtonsHeight,
                    maxWidth: imageButtonsHeight,
                  }}
                />
              </Grid>
            )}
            <Grid
              container
              alignSelf="center"
              wrap="nowrap"
              sx={{ marginLeft: 'auto' }}
            >
              <ImageButtons data={image} title={title} resetView={resetView} />
            </Grid>
          </Grid>
          <Grid
            container
            wrap="nowrap"
            direction={crosshairsMode ? 'column' : 'row'}
            spacing={crosshairsMode ? 0 : 1}
            data-testid="image-panel"
            size="auto"
          >
            <Grid container wrap="nowrap" spacing={1}>
              <Grid fontSize="auto">
                <ImageView
                  image={image}
                  title={title}
                  viewReset={viewFlag}
                  crosshairsMode={crosshairsMode}
                  crosshair={crosshair}
                  changeCrosshair={setCrosshair}
                  changeImageDims={setImageDims}
                  imageDims={imageDims}
                  imageContainerRef={imageContainerRef}
                />
              </Grid>

              <Grid
                size="auto"
                style={{
                  // display: none means it takes up no space in the UI
                  display: crosshairsMode ? 'flex' : 'none',
                  // visibility: hidden means it takes up space but just isn't visible
                  visibility: crosshairData && crosshair ? 'visible' : 'hidden',
                }}
              >
                <YImagePlot
                  data={crosshairData?.column.intensity ?? { x: [], y: [] }}
                  crosshairPosition={crosshair?.y}
                  imageDims={imageDims}
                  plotContainerRef={yPlotContainerRef}
                />
              </Grid>
            </Grid>
            <Grid container wrap="nowrap" spacing={1}>
              <Grid
                size="auto"
                style={{
                  // display: none means it takes up no space in the UI
                  display: crosshairsMode ? 'flex' : 'none',
                  // visibility: hidden means it takes up space but just isn't visible
                  visibility: crosshairData && crosshair ? 'visible' : 'hidden',
                }}
              >
                <XImagePlot
                  data={crosshairData?.row.intensity ?? { x: [], y: [] }}
                  crosshairPosition={crosshair?.x}
                  imageDims={imageDims}
                  plotContainerRef={xPlotContainerRef}
                />
              </Grid>
              <Grid mb={1}>
                <ImageControlsPanel
                  colourMap={colourMap}
                  lowerLevel={lowerLevel}
                  upperLevel={upperLevel}
                  crosshairsMode={crosshairsMode}
                  changeColourMap={setColourMap}
                  changeLowerLevel={setLowerLevel}
                  changeUpperLevel={setUpperLevel}
                  changeCrosshairsMode={setCrosshairsMode}
                  crosshairData={crosshairData}
                  bitDepth={bitDepth}
                  isFloat={imageConfig.type === 'float_image'}
                />
              </Grid>
            </Grid>
          </Grid>
        </Grid>

        {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props */}
        <Backdrop
          component="div"
          sx={{ position: 'absolute', zIndex: 100, height: 'inherit' }}
          open={imageLoading}
          role="none"
          aria-hidden={false}
        >
          <CircularProgress
            id="image-loading-indicator"
            aria-label="Image loading"
          />
        </Backdrop>
      </Grid>
    </WindowPortal>
  );
};

export default ImageWindow;
