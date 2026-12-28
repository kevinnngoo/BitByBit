import { fillJs, predictJs } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Beginner JavaScript, batch 1 (December 2026). Each explanation gives the rule, applies it to
 * this code, and says why the most tempting wrong answer is wrong.
 */
export const JS_QUESTIONS_2: QuestionInput[] = [
  // Variables & types --------------------------------------------------------
  predictJs({
    id: "js-let-reassign", topic: "js-basics", subtopic: "let", difficulty: 1,
    code: `let score = 10;
score = score + 5;
console.log(score);`,
    options: ["15", "10", "105", "Throws TypeError"], correct: 0,
    explanation: "The right side is worked out first, then stored under the name on the left: 10 + 5 is 15. let allows a variable to get a new value. You'd see TypeError if score had been declared with const.",
    objective: "Use let for values that change.", tags: ["let", "assignment"],
  }),
  predictJs({
    id: "js-const-reassign", topic: "js-basics", subtopic: "const", difficulty: 1,
    code: `const limit = 5;
limit = 10;
console.log(limit);`,
    options: ["Throws TypeError", "10", "5", "undefined"], correct: 0,
    explanation: "A const variable can't be given a new value, so the second line throws TypeError and console.log never runs. JavaScript doesn't quietly keep the 5. Use const by default, and let when you know the value will change.",
    objective: "Know that const variables can't be reassigned.", tags: ["const"],
  }),
  predictJs({
    id: "js-undefined-declared", topic: "js-basics", subtopic: "undefined", difficulty: 1,
    code: `let name;
console.log(name);
name = "Ana";
console.log(name);`,
    options: ["undefined\nAna", "null\nAna", "Throws ReferenceError", "\nAna"], correct: 0,
    explanation: "A variable that's declared but not given a value holds undefined, JavaScript's word for \"nothing here yet\". null is different: you only get it if someone puts it there. ReferenceError is for names that were never declared.",
    objective: "Know that a variable without a value is undefined.", tags: ["undefined"],
  }),
  predictJs({
    id: "js-typeof-basic", topic: "js-basics", subtopic: "typeof", difficulty: 1,
    code: `console.log(typeof 5, typeof "5", typeof 5.5, typeof true);`,
    options: ["number string number boolean", "integer string float boolean", "number number number boolean", "number string float boolean"], correct: 0,
    explanation: "JavaScript has one number type for ordinary whole and decimal numbers, so 5 and 5.5 are both \"number\". There's no integer or float as in Java or Python. The quotes make \"5\" a string, even though it looks like a number.",
    objective: "Know that whole and decimal numbers share one type.", tags: ["typeof"],
  }),
  predictJs({
    id: "js-division-remainder", topic: "js-basics", subtopic: "operators", difficulty: 1,
    code: `console.log(7 / 2, 7 % 2, Math.floor(7 / 2));`,
    options: ["3.5 1 3", "3 1 3", "3.5 0.5 3", "3.5 1 4"], correct: 0,
    explanation: "/ keeps the decimals, so 7 / 2 is 3.5, not 3 as in Java. % gives what's left over: 7 is 3 twos with 1 remaining. Math.floor rounds down to a whole number, which turns 3.5 into 3.",
    objective: "Use / for division, % for the remainder and Math.floor for whole numbers.", tags: ["operators"],
  }),
  predictJs({
    id: "js-copy-value", topic: "js-basics", subtopic: "assignment", difficulty: 1,
    code: `let a = 1;
let b = a;
b = 5;
console.log(a, b);`,
    options: ["1 5", "5 5", "1 1", "5 1"], correct: 0,
    explanation: "let b = a copies the number a holds at that moment. After that the two are independent, so changing b leaves a at 1. Numbers, strings and booleans all copy this way. Arrays and objects don't: those are shared.",
    objective: "Know that numbers and strings are copied on assignment.", tags: ["assignment"],
  }),
  predictJs({
    id: "js-float-sum", topic: "js-basics", subtopic: "numbers", difficulty: 2,
    code: `console.log(0.1 + 0.2 === 0.3);
console.log((0.1 + 0.2).toFixed(2));`,
    options: ["false\n0.30", "true\n0.30", "false\n0.3", "true\n0.3"], correct: 0,
    explanation: "Computers store most decimals as very close approximations, so 0.1 + 0.2 comes out as 0.30000000000000004, not exactly 0.3. toFixed(2) rounds to two decimals and returns the text 0.30. For money, count in whole cents.",
    objective: "Don't compare decimal results with ===.", tags: ["numbers", "floating point"],
  }),

  // Equality & coercion ------------------------------------------------------
  predictJs({
    id: "js-strict-types", topic: "js-equality", subtopic: "===", difficulty: 1,
    code: `console.log(5 === 5, 5 === "5");`,
    options: ["true false", "true true", "false false", "false true"], correct: 0,
    explanation: "=== is true only when both the type and the value match. 5 and \"5\" look alike, but one is a number and the other is a string, so the second is false. == would convert the string first and say true.",
    objective: "Know that === compares type as well as value.", tags: ["==="],
  }),
  predictJs({
    id: "js-input-concat", topic: "js-equality", subtopic: "coercion", difficulty: 1,
    code: `const typed = "5";
console.log(typed + 1);
console.log(Number(typed) + 1);`,
    options: ["51\n6", "6\n6", "51\n51", "Throws TypeError"], correct: 0,
    explanation: "Text from a form is always a string. With + and a string on either side, JavaScript joins instead of adding, giving 51. Number(typed) turns the text into the number 5 first, so + adds and you get 6.",
    objective: "Convert typed text with Number() before adding.", tags: ["Number", "coercion"],
  }),
  predictJs({
    id: "js-truthy-basic", topic: "js-equality", subtopic: "truthiness", difficulty: 1,
    code: `console.log(Boolean(""), Boolean("no"), Boolean(0), Boolean(7));`,
    options: ["false true false true", "false false false true", "true true false true", "false true true true"], correct: 0,
    explanation: "In a condition, a few values count as false: \"\", 0, null, undefined and NaN (plus false itself). Nearly everything else counts as true, including the text \"no\", because JavaScript doesn't read what it means.",
    objective: "Memorize the short list of falsy values.", tags: ["truthiness"],
  }),
  predictJs({
    id: "js-empty-array-truthy", topic: "js-equality", subtopic: "truthiness", difficulty: 2,
    code: `const cart = [];
if (cart) {
  console.log("has items");
}
console.log(cart.length > 0);`,
    options: ["has items\nfalse", "false", "has items\ntrue", "true"], correct: 0,
    explanation: "Every array counts as true, even an empty one, so if (cart) only asks whether cart exists. Check cart.length > 0 to ask whether anything is in it. (Python treats empty lists as false, which makes this easy to mix up.)",
    objective: "Test for an empty array with .length.", tags: ["arrays", "truthiness"],
  }),

  // Conditionals & loops -----------------------------------------------------------
  predictJs({
    id: "js-else-if-order", topic: "js-control", subtopic: "else if", difficulty: 1,
    code: `const temp = 35;
if (temp > 20) {
  console.log("warm");
} else if (temp > 30) {
  console.log("hot");
} else {
  console.log("cold");
}`,
    options: ["warm", "hot", "warm\nhot", "cold"], correct: 0,
    explanation: "The chain is checked from the top, and only the first branch that's true runs. 35 > 20 is true, so it prints warm and skips the rest, even though 35 > 30 is true as well. Put the strictest test first.",
    objective: "Order if / else if tests from strictest to loosest.", tags: ["if", "else if"],
  }),
  predictJs({
    id: "js-and-or", topic: "js-control", subtopic: "logic", difficulty: 1,
    code: `const age = 16;
const withParent = true;
console.log(age >= 18 && withParent);
console.log(age >= 18 || withParent);`,
    options: ["false\ntrue", "true\ntrue", "false\nfalse", "true\nfalse"], correct: 0,
    explanation: "&& (and) needs both sides to be true. || (or) needs only one. 16 >= 18 is false, so && gives false. withParent is true, and that's enough for ||.",
    objective: "Use && when both must hold and || when one is enough.", tags: ["&&", "||"],
  }),
  predictJs({
    id: "js-for-basic", topic: "js-control", subtopic: "for", difficulty: 1,
    code: `let out = "";
for (let i = 0; i < 4; i++) {
  out += i;
}
console.log(out);`,
    options: ["0123", "1234", "01234", "6"], correct: 0,
    explanation: "i starts at 0 and the loop runs while i < 4, so i is 0, 1, 2 and 3. That's four turns. out is a string, so += joins each number as text. 6 would be the sum, if out had started as the number 0.",
    objective: "Read a for loop's start, condition and step.", tags: ["for"],
  }),
  fillJs({
    id: "js-loop-last-item", topic: "js-control", subtopic: "for", difficulty: 1, type: "spot_bug",
    prompt: "This loop should print a, b and c, but it also prints undefined. Which condition fixes it?",
    code: `const items = ["a", "b", "c"];
for (let i = 0; ____; i++) {
  console.log(items[i]);
}`,
    options: ["i < items.length", "i <= items.length", "i < items.length - 1", "i <= 3"], correct: 0, expected: "a\nb\nc",
    explanation: "Three items sit at positions 0, 1 and 2, so i must stay below the length, 3. With <=, the loop also reads items[3], which is undefined. Subtracting 1 while using < goes too far the other way and misses c.",
    objective: "Loop over an array with i < array.length.", tags: ["for", "off by one"],
  }),
  predictJs({
    id: "js-while-double", topic: "js-control", subtopic: "while", difficulty: 1,
    code: `let n = 1;
while (n < 10) {
  n = n * 2;
}
console.log(n);`,
    options: ["16", "8", "10", "9"], correct: 0,
    explanation: "The condition is checked before each turn. n goes 1, 2, 4, 8. Since 8 < 10, the loop runs once more and n becomes 16. Now 16 < 10 is false, so it stops. The value that ends the loop is the one you see, not the last one that passed.",
    objective: "Trace a while loop one turn at a time.", tags: ["while"],
  }),
  predictJs({
    id: "js-for-of-sum", topic: "js-control", subtopic: "for...of", difficulty: 1,
    code: `let total = 0;
for (const price of [5, 10, 20]) {
  total += price;
}
console.log(total);`,
    options: ["35", "3", "20", "0"], correct: 0,
    explanation: "for...of gives you each value in turn, so price is 5, then 10, then 20, and total adds them up to 35. A result of 3 (0 + 1 + 2) would mean adding the positions instead of the prices.",
    objective: "Loop over an array's values with for...of.", tags: ["for...of"],
  }),
  predictJs({
    id: "js-for-in-vs-of", topic: "js-control", subtopic: "for...of", difficulty: 2,
    code: `const out = [];
for (const x in ["a", "b"]) out.push(x);
for (const x of ["a", "b"]) out.push(x);
console.log(out.join(" "));`,
    options: ["0 1 a b", "a b a b", "a b 0 1", "0 1 0 1"], correct: 0,
    explanation: "for...in goes over the keys, which for an array are its positions: 0 and 1. for...of goes over the values: a and b. For arrays you nearly always want for...of. Keep for...in for the keys of plain objects.",
    objective: "Use for...of for values; for...in gives keys.", tags: ["for...in", "for...of"],
  }),
  predictJs({
    id: "js-break-continue", topic: "js-control", subtopic: "break", difficulty: 2,
    code: `const out = [];
for (let i = 1; i <= 6; i++) {
  if (i === 2) continue;
  if (i === 5) break;
  out.push(i);
}
console.log(out.join(","));`,
    options: ["1,3,4", "1,3,4,6", "1", "1,2,3,4"], correct: 0,
    explanation: "continue skips the rest of this turn, so 2 is left out but the loop goes on. break ends the whole loop at 5, so 6 is never reached. 1,3,4,6 would mean break only skipped one number, which is continue's job.",
    objective: "Use continue to skip one turn and break to stop the loop.", tags: ["break", "continue"],
  }),
  predictJs({
    id: "js-assign-in-if", topic: "js-control", subtopic: "comparisons", difficulty: 2,
    code: `let role = "guest";
if (role = "admin") {
  console.log("Welcome, " + role);
} else {
  console.log("No access");
}`,
    options: ["Welcome, admin", "No access", "Welcome, guest", "Throws TypeError"], correct: 0,
    explanation: "A single = stores a value. Here it sets role to \"admin\", and the if then tests that non-empty string, which counts as true. JavaScript doesn't warn you, so everyone gets in. Compare with role === \"admin\".",
    objective: "Compare with ===; a single = in an if is a bug.", tags: ["assignment", "==="],
  }),
  predictJs({
    id: "js-ternary", topic: "js-control", subtopic: "ternary", difficulty: 1,
    code: `const count = 1;
const label = count === 1 ? "item" : "items";
console.log(count + " " + label);`,
    options: ["1 item", "1 items", "1 true", "2 items"], correct: 0,
    explanation: "condition ? a : b gives a when the condition is true and b when it isn't. count === 1 is true, so label is \"item\". It's a short if/else that produces a value, which makes it handy for small choices like this one.",
    objective: "Choose between two values with condition ? a : b.", tags: ["ternary"],
  }),
  predictJs({
    id: "js-switch-fallthrough", topic: "js-control", subtopic: "switch", difficulty: 3,
    code: `const size = "S";
switch (size) {
  case "S":
    console.log("small");
  case "M":
    console.log("medium");
    break;
  default:
    console.log("other");
}`,
    options: ["small\nmedium", "small", "small\nmedium\nother", "medium"], correct: 0,
    explanation: "A switch jumps to the matching case and keeps running until it meets a break, even into the next case. Case \"S\" has no break, so medium prints too, and the break there stops it before default. End each case with break.",
    objective: "End every switch case with break or return.", tags: ["switch"],
  }),

  // Strings & templates ----------------------------------------------------------
  predictJs({
    id: "js-string-length-index", topic: "js-strings", subtopic: "indexing", difficulty: 1,
    code: `const word = "code";
console.log(word.length, word[0], word[word.length - 1]);`,
    options: ["4 c e", "4 c undefined", "3 c e", "4 o e"], correct: 0,
    explanation: "Positions start at 0, so word[0] is c. The word has 4 letters at positions 0 to 3, which makes length - 1 the last one, e. word[word.length] would be one step past the end, and that's undefined.",
    objective: "Read the last character with length - 1.", tags: ["length", "indexing"],
  }),
  predictJs({
    id: "js-string-result-lost", topic: "js-strings", subtopic: "methods", difficulty: 1,
    code: `let name = "ana";
name.toUpperCase();
console.log(name);`,
    options: ["ana", "ANA", "Ana", "undefined"], correct: 0,
    explanation: "String methods return a new string and never change the original. toUpperCase() makes \"ANA\", but nothing stores it, so name stays \"ana\". Keep the result with name = name.toUpperCase().",
    objective: "Store the result of a string method, or it's lost.", tags: ["methods", "immutability"],
  }),
  fillJs({
    id: "js-template-syntax", topic: "js-strings", subtopic: "template literals", difficulty: 1,
    prompt: "Which value makes this print: Hi Ana!",
    code: `const name = "Ana";
const text = ____;
console.log(text);`,
    options: ["`Hi ${name}!`", "\"Hi ${name}!\"", "`Hi {name}!`", "`Hi name!`"], correct: 0, expected: "Hi Ana!",
    explanation: "A template literal needs backticks around the text and ${ } around each value. In ordinary quotes, ${name} prints exactly as typed. Without the $, the braces are plain text as well.",
    objective: "Put values into text with backticks and ${ }.", tags: ["template literals"],
  }),
  predictJs({
    id: "js-includes-case", topic: "js-strings", subtopic: "searching", difficulty: 1,
    code: `const email = "Ana@Example.com";
console.log(email.includes("@"), email.includes("example"));`,
    options: ["true false", "true true", "false false", "3 -1"], correct: 0,
    explanation: "includes answers true or false, and upper and lower case must match. \"@\" is there, but \"example\" isn't, because the email has a capital E. Use email.toLowerCase().includes(\"example\") to ignore case. (indexOf is the one that returns positions.)",
    objective: "Search text with includes, and watch for case.", tags: ["includes"],
  }),
  predictJs({
    id: "js-split-join", topic: "js-strings", subtopic: "split", difficulty: 2,
    code: `const tags = "js,css,html".split(",");
console.log(tags.length, tags.join(" + "));`,
    options: ["3 js + css + html", "11 js + css + html", "3 js,css,html", "3 js + css + html + "], correct: 0,
    explanation: "split cuts a string into an array wherever it finds the separator, giving three items. join does the reverse, putting its separator between items but not after the last one. 11 is the number of characters in the original text.",
    objective: "Turn text into an array with split, and back with join.", tags: ["split", "join"],
  }),
  predictJs({
    id: "js-slice-string", topic: "js-strings", subtopic: "slice", difficulty: 2,
    code: `const file = "photo.png";
console.log(file.slice(0, 5), file.slice(-3));`,
    options: ["photo png", "photo. png", "photo .png", "hoto. png"], correct: 0,
    explanation: "slice(start, end) stops before end, so slice(0, 5) takes positions 0 to 4: photo. A negative start counts from the end, so slice(-3) takes the last three characters: png. The dot, at position 5, is in neither.",
    objective: "Use slice(start, end), where end isn't included.", tags: ["slice"],
  }),

  // Functions & scope ---------------------------------------------------------------
  predictJs({
    id: "js-return-basic", topic: "js-functions", subtopic: "return", difficulty: 1,
    code: `function double(n) {
  return n * 2;
}
const result = double(4);
console.log(result + 1);`,
    options: ["9", "8", "10", "undefined"], correct: 0,
    explanation: "return hands a value back to wherever the function was called, so double(4) stands for 8. result holds 8, and 8 + 1 is 9. It would be undefined only if you logged the result of a function that had no return.",
    objective: "Use a function's return value in later code.", tags: ["return"],
  }),
  predictJs({
    id: "js-missing-return", topic: "js-functions", subtopic: "return", difficulty: 1,
    code: `function add(a, b) {
  const sum = a + b;
}
console.log(add(2, 3));`,
    options: ["undefined", "5", "null", "Throws ReferenceError"], correct: 0,
    explanation: "The function works out 5 and stores it in sum, but never returns it. A function without a return gives back undefined. Working something out inside a function isn't enough: write return a + b to pass it on.",
    objective: "Return the result, or the caller gets undefined.", tags: ["return", "undefined"],
  }),
  predictJs({
    id: "js-missing-argument", topic: "js-functions", subtopic: "parameters", difficulty: 1,
    code: `function area(w, h) {
  return w * h;
}
console.log(area(3, 4), area(3));`,
    options: ["12 NaN", "12 0", "12 3", "Throws TypeError"], correct: 0,
    explanation: "JavaScript doesn't complain when you leave out an argument. The missing h is undefined, and 3 * undefined is NaN, \"not a number\". Seeing NaN usually means a value was missing or wasn't a number. A default, h = w, would avoid it.",
    objective: "Know that missing arguments are undefined, not errors.", tags: ["parameters", "NaN"],
  }),
  predictJs({
    id: "js-call-vs-reference", topic: "js-functions", subtopic: "calling", difficulty: 1,
    code: `const sayHi = () => "hi";
console.log(typeof sayHi, typeof sayHi());`,
    options: ["function string", "string string", "function function", "string function"], correct: 0,
    explanation: "Without parentheses, sayHi is the function itself, a value you can pass around. With (), it runs and gives back \"hi\", a string. This is why you write button.onclick = save, not save(), when the function should run later.",
    objective: "Tell the function itself apart from calling it.", tags: ["functions", "calling"],
  }),
  fillJs({
    id: "js-arrow-write", topic: "js-functions", subtopic: "arrow functions", difficulty: 1, type: "choose_implementation",
    prompt: "Which arrow function returns a number squared?",
    code: `const square = ____;
console.log(square(5));`,
    options: ["(n) => n * n", "(n) => { n * n }", "(n) -> n * n", "n * n => n"], correct: 0, expected: "25",
    explanation: "With no braces, an arrow function returns the expression after =>. Add braces and you have a normal body, which needs its own return, so the second one gives undefined. JavaScript's arrow is =>. The -> belongs to other languages, such as Java.",
    objective: "Write short arrow functions as (x) => expression.", tags: ["arrow functions"],
  }),
  predictJs({
    id: "js-local-variable", topic: "js-functions", subtopic: "scope", difficulty: 2,
    code: `let x = 1;
function change() {
  let x = 99;
}
change();
console.log(x);`,
    options: ["1", "99", "undefined", "Throws SyntaxError"], correct: 0,
    explanation: "let inside the function creates a new, separate x that exists only there. The outer x isn't touched. Without the inner let, x = 99 would change the outer variable and you'd see 99. One word makes the difference.",
    objective: "Know that let inside a function makes a new variable.", tags: ["scope", "let"],
  }),
  predictJs({
    id: "js-early-return", topic: "js-functions", subtopic: "return", difficulty: 2,
    code: `function check(age) {
  if (age < 18) return "too young";
  console.log("checked");
  return "ok";
}
console.log(check(15));`,
    options: ["too young", "checked\ntoo young", "checked\nok", "too young\nok"], correct: 0,
    explanation: "return ends the function straight away. For 15, it leaves on the first line, so \"checked\" is never logged and the second return isn't reached. Dealing with special cases first like this keeps the main code free of nested ifs.",
    objective: "Use an early return to deal with special cases first.", tags: ["return"],
  }),

  // Arrays --------------------------------------------------------------------------
  predictJs({
    id: "js-array-index", topic: "js-arrays", subtopic: "indexing", difficulty: 1,
    code: `const colors = ["red", "green", "blue"];
console.log(colors[1], colors.length, colors[3]);`,
    options: ["green 3 undefined", "red 3 blue", "green 3 blue", "Throws RangeError"], correct: 0,
    explanation: "Positions start at 0, so colors[1] is green and the last item is colors[2]. Reading past the end doesn't throw an error in JavaScript; you just get undefined. That can hide off-by-one mistakes.",
    objective: "Know that reading past an array's end gives undefined.", tags: ["indexing"],
  }),
  predictJs({
    id: "js-push-returns", topic: "js-arrays", subtopic: "push", difficulty: 2,
    code: `const nums = [1, 2];
const result = nums.push(3);
console.log(result, nums.length);`,
    options: ["3 3", "1,2,3 3", "undefined 3", "3 2"], correct: 0,
    explanation: "push adds to the end of the array itself and returns the new length, 3, not the array. So nums = nums.push(4) is a bug: it replaces your array with a number. Call push on its own line.",
    objective: "Know that push changes the array and returns its length.", tags: ["push"],
  }),
  predictJs({
    id: "js-map-basic", topic: "js-arrays", subtopic: "map", difficulty: 1,
    code: `const nums = [1, 2, 3];
const doubled = nums.map((n) => n * 2);
console.log(doubled.join(" "), "|", nums.join(" "));`,
    options: ["2 4 6 | 1 2 3", "2 4 6 | 2 4 6", "1 2 3 | 1 2 3", "12 | 1 2 3"], correct: 0,
    explanation: "map runs the function on every item and collects the results in a new array of the same length. The original isn't changed, so nums is still 1 2 3. Use map when you want one output for each input.",
    objective: "Transform every item with map, which returns a new array.", tags: ["map"],
  }),
  fillJs({
    id: "js-filter-basic", topic: "js-arrays", subtopic: "filter", difficulty: 1,
    prompt: "Which method keeps only the numbers over 10?",
    code: `const nums = [4, 12, 9, 30];
const big = nums.____((n) => n > 10);
console.log(big.join(","));`,
    options: ["filter", "map", "forEach", "find"], correct: 0, expected: "12,30",
    explanation: "filter keeps the items for which your function says true. map would keep all four but turn them into true and false. find stops at the first match and returns that one item, 12. forEach returns nothing at all.",
    objective: "Pick filter to keep items, map to transform them.", tags: ["filter", "map", "find"],
  }),
  predictJs({
    id: "js-array-shared", topic: "js-arrays", subtopic: "references", difficulty: 1,
    code: `const a = [1, 2];
const b = a;
b.push(3);
console.log(a.length);`,
    options: ["3", "2", "1", "Throws TypeError"], correct: 0,
    explanation: "b = a doesn't copy the array. Both names point to the same one, so a push through b shows up in a. const only stops you from pointing the name at something else; the array's contents can still change. Copy with [...a].",
    objective: "Know that assigning an array shares it instead of copying it.", tags: ["references", "const"],
  }),
  predictJs({
    id: "js-includes-indexof", topic: "js-arrays", subtopic: "searching", difficulty: 2,
    code: `const team = ["ana", "ben"];
console.log(team.includes("ben"), team.indexOf("ana"), team.indexOf("cy"));`,
    options: ["true 0 -1", "true 1 -1", "true 0 undefined", "true 0 0"], correct: 0,
    explanation: "includes answers yes or no. indexOf gives the position, counting from 0, or -1 when the item isn't there. Watch out: if (team.indexOf(\"ana\")) fails for the first item, because position 0 counts as false. Use includes for yes/no questions.",
    objective: "Use includes for yes or no, and indexOf for the position.", tags: ["includes", "indexOf"],
  }),

  // Objects ---------------------------------------------------------------------------
  predictJs({
    id: "js-object-read", topic: "js-objects", subtopic: "properties", difficulty: 1,
    code: `const user = { name: "Ana", age: 20 };
console.log(user.name, user["age"], user.email);`,
    options: ["Ana 20 undefined", "Ana 20 null", "Ana age undefined", "Throws TypeError"], correct: 0,
    explanation: "user.name and user[\"name\"] do the same thing. Reading a property that isn't there gives undefined rather than an error. The error comes one step later, if you go on to use it, as in user.email.length.",
    objective: "Read object properties with a dot or with brackets.", tags: ["objects"],
  }),
  predictJs({
    id: "js-object-add-property", topic: "js-objects", subtopic: "properties", difficulty: 1,
    code: `const item = { price: 5 };
item.price = 8;
item.qty = 2;
console.log(item.price * item.qty);`,
    options: ["16", "10", "NaN", "Throws TypeError"], correct: 0,
    explanation: "Assigning to a property that exists replaces it, and assigning to a new one adds it. That's allowed even with const, which only protects the name item, not what's inside the object. So it's 8 * 2 = 16.",
    objective: "Add or change object properties by assigning to them.", tags: ["objects", "const"],
  }),
  predictJs({
    id: "js-bracket-variable", topic: "js-objects", subtopic: "properties", difficulty: 2,
    code: `const prices = { tea: 2, cake: 4 };
const pick = "cake";
console.log(prices[pick], prices.pick);`,
    options: ["4 undefined", "4 4", "undefined 4", "cake undefined"], correct: 0,
    explanation: "Brackets use the variable's value, so prices[pick] means prices[\"cake\"], which is 4. A dot takes the name literally: prices.pick looks for a property called \"pick\", and there isn't one. Use brackets when the name is in a variable.",
    objective: "Use brackets when the property name is in a variable.", tags: ["objects", "brackets"],
  }),
  predictJs({
    id: "js-object-keys-loop", topic: "js-objects", subtopic: "looping", difficulty: 1,
    code: `const stock = { apple: 3, pear: 0 };
console.log(Object.keys(stock).join(","), Object.values(stock).join(","));`,
    options: ["apple,pear 3,0", "3,0 apple,pear", "apple 3", "apple,3 pear,0"], correct: 0,
    explanation: "Object.keys gives an array of the property names, and Object.values gives an array of what they hold, in the same order. Once you have an array, you can loop over it or use map and filter. Object.entries gives both together, in pairs.",
    objective: "List an object's names and values as arrays.", tags: ["Object.keys", "Object.values"],
  }),
  fillJs({
    id: "js-destructure-basic", topic: "js-objects", subtopic: "destructuring", difficulty: 1,
    prompt: "Which line takes name out of the user object?",
    code: `const user = { name: "Ana", age: 20 };
____
console.log(name);`,
    options: ["const { name } = user;", "const [name] = user;", "const name = user;", "const { user } = name;"], correct: 0, expected: "Ana",
    explanation: "Braces on the left match properties by name, so { name } takes user.name and puts it in a variable called name. Square brackets are for arrays, where items are matched by position. const name = user would store the whole object.",
    objective: "Take properties out of an object with { }.", tags: ["destructuring"],
  }),

  // Closures & this ----------------------------------------------------------------------
  predictJs({
    id: "js-inner-reads-outer", topic: "js-closures", subtopic: "closures", difficulty: 1,
    code: `function outer() {
  const word = "hello";
  function inner() {
    return word.toUpperCase();
  }
  return inner();
}
console.log(outer());`,
    options: ["HELLO", "hello", "undefined", "Throws ReferenceError"], correct: 0,
    explanation: "A function can use the variables around the place where it was written, so inner can read word. It doesn't work the other way: outer can't see variables declared inside inner. This one-way view is the basis of closures.",
    objective: "Know that inner functions can read outer variables.", tags: ["scope", "closures"],
  }),
  predictJs({
    id: "js-function-factory", topic: "js-closures", subtopic: "closures", difficulty: 1,
    code: `function multiplier(factor) {
  return (n) => n * factor;
}
const triple = multiplier(3);
console.log(triple(5));`,
    options: ["15", "8", "NaN", "Throws TypeError"], correct: 0,
    explanation: "multiplier(3) returns a new function that remembers factor, even though multiplier has finished. Calling triple(5) runs 5 * 3 = 15. That memory is a closure: a function together with the variables it was created next to.",
    objective: "Know that a returned function remembers its outer variables.", tags: ["closures"],
  }),
  predictJs({
    id: "js-this-method", topic: "js-closures", subtopic: "this", difficulty: 1,
    code: `const user = {
  name: "Ana",
  hello() {
    return "Hi, " + this.name;
  },
};
console.log(user.hello());`,
    options: ["Hi, Ana", "Hi, undefined", "Hi, user", "Throws ReferenceError"], correct: 0,
    explanation: "When you call a method, this is the object before the dot. In user.hello(), that's user, so this.name is \"Ana\". What matters is how the function is called, not where it was written.",
    objective: "Read this as the object before the dot.", tags: ["this"],
  }),

  // Promises & async ------------------------------------------------------------------------
  predictJs({
    id: "js-timeout-later", topic: "js-async", subtopic: "setTimeout", difficulty: 1,
    code: `console.log("1");
setTimeout(() => console.log("2"), 0);
console.log("3");`,
    options: ["1\n3\n2", "1\n2\n3", "2\n1\n3", "1\n3"], correct: 0,
    explanation: "setTimeout doesn't pause the program. It asks for the function to run later, and \"later\" always means after the current code has finished, even with a delay of 0. So 1 and 3 print first, then 2.",
    objective: "Know that setTimeout runs after the current code finishes.", tags: ["setTimeout"],
  }),
  predictJs({
    id: "js-await-value", topic: "js-async", subtopic: "await", difficulty: 1,
    code: `const getPrice = async () => 10;

async function main() {
  const price = await getPrice();
  console.log(price * 2);
}
main();`,
    options: ["20", "NaN", "10", "Throws TypeError"], correct: 0,
    explanation: "An async function returns a promise, and await waits for that promise and gives you the value inside, 10. So price * 2 is 20. Leave out await and price is the promise itself, and a promise times 2 is NaN.",
    objective: "Use await to get the value out of a promise.", tags: ["async", "await"],
  }),
  predictJs({
    id: "js-then-basic", topic: "js-async", subtopic: "promises", difficulty: 1,
    code: `const order = Promise.resolve("tea");
order.then((drink) => {
  console.log("Here is your " + drink);
});
console.log("Please wait");`,
    options: ["Please wait\nHere is your tea", "Here is your tea\nPlease wait", "Please wait", "Here is your [object Promise]"], correct: 0,
    explanation: "A promise stands for a value that arrives later, and then says what to do with it. The function inside then always waits for the current code to finish, even if the value is ready, so \"Please wait\" prints first. drink is the value itself, not the promise.",
    objective: "Use then to run code when a promise's value arrives.", tags: ["promises", "then"],
  }),
  fillJs({
    id: "js-await-missing", topic: "js-async", subtopic: "await", difficulty: 2, type: "spot_bug",
    prompt: "This prints undefined instead of Ana. Which line fixes it?",
    code: `const loadUser = async () => ({ name: "Ana" });

async function main() {
  ____
  console.log(user.name);
}
main();`,
    options: ["const user = await loadUser();", "const user = loadUser();", "await const user = loadUser();", "const user = loadUser;"], correct: 0, expected: "Ana",
    explanation: "loadUser() returns a promise, and a promise has no name property, so you get undefined and no error. await goes right before the call, on the right side of the =. If something loaded from a server is oddly undefined, look for a missing await.",
    objective: "Suspect a missing await when loaded data is undefined.", tags: ["await", "debugging"],
  }),

  // Errors ----------------------------------------------------------------------------------
  predictJs({
    id: "js-try-skips-rest", topic: "js-errors", subtopic: "try/catch", difficulty: 1,
    code: `try {
  console.log("a");
  throw new Error("oops");
  console.log("b");
} catch (e) {
  console.log(e.message);
}
console.log("c");`,
    options: ["a\noops\nc", "a\nb\noops\nc", "a\noops", "a\noops\nb\nc"], correct: 0,
    explanation: "throw jumps straight to catch, so b is skipped for good. e.message is the text given to new Error, \"oops\". Once the error is caught, the program carries on after the whole try/catch and prints c.",
    objective: "Follow the jump from throw to catch.", tags: ["try", "catch"],
  }),
  predictJs({
    id: "js-reference-error", topic: "js-errors", subtopic: "ReferenceError", difficulty: 1,
    code: `const userName = "Ana";
console.log(username);`,
    options: ["Throws ReferenceError", "undefined", "Ana", "Throws TypeError"], correct: 0,
    explanation: "Names must match exactly, including capitals: userName and username are different. Using a name that was never declared throws ReferenceError: username is not defined. A missing property gives undefined, but a missing variable is an error.",
    objective: "Read \"is not defined\" as a misspelled or missing name.", tags: ["ReferenceError"],
  }),
  predictJs({
    id: "js-not-a-function", topic: "js-errors", subtopic: "TypeError", difficulty: 1,
    code: `const age = 20;
console.log(age.toUpperCase());`,
    options: ["Throws TypeError", "20", "undefined", "Throws ReferenceError"], correct: 0,
    explanation: "toUpperCase belongs to strings, and age is a number. age.toUpperCase is undefined, and calling undefined throws TypeError: age.toUpperCase is not a function. When you see \"is not a function\", check what type the value really is.",
    objective: "Read \"is not a function\" as a value of the wrong type.", tags: ["TypeError"],
  }),
];
