import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { hasStatus, isUnreachable } from '../http/http-status';

/** Why the server did not save or delete something, for the user; refusals a page knows better it words itself. */
export function saveFailureReason(cause: unknown): string {
  if (isUnreachable(cause)) {
    return "Can't reach the server.";
  }

  if (hasStatus(cause, HttpStatusCode.Unauthorized)) {
    return 'You are signed out.';
  }

  // Maybe only one of several minis, or a faction or part they were to get.
  if (hasStatus(cause, HttpStatusCode.NotFound)) {
    return 'Something was deleted in the meantime.';
  }

  return isRefusal(cause) ? 'The server did not accept it.' : 'Something went wrong on the server.';
}

function isRefusal(cause: unknown): boolean {
  return (
    cause instanceof HttpErrorResponse &&
    cause.status >= HttpStatusCode.BadRequest &&
    cause.status < HttpStatusCode.InternalServerError
  );
}
