// @ts-check
/** @typedef {"spec" | "code" | "rework" | "reviewed" | "released"} TicketState */
/** @typedef {{ state?: TicketState, ready?: boolean, failed?: boolean, returning?: boolean, parts: number[], bugs: number[], done: number[] }} Ticket */

/** Ticket progress is independent of the tile or player carrying it.
 * @param {Ticket} ticket
 * @returns {TicketState}
 */
export function ticketState(ticket) {
  return ticket.state ?? (ticket.ready ? "reviewed" : ticket.failed ? "rework" : ticket.parts.length ? "spec" : "code");
}

/** @param {Ticket} ticket @param {number} skill @param {boolean} [fromParts] */
export function completeDevelopment(ticket, skill, fromParts = true) {
  if (fromParts) ticket.parts.shift();
  else ticket.bugs.splice(ticket.bugs.indexOf(skill), 1);
  ticket.done.push(skill);
  if (!ticket.parts.length) {
    ticket.returning = false;
    ticket.state = "code";
  }
}

/** @param {Ticket} ticket @param {number[]} found @returns {boolean} */
export function rejectTicket(ticket, found) {
  if (!found.length) return false;
  ticket.parts.push(...new Set(found));
  ticket.bugs = ticket.bugs.filter((skill) => !found.includes(skill));
  ticket.ready = false;
  ticket.failed = true;
  ticket.returning = true;
  ticket.state = "rework";
  return true;
}

/** @param {Ticket} ticket */
export function approveTicket(ticket) {
  ticket.ready = true;
  ticket.failed = false;
  ticket.returning = false;
  ticket.state = "reviewed";
}

/** @param {Ticket} ticket */
export function markReleased(ticket) {
  ticket.state = "released";
}
