import type { QuestionInput } from "./schema";

/**
 * BitByBit original Java question bank.
 *
 * Every question here was written for BitByBit. Code questions include
 * `checks`: complete programs that `npm run verify:questions` compiles and
 * runs on a real JDK to confirm the marked answer. Pure concept questions
 * (no deterministic program) have empty `checks` and were reviewed by hand.
 *
 * Bump a question's `version` whenever its meaning or answer changes.
 */

export const JAVA_BANK_VERSION = 1;

interface ProgramParts {
  imports?: string[];
  /** Static members placed inside `Main` (helper methods). */
  members?: string;
  /** Extra top-level types placed after `Main`. */
  types?: string;
}

/** Wrap snippet statements in a runnable `Main` class. */
function program(body: string, parts: ProgramParts = {}): string {
  return [
    ...(parts.imports ?? []).map((i) => `import ${i};`),
    "public class Main {",
    parts.members ?? "",
    "  public static void main(String[] args) throws Exception {",
    body,
    "  }",
    "}",
    parts.types ?? "",
  ].join("\n");
}

const UTIL = ["java.util.*"];

/** Snippet that shows supporting types, then the statements run in main. */
function withTypes(types: string, body: string): string {
  return `${types.trim()}\n\n// inside main:\n${body.trim()}`;
}

// --- Shared snippets -------------------------------------------------------

const scannerCode = `Scanner in = new Scanner(System.in);
int age = in.nextInt();
String name = in.nextLine();
System.out.println("[" + name + "]");`;

const counterTypes = `class Counter {
    int count;

    Counter() {
        count = 1;
    }

    Counter(int start) {
        this();
        count += start;
    }
}`;
const counterBody = `System.out.println(new Counter(5).count);`;

const pointTypes = `class Point {
    int x;

    Point(int x) {
        x = x;
    }
}`;
const pointBody = `System.out.println(new Point(4).x);`;

const animalTypes = `class Animal {
    String sound() { return "..."; }
}

class Dog extends Animal {
    @Override
    String sound() { return "Woof"; }
}`;
const animalBody = `Animal pet = new Dog();
System.out.println(pet.sound());`;

const baseChildTypes = `class Base {
    Base() { System.out.print("A"); }
}

class Child extends Base {
    Child() { System.out.print("B"); }
}`;
const baseChildBody = `new Child();`;

const shapeTypes = `interface Shape {
    double area();
}

class Square implements Shape {
    double side = 2;
}`;

const greeterTypes = `interface Greeter {
    default String greet() { return "Hello"; }
}

class Friendly implements Greeter { }`;
const greeterBody = `System.out.println(new Friendly().greet());`;

const vehicleTypes = `class Vehicle { }

class Car extends Vehicle {
    void honk() { System.out.println("Beep"); }
}`;
const vehicleBody = `Vehicle v = new Car();
v.honk();`;

const overloadMembers = `static void show(long x)    { System.out.println("long"); }
static void show(Integer x) { System.out.println("Integer"); }`;

const levelEnum = `enum Level { LOW, MEDIUM, HIGH }`;

const tagsTypes = (getterBody: string) => `class Post {
    private final List<String> tags = new ArrayList<>();

    Post() { tags.add("java"); }

    List<String> getTags() {
        ${getterBody}
    }
}`;

// --- Questions -------------------------------------------------------------

