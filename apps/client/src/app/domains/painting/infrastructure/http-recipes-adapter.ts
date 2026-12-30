import { HttpClient, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Recipe, RecipeDraft } from '@greyhoarder/domain/painting';
import type { RecipeRequest, RecipeResponse, RecipesResponse } from '@greyhoarder/protocol/painting';
import { firstValueFrom, type Observable } from 'rxjs';
import { RecipeDeletedError } from '../util/recipe-deleted.error';
import { RecipeNameTakenError } from '../util/recipe-name-taken.error';

/** Talks to `painting/recipes` on the server. */
@Injectable({ providedIn: 'root' })
export class HttpRecipesAdapter {
  private readonly http = inject(HttpClient);

  /** The signed-in user's recipes. */
  async list(): Promise<readonly Recipe[]> {
    const response = await firstValueFrom(this.http.get<RecipesResponse>('/api/painting/recipes'));

    return response.recipes;
  }

  /** Saves a new recipe. Rejects with `RecipeNameTakenError` when the user has one of that name. */
  add(content: Omit<RecipeDraft, 'id'>): Promise<Recipe> {
    return savedRecipe(this.http.post<RecipeResponse>('/api/painting/recipes', toRequest(content)));
  }

  /**
   * Saves everything about a changed recipe. Rejects with `RecipeNameTakenError` when another one has the name, and with
   * `RecipeDeletedError` when it no longer exists.
   */
  update(recipe: RecipeDraft): Promise<Recipe> {
    const url = `/api/painting/recipes/${encodeURIComponent(recipe.id)}`;

    return savedRecipe(this.http.put<RecipeResponse>(url, toRequest(recipe)));
  }

  /** Deletes the recipe for good. */
  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/painting/recipes/${encodeURIComponent(id)}`));
  }
}

function toRequest({ name, steps }: Omit<RecipeDraft, 'id'>): RecipeRequest {
  return {
    name,
    steps: steps.map(({ technique, paint, mix, place, note }) => ({
      technique,
      paintId: paint?.id,
      mix: mix && { paintId: mix.paint.id, ratio: mix.ratio },
      place,
      note,
    })),
  };
}

async function savedRecipe(response: Observable<RecipeResponse>): Promise<Recipe> {
  try {
    return (await firstValueFrom(response)).recipe;
  } catch (error) {
    if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Conflict) {
      throw new RecipeNameTakenError();
    }

    if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound) {
      throw new RecipeDeletedError();
    }

    throw error;
  }
}
