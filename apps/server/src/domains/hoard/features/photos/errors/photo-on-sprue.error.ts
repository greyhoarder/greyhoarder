/** Minis on the sprue have no photo; their box stands for them (docs/use-cases/add-photos.md). */
export class PhotoOnSprueError extends Error {
  constructor() {
    super('A mini on the sprue has no photo.');
    this.name = 'PhotoOnSprueError';
  }
}