export const JAVA_QUESTIONS: QuestionInput[] = [
  // Variables & data types --------------------------------------------------
  {
    id: "java-int-division",
    language: "java",
    topic: "operators",
    subtopic: "integer division",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int a = 7;
int b = 2;
System.out.println(a / b);`,
    codeOptions: true,
    options: [
      { id: "a", text: "3.5" },
      { id: "b", text: "3" },
      { id: "c", text: "4" },
      { id: "d", text: "3.0" },
    ],
    correctOptionId: "b",
    explanation:
      "Both operands are ints, so Java performs integer division and drops the fractional part (it truncates toward zero, it doesn't round). 7 / 2 is 3.",
    objective: "Recognize integer division between two int values.",
    tags: ["int", "division"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`int a = 7;\nint b = 2;\nSystem.out.println(a / b);`), expected: "3" }],
  },
  {
    id: "java-double-from-int-division",
    language: "java",
    topic: "variables",
    subtopic: "widening",
    difficulty: 2,
    type: "predict_output",
    prompt: "The result is stored in a double. What does this print?",
    code: `double result = 7 / 2;
System.out.println(result);`,
    codeOptions: true,
    options: [
      { id: "a", text: "3.5" },
      { id: "b", text: "3.0" },
      { id: "c", text: "3" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "b",
    explanation:
      "The right side is evaluated first: 7 / 2 is int division, giving 3. Only then is 3 widened to the double 3.0. Write 7.0 / 2 (or cast one operand) to get 3.5.",
    objective: "Understand that the expression type is decided before assignment.",
    tags: ["double", "casting"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`double result = 7 / 2;\nSystem.out.println(result);`), expected: "3.0" }],
  },
  {
    id: "java-negative-modulo",
    language: "java",
    topic: "operators",
    subtopic: "remainder",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `System.out.println(-7 % 3);`,
    codeOptions: true,
    options: [
      { id: "a", text: "2" },
      { id: "b", text: "1" },
      { id: "c", text: "-1" },
      { id: "d", text: "-2" },
    ],
    correctOptionId: "c",
    explanation:
      "In Java, the result of % takes the sign of the left operand. -7 / 3 is -2 (truncated), and -7 - (3 × -2) = -1. Use Math.floorMod(-7, 3) if you need 2.",
    objective: "Predict the sign of the remainder operator with negative numbers.",
    tags: ["modulo"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`System.out.println(-7 % 3);`), expected: "-1" }],
  },
  {
    id: "java-int-overflow",
    language: "java",
    topic: "variables",
    subtopic: "overflow",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int big = Integer.MAX_VALUE;
System.out.println(big + 1);`,
    codeOptions: true,
    options: [
      { id: "a", text: "2147483648" },
      { id: "b", text: "Throws ArithmeticException" },
      { id: "c", text: "0" },
      { id: "d", text: "-2147483648" },
    ],
    correctOptionId: "d",
    explanation:
      "int arithmetic silently wraps around on overflow. One past Integer.MAX_VALUE (2147483647) is Integer.MIN_VALUE. Use long, or Math.addExact to get an exception instead.",
    objective: "Know that int overflow wraps instead of failing.",
    tags: ["int", "overflow"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`int big = Integer.MAX_VALUE;\nSystem.out.println(big + 1);`), expected: "-2147483648" }],
  },
  {
    id: "java-char-arithmetic",
    language: "java",
    topic: "variables",
    subtopic: "char",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `char grade = 'A';
grade += 2;
System.out.println(grade);`,
    codeOptions: true,
    options: [
      { id: "a", text: "C" },
      { id: "b", text: "67" },
      { id: "c", text: "A2" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "a",
    explanation:
      "A char is a 16-bit number. 'A' is 65, plus 2 is 67, which is 'C'. Compound assignment (+=) includes an implicit cast back to char. Note that grade = grade + 2 would NOT compile, because grade + 2 is an int.",
    objective: "Treat char as a numeric type and understand compound assignment casts.",
    tags: ["char", "casting"],
    version: 1,
    checks: [
      { kind: "stdout", program: program(`char grade = 'A';\ngrade += 2;\nSystem.out.println(grade);`), expected: "C" },
      { kind: "compileError", program: program(`char grade = 'A';\ngrade = grade + 2;\nSystem.out.println(grade);`) },
    ],
  },

  // Strings -----------------------------------------------------------------
  {
    id: "java-string-immutable",
    language: "java",
    topic: "strings",
    subtopic: "immutability",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `String s = "bit";
s.toUpperCase();
System.out.println(s);`,
    codeOptions: true,
    options: [
      { id: "a", text: "BIT" },
      { id: "b", text: "bit" },
      { id: "c", text: "Bit" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "b",
    explanation:
      "Strings are immutable. toUpperCase() returns a new String, but the result is thrown away. To keep it, write s = s.toUpperCase();",
    objective: "Remember that String methods return new strings.",
    tags: ["immutability"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`String s = "bit";\ns.toUpperCase();\nSystem.out.println(s);`), expected: "bit" }],
  },
  {
    id: "java-string-concat-order",
    language: "java",
    topic: "strings",
    subtopic: "concatenation",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `System.out.println(1 + 2 + "3" + 4 + 5);`,
    codeOptions: true,
    options: [
      { id: "a", text: "12345" },
      { id: "b", text: "339" },
      { id: "c", text: "3345" },
      { id: "d", text: "15" },
    ],
    correctOptionId: "c",
    explanation:
      "+ is evaluated left to right. 1 + 2 is numeric addition (3). Once a String is involved, + means concatenation: 3 + \"3\" is \"33\", then \"334\", then \"3345\".",
    objective: "Predict how + switches from addition to concatenation.",
    tags: ["concatenation", "evaluation order"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`System.out.println(1 + 2 + "3" + 4 + 5);`), expected: "3345" }],
  },
  {
    id: "java-string-equals",
    language: "java",
    topic: "strings",
    subtopic: "equality",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `String a = new String("byte");
String b = "byte";
System.out.println(a == b);
System.out.println(a.equals(b));`,
    codeOptions: true,
    options: [
      { id: "a", text: "true\ntrue" },
      { id: "b", text: "false\ntrue" },
      { id: "c", text: "true\nfalse" },
      { id: "d", text: "false\nfalse" },
    ],
    correctOptionId: "b",
    explanation:
      "== compares references: new String(...) always creates a distinct object, so a == b is false. equals() compares characters, so it's true. Always compare String contents with equals().",
    objective: "Distinguish reference equality from value equality.",
    tags: ["equals", "references"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`String a = new String("byte");\nString b = "byte";\nSystem.out.println(a == b);\nSystem.out.println(a.equals(b));`),
        expected: "false\ntrue",
      },
    ],
  },
  {
    id: "java-substring",
    language: "java",
    topic: "strings",
    subtopic: "substring",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `String word = "BitByBit";
System.out.println(word.substring(3, 5));`,
    codeOptions: true,
    options: [
      { id: "a", text: "ByB" },
      { id: "b", text: "By" },
      { id: "c", text: "tB" },
      { id: "d", text: "yB" },
    ],
    correctOptionId: "b",
    explanation:
      "Indexes start at 0, and substring(begin, end) includes begin but excludes end. Index 3 is 'B' and index 4 is 'y', so the result is \"By\".",
    objective: "Use zero-based, end-exclusive substring indexes.",
    tags: ["substring", "indexing"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`String word = "BitByBit";\nSystem.out.println(word.substring(3, 5));`), expected: "By" }],
  },

  // User input --------------------------------------------------------------
  {
    id: "java-scanner-nextline",
    language: "java",
    topic: "input",
    subtopic: "Scanner",
    difficulty: 2,
    type: "predict_output",
    prompt: "The user types 21, presses Enter, types Ava, and presses Enter. What does this print?",
    code: scannerCode,
    codeOptions: true,
    options: [
      { id: "a", text: "[Ava]" },
      { id: "b", text: "[21]" },
      { id: "c", text: "[]" },
      { id: "d", text: "Throws InputMismatchException" },
    ],
    correctOptionId: "c",
    explanation:
      "nextInt() reads 21 but leaves the newline after it in the input. nextLine() then reads up to that newline, so name is the empty string. \"Ava\" is never read.",
    objective: "Understand how nextInt() and nextLine() consume input.",
    tags: ["Scanner", "nextLine"],
    version: 1,
    checks: [{ kind: "stdout", program: program(scannerCode, { imports: UTIL }), expected: "[]", stdin: "21\nAva\n" }],
  },
  {
    id: "java-scanner-fix",
    language: "java",
    topic: "input",
    subtopic: "Scanner",
    difficulty: 2,
    type: "debugging",
    prompt: "In the code below, name ends up empty. Which change makes it hold \"Ava\"?",
    code: scannerCode,
    options: [
      { id: "a", text: "Replace nextLine() with nextInt()" },
      { id: "b", text: "Close the Scanner before reading the name" },
      { id: "c", text: "Declare name before age" },
      { id: "d", text: "Call in.nextLine() once right after nextInt() to consume the leftover newline" },
    ],
    correctOptionId: "d",
    explanation:
      "The extra nextLine() discards the rest of the line containing 21 (just the newline). The next nextLine() then reads \"Ava\". Another option is reading every line with nextLine() and parsing numbers with Integer.parseInt.",
    objective: "Fix the common nextInt()/nextLine() pitfall.",
    tags: ["Scanner", "nextLine"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(
          `Scanner in = new Scanner(System.in);\nint age = in.nextInt();\nin.nextLine();\nString name = in.nextLine();\nSystem.out.println("[" + name + "]");`,
          { imports: UTIL },
        ),
        expected: "[Ava]",
        stdin: "21\nAva\n",
      },
    ],
  },

  // Conditionals ------------------------------------------------------------
  {
    id: "java-dangling-if",
    language: "java",
    topic: "conditionals",
    subtopic: "braces",
    difficulty: 1,
    type: "predict_output",
    prompt: "Look carefully at the indentation. What does this print?",
    code: `int x = 3;
if (x > 5)
    System.out.println("big");
    System.out.println("done");`,
    codeOptions: true,
    options: [
      { id: "a", text: "done" },
      { id: "b", text: "big\ndone" },
      { id: "c", text: "big" },
      { id: "d", text: "(nothing is printed)" },
    ],
    correctOptionId: "a",
    explanation:
      "Without braces, an if controls only the single next statement. The second println always runs, whatever the indentation suggests. Using braces on every if avoids this trap.",
    objective: "Know that an if without braces controls only one statement.",
    tags: ["if", "braces"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`int x = 3;\nif (x > 5)\n    System.out.println("big");\n    System.out.println("done");`),
        expected: "done",
      },
    ],
  },
  {
    id: "java-switch-fallthrough",
    language: "java",
    topic: "conditionals",
    subtopic: "switch",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int day = 2;
switch (day) {
    case 1: System.out.print("Mon ");
    case 2: System.out.print("Tue ");
    case 3: System.out.print("Wed ");
    default: System.out.print("Other");
}`,
    codeOptions: true,
    options: [
      { id: "a", text: "Tue" },
      { id: "b", text: "Tue Other" },
      { id: "c", text: "Tue Wed Other" },
      { id: "d", text: "Mon Tue Wed Other" },
    ],
    correctOptionId: "c",
    explanation:
      "Classic switch cases fall through: execution starts at the matching case and keeps going until a break. Add break; after each case, or use the arrow form (case 2 -> ...), which never falls through.",
    objective: "Recognize switch fall-through without break.",
    tags: ["switch", "break"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(
          `int day = 2;\nswitch (day) {\n    case 1: System.out.print("Mon ");\n    case 2: System.out.print("Tue ");\n    case 3: System.out.print("Wed ");\n    default: System.out.print("Other");\n}`,
        ),
        expected: "Tue Wed Other",
      },
    ],
  },

  // Logical operators -------------------------------------------------------
  {
    id: "java-short-circuit",
    language: "java",
    topic: "logical",
    subtopic: "short-circuit",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int count = 0;
boolean result = (count != 0) && (10 / count > 1);
System.out.println(result);`,
    codeOptions: true,
    options: [
      { id: "a", text: "true" },
      { id: "b", text: "Throws ArithmeticException" },
      { id: "c", text: "false" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "c",
    explanation:
      "&& short-circuits: when the left side is false, the right side is never evaluated, so the division by zero never happens. With the non-short-circuit & operator, this would throw.",
    objective: "Use short-circuit evaluation to guard risky expressions.",
    tags: ["&&", "short-circuit"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`int count = 0;\nboolean result = (count != 0) && (10 / count > 1);\nSystem.out.println(result);`),
        expected: "false",
      },
      {
        kind: "throws",
        program: program(`int count = 0;\nboolean result = (count != 0) & (10 / count > 1);\nSystem.out.println(result);`),
        exception: "ArithmeticException",
      },
    ],
  },
  {
    id: "java-logical-precedence",
    language: "java",
    topic: "logical",
    subtopic: "precedence",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `boolean a = true, b = false, c = false;
System.out.println(a || b && c);`,
    codeOptions: true,
    options: [
      { id: "a", text: "true" },
      { id: "b", text: "false" },
      { id: "c", text: "Compile error" },
    ],
    correctOptionId: "a",
    explanation:
      "&& has higher precedence than ||, so this is a || (b && c), which is true || false, which is true. Reading it left to right as (a || b) && c would give false. Add parentheses to make your intent obvious.",
    objective: "Apply && before || when reading boolean expressions.",
    tags: ["precedence"],
    version: 1,
    checks: [
      { kind: "stdout", program: program(`boolean a = true, b = false, c = false;\nSystem.out.println(a || b && c);`), expected: "true" },
    ],
  },

  // Loops -------------------------------------------------------------------
  {
    id: "java-for-sum",
    language: "java",
    topic: "loops",
    subtopic: "for",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int total = 0;
for (int i = 1; i <= 4; i++) {
    total += i;
}
System.out.println(total);`,
    codeOptions: true,
    options: [
      { id: "a", text: "6" },
      { id: "b", text: "15" },
      { id: "c", text: "10" },
      { id: "d", text: "4" },
    ],
    correctOptionId: "c",
    explanation: "The loop runs for i = 1, 2, 3, 4 (because of <=), and 1 + 2 + 3 + 4 = 10.",
    objective: "Trace a counting loop with an inclusive bound.",
    tags: ["for"],
    version: 1,
    checks: [
      { kind: "stdout", program: program(`int total = 0;\nfor (int i = 1; i <= 4; i++) {\n    total += i;\n}\nSystem.out.println(total);`), expected: "10" },
    ],
  },
  {
    id: "java-while-step",
    language: "java",
    topic: "loops",
    subtopic: "while",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int n = 5;
while (n > 0) {
    n -= 2;
}
System.out.println(n);`,
    codeOptions: true,
    options: [
      { id: "a", text: "1" },
      { id: "b", text: "0" },
      { id: "c", text: "-1" },
      { id: "d", text: "Nothing: it loops forever" },
    ],
    correctOptionId: "c",
    explanation:
      "n goes 5 → 3 → 1 → -1. The loop checks n > 0 before each pass: 1 > 0 is true, so it runs once more, leaving -1.",
    objective: "Trace a while loop to its exit value.",
    tags: ["while"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`int n = 5;\nwhile (n > 0) {\n    n -= 2;\n}\nSystem.out.println(n);`), expected: "-1" }],
  },
  {
    id: "java-off-by-one",
    language: "java",
    topic: "loops",
    subtopic: "bounds",
    difficulty: 1,
    type: "spot_bug",
    prompt: "This code crashes after printing three scores. What's the bug?",
    code: `int[] scores = {90, 75, 88};
for (int i = 0; i <= scores.length; i++) {
    System.out.println(scores[i]);
}`,
    options: [
      { id: "a", text: "i <= scores.length reads one element past the end of the array" },
      { id: "b", text: "Array literals need new int[] in front of the braces" },
      { id: "c", text: "scores.length should be scores.length()" },
      { id: "d", text: "The loop should start at i = 1" },
    ],
    correctOptionId: "a",
    explanation:
      "Valid indexes are 0 to length - 1. With <=, the last pass uses scores[3], which throws ArrayIndexOutOfBoundsException. Use i < scores.length, or an enhanced for loop.",
    objective: "Spot off-by-one errors in array loops.",
    tags: ["arrays", "off-by-one"],
    version: 1,
    checks: [
      {
        kind: "throws",
        program: program(`int[] scores = {90, 75, 88};\nfor (int i = 0; i <= scores.length; i++) {\n    System.out.println(scores[i]);\n}`),
        exception: "ArrayIndexOutOfBoundsException",
      },
    ],
  },
  {
    id: "java-loop-continue",
    language: "java",
    topic: "loops",
    subtopic: "continue",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int count = 0;
for (int i = 0; i < 10; i++) {
    if (i % 3 == 0) continue;
    count++;
}
System.out.println(count);`,
    codeOptions: true,
    options: [
      { id: "a", text: "6" },
      { id: "b", text: "7" },
      { id: "c", text: "3" },
      { id: "d", text: "4" },
    ],
    correctOptionId: "a",
    explanation:
      "i takes the values 0 to 9 (ten values). continue skips the multiples of 3, which are 0, 3, 6, and 9. That leaves 10 - 4 = 6 increments. Don't forget that 0 is a multiple of 3.",
    objective: "Trace continue inside a loop.",
    tags: ["continue", "modulo"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`int count = 0;\nfor (int i = 0; i < 10; i++) {\n    if (i % 3 == 0) continue;\n    count++;\n}\nSystem.out.println(count);`),
        expected: "6",
      },
    ],
  },

  // Methods -----------------------------------------------------------------
  {
    id: "java-pass-by-value",
    language: "java",
    topic: "methods",
    subtopic: "parameters",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `static void addOne(int x) {
    x = x + 1;
}

// inside main:
int value = 5;
addOne(value);
System.out.println(value);`,
    codeOptions: true,
    options: [
      { id: "a", text: "6" },
      { id: "b", text: "5" },
      { id: "c", text: "0" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "b",
    explanation:
      "Java passes arguments by value. addOne gets its own copy of 5 and changes only that copy. To change value, return the new number and assign it: value = addOne(value);",
    objective: "Understand pass-by-value for primitives.",
    tags: ["pass-by-value"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`int value = 5;\naddOne(value);\nSystem.out.println(value);`, {
          members: `static void addOne(int x) {\n    x = x + 1;\n}`,
        }),
        expected: "5",
      },
    ],
  },
  {
    id: "java-missing-return",
    language: "java",
    topic: "methods",
    subtopic: "return",
    difficulty: 1,
    type: "spot_bug",
    prompt: "Why won't this method compile?",
    code: `static int max(int a, int b) {
    if (a > b) {
        return a;
    }
}`,
    options: [
      { id: "a", text: "Nothing is wrong: it returns 0 when a <= b" },
      { id: "b", text: "Static methods can't take parameters" },
      { id: "c", text: "The return value needs parentheses: return (a);" },
      { id: "d", text: "There's no return when a <= b, so not every path returns an int" },
    ],
    correctOptionId: "d",
    explanation:
      "The compiler requires every possible path through a non-void method to return a value. When a <= b, execution reaches the end without one, which causes a \"missing return statement\" error. Add return b; at the end.",
    objective: "Ensure every path of a non-void method returns.",
    tags: ["return", "compile error"],
    version: 1,
    checks: [
      {
        kind: "compileError",
        program: program(`System.out.println(max(1, 2));`, {
          members: `static int max(int a, int b) {\n    if (a > b) {\n        return a;\n    }\n}`,
        }),
      },
      {
        kind: "stdout",
        program: program(`System.out.println(max(1, 2));`, {
          members: `static int max(int a, int b) {\n    if (a > b) {\n        return a;\n    }\n    return b;\n}`,
        }),
        expected: "2",
      },
    ],
  },

  // Arrays ------------------------------------------------------------------
  {
    id: "java-array-alias",
    language: "java",
    topic: "arrays",
    subtopic: "references",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int[] a = {1, 2, 3};
int[] b = a;
b[0] = 99;
System.out.println(a[0]);`,
    codeOptions: true,
    options: [
      { id: "a", text: "99" },
      { id: "b", text: "1" },
      { id: "c", text: "0" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "a",
    explanation:
      "Arrays are objects. b = a copies the reference, not the elements, so a and b point to the same array. Use a.clone() or Arrays.copyOf to make an independent copy.",
    objective: "Recognize that array variables hold references.",
    tags: ["references", "aliasing"],
    version: 1,
    checks: [
      { kind: "stdout", program: program(`int[] a = {1, 2, 3};\nint[] b = a;\nb[0] = 99;\nSystem.out.println(a[0]);`), expected: "99" },
    ],
  },
  {
    id: "java-array-default-string",
    language: "java",
    topic: "arrays",
    subtopic: "default values",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `String[] names = new String[2];
System.out.println(names[0]);`,
    codeOptions: true,
    options: [
      { id: "a", text: "(an empty line)" },
      { id: "b", text: "Compile error: names[0] was never assigned" },
      { id: "c", text: "null" },
      { id: "d", text: "Throws NullPointerException" },
    ],
    correctOptionId: "c",
    explanation:
      "New arrays are filled with default values: 0 for numbers, false for booleans, and null for object references like String. Printing null is fine. Calling a method on it, like names[0].length(), would throw.",
    objective: "Know array default values for reference types.",
    tags: ["null", "defaults"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`String[] names = new String[2];\nSystem.out.println(names[0]);`), expected: "null" }],
  },
  {
    id: "java-array-length-blank",
    language: "java",
    topic: "arrays",
    subtopic: "length",
    difficulty: 1,
    type: "fill_blank",
    prompt: "Fill in the blank so the loop visits every element.",
    code: `int[] arr = {4, 8, 15};
for (int i = 0; i < arr.____; i++) {
    System.out.println(arr[i]);
}`,
    codeOptions: true,
    options: [
      { id: "a", text: "size()" },
      { id: "b", text: "length()" },
      { id: "c", text: "length" },
      { id: "d", text: "size" },
    ],
    correctOptionId: "c",
    explanation:
      "For arrays, length is a field, so there are no parentheses. Strings use the method length(), and collections like ArrayList use size(). Mixing these up is a common compile error.",
    objective: "Use the right length accessor for arrays.",
    tags: ["length"],
    version: 1,
    checks: [
      { kind: "stdout", program: program(`int[] arr = {4, 8, 15};\nfor (int i = 0; i < arr.length; i++) {\n    System.out.println(arr[i]);\n}`), expected: "4\n8\n15" },
      { kind: "compileError", program: program(`int[] arr = {4, 8, 15};\nfor (int i = 0; i < arr.length(); i++) {\n    System.out.println(arr[i]);\n}`) },
      { kind: "compileError", program: program(`int[] arr = {4, 8, 15};\nfor (int i = 0; i < arr.size(); i++) {\n    System.out.println(arr[i]);\n}`) },
    ],
  },
  {
    id: "java-2d-array",
    language: "java",
    topic: "arrays",
    subtopic: "2D arrays",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int[][] grid = new int[3][4];
System.out.println(grid.length + " " + grid[0].length);`,
    codeOptions: true,
    options: [
      { id: "a", text: "4 3" },
      { id: "b", text: "3 4" },
      { id: "c", text: "12" },
      { id: "d", text: "3 3" },
    ],
    correctOptionId: "b",
    explanation:
      "A 2D array is an array of arrays. grid has 3 rows (grid.length), and each row is an int[4] (grid[0].length).",
    objective: "Read dimensions of a 2D array.",
    tags: ["2D arrays"],
    version: 1,
    checks: [
      { kind: "stdout", program: program(`int[][] grid = new int[3][4];\nSystem.out.println(grid.length + " " + grid[0].length);`), expected: "3 4" },
    ],
  },

  // Classes & constructors --------------------------------------------------
  {
    id: "java-constructor-chaining",
    language: "java",
    topic: "constructors",
    subtopic: "this()",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: withTypes(counterTypes, counterBody),
    codeOptions: true,
    options: [
      { id: "a", text: "5" },
      { id: "b", text: "1" },
      { id: "c", text: "6" },
      { id: "d", text: "0" },
    ],
    correctOptionId: "c",
    explanation:
      "this() calls the no-argument constructor first, which sets count to 1. Then count += start adds 5, giving 6.",
    objective: "Trace constructor chaining with this().",
    tags: ["this()", "constructors"],
    version: 1,
    checks: [{ kind: "stdout", program: program(counterBody, { types: counterTypes }), expected: "6" }],
  },
  {
    id: "java-shadowed-field",
    language: "java",
    topic: "classes",
    subtopic: "this",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: withTypes(pointTypes, pointBody),
    codeOptions: true,
    options: [
      { id: "a", text: "4" },
      { id: "b", text: "0" },
      { id: "c", text: "Compile error" },
      { id: "d", text: "null" },
    ],
    correctOptionId: "b",
    explanation:
      "Inside the constructor, the parameter x shadows the field x, so x = x just assigns the parameter to itself. The field keeps its default value of 0. Write this.x = x; instead.",
    objective: "Use this to distinguish fields from parameters.",
    tags: ["shadowing", "this"],
    version: 1,
    checks: [{ kind: "stdout", program: program(pointBody, { types: pointTypes }), expected: "0" }],
  },

  // Encapsulation -----------------------------------------------------------
  {
    id: "java-encapsulation-why",
    language: "java",
    topic: "encapsulation",
    difficulty: 1,
    type: "concept",
    prompt: "A BankAccount class makes its balance field private and offers a deposit(amount) method. What's the main benefit?",
    options: [
      { id: "a", text: "Private fields make the program run faster" },
      { id: "b", text: "The class can enforce rules, like rejecting negative deposits, in one place" },
      { id: "c", text: "Subclasses can then change balance directly" },
      { id: "d", text: "Java doesn't allow public fields" },
    ],
    correctOptionId: "b",
    explanation:
      "Encapsulation means hiding internal state behind methods, so the class controls every change. All the validation lives in deposit(), and no outside code can put the account into an invalid state. Public fields are legal in Java, but they give up that control.",
    objective: "Explain why encapsulation protects invariants.",
    tags: ["private", "invariants"],
    version: 1,
    checks: [],
  },
  {
    id: "java-defensive-copy",
    language: "java",
    topic: "encapsulation",
    subtopic: "defensive copies",
    difficulty: 3,
    type: "choose_implementation",
    prompt: "Which getTags() body returns the tags without letting callers modify the Post's internal list?",
    code: tagsTypes("// which body goes here?"),
    codeOptions: true,
    options: [
      { id: "a", text: "return tags;" },
      { id: "b", text: "return new ArrayList<>();" },
      { id: "c", text: "return List.copyOf(tags);" },
      { id: "d", text: "tags.clear();\nreturn tags;" },
    ],
    correctOptionId: "c",
    explanation:
      "List.copyOf returns an unmodifiable snapshot, so callers can read the tags but calling add() on it throws UnsupportedOperationException. Returning tags directly hands out the internal list, and the other options return the wrong data.",
    objective: "Protect internal collections with unmodifiable copies.",
    tags: ["List.copyOf", "immutability"],
    version: 1,
    checks: [
      {
        kind: "throws",
        program: program(`Post p = new Post();\np.getTags().add("hack");`, { imports: UTIL, types: tagsTypes("return List.copyOf(tags);") }),
        exception: "UnsupportedOperationException",
      },
      {
        kind: "stdout",
        program: program(`Post p = new Post();\np.getTags().add("hack");\nSystem.out.println(p.getTags());`, { imports: UTIL, types: tagsTypes("return tags;") }),
        expected: "[java, hack]",
      },
    ],
  },

  // Inheritance -------------------------------------------------------------
  {
    id: "java-override",
    language: "java",
    topic: "inheritance",
    subtopic: "overriding",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: withTypes(animalTypes, animalBody),
    codeOptions: true,
    options: [
      { id: "a", text: "..." },
      { id: "b", text: "null" },
      { id: "c", text: "Woof" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "c",
    explanation:
      "The variable's type is Animal, but the object is a Dog. Overridden methods are chosen at runtime based on the actual object (dynamic dispatch), so Dog's sound() runs.",
    objective: "Predict dynamic dispatch of overridden methods.",
    tags: ["override", "dynamic dispatch"],
    version: 1,
    checks: [{ kind: "stdout", program: program(animalBody, { types: animalTypes }), expected: "Woof" }],
  },
  {
    id: "java-super-constructor-order",
    language: "java",
    topic: "inheritance",
    subtopic: "constructors",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: withTypes(baseChildTypes, baseChildBody),
    codeOptions: true,
    options: [
      { id: "a", text: "AB" },
      { id: "b", text: "BA" },
      { id: "c", text: "B" },
      { id: "d", text: "A" },
    ],
    correctOptionId: "a",
    explanation:
      "Every constructor implicitly starts with super() unless it calls another constructor itself. The parent part of the object is built first, so Base prints A before Child prints B.",
    objective: "Know that superclass constructors run first.",
    tags: ["super()", "constructors"],
    version: 1,
    checks: [{ kind: "stdout", program: program(baseChildBody, { types: baseChildTypes }), expected: "AB" }],
  },

  // Interfaces --------------------------------------------------------------
  {
    id: "java-interface-missing-method",
    language: "java",
    topic: "interfaces",
    subtopic: "implementing",
    difficulty: 1,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: shapeTypes,
    options: [
      { id: "a", text: "Interfaces can't declare methods without a body" },
      { id: "b", text: "Fields in a class that implements an interface must be static" },
      { id: "c", text: "Square doesn't implement area(), so it must add the method or be declared abstract" },
      { id: "d", text: "implements should be extends" },
    ],
    correctOptionId: "c",
    explanation:
      "A concrete (non-abstract) class must implement every abstract method of the interfaces it implements. Add public double area() { return side * side; }. Note that it must be public, because interface methods are public.",
    objective: "Implement all abstract interface methods.",
    tags: ["interfaces", "compile error"],
    version: 1,
    checks: [
      { kind: "compileError", program: program(`Shape s = new Square();`, { types: shapeTypes }) },
      {
        kind: "stdout",
        program: program(`Shape s = new Square();\nSystem.out.println(s.area());`, {
          types: shapeTypes.replace("double side = 2;", "double side = 2;\n    public double area() { return side * side; }"),
        }),
        expected: "4.0",
      },
    ],
  },
  {
    id: "java-interface-default",
    language: "java",
    topic: "interfaces",
    subtopic: "default methods",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: withTypes(greeterTypes, greeterBody),
    codeOptions: true,
    options: [
      { id: "a", text: "Hello" },
      { id: "b", text: "Compile error: Friendly must implement greet()" },
      { id: "c", text: "null" },
      { id: "d", text: "Throws AbstractMethodError" },
    ],
    correctOptionId: "a",
    explanation:
      "A default method has a body in the interface. Implementing classes inherit it and can override it if they want, but they don't have to.",
    objective: "Use default methods in interfaces.",
    tags: ["default methods"],
    version: 1,
    checks: [{ kind: "stdout", program: program(greeterBody, { types: greeterTypes }), expected: "Hello" }],
  },

  // Polymorphism ------------------------------------------------------------
  {
    id: "java-overload-widening",
    language: "java",
    topic: "polymorphism",
    subtopic: "overloading",
    difficulty: 3,
    type: "predict_output",
    prompt: "There's no show(int). What does show(5) print?",
    code: `${overloadMembers}

// inside main:
show(5);`,
    codeOptions: true,
    options: [
      { id: "a", text: "Integer" },
      { id: "b", text: "long" },
      { id: "c", text: "Compile error: ambiguous call" },
    ],
    correctOptionId: "b",
    explanation:
      "Overload resolution happens in phases. Java first looks for a match using only primitive widening (int → long). Only if that fails does it try boxing (int → Integer). Widening wins, so show(long) is called.",
    objective: "Predict overload resolution between widening and boxing.",
    tags: ["overloading", "boxing"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`show(5);`, { members: overloadMembers }), expected: "long" }],
  },
  {
    id: "java-static-type-method",
    language: "java",
    topic: "polymorphism",
    subtopic: "static type",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: withTypes(vehicleTypes, vehicleBody),
    options: [
      { id: "a", text: "Car must call super() in a constructor first" },
      { id: "b", text: "v is declared as a Vehicle, and Vehicle has no honk() method" },
      { id: "c", text: "You can't assign a Car to a Vehicle variable" },
      { id: "d", text: "honk() must be public" },
    ],
    correctOptionId: "b",
    explanation:
      "The compiler only allows calls that exist on the variable's declared (static) type. Even though the object is a Car, the compiler only knows v is a Vehicle. Declare v as Car, or add honk() to Vehicle.",
    objective: "Separate the compile-time type from the runtime type.",
    tags: ["static type", "compile error"],
    version: 1,
    checks: [
      { kind: "compileError", program: program(vehicleBody, { types: vehicleTypes }) },
      { kind: "stdout", program: program(`Car v = new Car();\nv.honk();`, { types: vehicleTypes }), expected: "Beep" },
    ],
  },

  // Collections -------------------------------------------------------------
  {
    id: "java-arraylist-remove-index",
    language: "java",
    topic: "collections",
    subtopic: "ArrayList",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `List<Integer> nums = new ArrayList<>(List.of(10, 20, 30));
nums.remove(1);
System.out.println(nums);`,
    codeOptions: true,
    options: [
      { id: "a", text: "[10, 20, 30]" },
      { id: "b", text: "[20, 30]" },
      { id: "c", text: "[10, 30]" },
      { id: "d", text: "Throws IndexOutOfBoundsException" },
    ],
    correctOptionId: "c",
    explanation:
      "With an int argument, remove(int index) is chosen over remove(Object), so it removes the element at index 1 (20). To remove the value 1, write nums.remove(Integer.valueOf(1)).",
    objective: "Distinguish remove(index) from remove(Object) on List<Integer>.",
    tags: ["ArrayList", "overloading"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`List<Integer> nums = new ArrayList<>(List.of(10, 20, 30));\nnums.remove(1);\nSystem.out.println(nums);`, { imports: UTIL }),
        expected: "[10, 30]",
      },
    ],
  },
  {
    id: "java-concurrent-modification",
    language: "java",
    topic: "collections",
    subtopic: "iteration",
    difficulty: 3,
    type: "predict_output",
    prompt: "What happens when this runs?",
    code: `List<String> names = new ArrayList<>(List.of("Ana", "Ben", "Cy"));
for (String n : names) {
    if (n.startsWith("A")) names.remove(n);
}
System.out.println(names);`,
    codeOptions: true,
    options: [
      { id: "a", text: "[Ben, Cy]" },
      { id: "b", text: "Throws ConcurrentModificationException" },
      { id: "c", text: "[Ana, Ben, Cy]" },
      { id: "d", text: "Compile error" },
    ],
    correctOptionId: "b",
    explanation:
      "Modifying an ArrayList directly while a for-each loop iterates over it makes the iterator fail fast on its next step. Use names.removeIf(n -> n.startsWith(\"A\")) or remove through an explicit Iterator.",
    objective: "Avoid modifying a collection during for-each iteration.",
    tags: ["ConcurrentModificationException", "removeIf"],
    version: 1,
    checks: [
      {
        kind: "throws",
        program: program(
          `List<String> names = new ArrayList<>(List.of("Ana", "Ben", "Cy"));\nfor (String n : names) {\n    if (n.startsWith("A")) names.remove(n);\n}\nSystem.out.println(names);`,
          { imports: UTIL },
        ),
        exception: "ConcurrentModificationException",
      },
      {
        kind: "stdout",
        program: program(
          `List<String> names = new ArrayList<>(List.of("Ana", "Ben", "Cy"));\nnames.removeIf(n -> n.startsWith("A"));\nSystem.out.println(names);`,
          { imports: UTIL },
        ),
        expected: "[Ben, Cy]",
      },
    ],
  },

  // HashMaps ----------------------------------------------------------------
  {
    id: "java-hashmap-put-twice",
    language: "java",
    topic: "hashmaps",
    subtopic: "put",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `Map<String, Integer> stock = new HashMap<>();
stock.put("apples", 3);
stock.put("apples", 5);
System.out.println(stock.get("apples") + " " + stock.size());`,
    codeOptions: true,
    options: [
      { id: "a", text: "3 2" },
      { id: "b", text: "5 2" },
      { id: "c", text: "8 1" },
      { id: "d", text: "5 1" },
    ],
    correctOptionId: "d",
    explanation:
      "Keys in a map are unique. The second put with the same key replaces the value, so there's still one entry, and it holds 5. (put also returns the old value, 3.)",
    objective: "Know that put replaces values for existing keys.",
    tags: ["HashMap", "put"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(
          `Map<String, Integer> stock = new HashMap<>();\nstock.put("apples", 3);\nstock.put("apples", 5);\nSystem.out.println(stock.get("apples") + " " + stock.size());`,
          { imports: UTIL },
        ),
        expected: "5 1",
      },
    ],
  },
  {
    id: "java-hashmap-count-blank",
    language: "java",
    topic: "hashmaps",
    subtopic: "counting",
    difficulty: 2,
    type: "fill_blank",
    prompt: "Fill in the blank to count how many times each word appears.",
    code: `Map<String, Integer> counts = new HashMap<>();
for (String word : words) {
    counts.put(word, counts.____(word, 0) + 1);
}`,
    codeOptions: true,
    options: [
      { id: "a", text: "get" },
      { id: "b", text: "getOrDefault" },
      { id: "c", text: "putIfAbsent" },
      { id: "d", text: "containsKey" },
    ],
    correctOptionId: "b",
    explanation:
      "getOrDefault(word, 0) returns the current count, or 0 the first time a word is seen. get takes only one argument, and containsKey returns a boolean. counts.merge(word, 1, Integer::sum) is another idiomatic option.",
    objective: "Count occurrences with a HashMap.",
    tags: ["getOrDefault", "counting"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(
          `String[] words = {"a", "b", "a"};\nMap<String, Integer> counts = new HashMap<>();\nfor (String word : words) {\n    counts.put(word, counts.getOrDefault(word, 0) + 1);\n}\nSystem.out.println(counts.get("a") + " " + counts.get("b"));`,
          { imports: UTIL },
        ),
        expected: "2 1",
      },
      {
        kind: "compileError",
        program: program(
          `String[] words = {"a", "b", "a"};\nMap<String, Integer> counts = new HashMap<>();\nfor (String word : words) {\n    counts.put(word, counts.get(word, 0) + 1);\n}`,
          { imports: UTIL },
        ),
      },
      {
        kind: "compileError",
        program: program(
          `String[] words = {"a", "b", "a"};\nMap<String, Integer> counts = new HashMap<>();\nfor (String word : words) {\n    counts.put(word, counts.containsKey(word, 0) + 1);\n}`,
          { imports: UTIL },
        ),
      },
    ],
  },
  {
    id: "java-hashmap-unboxing-null",
    language: "java",
    topic: "hashmaps",
    subtopic: "missing keys",
    difficulty: 3,
    type: "debugging",
    prompt: "The last line throws an exception at runtime. Why?",
    code: `Map<String, Integer> ages = new HashMap<>();
ages.put("Mia", 30);
int age = ages.get("Leo");`,
    options: [
      { id: "a", text: "HashMap throws NoSuchElementException for missing keys" },
      { id: "b", text: "An Integer can never be assigned to an int" },
      { id: "c", text: "get() returns null for a missing key, and unboxing null into an int throws NullPointerException" },
      { id: "d", text: "Keys must be added with putIfAbsent before they can be read" },
    ],
    correctOptionId: "c",
    explanation:
      "Map.get returns null when the key is absent. Assigning that Integer to a primitive int auto-unboxes it, and unboxing null throws NullPointerException. Use getOrDefault, or keep the result as an Integer and check for null.",
    objective: "Diagnose NullPointerException caused by auto-unboxing.",
    tags: ["NullPointerException", "unboxing"],
    version: 1,
    checks: [
      {
        kind: "throws",
        program: program(`Map<String, Integer> ages = new HashMap<>();\nages.put("Mia", 30);\nint age = ages.get("Leo");`, { imports: UTIL }),
        exception: "NullPointerException",
      },
    ],
  },

  // Exceptions --------------------------------------------------------------
  {
    id: "java-try-catch-finally",
    language: "java",
    topic: "exceptions",
    subtopic: "finally",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `try {
    int[] data = new int[2];
    data[5] = 1;
    System.out.println("A");
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("B");
} finally {
    System.out.println("C");
}`,
    codeOptions: true,
    options: [
      { id: "a", text: "A\nC" },
      { id: "b", text: "B\nC" },
      { id: "c", text: "B" },
      { id: "d", text: "A\nB\nC" },
    ],
    correctOptionId: "b",
    explanation:
      "data[5] throws immediately, so \"A\" is skipped. The matching catch prints B, and finally always runs afterward, printing C.",
    objective: "Trace control flow through try, catch, and finally.",
    tags: ["try", "finally"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(
          `try {\n    int[] data = new int[2];\n    data[5] = 1;\n    System.out.println("A");\n} catch (ArrayIndexOutOfBoundsException e) {\n    System.out.println("B");\n} finally {\n    System.out.println("C");\n}`,
        ),
        expected: "B\nC",
      },
    ],
  },
  {
    id: "java-checked-exception",
    language: "java",
    topic: "exceptions",
    subtopic: "checked",
    difficulty: 2,
    type: "concept",
    prompt: "Which of these exceptions is checked, meaning the compiler forces you to catch it or declare it with throws?",
    options: [
      { id: "a", text: "NullPointerException" },
      { id: "b", text: "IllegalArgumentException" },
      { id: "c", text: "IOException" },
      { id: "d", text: "ArithmeticException" },
    ],
    correctOptionId: "c",
    explanation:
      "IOException extends Exception but not RuntimeException, so it's checked. The other three are RuntimeExceptions (unchecked): they usually signal bugs, and the compiler doesn't require handling them.",
    objective: "Tell checked exceptions from unchecked ones.",
    tags: ["checked exceptions"],
    version: 1,
    checks: [
      {
        kind: "compileError",
        program: `import java.io.IOException;\npublic class Main {\n  static void load() {\n    throw new IOException("disk");\n  }\n  public static void main(String[] args) {\n    load();\n  }\n}`,
      },
      {
        kind: "compiles",
        program: `public class Main {\n  static void load() {\n    throw new IllegalArgumentException("bad");\n  }\n  public static void main(String[] args) {\n    try { load(); } catch (RuntimeException e) { System.out.println("ok"); }\n  }\n}`,
      },
    ],
  },

  // Generics ----------------------------------------------------------------
  {
    id: "java-generics-primitive",
    language: "java",
    topic: "generics",
    subtopic: "type arguments",
    difficulty: 1,
    type: "choose_implementation",
    prompt: "Which declaration compiles?",
    codeOptions: true,
    options: [
      { id: "a", text: "List<int> nums = new ArrayList<>();" },
      { id: "b", text: "List<Integer> nums = new List<>();" },
      { id: "c", text: "List<Integer> nums = new ArrayList<>();" },
      { id: "d", text: "ArrayList<> nums = new ArrayList<Integer>();" },
    ],
    correctOptionId: "c",
    explanation:
      "Type arguments must be reference types, so use Integer, not int. List is an interface and can't be instantiated, and the diamond <> can only be used with new, not in the declared type.",
    objective: "Declare generic collections correctly.",
    tags: ["generics", "wrapper types"],
    version: 1,
    checks: [
      { kind: "compiles", program: program(`List<Integer> nums = new ArrayList<>();`, { imports: UTIL }) },
      { kind: "compileError", program: program(`List<int> nums = new ArrayList<>();`, { imports: UTIL }) },
      { kind: "compileError", program: program(`List<Integer> nums = new List<>();`, { imports: UTIL }) },
      { kind: "compileError", program: program(`ArrayList<> nums = new ArrayList<Integer>();`, { imports: UTIL }) },
    ],
  },
  {
    id: "java-generic-method",
    language: "java",
    topic: "generics",
    subtopic: "generic methods",
    difficulty: 2,
    type: "predict_output",
    prompt: "What does this print?",
    code: `static <T> T first(List<T> items) {
    return items.get(0);
}

// inside main:
String s = first(List.of("xy", "z"));
System.out.println(s.length());`,
    codeOptions: true,
    options: [
      { id: "a", text: "2" },
      { id: "b", text: "1" },
      { id: "c", text: "Compile error: the result needs a cast to String" },
      { id: "d", text: "xy" },
    ],
    correctOptionId: "a",
    explanation:
      "T is inferred as String from the argument, so first returns a String with no cast needed. That's the point of generics. The first item is \"xy\", which has length 2.",
    objective: "Use type inference with generic methods.",
    tags: ["type inference"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`String s = first(List.of("xy", "z"));\nSystem.out.println(s.length());`, {
          imports: UTIL,
          members: `static <T> T first(List<T> items) {\n    return items.get(0);\n}`,
        }),
        expected: "2",
      },
    ],
  },

  // Enums -------------------------------------------------------------------
  {
    id: "java-enum-ordinal",
    language: "java",
    topic: "enums",
    subtopic: "ordinal",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: withTypes(levelEnum, `System.out.println(Level.HIGH.ordinal());`),
    codeOptions: true,
    options: [
      { id: "a", text: "3" },
      { id: "b", text: "2" },
      { id: "c", text: "HIGH" },
      { id: "d", text: "1" },
    ],
    correctOptionId: "b",
    explanation:
      "ordinal() is the zero-based position in the declaration: LOW is 0, MEDIUM is 1, and HIGH is 2. Avoid storing ordinals, though. Reordering the constants changes them.",
    objective: "Understand enum ordinals.",
    tags: ["enum", "ordinal"],
    version: 1,
    checks: [{ kind: "stdout", program: program(`System.out.println(Level.HIGH.ordinal());`, { types: levelEnum }), expected: "2" }],
  },
  {
    id: "java-enum-valueof-case",
    language: "java",
    topic: "enums",
    subtopic: "valueOf",
    difficulty: 2,
    type: "predict_output",
    prompt: "What happens when this runs?",
    code: withTypes(levelEnum, `Level l = Level.valueOf("high");\nSystem.out.println(l);`),
    codeOptions: true,
    options: [
      { id: "a", text: "HIGH" },
      { id: "b", text: "high" },
      { id: "c", text: "null" },
      { id: "d", text: "Throws IllegalArgumentException" },
    ],
    correctOptionId: "d",
    explanation:
      "valueOf matches the constant name exactly, including case. \"high\" doesn't match HIGH, so it throws IllegalArgumentException. Normalize first: Level.valueOf(input.toUpperCase()).",
    objective: "Know that Enum.valueOf is case-sensitive.",
    tags: ["enum", "valueOf"],
    version: 1,
    checks: [
      {
        kind: "throws",
        program: program(`Level l = Level.valueOf("high");\nSystem.out.println(l);`, { types: levelEnum }),
        exception: "IllegalArgumentException",
      },
    ],
  },

  // Engineering fundamentals ------------------------------------------------
  {
    id: "java-complexity-nested",
    language: "java",
    topic: "complexity",
    difficulty: 1,
    type: "complexity",
    prompt: "grid is an n × n array. What is the time complexity of this code?",
    code: `long total = 0;
for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
        total += grid[i][j];
    }
}`,
    options: [
      { id: "a", text: "O(n)" },
      { id: "b", text: "O(n²)" },
      { id: "c", text: "O(log n)" },
      { id: "d", text: "O(2n)" },
    ],
    correctOptionId: "b",
    explanation:
      "The inner loop runs n times for each of the n outer iterations, which is n × n = n² additions. (O(2n) is just O(n), because constants are dropped.)",
    objective: "Analyze nested loops.",
    tags: ["big-O", "nested loops"],
    version: 1,
    checks: [],
  },
  {
    id: "java-complexity-halving",
    language: "java",
    topic: "complexity",
    difficulty: 2,
    type: "complexity",
    prompt: "What is the time complexity of this loop in terms of n?",
    code: `int steps = 0;
