import { choiceIn, predictJs } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Original BitByBit JavaScript questions. Every predict-the-output question runs
 * on Node.js in `npm run verify:questions`, and the snippet shown is the script run.
 */
export const JS_QUESTIONS: QuestionInput[] = [
  // Variables & types --------------------------------------------------------
  predictJs({
    id: "js-typeof-null",
    topic: "js-basics",
    subtopic: "typeof",
    difficulty: 2,
    code: `console.log(typeof null, typeof [], typeof undefined);`,
    options: ["object object undefined", "null array undefined", "null object undefined", "object array undefined"],
    correct: 0,
    explanation:
      "typeof null is \"object\" (a historical bug kept for compatibility), and arrays are objects too. Use value === null and Array.isArray(value) for precise checks.",
    objective: "Know typeof's surprising results for null and arrays.",
    tags: ["typeof"],
  }),
  predictJs({
    id: "js-const-object",
    topic: "js-basics",
    subtopic: "const",
    difficulty: 2,
    code: `const user = { name: "Ana" };
user.name = "Ben";
console.log(user.name);`,
    options: ["Ben", "Ana", "Throws TypeError", "undefined"],
    correct: 0,
    explanation:
      "const stops the variable from being reassigned, but the object it points to can still change. Reassigning user = {} would throw; changing a property is fine. Object.freeze makes the object itself read-only.",
    objective: "Distinguish a const binding from an immutable value.",
    tags: ["const"],
  }),
  predictJs({
    id: "js-let-tdz",
    topic: "js-basics",
    subtopic: "hoisting",
    difficulty: 3,
    code: `console.log(typeof a);
console.log(b);
var a = 1;
let b = 2;`,
    options: ["Throws ReferenceError", "undefined\nundefined", "undefined\n2", "number\n2"],
    correct: 0,
    explanation:
      "typeof a is fine: var declarations are hoisted and start as undefined, so the first line prints \"undefined\". But let b is in its temporal dead zone until its declaration runs, so reading it throws ReferenceError and the program stops.",
    objective: "Know that let and const can't be used before their declaration.",
    tags: ["hoisting", "let", "TDZ"],
  }),

  // Equality & coercion ----------------------------------------------------
  predictJs({
    id: "js-loose-equality",
    topic: "js-equality",
    subtopic: "== vs ===",
    difficulty: 2,
    code: `console.log(0 == "", 0 === "", null == undefined);`,
    options: ["true false true", "false false true", "true false false", "false false false"],
    correct: 0,
    explanation:
      "== converts types before comparing: \"\" becomes 0, so 0 == \"\" is true. === never converts, so it's false. null == undefined is true by a special rule. Prefer === to avoid surprises.",
    objective: "Use === to avoid type coercion.",
    tags: ["==", "==="],
  }),
  predictJs({
    id: "js-plus-coercion",
    topic: "js-equality",
    subtopic: "coercion",
    difficulty: 2,
    code: `console.log(1 + "2", "3" - 1, "3" * "4");`,
    options: ["12 2 12", "3 2 12", "12 31 34", "3 2 34"],
    correct: 0,
    explanation:
      "+ with a string concatenates, so 1 + \"2\" is \"12\". - and * only work on numbers, so the strings are converted: \"3\" - 1 is 2 and \"3\" * \"4\" is 12.",
    objective: "Predict how + and other operators coerce strings.",
    tags: ["coercion"],
  }),
  predictJs({
    id: "js-nan-equality",
    topic: "js-equality",
    subtopic: "NaN",
    difficulty: 2,
    code: `const x = Number("abc");
console.log(x === NaN, Number.isNaN(x));`,
    options: ["false true", "true true", "false false", "true false"],
    correct: 0,
    explanation:
      "Number(\"abc\") is NaN, and NaN is the only value not equal to itself, so x === NaN is always false. Use Number.isNaN to check for it.",
    objective: "Test for NaN with Number.isNaN.",
    tags: ["NaN"],
  }),

  // Strings & templates ---------------------------------------------------
  predictJs({
    id: "js-template-literal",
    topic: "js-strings",
    subtopic: "template literals",
    difficulty: 1,
    code: "const items = 3;\nconsole.log(`You have ${items} item${items === 1 ? \"\" : \"s\"}`);",
    options: ["You have 3 items", "You have 3 item", "You have ${items} items", "You have 3 item${s}"],
    correct: 0,
    explanation:
      "Backtick strings evaluate any expression inside ${...}, including a conditional. Since items isn't 1, the suffix is \"s\".",
    objective: "Embed expressions in template literals.",
    tags: ["template literals"],
  }),
  predictJs({
    id: "js-string-methods",
    topic: "js-strings",
    subtopic: "methods",
    difficulty: 1,
    code: `const s = "  Bit By Bit ";
console.log(s.trim().toLowerCase().split(" ").length);`,
    options: ["3", "5", "4", "1"],
    correct: 0,
    explanation:
      "trim removes the outer spaces, leaving \"Bit By Bit\". Lowercasing doesn't change the word count, and splitting on single spaces gives 3 words.",
    objective: "Chain string methods to clean up input.",
    tags: ["trim", "split"],
  }),
  predictJs({
    id: "js-string-immutable",
    topic: "js-strings",
    subtopic: "immutability",
    difficulty: 2,
    code: `let word = "cat";
word[0] = "b";
console.log(word);`,
    options: ["cat", "bat", "Throws TypeError", "undefined"],
    correct: 0,
    explanation:
      "Strings are immutable. Outside strict mode, assigning to an index is silently ignored, so word is still \"cat\". Build a new string: \"b\" + word.slice(1).",
    objective: "Treat strings as immutable.",
    tags: ["immutability"],
  }),

  // Functions & scope ------------------------------------------------------
  predictJs({
    id: "js-default-params",
    topic: "js-functions",
    subtopic: "default parameters",
    difficulty: 1,
    code: `function greet(name = "friend") {
  return "Hi " + name;
}
console.log(greet(), greet(undefined), greet(null));`,
    options: ["Hi friend Hi friend Hi null", "Hi friend Hi undefined Hi null", "Hi friend Hi friend Hi friend", "Hi  Hi  Hi "],
    correct: 0,
    explanation:
      "Defaults apply only when the argument is missing or exactly undefined. null is a real value, so it's used as-is.",
    objective: "Know when default parameters apply.",
    tags: ["default parameters"],
  }),
  predictJs({
    id: "js-arrow-implicit-return",
    topic: "js-functions",
    subtopic: "arrow functions",
    difficulty: 2,
    code: `const a = (x) => x * 2;
const b = (x) => { x * 2 };
console.log(a(3), b(3));`,
    options: ["6 undefined", "6 6", "undefined 6", "Throws SyntaxError"],
    correct: 0,
    explanation:
      "An arrow function with an expression body returns that expression. With braces it's a block body, and without a return statement it returns undefined.",
    objective: "Know when arrow functions return implicitly.",
    tags: ["arrow functions"],
  }),
  predictJs({
    id: "js-block-scope",
    topic: "js-functions",
    subtopic: "scope",
    difficulty: 2,
    code: `let total = 1;
if (true) {
  let total = 10;
  total++;
}
console.log(total);`,
    options: ["1", "11", "10", "2"],
    correct: 0,
    explanation:
      "let is block-scoped. The inner total is a separate variable that exists only inside the braces, so the outer total stays 1.",
    objective: "Understand block scope for let and const.",
    tags: ["scope", "shadowing"],
  }),

  // Arrays -------------------------------------------------------------------
  predictJs({
    id: "js-sort-default",
    topic: "js-arrays",
    subtopic: "sort",
    difficulty: 3,
    code: `console.log([10, 9, 1, 100].sort().join(","));`,
    options: ["1,10,100,9", "1,9,10,100", "100,10,9,1", "9,10,100,1"],
    correct: 0,
    explanation:
      "Without a compare function, sort converts items to strings and sorts them alphabetically, so \"100\" comes before \"9\". Use .sort((a, b) => a - b) for numbers.",
    objective: "Pass a compare function when sorting numbers.",
    tags: ["sort", "gotcha"],
  }),
  predictJs({
    id: "js-map-filter-reduce",
    topic: "js-arrays",
    subtopic: "map/filter/reduce",
    difficulty: 2,
    code: `const total = [1, 2, 3, 4]
  .filter((n) => n % 2 === 0)
  .map((n) => n * 10)
  .reduce((sum, n) => sum + n, 0);
console.log(total);`,
    options: ["60", "100", "20", "40"],
    correct: 0,
    explanation: "filter keeps 2 and 4, map turns them into 20 and 40, and reduce adds them up starting from 0: 60.",
    objective: "Chain filter, map and reduce.",
    tags: ["map", "filter", "reduce"],
  }),
  predictJs({
    id: "js-spread-copy",
    topic: "js-arrays",
    subtopic: "copying",
    difficulty: 2,
    code: `const a = [1, 2];
const b = a;
const c = [...a];
b.push(3);
console.log(a.length, c.length);`,
    options: ["3 2", "2 2", "3 3", "2 3"],
    correct: 0,
    explanation:
      "b = a copies the reference, so pushing through b changes a. Spread [...a] creates a new array, so c keeps its own 2 items.",
    objective: "Copy arrays with spread instead of assignment.",
    tags: ["spread", "references"],
  }),

  // Objects -----------------------------------------------------------------
  predictJs({
    id: "js-destructuring-default",
    topic: "js-objects",
    subtopic: "destructuring",
    difficulty: 2,
    code: `const { name, role = "dev", ...rest } = { name: "Ana", level: 2, team: "web" };
console.log(name, role, Object.keys(rest).join("+"));`,
    options: ["Ana dev level+team", "Ana undefined level+team", "Ana dev name+level+team", "Ana dev "],
    correct: 0,
    explanation:
      "Destructuring pulls out name, gives role its default because it's missing, and ...rest collects the remaining properties into a new object.",
    objective: "Destructure objects with defaults and rest.",
    tags: ["destructuring"],
  }),
  predictJs({
    id: "js-object-equality",
    topic: "js-objects",
    subtopic: "equality",
    difficulty: 2,
    code: `const a = { x: 1 };
const b = { x: 1 };
console.log(a === b, JSON.stringify(a) === JSON.stringify(b));`,
    options: ["false true", "true true", "false false", "true false"],
    correct: 0,
    explanation:
      "Objects are compared by reference, so two separate objects are never ===, even with identical contents. Comparing JSON strings works for simple data, though key order matters.",
    objective: "Remember that objects compare by reference.",
    tags: ["equality", "references"],
  }),
  predictJs({
    id: "js-optional-chaining",
    topic: "js-objects",
    subtopic: "optional chaining",
    difficulty: 2,
    code: `const user = { profile: null };
console.log(user.profile?.city ?? "unknown");`,
    options: ["unknown", "null", "undefined", "Throws TypeError"],
    correct: 0,
    explanation:
      "?. stops and returns undefined if the left side is null or undefined, instead of throwing. ?? then supplies a fallback for null or undefined.",
    objective: "Read nested values safely with ?. and ??.",
    tags: ["?.", "??"],
  }),

  // Closures & this -----------------------------------------------------
  predictJs({
    id: "js-closure-counter",
    topic: "js-closures",
    subtopic: "closures",
    difficulty: 2,
    code: `function counter() {
  let n = 0;
  return () => ++n;
}
const a = counter();
const b = counter();
a();
a();
console.log(a(), b());`,
    options: ["3 1", "3 3", "1 1", "2 1"],
    correct: 0,
    explanation:
      "Each call to counter creates a new n, and the returned function keeps (closes over) its own n. a has been called three times; b only once.",
    objective: "Explain how closures keep private state.",
    tags: ["closures"],
  }),
  predictJs({
    id: "js-var-loop-closure",
    topic: "js-closures",
    subtopic: "loops",
    difficulty: 3,
    code: `const fns = [];
for (var i = 0; i < 3; i++) fns.push(() => i);
const gns = [];
for (let j = 0; j < 3; j++) gns.push(() => j);
console.log(fns.map((f) => f()).join(""), gns.map((g) => g()).join(""));`,
    options: ["333 012", "012 012", "333 333", "012 333"],
    correct: 0,
    explanation:
      "var creates one i shared by every iteration, and it's 3 by the time the functions run. let creates a fresh j for each iteration, so each function remembers its own value.",
    objective: "Use let in loops that create closures.",
    tags: ["var", "let", "closures"],
  }),
  predictJs({
    id: "js-this-detached",
    topic: "js-closures",
    subtopic: "this",
    difficulty: 3,
    code: `"use strict";
const cart = {
  items: 2,
  count() {
    return this.items;
  },
};
const count = cart.count;
console.log(count());`,
    options: ["Throws TypeError", "2", "undefined", "Throws ReferenceError"],
    correct: 0,
    explanation:
      "this depends on how a function is called. count() is called on its own, so in strict mode this is undefined, and reading undefined.items throws TypeError. Call it as cart.count() or bind it: cart.count.bind(cart).",
    objective: "Know that a detached method loses its this.",
    tags: ["this", "bind"],
  }),

  // Promises & async --------------------------------------------------------
  predictJs({
    id: "js-event-loop-order",
    topic: "js-async",
    subtopic: "event loop",
    difficulty: 3,
    code: `console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(() => console.log("C"));
console.log("D");`,
    options: ["A\nD\nC\nB", "A\nB\nC\nD", "A\nD\nB\nC", "A\nC\nD\nB"],
    correct: 0,
    explanation:
      "Synchronous code runs first (A, D). Then the microtask queue runs (promise callbacks: C) before the next macrotask (setTimeout: B), even with a 0 ms delay.",
    objective: "Order synchronous code, microtasks and timers.",
    tags: ["event loop", "microtasks"],
  }),
  predictJs({
    id: "js-async-returns-promise",
    topic: "js-async",
    subtopic: "async functions",
    difficulty: 2,
    code: `async function getAnswer() {
  return 42;
}
const result = getAnswer();
console.log(result instanceof Promise);
result.then((v) => console.log(v));`,
    options: ["true\n42", "false\n42", "42\n42", "true\nundefined"],
    correct: 0,
    explanation:
      "An async function always returns a Promise, even when it returns a plain value. Use await or .then to get the 42 out.",
    objective: "Know that async functions return promises.",
    tags: ["async", "Promise"],
  }),
  predictJs({
    id: "js-promise-all",
    topic: "js-async",
    subtopic: "Promise.all",
    difficulty: 2,
    code: `const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
Promise.all([wait(30, "slow"), wait(10, "fast")]).then((vals) => console.log(vals.join(",")));`,
    options: ["slow,fast", "fast,slow", "fast", "slow"],
    correct: 0,
    explanation:
      "Promise.all waits for every promise and returns the results in the same order as the input array, no matter which finished first.",
    objective: "Run promises in parallel with Promise.all.",
    tags: ["Promise.all"],
  }),

  // Errors -----------------------------------------------------------------
  predictJs({
    id: "js-try-finally",
    topic: "js-errors",
    subtopic: "finally",
    difficulty: 2,
    code: `function run() {
  try {
    throw new Error("boom");
  } catch (e) {
    return "caught " + e.message;
  } finally {
    console.log("cleanup");
  }
}
console.log(run());`,
    options: ["cleanup\ncaught boom", "caught boom\ncleanup", "caught boom", "Throws Error"],
    correct: 0,
    explanation:
      "The catch block decides the return value, but finally still runs before the function actually returns, so \"cleanup\" prints first.",
    objective: "Know that finally runs before the return completes.",
    tags: ["try", "finally"],
  }),
  predictJs({
    id: "js-undefined-property",
    topic: "js-errors",
    subtopic: "TypeError",
    difficulty: 1,
    code: `const settings = {};
console.log(settings.theme.color);`,
    options: ["Throws TypeError", "undefined", "Throws ReferenceError", "null"],
    correct: 0,
    explanation:
      "settings.theme is undefined, and reading a property of undefined throws TypeError. Use settings.theme?.color to get undefined instead.",
    objective: "Recognize the classic 'cannot read properties of undefined' error.",
    tags: ["TypeError"],
  }),
  choiceIn("javascript", {
    id: "js-unhandled-rejection",
    topic: "js-errors",
    subtopic: "async errors",
    difficulty: 2,
    type: "spot_bug",
    prompt: "This code is meant to log a friendly message if the request fails. Why doesn't the catch block run?",
    code: `try {
  fetch("/api/data").then((r) => r.json());
} catch (e) {
  console.log("Request failed");
}`,
    options: [
      "The promise rejects later, after try/catch has finished; await it or add .catch()",
      "fetch never throws errors",
      "catch blocks can't use console.log",
      "r.json() must be called before fetch",
    ],
    correct: 0,
    explanation:
      "try/catch only catches errors thrown synchronously inside it. The promise rejects asynchronously, after the try block is done. Use await inside an async function, or attach .catch() to the promise.",
    objective: "Handle promise rejections with await or .catch().",
    tags: ["async", "try/catch"],
    checks: [
      {
        kind: "stdout",
        program: `let caught = false;
try {
  Promise.reject(new Error("x")).then(() => {});
} catch (e) {
  caught = true;
}
process.on("unhandledRejection", () => console.log("sync catch ran: " + caught));`,
        expected: "sync catch ran: false",
      },
    ],
  }),
];
