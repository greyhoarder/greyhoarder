import { schemeRequestSchema } from '@greyhoarder/protocol/painting';
import { createZodDto } from 'nestjs-zod';

export class SchemeRequestDto extends createZodDto(schemeRequestSchema) {}
