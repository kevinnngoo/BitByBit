import { choice, predict, program, UTIL, withTypes } from "./java-helpers";
import type { QuestionInput } from "./schema";

/**
 * Batch 2 of original BitByBit Java questions. Predict-output questions are
 * generated with `predict()`, so the snippet shown is exactly what's verified.
 */
export const JAVA_QUESTIONS_2: QuestionInput[] = [
  // Variables & data types --------------------------------------------------
  choice({
    id: "java-long-literal",
    topic: "variables",
    subtopic: "literals",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't this line compile?",
    code: `long population = 8000000000;`,
    options: [
      "Underscores are required in large numbers",
      "8000000000 is an int literal, and it's too big for an int. Add an L suffix",
      "long can't hold numbers that large",
      "It needs a cast: (long) 8000000000",
    ],
    correct: 1,
    explanation:
      "Whole-number literals are int by default, and 8000000000 exceeds Integer.MAX_VALUE, so the literal itself is invalid, even though a long could hold the value. Write 8000000000L (and 8_000_000_000L is easier to read). A cast doesn't help, because the literal is rejected before any cast applies.",
    objective: "Use the L suffix for long literals beyond the int range.",
    tags: ["long", "literals"],
    checks: [
      { kind: "compileError", program: program(`long population = 8000000000;`) },
      { kind: "compileError", program: program(`long population = (long) 8000000000;`) },
      { kind: "compiles", program: program(`long population = 8_000_000_000L;`) },
    ],
  }),
  predict({
    id: "java-cast-truncation",
    topic: "variables",
    subtopic: "casting",
    difficulty: 2,
    body: `System.out.println((int) 3.99 + (int) -3.99);`,
    options: ["0", "1", "-1", "7"],
    correct: 0,
    explanation:
      "Casting a double to int truncates toward zero instead of rounding. (int) 3.99 is 3 and (int) -3.99 is -3, so the sum is 0. Use Math.round or Math.floor when you need different behavior.",
    objective: "Know that casting to int truncates toward zero.",
    tags: ["casting"],
  }),
  predict({
    id: "java-floating-point-equality",
    topic: "variables",
    subtopic: "floating point",
    difficulty: 2,
    body: `System.out.println(0.1 + 0.2 == 0.3);`,
    options: ["true", "false", "Compile error"],
    correct: 1,
    explanation:
      "0.1 and 0.2 can't be represented exactly in binary floating point, so their sum is 0.30000000000000004. Compare doubles with a tolerance (Math.abs(a - b) < 1e-9), and use BigDecimal for money.",
    objective: "Avoid == comparisons on floating-point results.",
    tags: ["double", "precision"],
  }),

  // Operators ----------------------------------------------------------------
  predict({
    id: "java-increment-mix",
    topic: "operators",
    subtopic: "increment",
    difficulty: 3,
    body: `int i = 5;
int j = i++ + ++i;
System.out.println(j);`,
    options: ["10", "11", "12", "13"],
    correct: 2,
    explanation:
      "Operands are evaluated left to right. i++ yields 5, then i becomes 6. ++i makes i 7 and yields 7. So j = 5 + 7 = 12. Code like this is legal but hard to read, so avoid it in real projects.",
    objective: "Distinguish postfix and prefix increment values.",
    tags: ["++", "evaluation order"],
  }),
  predict({
    id: "java-operator-precedence",
    topic: "operators",
    subtopic: "precedence",
    difficulty: 1,
    body: `System.out.println(10 / 3 * 3 + 5 % 3);`,
    options: ["12", "10", "11", "9"],
    correct: 2,
    explanation:
      "*, / and % share precedence and run left to right, before +. 10 / 3 is 3 (int division), 3 * 3 is 9, 5 % 3 is 2, and 9 + 2 is 11.",
    objective: "Apply arithmetic precedence and integer division together.",
    tags: ["precedence"],
  }),

  // Strings ------------------------------------------------------------------
  predict({
    id: "java-charat-last",
    topic: "strings",
    subtopic: "charAt",
    difficulty: 1,
    body: `String s = "java";
System.out.println(s.charAt(s.length() - 1));`,
    options: ["v", "a", "Throws StringIndexOutOfBoundsException", "j"],
    correct: 1,
    explanation: "length() is 4, and the last valid index is length() - 1 = 3, which is 'a'. s.charAt(s.length()) would throw.",
    objective: "Index the last character of a string.",
    tags: ["charAt"],
  }),
  predict({
    id: "java-stringbuilder-chain",
    topic: "strings",
    subtopic: "StringBuilder",
    difficulty: 2,
    body: `StringBuilder sb = new StringBuilder("abc");
sb.reverse().append("!");
System.out.println(sb);`,
    options: ["abc!", "!cba", "cba!", "abc"],
    correct: 2,
    explanation:
      "Unlike String, StringBuilder is mutable: reverse() changes sb itself (and returns it, so calls can be chained). append then adds \"!\" to the reversed text.",
    objective: "Use StringBuilder's mutable, chainable methods.",
    tags: ["StringBuilder", "mutability"],
  }),
  predict({
    id: "java-split-empty",
    topic: "strings",
    subtopic: "split",
    difficulty: 3,
    body: `System.out.println("a,,b,".split(",").length);`,
    options: ["2", "3", "4", "5"],
    correct: 1,
    explanation:
      "split keeps empty strings between delimiters, so you get \"a\", \"\", and \"b\", but trailing empty strings are removed. The result has 3 elements. Use split(\",\", -1) to keep trailing empties too.",
    objective: "Predict how split handles empty fields.",
    tags: ["split"],
  }),
  predict({
    id: "java-equals-ignore-case",
    topic: "strings",
    subtopic: "comparison",
    difficulty: 1,
    body: `System.out.println("Bit".equalsIgnoreCase("BIT") + " " + "Bit".equals("BIT"));`,
    options: ["true true", "true false", "false false", "false true"],
    correct: 1,
    explanation: "equals is case-sensitive, and equalsIgnoreCase is not. Both compare characters, not references.",
    objective: "Choose the right string comparison method.",
    tags: ["equals"],
  }),

  // User input ---------------------------------------------------------------
  predict({
    id: "java-parseint-invalid",
    topic: "input",
    subtopic: "parsing",
    difficulty: 1,
    body: `int n = Integer.parseInt("42abc");
System.out.println(n);`,
    options: ["42", "0", "Throws NumberFormatException", "Compile error"],
    correct: 2,
    explanation:
      "parseInt requires the whole string to be a valid integer. It doesn't stop at the first bad character. Wrap user input parsing in try/catch (NumberFormatException) and ask again.",
    objective: "Handle invalid numeric input.",
    tags: ["parseInt", "validation"],
  }),
  predict({
    id: "java-scanner-next-token",
    topic: "input",
    subtopic: "Scanner",
    difficulty: 1,
    prompt: "The user types Ada Lovelace and presses Enter. What does this print?",
    body: `Scanner in = new Scanner(System.in);
String first = in.next();
System.out.println(first);`,
    parts: { imports: UTIL },
    stdin: "Ada Lovelace\n",
    options: ["Ada Lovelace", "Ada", "Lovelace", "(an empty line)"],
    correct: 1,
    explanation: "next() reads one token, which ends at whitespace. To read the entire line, including spaces, use nextLine().",
    objective: "Choose between next() and nextLine().",
    tags: ["Scanner"],
  }),

  // Conditionals -------------------------------------------------------------
  predict({
    id: "java-else-if-order",
    topic: "conditionals",
    subtopic: "else if",
    difficulty: 2,
    body: `int score = 85;
String grade;
if (score >= 60) grade = "D";
else if (score >= 80) grade = "B";
else grade = "F";
System.out.println(grade);`,
    options: ["B", "D", "F", "BD"],
    correct: 1,
    explanation:
      "An else-if chain stops at the first true condition. 85 >= 60 is true, so the more specific >= 80 branch never runs. Order range checks from most restrictive to least: >= 80 before >= 60.",
    objective: "Order else-if conditions correctly.",
    tags: ["else if", "logic bug"],
  }),
  predict({
    id: "java-switch-expression",
    topic: "conditionals",
    subtopic: "switch expressions",
    difficulty: 2,
    body: `int n = 2;
String size = switch (n) {
    case 1, 2 -> "small";
    case 3 -> "medium";
    default -> "large";
};
System.out.println(size);`,
    options: ["small", "medium", "large", "smallmedium"],
    correct: 0,
    explanation:
      "Arrow-form switch expressions (Java 14+) never fall through, can match several labels with commas, and produce a value directly.",
    objective: "Use modern switch expressions.",
    tags: ["switch", "modern Java"],
  }),
  predict({
    id: "java-ternary",
    topic: "conditionals",
    subtopic: "ternary",
    difficulty: 1,
    body: `int age = 17;
System.out.println(age >= 18 ? "adult" : "minor");`,
    options: ["adult", "minor", "true", "Compile error"],
    correct: 1,
    explanation: "condition ? a : b evaluates to a when the condition is true and b otherwise. 17 >= 18 is false.",
    objective: "Read the conditional (ternary) operator.",
    tags: ["ternary"],
  }),

  // Logical operators --------------------------------------------------------
  predict({
    id: "java-not-precedence",
    topic: "logical",
    subtopic: "precedence",
    difficulty: 2,
    body: `System.out.println(!true || false && !false);`,
    options: ["true", "false"],
    correct: 1,
    explanation:
      "! binds tightest, then &&, then ||. That gives false || (false && true), which is false || false, which is false.",
    objective: "Evaluate !, && and || in the right order.",
    tags: ["precedence"],
  }),
  choice({
    id: "java-de-morgan",
    topic: "logical",
    subtopic: "De Morgan",
    difficulty: 2,
    type: "concept",
    prompt: "Which expression is always equivalent to !(loggedIn && verified)?",
    codeOptions: true,
    options: ["!loggedIn && !verified", "!loggedIn || !verified", "loggedIn || verified", "!loggedIn && verified"],
    correct: 1,
    explanation:
      "De Morgan's law: negating an AND flips it to an OR of the negations. \"Not (both true)\" means \"at least one is false\".",
    objective: "Apply De Morgan's laws to simplify conditions.",
    tags: ["De Morgan"],
    checks: [
      {
        kind: "stdout",
        program: program(`boolean ok = true;
for (boolean a : new boolean[]{true, false})
    for (boolean b : new boolean[]{true, false})
        ok &= (!(a && b)) == (!a || !b);
System.out.println(ok);`),
        expected: "true",
      },
    ],
  }),

  // Loops --------------------------------------------------------------------
  predict({
    id: "java-nested-loop-count",
    topic: "loops",
    subtopic: "nested",
    difficulty: 2,
    body: `int count = 0;
for (int i = 0; i < 3; i++) {
    for (int j = 0; j < i; j++) {
        count++;
    }
}
System.out.println(count);`,
    options: ["9", "6", "3", "0"],
    correct: 2,
    explanation: "The inner loop runs i times: 0 times when i = 0, once when i = 1, and twice when i = 2. That's 0 + 1 + 2 = 3.",
    objective: "Count iterations of dependent nested loops.",
    tags: ["nested loops"],
  }),
  predict({
    id: "java-do-while-once",
    topic: "loops",
    subtopic: "do-while",
    difficulty: 1,
    body: `int n = 10;
do {
    n++;
} while (n < 5);
System.out.println(n);`,
    options: ["10", "11", "5", "Nothing: it loops forever"],
    correct: 1,
    explanation: "A do-while checks its condition after the body, so the body always runs at least once.",
    objective: "Know that do-while runs at least once.",
    tags: ["do-while"],
  }),
  predict({
    id: "java-foreach-copy",
    topic: "loops",
    subtopic: "enhanced for",
    difficulty: 2,
    body: `int[] a = {1, 2, 3};
for (int x : a) {
    x *= 2;
}
System.out.println(a[0]);`,
    options: ["2", "1", "6", "Compile error"],
    correct: 1,
    explanation:
      "In an enhanced for loop, x is a copy of each element. Changing x doesn't change the array. Use an index loop (a[i] *= 2) to modify elements.",
    objective: "Know that for-each variables are copies.",
    tags: ["for-each"],
  }),
  predict({
    id: "java-labeled-break",
    topic: "loops",
    subtopic: "break",
    difficulty: 3,
    body: `int found = -1;
outer:
for (int i = 0; i < 3; i++) {
    for (int j = 0; j < 3; j++) {
        if (i * j == 2) {
            found = i * 10 + j;
            break outer;
        }
    }
}
System.out.println(found);`,
    options: ["12", "21", "-1", "22"],
    correct: 0,
    explanation:
      "The first pair with i * j == 2 is i = 1, j = 2, so found is 12. break outer exits both loops, so i = 2, j = 1 is never reached.",
    objective: "Exit nested loops with a labeled break.",
    tags: ["break", "labels"],
  }),

  // Methods ------------------------------------------------------------------
  predict({
    id: "java-recursion-factorial",
    topic: "methods",
    subtopic: "recursion",
    difficulty: 2,
    body: `System.out.println(f(5));`,
    parts: { members: `static int f(int n) {\n    return n <= 1 ? 1 : n * f(n - 1);\n}` },
    options: ["15", "24", "120", "720"],
    correct: 2,
    explanation: "f(5) = 5 × f(4) = 5 × 4 × 3 × 2 × f(1), and the base case f(1) is 1. That's 120.",
    objective: "Trace a recursive method to its base case.",
    tags: ["recursion"],
  }),
  predict({
    id: "java-varargs",
    topic: "methods",
    subtopic: "varargs",
    difficulty: 2,
    body: `System.out.println(sum() + sum(1, 2, 3));`,
    parts: { members: `static int sum(int... nums) {\n    int total = 0;\n    for (int n : nums) total += n;\n    return total;\n}` },
    options: ["6", "Compile error: sum() needs arguments", "0", "123"],
    correct: 0,
    explanation: "A varargs parameter is an array that can be empty. sum() receives an empty array and returns 0, and sum(1, 2, 3) returns 6.",
    objective: "Call methods with variable arguments.",
    tags: ["varargs"],
  }),
  predict({
    id: "java-array-param-reassign",
    topic: "methods",
    subtopic: "references",
    difficulty: 3,
    body: `int[] arr = {1};
change(arr);
System.out.println(arr[0]);`,
    parts: { members: `static void change(int[] a) {\n    a[0] = 9;\n    a = new int[]{7};\n}` },
    options: ["1", "7", "9", "Compile error"],
    correct: 2,
    explanation:
      "The method gets a copy of the reference. a[0] = 9 changes the shared array. Reassigning a to a new array only changes the local copy, so the caller never sees the 7.",
    objective: "Distinguish mutating an object from reassigning a parameter.",
    tags: ["pass-by-value", "references"],
  }),
  choice({
    id: "java-overload-return-type",
    topic: "methods",
    subtopic: "overloading",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: `static int parse(String s) { return Integer.parseInt(s); }
static double parse(String s) { return Double.parseDouble(s); }`,
    options: [
      "Static methods can't be overloaded",
      "Overloads must differ in parameter types or count. A different return type alone isn't enough",
      "parseDouble doesn't exist",
      "Both methods need to be public",
    ],
    correct: 1,
    explanation:
      "Java picks an overload from the arguments at the call site, so two methods with the same name and parameter list are duplicates whatever they return. Rename one (parseInt / parseDouble) or change its parameters.",
    objective: "Know what distinguishes overloaded methods.",
    tags: ["overloading", "compile error"],
    checks: [
      {
        kind: "compileError",
        program: program(`System.out.println(parse("1"));`, {
          members: `static int parse(String s) { return Integer.parseInt(s); }\nstatic double parse(String s) { return Double.parseDouble(s); }`,
        }),
      },
    ],
  }),

  // Arrays -------------------------------------------------------------------
  choice({
    id: "java-print-array",
    topic: "arrays",
    subtopic: "printing",
    difficulty: 1,
    type: "predict_output",
    prompt: "What does this print?",
    code: `int[] nums = {1, 2, 3};
System.out.println(nums);`,
    options: ["[1, 2, 3]", "1 2 3", "Something like [I@6d06d69c (a type code and hash)", "Compile error"],
    correct: 2,
    explanation:
      "Arrays don't override toString(), so println shows the type code ([I means int array) and a hash code. Use Arrays.toString(nums) to print [1, 2, 3].",
    objective: "Print arrays with Arrays.toString.",
    tags: ["toString", "Arrays"],
    checks: [
      { kind: "stdoutMatches", program: program(`int[] nums = {1, 2, 3};\nSystem.out.println(nums);`), pattern: "\\[I@[0-9a-f]+" },
      { kind: "stdout", program: program(`int[] nums = {1, 2, 3};\nSystem.out.println(Arrays.toString(nums));`, { imports: UTIL }), expected: "[1, 2, 3]" },
    ],
  }),
  predict({
    id: "java-array-equals",
    topic: "arrays",
    subtopic: "equality",
    difficulty: 2,
    body: `int[] x = {1, 2};
int[] y = {1, 2};
System.out.println(x.equals(y) + " " + Arrays.equals(x, y));`,
    parts: { imports: UTIL },
    options: ["true true", "false true", "false false", "true false"],
    correct: 1,
    explanation:
      "Arrays inherit equals from Object, which compares references, and these are two different arrays. Arrays.equals compares element by element.",
    objective: "Compare array contents with Arrays.equals.",
    tags: ["equals", "Arrays"],
  }),
  predict({
    id: "java-arrays-sort",
    topic: "arrays",
    subtopic: "sorting",
    difficulty: 1,
    body: `int[] a = {5, 1, 4};
Arrays.sort(a);
System.out.println(a[0] + a[2]);`,
    parts: { imports: UTIL },
    options: ["9", "6", "[1, 4, 5]", "15"],
    correct: 1,
    explanation: "Arrays.sort sorts in place, ascending: {1, 4, 5}. a[0] + a[2] is 1 + 5 = 6. Numeric + on ints adds; it doesn't concatenate.",
    objective: "Sort arrays in place.",
    tags: ["Arrays.sort"],
  }),

  // Classes & objects --------------------------------------------------------
  predict({
    id: "java-static-counter",
    topic: "classes",
    subtopic: "static",
    difficulty: 2,
    body: `Ticket t1 = new Ticket();
Ticket t2 = new Ticket();
Ticket t3 = new Ticket();
System.out.println(t1.id + " " + Ticket.count);`,
    parts: { types: `class Ticket {\n    static int count = 0;\n    int id;\n\n    Ticket() {\n        id = ++count;\n    }\n}` },
    options: ["1 1", "3 3", "1 3", "0 3"],
    correct: 2,
    explanation:
      "count is static, so all Ticket objects share one counter. id is per object: t1 got 1 when it was created. By the time we print, count has reached 3.",
    objective: "Distinguish static (shared) and instance fields.",
    tags: ["static"],
  }),
  predict({
    id: "java-tostring-override",
    topic: "classes",
    subtopic: "toString",
    difficulty: 1,
    body: `System.out.println("Hi, " + new User("Ana"));`,
    parts: {
      types: `class User {\n    private final String name;\n    User(String name) { this.name = name; }\n\n    @Override\n    public String toString() { return "User(" + name + ")"; }\n}`,
    },
    options: ["Hi, User(Ana)", "Hi, Ana", "Hi, User@1b6d3586", "Compile error"],
    correct: 0,
    explanation: "String concatenation and println call toString() on objects. Overriding it gives readable output, which helps a lot in logs and debugging.",
    objective: "Override toString for readable objects.",
    tags: ["toString"],
  }),
  choice({
    id: "java-static-context",
    topic: "classes",
    subtopic: "static",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: `class Counter {
    int count;

    static void increment() {
        count++;
    }
}`,
    options: [
      "count must be initialized to 0",
      "++ can't be used on fields",
      "A static method has no this, so it can't use the instance field count",
      "Methods named increment are reserved",
    ],
    correct: 2,
    explanation:
      "Static methods belong to the class, not to any object, so there's no particular count to update. Make the method non-static, or make count static if it really should be shared.",
    objective: "Know what static methods can access.",
    tags: ["static", "compile error"],
    checks: [
      { kind: "compileError", program: program(`Counter.increment();`, { types: `class Counter {\n    int count;\n    static void increment() {\n        count++;\n    }\n}` }) },
    ],
  }),
  predict({
    id: "java-default-equals",
    topic: "classes",
    subtopic: "equals",
    difficulty: 2,
    body: `Point a = new Point(1, 2);
Point b = new Point(1, 2);
System.out.println(a.equals(b));`,
    parts: { types: `class Point {\n    int x, y;\n    Point(int x, int y) { this.x = x; this.y = y; }\n}` },
    options: ["true", "false", "Compile error"],
    correct: 1,
    explanation:
      "Without an override, equals is inherited from Object and compares references. Override equals (and hashCode), or use a record: record Point(int x, int y) {} gets value equality for free.",
    objective: "Know that equals defaults to reference equality.",
    tags: ["equals", "records"],
  }),

  // Constructors -------------------------------------------------------------
  choice({
    id: "java-no-default-constructor",
    topic: "constructors",
    subtopic: "default constructor",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why does new User() fail to compile?",
    code: withTypes(`class User {\n    String name;\n\n    User(String name) {\n        this.name = name;\n    }\n}`, `User u = new User();`),
    options: [
      "Fields must be private",
      "Once you declare any constructor, Java stops generating the no-argument default constructor",
      "Constructors can't have parameters",
      "new must be followed by a variable name",
    ],
    correct: 1,
    explanation:
      "Java adds a default no-argument constructor only when a class declares none. Add User() { } explicitly (or pass a name) if you need both.",
    objective: "Know when the default constructor exists.",
    tags: ["constructors", "compile error"],
    checks: [
      { kind: "compileError", program: program(`User u = new User();`, { types: `class User {\n    String name;\n    User(String name) {\n        this.name = name;\n    }\n}` }) },
    ],
  }),
  predict({
    id: "java-init-order",
    topic: "constructors",
    subtopic: "initialization order",
    difficulty: 2,
    body: `System.out.println(new Box().v);`,
    parts: { types: `class Box {\n    int v = 1;\n\n    Box() {\n        v = v * 10;\n    }\n}` },
    options: ["0", "1", "10", "Compile error"],
    correct: 2,
    explanation: "Field initializers run before the constructor body. v is 1 by the time the constructor multiplies it by 10.",
    objective: "Know the order of field initialization and constructors.",
    tags: ["initialization"],
  }),
  choice({
    id: "java-final-field-unassigned",
    topic: "constructors",
    subtopic: "final",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: `class Account {
    private final String id;

    Account() { }
}`,
    options: [
      "final fields can't be private",
      "A final field must be assigned exactly once, here or in every constructor",
      "Classes need at least one public method",
      "String fields default to null, so final isn't allowed",
    ],
    correct: 1,
    explanation:
      "The compiler checks that every constructor definitely assigns each final field (unless it's initialized where it's declared). Add a parameter: Account(String id) { this.id = id; }.",
    objective: "Initialize final fields in constructors.",
    tags: ["final", "immutability"],
    checks: [
      { kind: "compileError", program: program(`new Account();`, { types: `class Account {\n    private final String id;\n    Account() { }\n}` }) },
      { kind: "compiles", program: program(`new Account("a1");`, { types: `class Account {\n    private final String id;\n    Account(String id) { this.id = id; }\n}` }) },
    ],
  }),

  // Encapsulation ------------------------------------------------------------
  choice({
    id: "java-setter-validation",
    topic: "encapsulation",
    subtopic: "validation",
    difficulty: 2,
    type: "choose_implementation",
    prompt: "Which setAge body best protects the object from invalid data?",
    codeOptions: true,
    options: [
      "this.age = age;",
      "if (age < 0) {\n    throw new IllegalArgumentException(\"age must be >= 0\");\n}\nthis.age = age;",
      "this.age = Math.abs(age);",
      "if (age < 0) return;\nthis.age = age;",
    ],
    correct: 1,
    explanation:
      "Failing loudly with IllegalArgumentException tells the caller exactly what went wrong. Silently \"fixing\" the value with Math.abs, or ignoring it, hides bugs and leaves callers thinking the update worked.",
    objective: "Validate input in setters and fail fast.",
    tags: ["validation", "exceptions"],
    checks: [
      {
        kind: "throws",
        program: program(`new Person().setAge(-3);`, {
          types: `class Person {\n    private int age;\n    void setAge(int age) {\n        if (age < 0) {\n            throw new IllegalArgumentException("age must be >= 0");\n        }\n        this.age = age;\n    }\n}`,
        }),
        exception: "IllegalArgumentException",
      },
    ],
  }),
  choice({
    id: "java-private-access",
    topic: "encapsulation",
    subtopic: "access modifiers",
    difficulty: 1,
    type: "spot_bug",
    prompt: "Main tries to change an account's balance. Why won't it compile?",
    code: withTypes(`class Account {\n    private int balance;\n}`, `Account a = new Account();\na.balance = 500;`),
    options: [
      "balance hasn't been initialized",
      "private members are only accessible inside the Account class",
      "int fields can't be assigned directly",
      "Account needs a constructor",
    ],
    correct: 1,
    explanation: "private restricts access to code inside the same class. Expose a method like deposit(int amount) that can enforce the rules.",
    objective: "Understand private access.",
    tags: ["private"],
    checks: [{ kind: "compileError", program: program(`Account a = new Account();\na.balance = 500;`, { types: `class Account {\n    private int balance;\n}` }) }],
  }),

  // Inheritance --------------------------------------------------------------
  predict({
    id: "java-super-call",
    topic: "inheritance",
    subtopic: "super",
    difficulty: 1,
    body: `System.out.println(new B().hi());`,
    parts: { types: `class A {\n    String hi() { return "A"; }\n}\n\nclass B extends A {\n    @Override\n    String hi() { return super.hi() + "B"; }\n}` },
    options: ["B", "AB", "BA", "Infinite recursion"],
    correct: 1,
    explanation: "super.hi() calls the parent's version, which returns \"A\". B then appends \"B\". This is how an override extends behavior instead of replacing it.",
    objective: "Call the parent implementation with super.",
    tags: ["super", "override"],
  }),
  choice({
    id: "java-single-inheritance",
    topic: "inheritance",
    subtopic: "extends",
    difficulty: 1,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: `class Animal { }
class Pet { }
class Dog extends Animal, Pet { }`,
    options: [
      "Java classes can extend only one class. Use interfaces for multiple types",
      "Classes must have bodies with at least one method",
      "Animal and Pet must be abstract",
      "The order should be extends Pet, Animal",
    ],
    correct: 0,
    explanation: "Java supports single inheritance of classes but lets a class implement many interfaces: class Dog extends Animal implements Pet.",
    objective: "Know Java's single class inheritance rule.",
    tags: ["extends", "interfaces"],
    checks: [
      { kind: "compileError", program: program(``, { types: `class Animal { }\nclass Pet { }\nclass Dog extends Animal, Pet { }` }) },
      { kind: "compiles", program: program(``, { types: `class Animal { }\ninterface Pet { }\nclass Dog extends Animal implements Pet { }` }) },
    ],
  }),
  predict({
    id: "java-static-hiding",
    topic: "inheritance",
    subtopic: "static methods",
    difficulty: 3,
    prompt: "Static methods with the same signature. What does this print?",
    body: `Parent p = new Child();
System.out.println(p.name());`,
    parts: { types: `class Parent {\n    static String name() { return "Parent"; }\n}\n\nclass Child extends Parent {\n    static String name() { return "Child"; }\n}` },
    options: ["Child", "Parent", "Compile error"],
    correct: 1,
    explanation:
      "Static methods aren't overridden. They're hidden, and the call is resolved at compile time from the declared type (Parent). Only instance methods use dynamic dispatch. Calling static methods through an instance is legal but misleading; write Parent.name().",
    objective: "Distinguish method hiding from overriding.",
    tags: ["static", "hiding"],
  }),

  // Interfaces ---------------------------------------------------------------
  choice({
    id: "java-interface-constant",
    topic: "interfaces",
    subtopic: "constants",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't the last line compile?",
    code: withTypes(`interface Limits {\n    int MAX_USERS = 3;\n}`, `Limits.MAX_USERS = 4;`),
    options: [
      "Interfaces can't have fields",
      "Interface fields are implicitly public static final, so they can't be reassigned",
      "MAX_USERS must be accessed through an object",
      "Constants must be declared with const",
    ],
    correct: 1,
    explanation: "Every field in an interface is automatically a public static final constant, so it can't be reassigned.",
    objective: "Know the implicit modifiers of interface fields.",
    tags: ["interfaces", "final"],
    checks: [{ kind: "compileError", program: program(`Limits.MAX_USERS = 4;`, { types: `interface Limits {\n    int MAX_USERS = 3;\n}` }) }],
  }),
  predict({
    id: "java-comparator-lambda",
    topic: "interfaces",
    subtopic: "lambdas",
    difficulty: 2,
    body: `List<String> words = new ArrayList<>(List.of("ccc", "a", "bb"));
words.sort((x, y) -> x.length() - y.length());
System.out.println(words);`,
    parts: { imports: UTIL },
    options: ["[ccc, a, bb]", "[a, bb, ccc]", "[ccc, bb, a]", "[a, ccc, bb]"],
    correct: 1,
    explanation:
      "Comparator is a functional interface, so a lambda can implement it. A negative result puts x first, so shorter strings come first. Comparator.comparingInt(String::length) is a clearer way to write it.",
    objective: "Implement a functional interface with a lambda.",
    tags: ["Comparator", "lambda"],
  }),
  choice({
    id: "java-default-conflict",
    topic: "interfaces",
    subtopic: "default methods",
    difficulty: 3,
    type: "spot_bug",
    prompt: "Robot implements two interfaces that both define a default hello(). Why won't it compile?",
    code: `interface English { default String hello() { return "Hello"; } }
interface Spanish { default String hello() { return "Hola"; } }

class Robot implements English, Spanish { }`,
    options: [
      "A class can implement only one interface",
      "Java can't choose between the two defaults, so Robot must override hello()",
      "Default methods must be static",
      "Interfaces can't return String",
    ],
    correct: 1,
    explanation:
      "When two inherited defaults clash, the class must resolve it by overriding, and it can delegate explicitly: public String hello() { return English.super.hello(); }.",
    objective: "Resolve conflicting default methods.",
    tags: ["default methods", "diamond problem"],
    checks: [
      {
        kind: "compileError",
        program: program(``, {
          types: `interface English { default String hello() { return "Hello"; } }\ninterface Spanish { default String hello() { return "Hola"; } }\nclass Robot implements English, Spanish { }`,
        }),
      },
      {
        kind: "stdout",
        program: program(`System.out.println(new Robot().hello());`, {
          types: `interface English { default String hello() { return "Hello"; } }\ninterface Spanish { default String hello() { return "Hola"; } }\nclass Robot implements English, Spanish {\n    public String hello() { return English.super.hello(); }\n}`,
        }),
        expected: "Hello",
      },
    ],
  }),

  // Polymorphism -------------------------------------------------------------
  predict({
    id: "java-instanceof-pattern",
    topic: "polymorphism",
    subtopic: "instanceof",
    difficulty: 1,
    body: `Object o = "hello";
if (o instanceof String s) {
    System.out.println(s.length());
} else {
    System.out.println("not a string");
}`,
    options: ["5", "not a string", "Compile error: s is undefined", "hello"],
    correct: 0,
    explanation: "Pattern matching for instanceof (Java 16+) tests the type and binds a typed variable in one step. No separate cast is needed.",
    objective: "Use instanceof pattern matching.",
    tags: ["instanceof", "modern Java"],
  }),
  predict({
    id: "java-class-cast",
    topic: "polymorphism",
    subtopic: "casting",
    difficulty: 2,
    body: `Object o = Integer.valueOf(5);
String s = (String) o;
System.out.println(s);`,
    options: ["5", "null", "Throws ClassCastException", "Compile error"],
    correct: 2,
    explanation:
      "The cast compiles, because an Object might be a String, but at runtime the object is an Integer. Check with instanceof before casting, or convert with String.valueOf(o).",
    objective: "Recognize invalid downcasts.",
    tags: ["casting", "ClassCastException"],
  }),
  choice({
    id: "java-abstract-instantiation",
    topic: "polymorphism",
    subtopic: "abstract classes",
    difficulty: 1,
    type: "spot_bug",
    prompt: "Why won't the last line compile?",
    code: withTypes(`abstract class Shape {\n    abstract double area();\n}`, `Shape s = new Shape();`),
    options: [
      "Abstract classes can't be instantiated directly. Create a concrete subclass",
      "area() needs a body",
      "Shape variables can't hold objects",
      "Abstract classes need a constructor",
    ],
    correct: 0,
    explanation: "An abstract class is a partial blueprint. Instantiate a subclass that implements every abstract method, like new Circle(2), and use Shape as the variable type.",
    objective: "Know that abstract classes can't be instantiated.",
    tags: ["abstract"],
    checks: [{ kind: "compileError", program: program(`Shape s = new Shape();`, { types: `abstract class Shape {\n    abstract double area();\n}` }) }],
  }),

  // Collections --------------------------------------------------------------
  predict({
    id: "java-set-duplicates",
    topic: "collections",
    subtopic: "Set",
    difficulty: 1,
    body: `Set<String> tags = new HashSet<>();
tags.add("java");
tags.add("sql");
boolean added = tags.add("java");
System.out.println(added + " " + tags.size());`,
    parts: { imports: UTIL },
    options: ["true 3", "false 2", "true 2", "Throws IllegalArgumentException"],
    correct: 1,
    explanation: "Sets hold unique elements. add returns false when the element was already present, and the size stays 2.",
    objective: "Use Set to keep unique values.",
    tags: ["HashSet"],
  }),
  predict({
    id: "java-list-of-immutable",
    topic: "collections",
    subtopic: "immutable lists",
    difficulty: 2,
    body: `List<Integer> nums = List.of(1, 2);
nums.add(3);
System.out.println(nums);`,
    parts: { imports: UTIL },
    options: ["[1, 2, 3]", "[1, 2]", "Throws UnsupportedOperationException", "Compile error"],
    correct: 2,
    explanation:
      "List.of returns an unmodifiable list. The add method exists on the List interface, so it compiles, but it fails at runtime. Wrap it in new ArrayList<>(List.of(...)) when you need to modify the list.",
    objective: "Know that List.of is unmodifiable.",
    tags: ["List.of", "immutability"],
  }),
  predict({
    id: "java-treeset-order",
    topic: "collections",
    subtopic: "TreeSet",
    difficulty: 1,
    body: `Set<Integer> s = new TreeSet<>(List.of(5, 1, 3, 1));
System.out.println(s);`,
    parts: { imports: UTIL },
    options: ["[5, 1, 3, 1]", "[5, 1, 3]", "[1, 3, 5]", "[1, 1, 3, 5]"],
    correct: 2,
    explanation: "TreeSet keeps elements sorted and unique. The duplicate 1 is dropped and the rest are kept in ascending order.",
    objective: "Use TreeSet for sorted unique values.",
    tags: ["TreeSet", "sorting"],
  }),
  predict({
    id: "java-deque-stack",
    topic: "collections",
    subtopic: "Deque",
    difficulty: 2,
    body: `Deque<Integer> stack = new ArrayDeque<>();
stack.push(1);
stack.push(2);
stack.push(3);
System.out.println(stack.pop() + " " + stack.peek());`,
    parts: { imports: UTIL },
    options: ["1 2", "3 3", "3 2", "1 1"],
    correct: 2,
    explanation: "push and pop work on the front of the deque (last in, first out). pop removes 3, and peek then looks at 2 without removing it.",
    objective: "Use ArrayDeque as a stack.",
    tags: ["ArrayDeque", "stack"],
  }),

  // Exceptions ---------------------------------------------------------------
  predict({
    id: "java-finally-with-return",
    topic: "exceptions",
    subtopic: "finally",
    difficulty: 3,
    body: `System.out.println(load());`,
    parts: { members: `static int load() {\n    try {\n        return 1;\n    } finally {\n        System.out.print("F");\n    }\n}` },
    options: ["1", "F1", "1F", "F"],
    correct: 1,
    explanation:
      "finally runs even when try returns. The return value 1 is computed first, then finally prints F, then the method returns, and only then does println print 1.",
    objective: "Know that finally runs before a method returns.",
    tags: ["finally", "return"],
  }),
  choice({
    id: "java-catch-order",
    topic: "exceptions",
    subtopic: "catch order",
    difficulty: 2,
    type: "spot_bug",
    prompt: "Why won't this compile?",
    code: `try {
    int x = 10 / 0;
} catch (RuntimeException e) {
    System.out.println("runtime");
} catch (ArithmeticException e) {
    System.out.println("math");
}`,
    options: [
      "10 / 0 is a compile error",
      "ArithmeticException is a subclass of RuntimeException, so the second catch can never run",
      "You can only have one catch block",
      "Catch parameters must have different names",
    ],
    correct: 1,
    explanation: "Catch blocks are checked top to bottom. Put specific exceptions before general ones; the compiler rejects a catch block that can never be reached.",
    objective: "Order catch blocks from specific to general.",
    tags: ["catch", "compile error"],
    checks: [
      {
        kind: "compileError",
        program: program(`try {\n    int x = 10 / 0;\n} catch (RuntimeException e) {\n    System.out.println("runtime");\n} catch (ArithmeticException e) {\n    System.out.println("math");\n}`),
      },
    ],
  }),
  predict({
    id: "java-try-with-resources",
    topic: "exceptions",
    subtopic: "try-with-resources",
    difficulty: 2,
    body: `try (Res r = new Res()) {
    System.out.println("body");
}
System.out.println("after");`,
    parts: { types: `class Res implements AutoCloseable {\n    @Override\n    public void close() { System.out.println("close"); }\n}` },
    options: ["body\nafter", "body\nclose\nafter", "close\nbody\nafter", "body\nafter\nclose"],
    correct: 1,
    explanation: "try-with-resources calls close() automatically when the block ends, even if it throws. Use it for files, sockets, and database connections.",
    objective: "Use try-with-resources to close resources reliably.",
    tags: ["AutoCloseable"],
  }),

  // Generics -----------------------------------------------------------------
  predict({
    id: "java-bounded-generic",
    topic: "generics",
    subtopic: "bounded types",
    difficulty: 2,
    body: `System.out.println(max("pear", "apple"));`,
    parts: { members: `static <T extends Comparable<T>> T max(T a, T b) {\n    return a.compareTo(b) >= 0 ? a : b;\n}` },
    options: ["apple", "pear", "Compile error: Strings can't be compared"],
    correct: 1,
    explanation:
      "The bound T extends Comparable<T> lets the method call compareTo. String is Comparable, and \"pear\" comes after \"apple\" alphabetically, so it's the max.",
    objective: "Use bounded type parameters.",
    tags: ["Comparable", "bounds"],
  }),
  choice({
    id: "java-generic-invariance",
    topic: "generics",
    subtopic: "variance",
    difficulty: 3,
    type: "concept",
    prompt: "Why doesn't List<Object> objs = new ArrayList<String>(); compile, even though String is an Object?",
    options: [
      "Generic types are invariant. If it were allowed, objs.add(42) would put an Integer into a list of Strings",
      "ArrayList can't be assigned to List",
      "Object isn't a valid type argument",
      "It does compile",
    ],
    correct: 0,
    explanation:
      "List<String> is not a subtype of List<Object>. That protects the list's contents. Use List<? extends Object> (read-only) or List<?> when you need to accept any list.",
    objective: "Understand why generics are invariant.",
    tags: ["variance", "wildcards"],
    checks: [
      { kind: "compileError", program: program(`List<Object> objs = new ArrayList<String>();`, { imports: UTIL }) },
      { kind: "compiles", program: program(`List<? extends Object> objs = new ArrayList<String>();`, { imports: UTIL }) },
    ],
  }),

  // HashMaps -----------------------------------------------------------------
  predict({
    id: "java-linkedhashmap-order",
    topic: "hashmaps",
    subtopic: "ordering",
    difficulty: 2,
    body: `Map<String, Integer> m = new LinkedHashMap<>();
m.put("b", 1);
m.put("a", 2);
m.put("b", 3);
System.out.println(m);`,
    parts: { imports: UTIL },
    options: ["{a=2, b=3}", "{b=3, a=2}", "{b=1, a=2, b=3}", "{a=2, b=1}"],
    correct: 1,
    explanation:
      "LinkedHashMap keeps insertion order. Re-putting an existing key updates its value without moving it. HashMap promises no order at all, and TreeMap sorts by key.",
    objective: "Choose a map implementation by ordering needs.",
    tags: ["LinkedHashMap"],
  }),
  predict({
    id: "java-map-merge",
    topic: "hashmaps",
    subtopic: "merge",
    difficulty: 2,
    body: `Map<String, Integer> votes = new HashMap<>();
for (String v : List.of("yes", "no", "yes")) {
    votes.merge(v, 1, Integer::sum);
}
System.out.println(votes.get("yes"));`,
    parts: { imports: UTIL },
    options: ["1", "2", "3", "null"],
    correct: 1,
    explanation: "merge puts 1 if the key is absent, otherwise combines the old and new values with Integer::sum. It's a concise counter.",
    objective: "Count with Map.merge.",
    tags: ["merge", "counting"],
  }),
  choice({
    id: "java-equals-without-hashcode",
    topic: "hashmaps",
    subtopic: "hashCode",
    difficulty: 3,
    type: "concept",
    prompt: "A Key class overrides equals() but not hashCode(). What goes wrong when you use it in a HashSet or HashMap?",
    options: [
      "Nothing. HashMap only uses equals",
      "It won't compile",
      "Equal keys usually land in different buckets, so duplicates appear and lookups miss",
      "Every key collides, so the map becomes slow but correct",
    ],
    correct: 2,
    explanation:
      "Hash collections find the bucket using hashCode() before calling equals(). Equal objects must have equal hash codes. Override both together, or use a record, which does it for you.",
    objective: "Keep equals and hashCode consistent.",
    tags: ["hashCode", "equals"],
    checks: [
      {
        kind: "stdout",
        program: program(`Set<Key> set = new HashSet<>();\nfor (int i = 0; i < 100; i++) set.add(new Key(1));\nSystem.out.println(set.size() > 1);`, {
          imports: UTIL,
          types: `class Key {\n    final int v;\n    Key(int v) { this.v = v; }\n    @Override public boolean equals(Object o) { return o instanceof Key k && k.v == v; }\n}`,
        }),
        expected: "true",
      },
    ],
  }),

  // Enums --------------------------------------------------------------------
  predict({
    id: "java-enum-fields",
    topic: "enums",
    subtopic: "fields",
    difficulty: 2,
    body: `System.out.println(Coin.DIME.cents * 3);`,
    parts: { types: `enum Coin {\n    PENNY(1), NICKEL(5), DIME(10);\n\n    final int cents;\n\n    Coin(int cents) { this.cents = cents; }\n}` },
    options: ["30", "6", "DIMEDIMEDIME", "Compile error"],
    correct: 0,
    explanation: "Enums can have fields and constructors. Each constant passes its own value, so DIME.cents is 10.",
    objective: "Attach data to enum constants.",
    tags: ["enum"],
  }),
  predict({
    id: "java-enum-values",
    topic: "enums",
    subtopic: "values",
    difficulty: 1,
    body: `for (Size s : Size.values()) {
    System.out.print(s.name().charAt(0));
}`,
    parts: { types: `enum Size { SMALL, MEDIUM, LARGE }` },
    options: ["SML", "LMS", "012", "Compile error"],
    correct: 0,
    explanation: "values() returns the constants in declaration order, and name() returns each constant's name as a String.",
    objective: "Iterate over enum constants.",
    tags: ["enum", "values"],
  }),

  // Complexity ---------------------------------------------------------------
  choice({
    id: "java-complexity-constant-inner",
    topic: "complexity",
    difficulty: 2,
    type: "complexity",
    prompt: "What's the time complexity in terms of n?",
    code: `for (int i = 0; i < n; i++) {
    for (int j = 0; j < 10; j++) {
        total += i * j;
    }
}`,
    options: ["O(n²)", "O(10n)", "O(n)", "O(log n)"],
    correct: 2,
    explanation:
      "The inner loop always runs 10 times, a constant. 10 × n operations is O(n), because Big-O drops constant factors. Nested loops only mean O(n²) when both depend on n.",
    objective: "Don't assume nested loops are quadratic.",
    tags: ["big-O"],
    checks: [],
  }),
  choice({
    id: "java-complexity-list-get",
    topic: "complexity",
    difficulty: 2,
    type: "complexity",
    prompt: "What does list.get(i) cost for an ArrayList versus a LinkedList?",
    options: [
      "O(1) for both",
      "O(1) for ArrayList, O(n) for LinkedList",
      "O(n) for ArrayList, O(1) for LinkedList",
      "O(log n) for both",
    ],
    correct: 1,
    explanation:
      "ArrayList is backed by an array, so it jumps straight to index i. LinkedList has to walk node by node from an end. Looping with get(i) over a LinkedList is therefore O(n²); use an iterator or for-each.",
    objective: "Know access costs of common lists.",
    tags: ["ArrayList", "LinkedList"],
    checks: [],
  }),

  // Data structures ----------------------------------------------------------
  choice({
    id: "java-ds-undo",
    topic: "data-structures",
    difficulty: 1,
    type: "data_structure",
    prompt: "A text editor needs an Undo button that reverses the most recent action first. Which structure fits?",
    options: ["A queue (first in, first out)", "A stack (last in, first out)", "A HashMap", "A sorted TreeSet"],
    correct: 1,
    explanation: "Undo reverses actions in the opposite order they happened, which is last in, first out. In Java, use ArrayDeque with push and pop.",
    objective: "Match LIFO requirements to a stack.",
    tags: ["stack"],
    checks: [],
  }),
  choice({
    id: "java-ds-sorted-range",
    topic: "data-structures",
    difficulty: 2,
    type: "data_structure",
    prompt: "You store prices by timestamp and often need every entry between 9:00 and 10:00 in time order. Which fits best?",
    codeOptions: true,
    options: ["HashMap<Long, Double>", "TreeMap<Long, Double>", "ArrayList<Double>", "HashSet<Long>"],
    correct: 1,
    explanation:
      "TreeMap keeps keys sorted and supports range queries like subMap(from, to) in O(log n + k). A HashMap would have to scan and sort every key.",
    objective: "Use sorted maps for range queries.",
    tags: ["TreeMap"],
    checks: [
      {
        kind: "stdout",
        program: program(`TreeMap<Long, Double> p = new TreeMap<>();\np.put(900L, 1.0); p.put(930L, 2.0); p.put(1015L, 3.0);\nSystem.out.println(p.subMap(900L, true, 1000L, true).values());`, { imports: UTIL }),
        expected: "[1.0, 2.0]",
      },
    ],
  }),

  // Debugging ----------------------------------------------------------------
  predict({
    id: "java-stack-overflow",
    topic: "debugging",
    subtopic: "recursion",
    difficulty: 2,
    body: `System.out.println(countDown(3));`,
    parts: { members: `static int countDown(int n) {\n    return countDown(n - 1) + 1;\n}` },
    options: ["3", "0", "Throws StackOverflowError", "Compile error"],
    correct: 2,
    explanation:
      "There's no base case, so every call makes another call until the call stack runs out. A recursive method needs a condition that stops it, such as if (n == 0) return 0;.",
    objective: "Diagnose missing base cases in recursion.",
    tags: ["recursion", "StackOverflowError"],
  }),
  choice({
    id: "java-debug-string-compare",
    topic: "debugging",
    subtopic: "string comparison",
    difficulty: 2,
    type: "debugging",
    prompt: "A user types yes, but this prints \"no\". What's the fix?",
    code: `Scanner in = new Scanner(System.in);
String answer = in.nextLine();
if (answer == "yes") {
    System.out.println("yes!");
} else {
    System.out.println("no");
}`,
    codeOptions: true,
    options: ['if (answer.equals("yes"))', 'if (answer = "yes")', 'if (answer == "yes".trim())', 'if ((Object) answer == "yes")'],
    correct: 0,
    explanation:
      "== compares references. Text read from input is a new String object, so it's never the same object as the \"yes\" literal. Compare contents with equals, or \"yes\".equals(answer), which is also null-safe.",
    objective: "Spot == used for string comparison.",
    tags: ["equals", "Scanner"],
    checks: [
      {
        kind: "stdout",
        program: program(`Scanner in = new Scanner(System.in);\nString answer = in.nextLine();\nif (answer == "yes") {\n    System.out.println("yes!");\n} else {\n    System.out.println("no");\n}`, { imports: UTIL }),
        expected: "no",
        stdin: "yes\n",
      },
      {
        kind: "stdout",
        program: program(`Scanner in = new Scanner(System.in);\nString answer = in.nextLine();\nif (answer.equals("yes")) {\n    System.out.println("yes!");\n} else {\n    System.out.println("no");\n}`, { imports: UTIL }),
        expected: "yes!",
        stdin: "yes\n",
      },
    ],
  }),
  choice({
    id: "java-debug-infinite-while",
    topic: "debugging",
    subtopic: "loops",
    difficulty: 1,
    type: "debugging",
    prompt: "This program prints 0 forever. What's the bug?",
    code: `int i = 0;
while (i < 3) {
    System.out.println(i);
}`,
    options: ["The condition should be i <= 3", "i is never incremented, so i < 3 stays true", "println can't print ints", "while loops need a break"],
    correct: 1,
    explanation:
      "Nothing inside the loop changes i, so the condition never becomes false. Add i++; in the body, or use a for loop, which keeps the update next to the condition.",
    objective: "Find the missing update in a loop.",
    tags: ["infinite loop"],
    checks: [],
  }),
];

