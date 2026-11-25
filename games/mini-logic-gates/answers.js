// Moved to server/answers/mini-logic-gates.ts at integration. Never import from index.js/content.js.
// table: Y for ABC = 000,001,…,111 as an 8-character string.
// expr:  the client sends "<truth table of the typed expression>:<number of letters used>";
//        any equivalent expression with 4 letters or fewer is accepted.
export const ANSWERS = {
  table: '10111000',
  expr: ['10111000:4', '10111000:3', '10111000:2', '10111000:1'],
};
