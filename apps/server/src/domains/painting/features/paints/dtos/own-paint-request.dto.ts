import { ownPaintRequestSchema } from '@greyhoarder/protocol/painting';
import { createZodDto } from 'nestjs-zod';

export class OwnPaintRequestDto extends createZodDto(ownPaintRequestSchema) {}