for (int i = n; i > 1; i /= 2) {
    steps++;
}`,
    options: [
      { id: "a", text: "O(n)" },
      { id: "b", text: "O(n / 2)" },
      { id: "c", text: "O(log n)" },
      { id: "d", text: "O(1)" },
    ],
    correctOptionId: "c",
    explanation:
      "i is halved every pass, so the loop runs about log₂(n) times. For n = 1024, it takes 10 steps. Halving the problem each step is the signature of logarithmic algorithms like binary search.",
    objective: "Recognize logarithmic loops.",
    tags: ["big-O", "logarithmic"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`int n = 1024;\nint steps = 0;\nfor (int i = n; i > 1; i /= 2) {\n    steps++;\n}\nSystem.out.println(steps);`),
        expected: "10",
      },
    ],
  },
  {
    id: "java-ds-unique-usernames",
    language: "java",
    topic: "data-structures",
    difficulty: 1,
    type: "data_structure",
    prompt: "A sign-up service checks, many times per second, whether a username is already taken. Which structure fits best?",
    codeOptions: true,
    options: [
      { id: "a", text: "ArrayList<String>" },
      { id: "b", text: "LinkedList<String>" },
      { id: "c", text: "HashSet<String>" },
      { id: "d", text: "String[] re-sorted after every insert" },
    ],
    correctOptionId: "c",
    explanation:
      "HashSet.contains runs in average O(1) time, and a set naturally rejects duplicates. contains on an ArrayList or LinkedList is O(n), because it scans every element.",
    objective: "Pick a set for fast membership checks.",
    tags: ["HashSet", "lookup"],
    version: 1,
    checks: [],
  },
  {
    id: "java-ds-fifo-queue",
    language: "java",
    topic: "data-structures",
    difficulty: 1,
    type: "data_structure",
    prompt: "Support tickets must be handled in the order they arrive. Which structure fits best?",
    options: [
      { id: "a", text: "A queue such as ArrayDeque (first in, first out)" },
      { id: "b", text: "A stack (last in, first out)" },
      { id: "c", text: "A HashSet" },
      { id: "d", text: "A TreeMap keyed by ticket title" },
    ],
    correctOptionId: "a",
    explanation:
      "\"Order of arrival\" means FIFO, which is a queue. ArrayDeque's offer() adds to the back and poll() takes from the front, both in O(1). A stack would serve the newest ticket first.",
    objective: "Match FIFO requirements to a queue.",
    tags: ["Queue", "ArrayDeque"],
    version: 1,
    checks: [
      {
        kind: "stdout",
        program: program(`Deque<String> q = new ArrayDeque<>();\nq.offer("t1");\nq.offer("t2");\nSystem.out.println(q.poll());`, { imports: UTIL }),
        expected: "t1",
      },
    ],
  },
  {
    id: "java-debug-npe",
    language: "java",
    topic: "debugging",
    subtopic: "NullPointerException",
    difficulty: 1,
    type: "predict_output",
    prompt: "What happens when this runs?",
    code: `String name = null;
