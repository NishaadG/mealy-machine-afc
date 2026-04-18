// src/automata/mealyMachine.js

export const STATES = {
  IDLE: 'q0_IDLE',
  HAS_TICKET: 'q1_HAS_TICKET',
  TRANSIT_TKT: 'q2_TRANSIT_TKT',
  TRANSIT_CARD: 'q3_TRANSIT_CARD',
  CARD_LOW_BAL: 'q4_LOW_BALANCE',
  TKT_ADJUST: 'q5_FARE_ADJUST',
  COMPLETED: 'q6_COMPLETED',
  ERROR: 'E1_ERROR_SINK'
};

export const INPUTS = {
  BUY_TKT: 'BUY_TICKET',
  TAP_CARD_IN: 'TAP_CARD_IN',
  SCAN_TKT_IN: 'SCAN_TKT_IN',
  SCAN_WRONG_ENTRY: 'SCAN_WRONG_ENTRY',
  SCAN_TKT_OUT: 'SCAN_TKT_OUT',
  SCAN_EXCEEDED: 'SCAN_EXCEEDED',
  TAP_CARD_OUT_OK: 'TAP_CARD_OUT_OK',
  TAP_CARD_OUT_LOW: 'TAP_CARD_OUT_LOW',
  RECHARGE: 'RECHARGE_CARD',
  PAY_SURCHARGE: 'PAY_SURCHARGE',
  TIMEOUT: 'TIMEOUT',
  INVALID_SCAN: 'INVALID_SCAN'
};

export const mealyMachine = {
  [STATES.IDLE]: {
    [INPUTS.BUY_TKT]: { nextState: STATES.HAS_TICKET, output: 'Ticket Generated. Valid 30 mins.' },
    [INPUTS.TAP_CARD_IN]: { nextState: STATES.TRANSIT_CARD, output: 'Card Read. Gate Opened.' }
    // No self-transition on IDLE. Invalid scans are ignored until active.
  },
  [STATES.HAS_TICKET]: {
    [INPUTS.SCAN_TKT_IN]: { nextState: STATES.TRANSIT_TKT, output: 'QR Verified. Gate Opened.' },
    [INPUTS.SCAN_WRONG_ENTRY]: { nextState: STATES.ERROR, output: 'Lock: Invalid source station.' },
    [INPUTS.TIMEOUT]: { nextState: STATES.ERROR, output: 'Lock: Ticket expired.' },
    [INPUTS.INVALID_SCAN]: { nextState: STATES.HAS_TICKET, output: 'Reject: Bad QR scan. Try again.' }
  },
  [STATES.TRANSIT_TKT]: {
    [INPUTS.SCAN_TKT_OUT]: { nextState: STATES.COMPLETED, output: 'QR Captured. Gate Opened.' },
    [INPUTS.SCAN_EXCEEDED]: { nextState: STATES.TKT_ADJUST, output: 'Lock: Destination exceeded.' },
    [INPUTS.TIMEOUT]: { nextState: STATES.ERROR, output: 'Alarm: Transit time exceeded.' },
    [INPUTS.INVALID_SCAN]: { nextState: STATES.TRANSIT_TKT, output: 'Reject: Bad QR scan. Try again.' }
  },
  [STATES.TRANSIT_CARD]: {
    [INPUTS.TAP_CARD_OUT_OK]: { nextState: STATES.COMPLETED, output: 'Fare Deducted. Gate Opened.' },
    [INPUTS.TAP_CARD_OUT_LOW]: { nextState: STATES.CARD_LOW_BAL, output: 'Lock: Insufficient Funds.' },
    [INPUTS.TIMEOUT]: { nextState: STATES.ERROR, output: 'Alarm: Transit time exceeded.' },
    [INPUTS.INVALID_SCAN]: { nextState: STATES.TRANSIT_CARD, output: 'Reject: Card read error. Try again.' }
  },
  [STATES.CARD_LOW_BAL]: {
    [INPUTS.RECHARGE]: { nextState: STATES.COMPLETED, output: 'Recharged & Deducted. Gate Opened.' },
    [INPUTS.INVALID_SCAN]: { nextState: STATES.CARD_LOW_BAL, output: 'Reject: Payment failed. Try again.' }
  },
  [STATES.TKT_ADJUST]: {
    [INPUTS.PAY_SURCHARGE]: { nextState: STATES.COMPLETED, output: 'Surcharge Paid. Gate Opened.' },
    [INPUTS.INVALID_SCAN]: { nextState: STATES.TKT_ADJUST, output: 'Reject: Payment failed. Try again.' }
  },
  [STATES.COMPLETED]: {},
  [STATES.ERROR]: {}
};

export const processTransition = (currentState, input) => {
  const transition = mealyMachine[currentState]?.[input];
  return transition ? transition : { nextState: currentState, output: 'System Reject: Input not valid here.' };
};