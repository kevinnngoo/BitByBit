import { predictJs } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Batch 2 of original BitByBit JavaScript questions: brings every skill to six
 * questions. Each one runs on Node.js in `npm run verify:questions`.
 */
export const JS_QUESTIONS_2: QuestionInput[] = [
  // Variables & types --------------------------------------------------------
  predictJs({
    id: "js-float-precision",
    topic: "js-basics",
    subtopic: "numbers",
    difficulty: 2,
    code: `console.log(0.1 + 0.2 === 0.3, (0.1 + 0.2).toFixed(2));`,
    options: ["true 0.30", "false 0.3", "false 0.30", "true 0.3"],
    correct: 2,
    explanation:
      "JavaScript numbers are binary floating point, so 0.1 + 0.2 is 0.30000000000000004. toFixed(2) rounds for display and returns a string, \"0.30\". For money, count in whole cents.",
    objective: "Expect floating-point rounding errors and format with toFixed.",
    tags: ["number", "toFixed"],
  }),
  predictJs({
    id: "js-typeof-array",
    topic: "js-basics",
    subtopic: "typeof",
    difficulty: 1,
    code: `console.log(typeof [], Array.isArray([]));`,
    options: ["array true", "object true", "object false", "array false"],
    correct: 1,
    explanation: "Arrays are objects, so typeof says \"object\". Use Array.isArray to check for an array.",
    objective: "Check for arrays with Array.isArray.",
    tags: ["typeof", "Array.isArray"],
  }),
  predictJs({
    id: "js-const-reassign",
    topic: "js-basics",
    subtopic: "const",
    difficulty: 1,
    code: `const limit = 1;
limit = 2;
console.log(limit);`,
    options: ["2", "1", "Throws TypeError", "Throws SyntaxError"],
    correct: 2,
    explanation:
      "Reassigning a const binding throws \"TypeError: Assignment to constant variable\" when that line runs. (Mutating an object stored in a const is still allowed.)",
    objective: "Know that const bindings can't be reassigned.",
    tags: ["const"],
  }),

  // Equality & coercion ------------------------------------------------------
  predictJs({
    id: "js-null-undefined-equality",
    topic: "js-equality",
    subtopic: "null / undefined",
    difficulty: 2,
    code: `console.log(null == undefined, null === undefined);`,
    options: ["true true", "false false", "false true", "true false"],
    correct: 3,
    explanation:
      "Loose equality treats null and undefined as equal to each other (and to nothing else), so `x == null` checks for both. Strict equality also compares types, which differ.",
    objective: "Know how null and undefined compare.",
    tags: ["null", "undefined"],
  }),
  predictJs({
    id: "js-string-comparison",
    topic: "js-equality",
    subtopic: "string comparison",
    difficulty: 2,
    code: `console.log("10" < "9", 10 < 9);`,
    options: ["true false", "false false", "false true", "true true"],
    correct: 0,
    explanation:
      "Two strings compare character by character: \"1\" comes before \"9\", so \"10\" < \"9\". Numbers compare by value. Convert input with Number() before comparing.",
    objective: "Know that strings compare lexicographically.",
    tags: ["comparison", "strings"],
  }),
  predictJs({
    id: "js-empty-array-truthy",
    topic: "js-equality",
    subtopic: "truthiness",
    difficulty: 3,
    code: `console.log(Boolean([]), [] == false);`,
    options: ["false true", "true false", "true true", "false false"],
    correct: 2,
    explanation:
      "Every object, including an empty array, is truthy. But == converts [] to a primitive: \"\", then 0, and false is also 0, so they're loosely equal. Check arr.length instead, and prefer ===.",
    objective: "Know that empty arrays are truthy yet loosely equal to false.",
    tags: ["truthiness", "coercion"],
  }),

  // Strings & templates ------------------------------------------------------
  predictJs({
    id: "js-slice-negative",
    topic: "js-strings",
    subtopic: "slice",
    difficulty: 1,
    code: `const s = "javascript";
console.log(s.slice(-6), s.slice(0, 4));`,
    options: ["script java", "ascript java", "script javas", "Throws RangeError"],
    correct: 0,
    explanation: "A negative start counts from the end: the last 6 characters are \"script\". slice(0, 4) takes indexes 0 to 3.",
    objective: "Slice strings with negative indexes.",
    tags: ["slice"],
  }),
  predictJs({
    id: "js-pad-start",
    topic: "js-strings",
    subtopic: "padStart",
    difficulty: 1,
    code: `console.log(String(7).padStart(3, "0"));`,
    options: ["700", "7", "007", "0007"],
    correct: 2,
    explanation: "padStart(3, \"0\") adds zeros to the front until the string is 3 characters long. Handy for times and IDs.",
    objective: "Pad strings with padStart.",
    tags: ["padStart"],
  }),
  predictJs({
    id: "js-replace-vs-replaceall",
    topic: "js-strings",
    subtopic: "replace",
    difficulty: 2,
    code: `console.log("a-b-c".replace("-", "+"), "a-b-c".replaceAll("-", "+"));`,
    options: ["a+b+c a+b+c", "a+b-c a+b+c", "a+b-c a+b-c", "a-b+c a+b+c"],
    correct: 1,
    explanation: "With a string pattern, replace changes only the first match. replaceAll (or a regex with the g flag) changes every match.",
    objective: "Use replaceAll to change every match.",
    tags: ["replace", "replaceAll"],
  }),

  // Functions & scope --------------------------------------------------------
  predictJs({
    id: "js-function-declaration-hoisting",
    topic: "js-functions",
    subtopic: "hoisting",
    difficulty: 2,
    code: `console.log(double(4));

function double(n) {
  return n * 2;
}`,
    options: ["Throws ReferenceError", "undefined", "Throws TypeError", "8"],
    correct: 3,
    explanation: "Function declarations are hoisted with their body, so you can call them before the line where they're written.",
    objective: "Know that function declarations are hoisted.",
    tags: ["hoisting"],
  }),
  predictJs({
    id: "js-arrow-not-hoisted",
    topic: "js-functions",
    subtopic: "hoisting",
    difficulty: 2,
    code: `console.log(triple(2));

const triple = (n) => n * 3;`,
    options: ["6", "Throws ReferenceError", "undefined", "Throws TypeError"],
    correct: 1,
    explanation:
      "An arrow function in a const is just a value assigned to a variable. Before that line runs, triple is in the temporal dead zone, so reading it throws ReferenceError.",
    objective: "Know that function expressions in const aren't usable before their line.",
    tags: ["hoisting", "TDZ"],
  }),
  predictJs({
    id: "js-rest-parameters",
    topic: "js-functions",
    subtopic: "rest parameters",
    difficulty: 2,
    code: `function sum(...nums) {
  return nums.reduce((a, b) => a + b, 0);
}
console.log(sum(), sum(1, 2, 3));`,
    options: ["undefined 6", "0 6", "Throws TypeError", "NaN 6"],
    correct: 1,
    explanation:
      "...nums collects all arguments into a real array, empty if there are none. reduce with a starting value of 0 returns 0 for an empty array instead of throwing.",
    objective: "Collect arguments with rest parameters.",
    tags: ["rest", "reduce"],
  }),

  // Arrays -------------------------------------------------------------------
  predictJs({
    id: "js-slice-vs-splice",
    topic: "js-arrays",
    subtopic: "splice",
    difficulty: 2,
    code: `const a = [1, 2, 3, 4];
const b = a.slice(1, 3);
const c = a.splice(1, 2);
console.log(b.join(), c.join(), a.join());`,
    options: ["2,3 2,3 1,2,3,4", "2,3 2,3 1,4", "2,3 2 1,3,4", "2 2,3 1,4"],
    correct: 1,
    explanation:
      "slice(1, 3) copies indexes 1 and 2 without changing a. splice(1, 2) removes 2 items starting at index 1 from a itself and returns them, leaving [1, 4].",
    objective: "Tell non-mutating slice from mutating splice.",
    tags: ["slice", "splice"],
  }),
  predictJs({
    id: "js-find-vs-filter",
    topic: "js-arrays",
    subtopic: "find",
    difficulty: 1,
    code: `const nums = [5, 12, 8, 130];
console.log(nums.find((n) => n > 10), nums.filter((n) => n > 10).length, nums.find((n) => n > 500));`,
    options: ["12 2 undefined", "[12, 130] 2 null", "12 2 -1", "130 2 undefined"],
    correct: 0,
    explanation: "find returns the first matching element, or undefined when nothing matches. filter returns an array of every match.",
    objective: "Choose between find and filter.",
    tags: ["find", "filter"],
  }),
  predictJs({
    id: "js-includes-nan",
    topic: "js-arrays",
    subtopic: "includes",
    difficulty: 3,
    code: `console.log([NaN].includes(NaN), [NaN].indexOf(NaN));`,
    options: ["false -1", "true 0", "false 0", "true -1"],
    correct: 3,
    explanation:
      "indexOf uses ===, and NaN === NaN is false, so it never finds NaN. includes uses SameValueZero, which treats NaN as equal to itself.",
    objective: "Know that includes can find NaN but indexOf can't.",
    tags: ["includes", "NaN"],
  }),

  // Objects ------------------------------------------------------------------
  predictJs({
    id: "js-object-key-order",
    topic: "js-objects",
    subtopic: "key order",
    difficulty: 3,
    code: `const o = { b: 1, 2: "x", a: 2, 1: "y" };
console.log(Object.keys(o).join());`,
    options: ["b,2,a,1", "1,2,a,b", "1,2,b,a", "a,b,1,2"],
    correct: 2,
    explanation:
      "Integer-like keys come first, in ascending order. Other string keys follow in insertion order. Use a Map when you need exact insertion order for any key.",
    objective: "Know how object keys are ordered.",
    tags: ["Object.keys"],
  }),
  predictJs({
    id: "js-spread-shallow",
    topic: "js-objects",
    subtopic: "spread",
    difficulty: 2,
    code: `const a = { n: 1, tags: ["x"] };
const b = { ...a };
b.n = 2;
b.tags.push("y");
console.log(a.n, a.tags.length);`,
    options: ["2 2", "1 1", "1 2", "2 1"],
    correct: 2,
    explanation:
      "Spread makes a shallow copy: b gets its own n, but b.tags points at the same array as a.tags. Use structuredClone(a) for a deep copy.",
    objective: "Know that object spread copies one level deep.",
    tags: ["spread", "shallow copy"],
  }),
  predictJs({
    id: "js-delete-property",
    topic: "js-objects",
    subtopic: "delete / in",
    difficulty: 1,
    code: `const user = { name: "Ana", age: 30 };
delete user.age;
console.log("age" in user, user.age);`,
    options: ["true undefined", "false undefined", "false null", "Throws TypeError"],
    correct: 1,
    explanation: "delete removes the property entirely, so \"age\" in user is false and reading it gives undefined. (Setting it to undefined would keep the key.)",
    objective: "Remove properties with delete and check with in.",
    tags: ["delete", "in"],
  }),

  // Closures & this ----------------------------------------------------------
  predictJs({
    id: "js-closure-private-state",
    topic: "js-closures",
    subtopic: "private state",
    difficulty: 2,
    code: `function makeAccount() {
  let balance = 0;
  return {
    deposit(n) {
      balance += n;
      return balance;
    },
  };
}
const a = makeAccount();
const b = makeAccount();
a.deposit(10);
console.log(a.deposit(5), b.deposit(1));`,
    options: ["16 16", "15 1", "5 1", "15 16"],
    correct: 1,
    explanation:
      "Each call to makeAccount creates a new balance variable, and each returned object closes over its own. Nothing outside can touch balance except through deposit.",
    objective: "Use closures to keep private, per-instance state.",
    tags: ["closure"],
  }),
  predictJs({
    id: "js-arrow-this",
    topic: "js-closures",
    subtopic: "arrow this",
    difficulty: 3,
    code: `const counter = {
  count: 0,
  bump() {
    [1, 2].forEach(() => {
      this.count++;
    });
    return this.count;
  },
};
console.log(counter.bump());`,
    options: ["0", "NaN", "Throws TypeError", "2"],
    correct: 3,
    explanation:
      "Arrow functions don't have their own this: they use the this of the surrounding method, which is counter. A regular function callback would get undefined as this instead.",
    objective: "Know that arrow functions inherit this.",
    tags: ["this", "arrow functions"],
  }),
  predictJs({
    id: "js-bind",
    topic: "js-closures",
    subtopic: "bind",
    difficulty: 2,
    code: `const dog = {
  name: "Rex",
  speak() {
    return this.name + " barks";
  },
};
const speak = dog.speak.bind({ name: "Max" });
console.log(speak());`,
    options: ["Rex barks", "undefined barks", "Max barks", "Throws TypeError"],
    correct: 2,
    explanation: "bind returns a new function whose this is fixed to the object you pass, whatever object the method came from.",
    objective: "Fix this with bind.",
    tags: ["bind", "this"],
  }),

  // Promises & async ---------------------------------------------------------
  predictJs({
    id: "js-await-yields",
    topic: "js-async",
    subtopic: "await",
    difficulty: 2,
    code: `async function main() {
  console.log("1");
  await null;
  console.log("3");
}
main();
console.log("2");`,
    options: ["1\n3\n2", "2\n1\n3", "1\n2\n3", "1\n2"],
    correct: 2,
    explanation:
      "An async function runs synchronously until its first await. await pauses it and lets the caller continue, so \"2\" prints before the rest of main resumes.",
    objective: "Know that await hands control back to the caller.",
    tags: ["async", "await"],
  }),
  predictJs({
    id: "js-then-chain-catch",
    topic: "js-async",
    subtopic: "catch",
    difficulty: 3,
    code: `Promise.resolve(1)
  .then((n) => n + 1)
  .then((n) => {
    throw new Error("x" + n);
  })
  .catch((e) => e.message)
  .then((m) => console.log(m));`,
    options: ["x1", "x2", "Error: x2", "Throws Error"],
    correct: 1,
    explanation:
      "Each then passes its return value along. The throw rejects the chain, catch handles it and returns the message, and the chain carries on with that value.",
    objective: "Follow values and errors through a promise chain.",
    tags: ["then", "catch"],
  }),
  predictJs({
    id: "js-promise-race",
    topic: "js-async",
    subtopic: "Promise.race",
    difficulty: 2,
    code: `const slow = new Promise((resolve) => setTimeout(() => resolve("slow"), 50));
const fast = new Promise((resolve) => setTimeout(() => resolve("fast"), 10));
Promise.race([slow, fast]).then(console.log);`,
    options: ["slow", "fast\nslow", "fast", "[ 'slow', 'fast' ]"],
    correct: 2,
    explanation:
      "Promise.race settles with whichever promise settles first. A common use is a timeout: race a request against a timer that rejects.",
    objective: "Use Promise.race to take the first result.",
    tags: ["Promise.race"],
  }),

  // Errors -------------------------------------------------------------------
  predictJs({
    id: "js-error-instanceof",
    topic: "js-errors",
    subtopic: "TypeError",
    difficulty: 1,
    code: `try {
  null.length;
} catch (e) {
  console.log(e instanceof TypeError, e.name);
}`,
    options: ["true TypeError", "false ReferenceError", "true ReferenceError", "false null"],
    correct: 0,
    explanation: "Reading a property of null or undefined throws a TypeError. instanceof and name let you check which kind of error you caught.",
    objective: "Identify the error type you've caught.",
    tags: ["TypeError", "instanceof"],
  }),
  predictJs({
    id: "js-custom-error",
    topic: "js-errors",
    subtopic: "custom errors",
    difficulty: 2,
    code: `class ValidationError extends Error {
  constructor(field) {
    super(field + " is required");
    this.name = "ValidationError";
  }
}
try {
  throw new ValidationError("email");
} catch (e) {
  console.log(e.name + ": " + e.message);
}`,
    options: ["Error: email is required", "ValidationError: email", "ValidationError: email is required", "email is required"],
    correct: 2,
    explanation:
      "super(message) sets message, and setting name makes the error identify itself. Without that line, name would still be \"Error\".",
    objective: "Write a custom error class.",
    tags: ["Error", "class"],
  }),
  predictJs({
    id: "js-json-parse-error",
    topic: "js-errors",
    subtopic: "JSON.parse",
    difficulty: 2,
    code: `const user = JSON.parse("{name: 'Ana'}");
console.log(user.name);`,
    options: ["Ana", "undefined", "Throws TypeError", "Throws SyntaxError"],
    correct: 3,
    explanation:
      "JSON is stricter than JavaScript: keys and strings need double quotes. JSON.parse throws SyntaxError on invalid input, so wrap parsing of outside data in try/catch.",
    objective: "Handle invalid JSON from JSON.parse.",
    tags: ["JSON", "SyntaxError"],
  }),
];
