import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InvalidPaintError } from '@greyhoarder/domain/painting';
import type { User } from '@greyhoarder/domain/users';
import {
  type OwnPaintResponse,
  ownPaintResponseSchema,
  type PaintSearchResponse,
  paintSearchResponseSchema,
} from '@greyhoarder/protocol/painting';
import { ZodSerializerDto } from 'nestjs-zod';
import { CurrentUser } from '../../../../shared/auth/current-user.decorator.js';
import { OwnPaintRequestDto } from './dtos/own-paint-request.dto.js';
import { PaintSearchRequestDto } from './dtos/paint-search-request.dto.js';
import { UnknownPaintError } from './errors/unknown-paint.error.js';
import { PaintsService } from './paints.service.js';

/**
 * The paints the signed-in user can paint with: search the catalog and their own (GET), and add
 * (POST), change (PUT) or delete (DELETE) one of their own.
 */
@Controller('painting/paints')
export class PaintsController {
  constructor(private readonly paints: PaintsService) {}

  @Get()
  @ZodSerializerDto(paintSearchResponseSchema)
  async search(@CurrentUser() user: User, @Query() query: PaintSearchRequestDto): Promise<PaintSearchResponse> {
    return { paints: await this.paints.search(user.id, { text: query.search, kind: query.kind }) };
  }

  @Post()
  @ZodSerializerDto(ownPaintResponseSchema)
  async add(@CurrentUser() user: User, @Body() body: OwnPaintRequestDto): Promise<OwnPaintResponse> {
    return { paint: await answered(() => this.paints.add(user.id, body)) };
  }

  @Put(':id')
  @ZodSerializerDto(ownPaintResponseSchema)
  async update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: OwnPaintRequestDto,
  ): Promise<OwnPaintResponse> {
    return { paint: await answered(() => this.paints.update(user.id, id, body)) };
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@CurrentUser() user: User, @Param('id') id: string): Promise<void> {
    await answered(() => this.paints.delete(user.id, id));
  }
}

/** Turns the errors of own paints into answers; a paint of another user does not exist. */
async function answered<T>(change: () => Promise<T>): Promise<T> {
  try {
    return await change();
  } catch (error) {
    if (error instanceof UnknownPaintError) {
      throw new NotFoundException(error.message);
    }

    if (error instanceof InvalidPaintError) {
      throw new UnprocessableEntityException(error.message);
    }

    throw error;
  }
}
