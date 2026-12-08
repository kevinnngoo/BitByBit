import { predictPy } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Batch 2 of original BitByBit Python questions: brings every skill to six
 * questions, so a five-question lesson always has one to rotate in.
 * Each one runs on CPython in `npm run verify:questions`.
 */
export const PYTHON_QUESTIONS_2: QuestionInput[] = [
  // Variables & types --------------------------------------------------------
  predictPy({
    id: "py-bool-is-int",
    topic: "py-basics",
    subtopic: "bool",
    difficulty: 2,
    code: `print(True + True, type(True + 1).__name__)`,
    options: ["TrueTrue bool", "2 int", "Raises TypeError", "2 bool"],
    correct: 1,
    explanation:
      "bool is a subclass of int: True behaves like 1 and False like 0 in arithmetic. True + True is 2, and adding a bool to an int gives a plain int.",
    objective: "Know that bool is a subclass of int.",
    tags: ["bool", "int"],
  }),
  predictPy({
    id: "py-float-precision",
    topic: "py-basics",
    subtopic: "float",
    difficulty: 2,
    code: `print(0.1 + 0.2 == 0.3, round(0.1 + 0.2, 2) == 0.3)`,
    options: ["True True", "False False", "False True", "True False"],
    correct: 2,
    explanation:
      "0.1 and 0.2 can't be stored exactly in binary floating point, so their sum is 0.30000000000000004, not 0.3. Rounding (or math.isclose) is the usual way to compare floats.",
    objective: "Compare floats with rounding or a tolerance, not ==.",
    tags: ["float", "precision"],
  }),
  predictPy({
    id: "py-tuple-swap",
    topic: "py-basics",
    subtopic: "multiple assignment",
    difficulty: 1,
    code: `a, b = 1, 2
a, b = b, a + b
print(a, b)`,
    options: ["2 4", "1 2", "2 2", "2 3"],
    correct: 3,
    explanation:
      "The right side is evaluated completely first, using the old values: (2, 1 + 2). Only then are a and b assigned, giving 2 and 3. No temporary variable needed.",
    objective: "Use tuple assignment, which evaluates the right side first.",
    tags: ["assignment", "tuples"],
  }),

  // Strings ------------------------------------------------------------------
  predictPy({
    id: "py-str-repeat-index",
    topic: "py-strings",
    subtopic: "indexing",
    difficulty: 1,
    code: `s = "ab" * 3
print(s[-1], len(s))`,
    options: ["b 6", "a 6", "b 3", "ab 3"],
    correct: 0,
    explanation: "\"ab\" * 3 repeats the string: \"ababab\", which has 6 characters. Index -1 is the last character, b.",
    objective: "Repeat strings with * and index from the end with negatives.",
    tags: ["strings", "indexing"],
  }),
  predictPy({
    id: "py-find-vs-index",
    topic: "py-strings",
    subtopic: "find",
    difficulty: 2,
    code: `s = "hello"
print(s.find("z"), s.index("l"))`,
    options: ["Raises ValueError", "-1 2", "None 2", "-1 3"],
    correct: 1,
    explanation:
      "find returns -1 when the text isn't there, while index raises ValueError. Here index looks for \"l\", which first appears at position 2, so nothing is raised.",
    objective: "Know that find returns -1 and index raises when there's no match.",
    tags: ["find", "index"],
  }),

  // Conditionals & truthiness -----------------------------------------------
  predictPy({
    id: "py-chained-ternary",
    topic: "py-conditionals",
    subtopic: "conditional expression",
    difficulty: 2,
    code: `x = 5
print("big" if x > 10 else "medium" if x > 3 else "small")`,
    options: ["big", "small", "medium", "Raises SyntaxError"],
    correct: 2,
    explanation:
      "Conditional expressions chain from left to right: x > 10 is false, so Python evaluates the rest, \"medium\" if x > 3 else \"small\". x > 3 is true. Past two branches, an if/elif block is easier to read.",
    objective: "Read chained conditional expressions.",
    tags: ["ternary"],
  }),
  predictPy({
    id: "py-or-default",
    topic: "py-conditionals",
    subtopic: "or",
    difficulty: 2,
    code: `name = ""
count = 0
print(name or "guest")
print(count or 10)`,
    options: ["guest\n10", "\n0", "True\nTrue", "guest\n0"],
    correct: 0,
    explanation:
      "or returns the first truthy operand, or the last one if none is truthy. Both \"\" and 0 are falsy, so you get the defaults. Careful: if 0 is a valid count, this replaces it with 10. Use `if count is None` instead.",
    objective: "Know what `or` returns and when the default pattern misfires.",
    tags: ["or", "truthiness"],
  }),
  predictPy({
    id: "py-elif-order",
    topic: "py-conditionals",
    subtopic: "elif",
    difficulty: 1,
    code: `score = 85
if score >= 60:
    grade = "pass"
elif score >= 80:
    grade = "good"
else:
    grade = "fail"
print(grade)`,
    options: ["good", "pass", "fail", "pass\ngood"],
    correct: 1,
    explanation:
      "Only the first true branch runs. 85 >= 60 is checked first, so the elif is never reached. Put the narrower condition (>= 80) first.",
    objective: "Order if/elif conditions from most to least specific.",
    tags: ["elif"],
  }),

  // Loops & range ------------------------------------------------------------
  predictPy({
    id: "py-continue-break",
    topic: "py-loops",
    subtopic: "break / continue",
    difficulty: 2,
    code: `i = 0
total = 0
while i < 6:
    i += 1
    if i == 2:
        continue
    if i == 5:
        break
    total += i
print(total)`,
    options: ["10", "15", "8", "13"],
    correct: 2,
    explanation:
      "i takes 1, 2, 3, 4, 5. At 2, continue skips the addition. At 5, break leaves the loop before adding. So total = 1 + 3 + 4 = 8.",
    objective: "Trace continue and break in a while loop.",
    tags: ["while", "break", "continue"],
  }),
  predictPy({
    id: "py-range-negative-step",
    topic: "py-loops",
    subtopic: "range",
    difficulty: 2,
    code: `print(list(range(5, 0, -2)))`,
    options: ["[5, 3, 1, -1]", "[]", "[4, 2, 0]", "[5, 3, 1]"],
    correct: 3,
    explanation:
      "range(start, stop, step) counts from 5 down by 2 and stops before reaching 0. The stop value is always excluded, in either direction.",
    objective: "Count down with a negative range step.",
    tags: ["range"],
  }),
  predictPy({
    id: "py-zip-shortest",
    topic: "py-loops",
    subtopic: "zip",
    difficulty: 2,
    code: `names = ["a", "b", "c"]
ages = [1, 2]
for name, age in zip(names, ages):
    print(name, age)`,
    options: ["a 1\nb 2", "a 1\nb 2\nc None", "Raises ValueError", "Raises IndexError"],
    correct: 0,
    explanation:
      "zip stops at the shortest input, silently dropping \"c\". If the lengths must match, use zip(names, ages, strict=True) (Python 3.10+), which raises ValueError instead.",
    objective: "Know that zip stops at the shortest iterable.",
    tags: ["zip"],
  }),

  // Functions ----------------------------------------------------------------
  predictPy({
    id: "py-implicit-none",
    topic: "py-functions",
    subtopic: "return",
    difficulty: 1,
    code: `def greet(name):
    print("hi", name)

result = greet("Ana")
print(result)`,
    options: ["hi Ana\nhi Ana", "hi Ana", "hi Ana\nNone", "None"],
    correct: 2,
    explanation:
      "greet prints, but never returns anything, so calling it gives None. Printing and returning are different: print shows a value, return hands it back to the caller.",
    objective: "Know that a function without return gives None.",
    tags: ["return", "None"],
  }),
  predictPy({
    id: "py-keyword-args",
    topic: "py-functions",
    subtopic: "keyword arguments",
    difficulty: 1,
    code: `def box(w, h=1, d=1):
    return w * h * d

print(box(2, d=3))`,
    options: ["2", "3", "Raises TypeError", "6"],
    correct: 3,
    explanation: "w is 2 by position, d is 3 by name, and h keeps its default of 1: 2 * 1 * 3 = 6. Keyword arguments let you skip defaults in the middle.",
    objective: "Pass a later parameter by keyword while keeping earlier defaults.",
    tags: ["defaults", "keyword arguments"],
  }),
  predictPy({
    id: "py-sort-key-lambda",
    topic: "py-functions",
    subtopic: "lambda",
    difficulty: 2,
    code: `words = ["cherry", "fig", "plum"]
print(sorted(words, key=lambda w: w[-1]))`,
    options: ["['cherry', 'fig', 'plum']", "['fig', 'plum', 'cherry']", "['cherry', 'plum', 'fig']", "Raises TypeError"],
    correct: 1,
    explanation:
      "key tells sorted what to compare: here each word's last letter (y, g, m). Sorted by those letters, the order is g, m, y: fig, plum, cherry.",
    objective: "Sort with a key function.",
    tags: ["lambda", "sorted"],
  }),

  // Lists & slicing ----------------------------------------------------------
  predictPy({
    id: "py-append-vs-extend",
    topic: "py-lists",
    subtopic: "append / extend",
    difficulty: 1,
    code: `a = [1, 2]
a.append([3, 4])
b = [1, 2]
b.extend([3, 4])
print(len(a), len(b))`,
    options: ["4 4", "3 3", "3 4", "4 3"],
    correct: 2,
    explanation: "append adds its argument as one element (a nested list), so a has 3 items. extend adds each element of the iterable, so b has 4.",
    objective: "Choose between append and extend.",
    tags: ["append", "extend"],
  }),
  predictPy({
    id: "py-negative-slice",
    topic: "py-lists",
    subtopic: "slicing",
    difficulty: 2,
    code: `nums = [10, 20, 30, 40, 50]
print(nums[-2], nums[1:-1])`,
    options: ["40 [20, 30, 40]", "40 [20, 30, 40, 50]", "50 [20, 30, 40]", "40 [10, 20, 30, 40]"],
    correct: 0,
    explanation: "-2 is the second-to-last item, 40. nums[1:-1] starts at index 1 and stops before the last item, dropping the first and last.",
    objective: "Use negative indexes in indexing and slices.",
    tags: ["slicing"],
  }),
  predictPy({
    id: "py-slice-copy",
    topic: "py-lists",
    subtopic: "copying",
    difficulty: 2,
    code: `a = [1, 2, 3]
b = a[:]
b.append(4)
print(a)`,
    options: ["[1, 2, 3, 4]", "[1, 2, 3]", "[4]", "Raises TypeError"],
    correct: 1,
    explanation:
      "a[:] makes a new list with the same items (a shallow copy), so appending to b leaves a alone. With b = a, both names would point at the same list. list(a) and a.copy() also copy.",
    objective: "Copy a list with a full slice.",
    tags: ["copy", "slicing"],
  }),

  // Dicts & sets -------------------------------------------------------------
  predictPy({
    id: "py-dict-insertion-order",
    topic: "py-dicts",
    subtopic: "ordering",
    difficulty: 2,
    code: `d = {"a": 1, "b": 2}
d["a"] = 3
d["c"] = 4
print(list(d))`,
    options: ["['b', 'a', 'c']", "['a', 'b', 'c']", "[3, 2, 4]", "['c', 'b', 'a']"],
    correct: 1,
    explanation:
      "Dicts keep insertion order (guaranteed since Python 3.7). Updating an existing key keeps its original position, so a stays first. list(d) gives the keys.",
    objective: "Know that dicts preserve insertion order and updates don't move keys.",
    tags: ["dict", "ordering"],
  }),
  predictPy({
    id: "py-set-operations",
    topic: "py-dicts",
    subtopic: "set operations",
    difficulty: 2,
    code: `a = {1, 2, 3}
b = {2, 3, 4}
print(sorted(a & b), sorted(a - b))`,
    options: ["[1, 2, 3, 4] [1]", "[2, 3] [1, 4]", "[2, 3] [1]", "[1, 4] [1]"],
    correct: 2,
    explanation: "& is intersection (in both): {2, 3}. - is difference (in a but not b): {1}. | would be union and ^ symmetric difference.",
    objective: "Use set intersection and difference.",
    tags: ["set"],
  }),
  predictPy({
    id: "py-count-with-get",
    topic: "py-dicts",
    subtopic: "counting",
    difficulty: 2,
    code: `counts = {}
for ch in "banana":
    counts[ch] = counts.get(ch, 0) + 1
print(counts)`,
    options: ["{'a': 3, 'b': 1, 'n': 2}", "{'b': 1, 'a': 3, 'n': 2}", "Raises KeyError", "{'b': 1, 'a': 1, 'n': 1}"],
    correct: 1,
    explanation:
      "get(ch, 0) returns 0 for a letter not seen yet, so there's no KeyError. Keys appear in the order first seen: b, a, n. collections.Counter(\"banana\") does the same in one call.",
    objective: "Count occurrences with dict.get and a default.",
    tags: ["dict", "get"],
  }),

  // Comprehensions -----------------------------------------------------------
  predictPy({
    id: "py-nested-comprehension",
    topic: "py-comprehensions",
    subtopic: "nested",
    difficulty: 3,
    code: `print([(x, y) for x in range(2) for y in range(2) if x != y])`,
    options: ["[(0, 1), (1, 0)]", "[(0, 0), (1, 1)]", "[(0, 1)]", "[(1, 0), (0, 1)]"],
    correct: 0,
    explanation:
      "Multiple for clauses nest like loops, left to right: x is the outer loop, y the inner. Of the pairs (0,0), (0,1), (1,0), (1,1), the filter keeps the two where x != y, in that order.",
    objective: "Read the loop order of a nested comprehension.",
    tags: ["comprehension"],
  }),
  predictPy({
    id: "py-set-comprehension",
    topic: "py-comprehensions",
    subtopic: "set comprehension",
    difficulty: 2,
    code: `lengths = {len(w) for w in ["hi", "yo", "hey"]}
print(sorted(lengths))`,
    options: ["[2, 2, 3]", "[3]", "[2, 3]", "{2, 3}"],
    correct: 2,
    explanation: "Curly braces without key: value make a set comprehension, which removes duplicates: {2, 3}. sorted turns it into a list.",
    objective: "Use a set comprehension to collect unique values.",
    tags: ["set", "comprehension"],
  }),
  predictPy({
    id: "py-comprehension-if-else",
    topic: "py-comprehensions",
    subtopic: "conditional expression",
    difficulty: 2,
    code: `print([n if n % 2 else 0 for n in range(1, 6)])`,
    options: ["[1, 3, 5]", "[0, 2, 0, 4, 0]", "[1, 0, 3, 0, 5]", "Raises SyntaxError"],
    correct: 2,
    explanation:
      "An if/else before the for transforms every item (odd numbers stay, even ones become 0). An if after the for would filter items out instead.",
    objective: "Tell a transforming if/else from a filtering if in comprehensions.",
    tags: ["comprehension"],
  }),

  // Classes ------------------------------------------------------------------
  predictPy({
    id: "py-instance-shadows-class-attr",
    topic: "py-classes",
    subtopic: "class attributes",
    difficulty: 2,
    code: `class Counter:
    count = 0

a = Counter()
b = Counter()
a.count = 5
print(a.count, b.count, Counter.count)`,
    options: ["5 5 5", "5 0 5", "5 0 0", "Raises AttributeError"],
    correct: 2,
    explanation:
      "Assigning a.count creates an instance attribute on a only, which hides the class attribute for a. b and Counter still see the class attribute, 0.",
    objective: "Know that assigning through an instance creates an instance attribute.",
    tags: ["class attributes"],
  }),
  predictPy({
    id: "py-property",
    topic: "py-classes",
    subtopic: "property",
    difficulty: 2,
    code: `class Temp:
    def __init__(self, c):
        self.c = c

    @property
    def f(self):
        return self.c * 9 / 5 + 32

t = Temp(100)
print(t.f)`,
    options: ["212", "Raises TypeError", "212.0", "<bound method Temp.f>"],
    correct: 2,
    explanation:
      "@property lets you read a computed value like an attribute, with no parentheses. / always gives a float in Python 3, so the result is 212.0.",
    objective: "Expose computed values with @property.",
    tags: ["property"],
  }),
  predictPy({
    id: "py-default-equality",
    topic: "py-classes",
    subtopic: "__eq__",
    difficulty: 2,
    code: `class Point:
    def __init__(self, x):
        self.x = x

print(Point(1) == Point(1))`,
    options: ["True", "False", "Raises TypeError", "None"],
    correct: 1,
    explanation:
      "Without __eq__, == compares identity: two separate objects are never equal, even with the same data. Define __eq__ or use @dataclass, which writes it for you.",
    objective: "Define __eq__ (or use a dataclass) for value equality.",
    tags: ["__eq__", "dataclass"],
  }),

  // Exceptions ---------------------------------------------------------------
  predictPy({
    id: "py-try-else",
    topic: "py-exceptions",
    subtopic: "else",
    difficulty: 2,
    code: `try:
    n = int("7")
except ValueError:
    print("bad")
else:
    print("got", n)
finally:
    print("done")`,
    options: ["got 7\ndone", "got 7", "bad\ndone", "done\ngot 7"],
    correct: 0,
    explanation:
      "else runs only when the try block raised nothing, and finally always runs last. Putting follow-up code in else keeps the try block small, so you don't catch errors you didn't mean to.",
    objective: "Know when try's else and finally run.",
    tags: ["else", "finally"],
  }),
  predictPy({
    id: "py-custom-exception",
    topic: "py-exceptions",
    subtopic: "raise",
    difficulty: 2,
    code: `class TooBig(Exception):
    pass

def check(n):
    if n > 10:
        raise TooBig(n)
    return n

try:
    check(42)
except TooBig as e:
    print("too big:", e)`,
    options: ["Raises TooBig", "too big: TooBig", "too big: 42", "42"],
    correct: 2,
    explanation:
      "check raises TooBig(42), the except clause catches it, and printing an exception shows its arguments, here 42. Subclassing Exception gives your errors names callers can catch.",
    objective: "Define, raise and catch a custom exception.",
    tags: ["raise", "custom exceptions"],
  }),
  predictPy({
    id: "py-except-order",
    topic: "py-exceptions",
    subtopic: "hierarchy",
    difficulty: 3,
    code: `try:
    {}["x"]
except LookupError:
    print("lookup")
except KeyError:
    print("key")`,
    options: ["key", "lookup\nkey", "Raises KeyError", "lookup"],
    correct: 3,
    explanation:
      "KeyError is a subclass of LookupError, and the first matching except clause wins. So the KeyError clause here can never run. List specific exceptions before general ones.",
    objective: "Order except clauses from specific to general.",
    tags: ["KeyError", "LookupError"],
  }),
];
