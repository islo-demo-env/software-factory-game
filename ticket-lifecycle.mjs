/** Ticket progress is independent of the tile or player carrying it. */
export function ticketState(ticket) {
  return ticket.state ?? (ticket.ready ? "reviewed" : ticket.failed ? "rework" : ticket.parts.length ? "spec" : "code");
}

export function completeDevelopment(ticket, skill, fromParts = true) {
  if (fromParts) ticket.parts.shift();
  else ticket.bugs.splice(ticket.bugs.indexOf(skill), 1);
  ticket.done.push(skill);
  if (!ticket.parts.length) {
    ticket.returning = false;
    ticket.state = "code";
  }
}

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

export function approveTicket(ticket) {
  ticket.ready = true;
  ticket.failed = false;
  ticket.returning = false;
  ticket.state = "reviewed";
}

export function markReleased(ticket) {
  ticket.state = "released";
}
