// @ts-check
/** @typedef {"spec" | "code" | "rework" | "reviewed" | "released"} TicketState */
/**
 * @typedef {Object} Ticket
 * @property {string} name
 * @property {number[]} parts
 * @property {number[]} bugs
 * @property {number[]} done
 * @property {TicketState} [state]
 * @property {number} [complexity]
 * @property {number} [rank]
 * @property {boolean} [ready]
 * @property {boolean} [failed]
 * @property {boolean} [returning]
 * @property {boolean} [dirty]
 * @property {boolean} [fix]
 * @property {number} [moved]
 */
/**
 * @typedef {Object} Tile
 * @property {string} [k]
 * @property {Ticket} [b]
 * @property {Ticket} [upper]
 * @property {number} [fire]
 * @property {boolean} [wire]
 * @property {number} [belt]
 * @property {number} [high]
 * @property {boolean} [lift]
 * @property {number} [reject]
 */
/**
 * @typedef {Object} Player
 * @property {number} id
 * @property {number} i
 * @property {number} dir
 * @property {number[]} xp
 * @property {number} timer
 * @property {number} [hat]
 * @property {number} [tool]
 * @property {boolean} [hold]
 * @property {Ticket} [b]
 * @property {string} [load]
 * @property {boolean} [routing]
 * @property {number} [pool]
 */
/**
 * @typedef {Object} Projection
 * @property {number} pad
 * @property {number} target
 * @property {number} [source]
 * @property {number} [since]
 * @property {number} [progress]
 * @property {boolean} [review]
 */
/**
 * @typedef {Object} Game
 * @property {Tile[]} tiles
 * @property {Projection[]} projections
 * @property {Player[]} p
 * @property {number} users
 * @property {number} bonus
 * @property {number} remaining
 * @property {number} cooldown
 * @property {number} peak
 * @property {number} version
 * @property {number} clock
 * @property {number[]} cpu
 * @property {number} credits
 * @property {number} level
 * @property {string} log
 * @property {number} serial
 * @property {string | null} [app]
 * @property {string} [last]
 * @property {string | null} [feature]
 * @property {number} [faults]
 * @property {boolean} [auto]
 * @property {boolean} [tests]
 * @property {boolean} [racks]
 * @property {number} [power]
 * @property {number} [load]
 * @property {() => number} [random]
 * @property {Record<number, number[]>} [skills]
 * @property {boolean} [automated]
 * @property {string} [caption]
 * @property {number} [lossPause]
 * @property {number} [elapsed]
 * @property {number} [restartAt]
 * @property {number} [saveVersion]
 */
export {};
