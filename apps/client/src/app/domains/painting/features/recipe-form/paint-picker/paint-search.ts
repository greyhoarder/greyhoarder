import { computed, inject, Injectable, linkedSignal, resource, signal } from '@angular/core';
import type { PaintPage } from '@greyhoarder/domain/painting';
import { HttpPaintsAdapter } from '../../../infrastructure/http-paints-adapter';

/** Which paints of a search the server is asked for. */
interface PaintRequest {
  readonly text: string;
  /** How many paints of the search are already listed. */
  readonly offset: number;
}

interface PaintAnswer {
  readonly offset: number;
  readonly page: PaintPage;
}

/** The search of the paint picker: what was typed and the paints found for it so far. */
@Injectable()
export class PaintSearch {
  private readonly adapter = inject(HttpPaintsAdapter);

  /** As the user typed it. */
  readonly query = signal('');
  /** What the server is asked for, nothing without a text; another text starts with the first paints again. */
  private readonly request = linkedSignal<PaintRequest | undefined>(() => {
    const text = this.query().trim();

    return text === '' ? undefined : { text, offset: 0 };
  });
  readonly isSearching = computed(() => this.request() !== undefined);

  private readonly answer = resource({
    params: () => this.request(),
    loader: async ({ params: { text, offset } }) => ({
      offset,
      page: await this.adapter.search(text, offset),
    }),
  });
  /** The server has not answered the search yet; false while only more paints are missing. */
  readonly isLoadingFirst = computed(() => this.answer.isLoading() && this.request()?.offset === 0);
  readonly hasFailed = computed(() => this.answer.error() !== undefined && this.request()?.offset === 0);
  /** The paints already listed stay; scrolling on asks for the others again. */
  readonly haveMoreFailed = computed(() => this.answer.error() !== undefined && !this.hasFailed());
  /**
   * Every paint of the search so far. The paints of the last search stay while the next one runs, so the
   * list does not flicker while typing.
   */
  readonly page = linkedSignal<PaintAnswer | 'none' | undefined, PaintPage | undefined>({
    source: () => {
      if (!this.isSearching()) {
        return 'none';
      }

      return this.answer.hasValue() ? this.answer.value() : undefined;
    },
    computation: (answer, previous) => {
      const listed = previous?.value;

      if (answer === 'none') {
        return undefined;
      }

      if (answer === undefined || listed === undefined || answer.offset === 0) {
        return answer?.page ?? listed;
      }

      return { ...answer.page, paints: [...listed.paints, ...answer.page.paints] };
    },
  });

  /** Asks for the next paints, unless every paint is listed or an answer is still missing. */
  takeInMore(): void {
    const page = this.page();

    if (!this.answer.isLoading() && page !== undefined && page.paints.length < page.total) {
      this.request.update((request) => request && { ...request, offset: page.paints.length });
    }
  }

  /** Asks for the first paints of the search again, after one of the user's own changed. */
  startAgain(): void {
    this.request.update((request) => request && { ...request, offset: 0 });
  }
}