System.out.println(name.length());`,
    codeOptions: true,
    options: [
      { id: "a", text: "0" },
      { id: "b", text: "Throws NullPointerException" },
      { id: "c", text: "null" },
      { id: "d", text: "Compile error: name might not be initialized" },
    ],
    correctOptionId: "b",
    explanation:
      "name is explicitly initialized to null, so it compiles. Calling any method on null throws NullPointerException at runtime. Modern JDKs print a helpful message naming exactly which reference was null.",
    objective: "Recognize the cause of a NullPointerException.",
    tags: ["NullPointerException"],
    version: 1,
    checks: [{ kind: "throws", program: program(`String name = null;\nSystem.out.println(name.length());`), exception: "NullPointerException" }],
  },
  {
    id: "java-read-stack-trace",
    language: "java",
    topic: "debugging",
    subtopic: "stack traces",
    difficulty: 1,
    type: "debugging",
    prompt: "Your program crashes with the output below. Where should you look first?",
    code: `Exception in thread "main" java.lang.ArithmeticException: / by zero
    at Main.average(Main.java:12)
    at Main.main(Main.java:5)`,
    options: [
      { id: "a", text: "Line 12, inside the average method" },
      { id: "b", text: "Line 5, the first line of main" },
      { id: "c", text: "The JVM's memory settings" },
      { id: "d", text: "Line 1, where the class starts" },
    ],
    correctOptionId: "a",
    explanation:
      "The top frame of a stack trace is where the exception was thrown: Main.java line 12, in average. Lower frames show how execution got there (main called average at line 5). Here, average divided by zero, probably because the list was empty.",
    objective: "Read a stack trace from the top frame down.",
    tags: ["stack trace"],
    version: 1,
    checks: [],
  },
];
