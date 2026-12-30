import { HttpClient, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Scheme } from '@greyhoarder/domain/painting';
import type { SchemeRequest, SchemeResponse, SchemesResponse } from '@greyhoarder/protocol/painting';
import { firstValueFrom, type Observable } from 'rxjs';
import { SchemeDeletedError } from '../util/scheme-deleted.error';
import { SchemeNameTakenError } from '../util/scheme-name-taken.error';

/** Talks to `painting/schemes` on the server. */
@Injectable({ providedIn: 'root' })
export class HttpSchemesAdapter {
  private readonly http = inject(HttpClient);

  /** The signed-in user's schemes. */
  async list(): Promise<readonly Scheme[]> {
    const response = await firstValueFrom(this.http.get<SchemesResponse>('/api/painting/schemes'));

    return response.schemes;
  }

  /** Saves a new scheme. Rejects with `SchemeNameTakenError` when the user has one of that name. */
  add(content: Omit<Scheme, 'id'>): Promise<Scheme> {
    const request: SchemeRequest = content;

    return savedScheme(this.http.post<SchemeResponse>('/api/painting/schemes', request));
  }

  /**
   * Saves everything about a changed scheme. Rejects with `SchemeNameTakenError` when another one has the name, and with
   * `SchemeDeletedError` when it no longer exists.
   */
  update({ id, ...content }: Scheme): Promise<Scheme> {
    const request: SchemeRequest = content;

    return savedScheme(this.http.put<SchemeResponse>(`/api/painting/schemes/${encodeURIComponent(id)}`, request));
  }

  /** Deletes the scheme for good; its recipes stay. */
  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/painting/schemes/${encodeURIComponent(id)}`));
  }
}

async function savedScheme(response: Observable<SchemeResponse>): Promise<Scheme> {
  try {
    return (await firstValueFrom(response)).scheme;
  } catch (error) {
    if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Conflict) {
      throw new SchemeNameTakenError();
    }

    if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound) {
      throw new SchemeDeletedError();
    }

    throw error;
  }
}
