import * as fs from 'fs';
import { http, HttpResponse } from 'msw/http';
import * as path from 'path';

export const serverHandlers = [
  http.get('/images/:recordId/:channelName', async () => {
    // Read the image from the file system using the "fs" module.
    const imageBlob = await fs.openAsBlob(
      path.resolve(__dirname, './image.png')
    );

    return new HttpResponse(imageBlob, {
      headers: {
        'Content-Type': 'image/png',
      },
      status: 200,
    });
  }),
  http.get('/images/float/:recordId/:channelName', async () => {
    // Read the image from the file system using the "fs" module.
    const imageBlob = await fs.openAsBlob(
      path.resolve(__dirname, './float_image.png')
    );

    return new HttpResponse(imageBlob, {
      headers: {
        'Content-Type': 'image/png',
      },
      status: 200,
    });
  }),
  http.get(
    '/image-series/:recordId/:channelName/frames/:frameIndex',
    async () => {
      // Read the image from the file system using the "fs" module.
      const imageBlob = await fs.openAsBlob(
        path.resolve(__dirname, './float_image.png')
      );

      return new HttpResponse(imageBlob, {
        headers: {
          'Content-Type': 'image/png',
        },
        status: 200,
      });
    }
  ),
  http.get('/images/colour_bar', async () => {
    // Read the image from the file system using the "fs" module.
    const imageBlob = await fs.openAsBlob(
      path.resolve(__dirname, './colourbar.png')
    );

    return new HttpResponse(imageBlob, {
      headers: {
        'Content-Type': 'image/png',
      },
      status: 200,
    });
  }),
];
