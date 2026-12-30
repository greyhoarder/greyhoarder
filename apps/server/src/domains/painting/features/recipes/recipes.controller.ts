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
import { InvalidRecipeError } from '@greyhoarder/domain/painting';
import type { User } from '@greyhoarder/domain/users';
import {
  type RecipeResponse,
  recipeResponseSchema,
  type RecipesResponse,
  recipesResponseSchema,
} from '@greyhoarder/protocol/painting';
import { ZodSerializerDto } from 'nestjs-zod';
import { CurrentUser } from '../../../../shared/auth/current-user.decorator.js';
import { RecipeNameTakenError } from '../../models/errors/recipe-name-taken.error.js';
import { RecipeRequestDto } from './dtos/recipe-request.dto.js';
import { UnknownRecipeError } from './errors/unknown-recipe.error.js';
import { UnknownStepPaintError } from './errors/unknown-step-paint.error.js';
import { RecipesService } from './recipes.service.js';

/** The painting recipes of the signed-in user: list and open them (GET), add (POST), change (PUT) and delete (DELETE) one. */
@Controller('painting/recipes')
export class RecipesController {
  constructor(private readonly recipes: RecipesService) {}

  @Get()
  @ZodSerializerDto(recipesResponseSchema)
  async list(@CurrentUser() user: User): Promise<RecipesResponse> {
    return { recipes: await this.recipes.list(user.id) };
  }

  @Get(':id')
  @ZodSerializerDto(recipeResponseSchema)
  async find(@CurrentUser() user: User, @Param('id') id: string): Promise<RecipeResponse> {
    return { recipe: await answered(() => this.recipes.find(user.id, id)) };
  }

  @Post()
  @ZodSerializerDto(recipeResponseSchema)
  async add(@CurrentUser() user: User, @Body() body: RecipeRequestDto): Promise<RecipeResponse> {
    return { recipe: await answered(() => this.recipes.add(user.id, body)) };
  }

  @Put(':id')
  @ZodSerializerDto(recipeResponseSchema)
  async update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: RecipeRequestDto,
  ): Promise<RecipeResponse> {
    return { recipe: await answered(() => this.recipes.update(user.id, id, body)) };
  }

  @Delete(':id')
  @HttpCode(204)
  async delete(@CurrentUser() user: User, @Param('id') id: string): Promise<void> {
    await answered(() => this.recipes.delete(user.id, id));
  }
}

/** Turns the errors of recipes into answers; a recipe of another user does not exist. */
async function answered<T>(use: () => Promise<T>): Promise<T> {
  try {
    return await use();
  } catch (error) {
    if (error instanceof UnknownRecipeError) {
      throw new NotFoundException(error.message);
    }

    if (error instanceof RecipeNameTakenError) {
      throw new ConflictException(error.message);
    }

    if (error instanceof InvalidRecipeError || error instanceof UnknownStepPaintError) {
      throw new UnprocessableEntityException(error.message);
    }

    throw error;
  }
}
