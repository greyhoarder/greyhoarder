import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { OwnPaint, PaintPage } from '@greyhoarder/domain/painting';
import type {
  OwnPaintRequest,
  OwnPaintResponse,
  PaintSearchRequest,
  PaintSearchResponse,
} from '@greyhoarder/protocol/painting';
import { firstValueFrom } from 'rxjs';

/** Talks to `painting/paints` on the server. */
@Injectable({ providedIn: 'root' })
export class HttpPaintsAdapter {
  private readonly http = inject(HttpClient);

  /** The paints of the catalog and the user's own that match the text, the own ones first, from the offset on. */
  async search(text: string, offset: number): Promise<PaintPage> {
    const params = { search: text, offset } satisfies PaintSearchRequest;

    return firstValueFrom(this.http.get<PaintSearchResponse>('/api/painting/paints', { params }));
  }

  /** Saves a new paint of the user's own. */
  async add({ name, kind, hex }: Omit<OwnPaint, 'id'>): Promise<OwnPaint> {
    const request: OwnPaintRequest = { name, kind, hex };
    const response = await firstValueFrom(this.http.post<OwnPaintResponse>('/api/painting/paints', request));

    return response.paint;
  }

  /** Saves everything about a changed own paint, also in the saved recipes that use it. */
  async update({ id, name, kind, hex }: OwnPaint): Promise<OwnPaint> {
    const request: OwnPaintRequest = { name, kind, hex };

    const response = await firstValueFrom(
      this.http.put<OwnPaintResponse>(`/api/painting/paints/${encodeURIComponent(id)}`, request),
    );

    return response.paint;
  }

  /** Deletes an own paint for good; recipes that use it keep it as it is. */
  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/painting/paints/${encodeURIComponent(id)}`));
  }
}
