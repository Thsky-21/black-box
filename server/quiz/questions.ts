import "server-only";

// Qualifier questions. `answer` is the index (0 = A … 3 = D) of the correct option.
// Never import this from client code: the browser only receives text and options.
export type Question = { id: string; text: string; options: [string, string, string, string]; answer: number };

export const QUESTIONS: Question[] = [
  {
    id: "q01",
    text: "A Black Box has two inputs (A, B) and one output. It outputs 1 ONLY when BOTH A and B are 1. Which basic gate is inside?",
    options: ["OR Gate", "AND Gate", "NOT Gate", "XOR Gate"],
    answer: 1,
  },
  {
    id: "q02",
    text: "A Black Box has one input and one output. Whatever you put in (0 or 1), it flips it to the opposite value. What is inside?",
    options: ["AND Gate", "OR Gate", "NOT Gate (Inverter)", "Buffer"],
    answer: 2,
  },
  {
    id: "q03",
    text: "A 2-input Black Box outputs 1 when the two inputs are DIFFERENT (0,1 or 1,0), and 0 when they are the SAME (0,0 or 1,1). Which gate is this?",
    options: ["AND Gate", "NAND Gate", "XOR Gate", "NOR Gate"],
    answer: 2,
  },
  {
    id: "q04",
    text: "You pass a signal '1' through two NOT gates connected one after another inside a Black Box. What comes out at the end?",
    options: ["0", "1", "Alternates between 0 and 1", "No output"],
    answer: 1,
  },
  {
    id: "q05",
    text: "A Black Box takes two inputs A and B. If A = 1 and B = 0, what is the output of an OR gate followed by a NOT gate (a NOR gate)?",
    options: ["1", "0", "Undefined", "Depends on clock"],
    answer: 1,
  },
  {
    id: "q06",
    text: "Look at this Black Box rule:\nInput 2 → Output 5\nInput 4 → Output 9\nInput 7 → Output 15\nWhat will the output be if Input = 10?",
    options: ["19", "20", "21", "25"],
    answer: 2,
  },
  {
    id: "q07",
    text: "Look at this Black Box rule:\nInput 'CAT' → Output 3\nInput 'HELLO' → Output 5\nInput 'BLACKBOX' → Output 8\nWhat will the output be for Input 'LOGIC'?",
    options: ["4", "5", "6", "10"],
    answer: 1,
  },
  {
    id: "q08",
    text: "A Black Box converts decimal numbers into 4-bit binary. You enter 5 and get '0101'. You enter 9 and get '1001'. What comes out when you enter 12?",
    options: ["1010", "1100", "1110", "0110"],
    answer: 1,
  },
  {
    id: "q09",
    text: "A Black Box takes a 4-bit binary number and shifts every bit one step to the LEFT (adding a 0 on the right). For example, '0011' (3) becomes '0110' (6). What does shifting left by 1 bit do to any positive number?",
    options: ["Adds 1 to it", "Multiplies it by 2", "Divides it by 2", "Subtracts 2 from it"],
    answer: 1,
  },
  {
    id: "q10",
    text: "A simple Black Box contains a 9 V battery connected to a single 3 Ω resistor. Using Ohm's Law (V = I × R), how much current flows through the resistor?",
    options: ["27 A", "3 A", "6 A", "0.33 A"],
    answer: 1,
  },
  {
    id: "q11",
    text: "Two identical 10 Ω resistors are connected end-to-end (in SERIES) inside a Black Box. What is the total resistance across the box?",
    options: ["5 Ω", "10 Ω", "20 Ω", "100 Ω"],
    answer: 2,
  },
  {
    id: "q12",
    text: "Two identical 10 Ω resistors are connected side-by-side (in PARALLEL) inside a Black Box. What is the total equivalent resistance?",
    options: ["5 Ω", "10 Ω", "20 Ω", "1 Ω"],
    answer: 0,
  },
  {
    id: "q13",
    text: "An LED inside a Black Box lights up ONLY when current flows from its longer leg (Anode) to its shorter leg (Cathode). If you connect the battery backward, what happens?",
    options: ["It glows brighter", "It glows a different colour", "It stays OFF (blocks current)", "It blinks rapidly"],
    answer: 2,
  },
  {
    id: "q14",
    text: "A Black Box contains a sensor that outputs 0 V in complete darkness and 5 V in bright sunlight. Which real-world component is most likely inside?",
    options: ["Temperature sensor (Thermistor)", "Light Dependent Resistor (LDR / Photodiode)", "Ultrasonic distance sensor", "Buzzer"],
    answer: 1,
  },
  {
    id: "q15",
    text: "A Black Box acts as a simple counter. Every time you press a button (send a pulse), the number on its display increases by 1. If it starts at 0 and you press the button 13 times, what is the binary output?",
    options: ["1011", "1101", "1110", "1001"],
    answer: 1,
  },
  {
    id: "q16",
    text: "A Black Box has 3 switches (A, B, C) and 1 bulb. The bulb turns ON if AT LEAST TWO switches are ON. If A = 1, B = 0, and C = 1, is the bulb ON or OFF?",
    options: ["ON (1)", "OFF (0)", "Blinking", "Cannot be determined"],
    answer: 0,
  },
  {
    id: "q17",
    text: "A Black Box takes two inputs and works as a 'NAND' gate (which is simply an AND gate followed by a NOT gate). When is the ONLY time a NAND gate outputs 0?",
    options: ["When both inputs are 0", "When both inputs are 1", "When inputs are different", "Never"],
    answer: 1,
  },
  {
    id: "q18",
    text: "Look at this sequence coming out of a Black Box every second: 1, 1, 2, 3, 5, 8, 13, … What is the next number?",
    options: ["18", "20", "21", "26"],
    answer: 2,
  },
  {
    id: "q19",
    text: "A Black Box has 4 input wires and 1 output wire. Inside is a selector switch (Multiplexer) that connects ONLY ONE input wire to the output at a time. How many control/select bits are needed to choose among 4 wires?",
    options: ["1 bit", "2 bits", "3 bits", "4 bits"],
    answer: 1,
  },
  {
    id: "q20",
    text: "You want to test a mystery 2-input logic gate inside a Black Box (inputs A and B). What is the MINIMUM number of input combinations you must test to know its complete truth table?",
    options: ["2", "3", "4", "8"],
    answer: 2,
  },
];

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
