// @ts-check
/** @typedef {"spec" | "code" | "rework" | "reviewed" | "released"} TicketState */
/** @typedef {{ state?: TicketState, ready?: boolean, failed?: boolean, returning?: boolean, parts: number[], bugs: number[], done: number[] }} Ticket */

/** Ticket progress is independent of the tile or player carrying it.
 * @param {Ticket} ticket
 * @returns {TicketState}
 */
export function ticketState(ticket) {
  if (ticket.state) return ticket.state;
  if (ticket.ready) return "reviewed";
  if (!ticket.parts.length) return "code";
  return ticket.failed || ticket.returning ? "rework" : "spec";
}

/** @param {Ticket} ticket @returns {boolean} */
export function needsDevelopment(ticket) {
  return ticketState(ticket) === "spec" || ticketState(ticket) === "rework";
}

/** @param {Ticket} ticket @returns {boolean} */
export function needsReview(ticket) {
  return ticketState(ticket) === "code";
}

/** @param {Ticket} ticket @returns {boolean} */
export function isReturning(ticket) {
  return ticketState(ticket) === "rework";
}

/** @param {Ticket} ticket @returns {boolean} */
export function isReviewed(ticket) {
  return ticketState(ticket) === "reviewed";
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
