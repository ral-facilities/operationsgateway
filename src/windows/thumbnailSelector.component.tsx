import {
  Badge,
  Grid2 as Grid,
  List,
  ListItemButton,
  TablePagination,
  Tooltip,
} from '@mui/material';
import React from 'react';
import { useRecordCount, useThumbnails } from '../api/records';
import {
  isChannelFloatImage,
  isChannelImage,
  isChannelImageSeries,
  isChannelVector,
  isChannelWaveform,
} from '../app.types';
import { useAppSelector } from '../state/hooks';
import {
  selectQueryParams,
  selectSearchParams,
} from '../state/slices/searchSlice';
import {
  Base64ImageThumbnail,
  renderTimestamp,
} from '../table/cellRenderers/cellContentRenderers';

interface ThumbnailSelectorProps {
  channelName: string;
  recordId: string;
  changeWindowConfig: (
    recordId: string,
    bitDepth?: number,
    frameIndex?: number,
    frameCount?: number
  ) => void;
}

export const thumbnailSelectorWidth = 150;

const ThumbnailSelector = (props: ThumbnailSelectorProps) => {
  const { channelName, recordId, changeWindowConfig } = props;

  const { page: tablePage, resultsPerPage: tableResultsPerPage } =
    useAppSelector(selectQueryParams);
  const { maxShots } = useAppSelector(selectSearchParams);

  const [page, setPage] = React.useState(tablePage);
  const [resultsPerPage, setResultsPerPage] =
    React.useState(tableResultsPerPage);

  const { data: thumbnailsCount } = useRecordCount();
  const { data: thumbnails } = useThumbnails(channelName, page, resultsPerPage);

  return (
    <Grid
      container
      direction="column"
      justifyContent="space-between"
      size="auto"
    >
      <Grid size="grow">
        <List
          disablePadding
          sx={{
            overflow: 'auto',
            width: thumbnailSelectorWidth,
            maxHeight: `calc(100vh - 58px)`,
            height: '100%',
          }}
        >
          {thumbnails?.map((thumbnailRecord) => {
            const channelData = thumbnailRecord.channels?.[channelName];

            if (typeof channelData === 'undefined') return null;
            const bitDepth =
              isChannelImage(channelData) || isChannelImageSeries(channelData)
                ? channelData.metadata.bit_depth
                : undefined;
            const frameCount = isChannelImageSeries(channelData)
              ? channelData.shape[0]
              : undefined;
            return (
              <ListItemButton
                key={thumbnailRecord._id}
                selected={thumbnailRecord._id === recordId}
                onClick={() => {
                  changeWindowConfig(
                    thumbnailRecord._id,
                    bitDepth,
                    undefined,
                    frameCount
                  );
                }}
              >
                <Tooltip
                  title={`Timestamp: ${renderTimestamp(
                    thumbnailRecord.metadata.timestamp
                  )}`}
                  arrow
                  enterDelay={200}
                  slotProps={{ popper: { disablePortal: true } }}
                >
                  {isChannelImage(channelData) ||
                  isChannelFloatImage(channelData) ||
                  isChannelWaveform(channelData) ||
                  isChannelVector(channelData) ? (
                    <Base64ImageThumbnail
                      base64Data={
                        isChannelImage(channelData) ||
                        isChannelFloatImage(channelData) ||
                        isChannelWaveform(channelData) ||
                        isChannelVector(channelData)
                          ? channelData.thumbnail
                          : undefined
                      }
                      // have to pass empty aria-label so tooltip title doesn't become the image accessible label
                      // and instead it uses the alt text
                      aria-label=""
                      alt={`${channelName} ${channelData.metadata.channel_dtype} for timestamp ${thumbnailRecord.metadata.timestamp}`}
                      style={{ margin: 'auto' }}
                    />
                  ) : isChannelImageSeries(channelData) ? (
                    <Badge
                      badgeContent={channelData.shape[0]}
                      max={Infinity}
                      color="primary"
                      sx={(theme) => ({
                        mt: 0.5,
                        '& .MuiBadge-badge': {
                          border: `2px solid ${theme.palette.background.paper}`,
                        },
                      })}
                    >
                      <Base64ImageThumbnail
                        base64Data={channelData.thumbnail}
                        // have to pass empty aria-label so tooltip title doesn't become the image accessible label
                        // and instead it uses the alt text
                        aria-label=""
                        alt={`${channelName} ${channelData.metadata.channel_dtype} for timestamp ${thumbnailRecord.metadata.timestamp}`}
                        style={{ margin: 'auto' }}
                      />
                    </Badge>
                  ) : (
                    <></>
                  )}
                </Tooltip>
              </ListItemButton>
            );
          })}
        </List>
      </Grid>
      <Grid size="auto">
        <TablePagination
          component="div"
          count={
            typeof thumbnailsCount !== 'undefined'
              ? maxShots > thumbnailsCount
                ? thumbnailsCount
                : maxShots
              : -1
          }
          onPageChange={(_event, page) => setPage(page)}
          page={page}
          rowsPerPage={resultsPerPage}
          labelRowsPerPage="Page size"
          onRowsPerPageChange={(event) => {
            setResultsPerPage(parseInt(event.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={
            maxShots === 50 ? [10, 25, 50] : [10, 25, 50, 100]
          }
          padding="none"
          size="small"
          sx={{
            width: thumbnailSelectorWidth,
            '.MuiTablePagination-toolbar': {
              flexWrap: 'wrap',
              padding: 0,
              paddingLeft: 1,
            },
            '.MuiTablePagination-spacer': {
              display: 'none',
            },
            '.MuiTablePagination-actions': {
              marginLeft: '0px !important',
            },
            '.MuiTablePagination-displayedRows': {
              margin: '5px 0',
              fontSize: '0.8rem',
              letterSpacing: 'unset',
            },
            '.MuiTablePagination-selectLabel': {
              margin: '5px 0',
              fontSize: '0.8rem',
              letterSpacing: 'unset',
            },
          }}
          slotProps={{
            select: {
              sx: {
                marginLeft: '0px',
                marginRight: '0px',
              },
            },
            actions: {
              nextButton: {
                size: 'small',
                sx: {
                  padding: 0,
                },
              },
              previousButton: {
                size: 'small',
                sx: {
                  padding: 0,
                },
              },
            },
          }}
        />
      </Grid>
    </Grid>
  );
};

export default ThumbnailSelector;
