import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/api/index.js';
import { UserDeletingListener } from './features/owner/listeners/user-deleting.listener.js';
import { PaintsController } from './features/paints/paints.controller.js';
import { PaintsService } from './features/paints/paints.service.js';
import { RecipesController } from './features/recipes/recipes.controller.js';
import { RecipesService } from './features/recipes/recipes.service.js';
import { SchemesController } from './features/schemes/schemes.controller.js';
import { SchemesService } from './features/schemes/schemes.service.js';
import { MongoPaintingRepository } from './infrastructure/painting-repository/mongo-painting-repository.js';
import { OwnPaintDbo, OwnPaintSchema } from './infrastructure/painting-repository/schemas/mongo-own-paint-schema.js';
import { RecipeDbo, RecipeSchema } from './infrastructure/painting-repository/schemas/mongo-recipe-schema.js';
import { SchemeDbo, SchemeSchema } from './infrastructure/painting-repository/schemas/mongo-scheme-schema.js';
import { PaintingRepository } from './ports/painting-repository.js';

/** Each user's painting recipes, schemes and own paints, and the search for paints. Depends only on `catalog`, for its paints. */
@Module({
  imports: [
    CatalogModule,
    MongooseModule.forFeature([
      { name: OwnPaintDbo.name, schema: OwnPaintSchema },
      { name: RecipeDbo.name, schema: RecipeSchema },
      { name: SchemeDbo.name, schema: SchemeSchema },
    ]),
  ],
  controllers: [PaintsController, RecipesController, SchemesController],
  providers: [
    PaintsService,
    RecipesService,
    SchemesService,
    UserDeletingListener,
    { provide: PaintingRepository, useClass: MongoPaintingRepository },
  ],
})
export class PaintingModule {}
