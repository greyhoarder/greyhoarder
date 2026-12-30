import { paintSearchRequestSchema } from '@greyhoarder/protocol/painting';
import { createZodDto } from 'nestjs-zod';

export class PaintSearchRequestDto extends createZodDto(paintSearchRequestSchema) {}
