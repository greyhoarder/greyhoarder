import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Put,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InvalidSchemeError } from '@greyhoarder/domain/painting';
import type { User } from '@greyhoarder/domain/users';
import {
  type SchemeResponse,
  schemeResponseSchema,
  type SchemesResponse,
  schemesResponseSchema,
} from '@greyhoarder/protocol/painting';
import { ZodSerializerDto } from 'nestjs-zod';
import { CurrentUser } from '../../../../shared/auth/current-user.decorator.js';
import { SchemeNameTakenError } from '../../models/errors/scheme-name-taken.error.js';
import { SchemeRequestDto } from './dtos/scheme-request.dto.js';
import { UnknownSchemeError } from './errors/unknown-scheme.error.js';
import { UnknownAreaRecipeError } from './errors/unknown-area-recipe.error.js';
import { SchemesService } from './schemes.service.js';

/** The painting schemes of the signed-in user: list them (GET), add (POST), change (PUT) and delete (DELETE) one. */
@Controller('painting/schemes')
export class SchemesController {
  constructor(private readonly schemes: SchemesService) {}

  @Get()
  @ZodSerializerDto(schemesResponseSchema)
  async list(@CurrentUser() user: User): Promise<SchemesResponse> {
    return { schemes: await this.schemes.list(user.id) };
  }

  @Post()
  @ZodSerializerDto(schemeResponseSchema)
  async add(@CurrentUser() user: User, @Body() body: SchemeRequestDto): Promise<SchemeResponse> {
    return { scheme: await answered(() => this.schemes.add(user.id, body)) };
  }

  @Put(':id')
  @ZodSerializerDto(schemeResponseSchema)
  async update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: SchemeRequestDto,
  ): Promise<SchemeResponse> {
    return { scheme: await answered(() => this.schemes.update(user.id, id, body)) };
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@CurrentUser() user: User, @Param('id') id: string): Promise<void> {
    await answered(() => this.schemes.delete(user.id, id));
  }
}

/** Turns the errors of schemes into answers; a scheme of another user does not exist. */
async function answered<T>(use: () => Promise<T>): Promise<T> {
  try {
    return await use();
  } catch (error) {
    if (error instanceof UnknownSchemeError) {
      throw new NotFoundException(error.message);
    }

    if (error instanceof SchemeNameTakenError) {
      throw new ConflictException(error.message);
    }

    if (error instanceof InvalidSchemeError || error instanceof UnknownAreaRecipeError) {
      throw new UnprocessableEntityException(error.message);
    }

    throw error;
  }
}
