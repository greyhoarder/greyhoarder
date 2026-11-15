import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Put,
  StreamableFile,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { User } from '@greyhoarder/domain/users';
import {
  type BoxPhotoResponse,
  boxPhotoResponseSchema,
  type MiniPhotoResponse,
  miniPhotoResponseSchema,
} from '@greyhoarder/protocol/hoard';
import { ZodSerializerDto } from 'nestjs-zod';
import { CurrentUser } from '../../../../shared/auth/current-user.decorator.js';
import { InvalidPhotoError } from './errors/invalid-photo.error.js';
import { NotInHoardError } from './errors/not-in-hoard.error.js';
import { PhotoOnSprueError } from './errors/photo-on-sprue.error.js';
import { type PhotoImage, PhotosService } from './photos.service.js';

/** Turns the photo errors into answers; a mini or box of another user does not exist. */
async function answered<T>(change: () => Promise<T>): Promise<T> {
  try {
    return await change();
  } catch (error) {
    if (error instanceof NotInHoardError) {
      throw new NotFoundException(error.message);
    }

    if (error instanceof InvalidPhotoError || error instanceof PhotoOnSprueError) {
      throw new UnprocessableEntityException(error.message);
    }

    throw error;
  }
}

/** The bytes of a request with an image type; a request of another type arrives as no `Buffer`. */
function imageOf(body: Buffer): Buffer {
  if (!Buffer.isBuffer(body)) {
    throw new UnprocessableEntityException(new InvalidPhotoError().message);
  }

  return body;
}

function served(photo: PhotoImage | undefined): StreamableFile {
  if (photo === undefined) {
    throw new NotFoundException();
  }

  return new StreamableFile(photo.image, { type: `image/${photo.type}` });
}

/**
 * The photo of a mini or a box of the signed-in user's hoard: replace it with the request's body
 * (PUT), remove it (DELETE), or get it (GET; the address carries the photo's id, so it can be kept).
 */
@Controller('hoard')
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Put('minis/:id/photo')
  @ZodSerializerDto(miniPhotoResponseSchema)
  async setMiniPhoto(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: Buffer,
  ): Promise<MiniPhotoResponse> {
    return { mini: await answered(() => this.photos.setMiniPhoto(user.id, id, imageOf(body))) };
  }

  @Delete('minis/:id/photo')
  @ZodSerializerDto(miniPhotoResponseSchema)
  async removeMiniPhoto(@CurrentUser() user: User, @Param('id') id: string): Promise<MiniPhotoResponse> {
    return { mini: await answered(() => this.photos.removeMiniPhoto(user.id, id)) };
  }

  @Get('minis/:id/photo')
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async miniPhoto(@CurrentUser() user: User, @Param('id') id: string): Promise<StreamableFile> {
    return served(await this.photos.miniPhoto(user.id, id));
  }

  @Put('boxes/:id/photo')
  @ZodSerializerDto(boxPhotoResponseSchema)
  async setBoxPhoto(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: Buffer,
  ): Promise<BoxPhotoResponse> {
    return { box: await answered(() => this.photos.setBoxPhoto(user.id, id, imageOf(body))) };
  }

  @Delete('boxes/:id/photo')
  @ZodSerializerDto(boxPhotoResponseSchema)
  async removeBoxPhoto(@CurrentUser() user: User, @Param('id') id: string): Promise<BoxPhotoResponse> {
    return { box: await answered(() => this.photos.removeBoxPhoto(user.id, id)) };
  }

  @Get('boxes/:id/photo')
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async boxPhoto(@CurrentUser() user: User, @Param('id') id: string): Promise<StreamableFile> {
    return served(await this.photos.boxPhoto(user.id, id));
  }
}
