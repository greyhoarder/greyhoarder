import { recipeRequestSchema } from '@greyhoarder/protocol/painting';
import { createZodDto } from 'nestjs-zod';

export class RecipeRequestDto extends createZodDto(recipeRequestSchema) {}
