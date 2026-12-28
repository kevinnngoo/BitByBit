import { choiceIn, fillPy, predictPy } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Beginner Python, batch 1 (December 2026). Each explanation gives the rule, applies it to this
 * code, and says why the most tempting wrong answer is wrong.
 */
export const PYTHON_QUESTIONS_2: QuestionInput[] = [
  // Variables & types --------------------------------------------------------
  predictPy({
    id: "py-reassign", topic: "py-basics", subtopic: "assignment", difficulty: 1,
    code: `score = 10
score = score + 5
print(score)`,
    options: ["15", "10", "105", "score + 5"], correct: 0,
    explanation: "Python works out the right side first, then stores the result under the name on the left. score + 5 is 10 + 5, so score becomes 15. In code, = means \"store this\", not \"these are equal\".",
    objective: "Read = as: work out the right side, then store it.", tags: ["assignment"],
  }),
  predictPy({
    id: "py-assign-copy-value", topic: "py-basics", subtopic: "assignment", difficulty: 1,
    code: `a = 3
b = a
a = 8
print(a, b)`,
    options: ["8 3", "8 8", "3 3", "3 8"], correct: 0,
    explanation: "b = a points b at the value a has at that moment, which is 3. It doesn't link the two names. When a is later given 8, b still refers to 3. 8 8 would need b = a to run again.",
    objective: "Know that assigning one variable to another doesn't link them.", tags: ["assignment"],
  }),
  predictPy({
    id: "py-type-names", topic: "py-basics", subtopic: "types", difficulty: 1,
    code: `print(type(5).__name__, type(5.0).__name__, type("5").__name__)`,
    options: ["int float str", "int int str", "float float str", "int float int"], correct: 0,
    explanation: "How a value is written decides its type. 5 is an int, a decimal point makes 5.0 a float even though it's a whole number, and quotes make \"5\" a str. Text that looks like a number is still text.",
    objective: "Tell int, float and str apart by how they're written.", tags: ["types"],
  }),
  predictPy({
    id: "py-str-times-int", topic: "py-basics", subtopic: "operators", difficulty: 1,
    code: `print("4" * 3)
print(int("4") * 3)`,
    options: ["444\n12", "12\n12", "444\n444", "Raises TypeError"], correct: 0,
    explanation: "* repeats a string but multiplies a number. \"4\" is text, so it's repeated three times: 444. int(\"4\") turns the text into the number 4 first, so the second line is 4 * 3 = 12. Forgetting int() after input() causes this bug.",
    objective: "Convert text to a number before doing maths with it.", tags: ["int", "str"],
  }),
  fillPy({
    id: "py-even-check", topic: "py-basics", subtopic: "modulo", difficulty: 1,
    prompt: "Which expression makes this print True, because 14 is even?",
    code: `n = 14
print(____)`,
    options: ["n % 2 == 0", "n / 2 == 0", "n // 2 == 0", "n % 2 == 1"], correct: 0, expected: "True",
    explanation: "% gives the remainder after dividing. Even numbers leave no remainder when divided by 2, so n % 2 == 0 is True for 14. n / 2 is 7.0, the result of the division, which tells you nothing about what's left over.",
    objective: "Use % to test whether a number divides evenly.", tags: ["modulo"],
  }),
  predictPy({
    id: "py-precedence", topic: "py-basics", subtopic: "operators", difficulty: 1,
    code: `print(2 + 3 * 4, (2 + 3) * 4)`,
    options: ["14 20", "20 20", "14 14", "20 14"], correct: 0,
    explanation: "Multiplication happens before addition, as in maths. 2 + 3 * 4 is 2 + 12 = 14. Parentheses go first, so (2 + 3) * 4 is 5 * 4 = 20. Python doesn't simply read left to right, which would give 20 both times.",
    objective: "Use parentheses to control the order of a calculation.", tags: ["operators"],
  }),
  predictPy({
    id: "py-int-truncates", topic: "py-basics", subtopic: "conversion", difficulty: 2,
    code: `print(int(3.9), round(3.9), int(-3.9))`,
    options: ["3 4 -3", "4 4 -4", "3 4 -4", "3 3 -3"], correct: 0,
    explanation: "int() drops everything after the decimal point. It doesn't round, so 3.9 becomes 3. round() goes to the nearest whole number, 4. For negatives, int() cuts toward zero, giving -3. (Unlike //, which would round down to -4.)",
    objective: "Choose between int() and round() on purpose.", tags: ["conversion"],
  }),

  // Strings --------------------------------------------------------------
  predictPy({
    id: "py-string-index", topic: "py-strings", subtopic: "indexing", difficulty: 1,
    code: `word = "python"
print(word[0], word[2], word[-1])`,
    options: ["p t n", "p y n", "y h o", "p t o"], correct: 0,
    explanation: "Positions start at 0, so word[0] is p and word[2] is the third letter, t. Negative positions count from the end, and -1 is the last letter, n. Counting from 1 leads to y for word[2], a very common slip.",
    objective: "Count string positions from 0, and from -1 at the end.", tags: ["indexing"],
  }),
  predictPy({
    id: "py-string-method-result", topic: "py-strings", subtopic: "methods", difficulty: 1,
    code: `name = "ana"
name.upper()
print(name)`,
    options: ["ana", "ANA", "Ana", "None"], correct: 0,
    explanation: "String methods never change the string. They return a new one. name.upper() creates \"ANA\", but nothing stores it, so it's lost and name is still \"ana\". To keep it, write name = name.upper().",
    objective: "Store the result of a string method, or it's lost.", tags: ["methods", "immutability"],
  }),
  fillPy({
    id: "py-fstring-basic", topic: "py-strings", subtopic: "f-strings", difficulty: 1,
    prompt: "Which line prints: Ana is 20",
    code: `name = "Ana"
age = 20
____`,
    options: ["print(f\"{name} is {age}\")", "print(\"{name} is {age}\")", "print(f\"name is age\")", "print(name + \" is \" + age)"], correct: 0, expected: "Ana is 20",
    explanation: "An f-string needs both parts: the f before the quotes and {} around each variable. Without the f, the braces print as they are. Without braces, you get the word \"name\". Joining with + fails here because age is a number, not text.",
    objective: "Put variables into text with an f-string.", tags: ["f-strings"],
  }),
  predictPy({
    id: "py-len-and-spaces", topic: "py-strings", subtopic: "methods", difficulty: 1,
    code: `s = " hi "
print(len(s), len(s.strip()))`,
    options: ["4 2", "2 2", "4 3", "3 2"], correct: 0,
    explanation: "Spaces are characters too, so len(\" hi \") is 4: a space, h, i and another space. strip() returns a copy without spaces at either end, leaving \"hi\" with length 2. Cleaning input with strip() avoids mismatches you can't see.",
    objective: "Remember that spaces count, and strip() removes them from the ends.", tags: ["len", "strip"],
  }),
  predictPy({
    id: "py-in-string", topic: "py-strings", subtopic: "searching", difficulty: 1,
    code: `email = "Ana@Example.com"
print("@" in email, "example" in email)`,
    options: ["True False", "True True", "False False", "False True"], correct: 0,
    explanation: "in checks whether some text appears inside other text, and it's case-sensitive. \"@\" is there. \"example\" isn't, because the email has a capital E. Compare email.lower() when upper and lower case shouldn't matter.",
    objective: "Search text with in, and watch for upper and lower case.", tags: ["in", "case"],
  }),
  predictPy({
    id: "py-replace-chain", topic: "py-strings", subtopic: "methods", difficulty: 2,
    code: `title = "My First Post"
print(title.lower().replace(" ", "-"))
print(title)`,
    options: ["my-first-post\nMy First Post", "my-first-post\nmy-first-post", "My-First-Post\nMy First Post", "my-first post\nMy First Post"], correct: 0,
    explanation: "Chained methods run left to right, each one on the result before it: lower() first, then replace(), which swaps every space, not just the first. title itself never changes, because strings can't be modified in place.",
    objective: "Read chained string methods from left to right.", tags: ["methods", "chaining"],
  }),

  // Conditionals & truthiness --------------------------------------------
  predictPy({
    id: "py-elif-first-match", topic: "py-conditionals", subtopic: "elif", difficulty: 1,
    code: `score = 95
if score >= 60:
    print("pass")
elif score >= 90:
    print("excellent")
else:
    print("fail")`,
    options: ["pass", "excellent", "pass\nexcellent", "fail"], correct: 0,
    explanation: "Python checks an if/elif chain from the top and runs only the first branch that's True. 95 >= 60 is True, so it prints pass and skips the rest, even though 95 >= 90 is also True. Put the strictest test first.",
    objective: "Order if/elif tests from strictest to loosest.", tags: ["if", "elif"],
  }),
  predictPy({
    id: "py-separate-ifs", topic: "py-conditionals", subtopic: "if", difficulty: 1,
    code: `n = 12
if n > 5:
    print("big")
if n > 10:
    print("huge")`,
    options: ["big\nhuge", "big", "huge", "Nothing is printed"], correct: 0,
    explanation: "These are two separate if statements, so each one is checked on its own. 12 is over 5 and over 10, so both lines print. If the second were elif, it would be skipped once the first matched.",
    objective: "Tell separate ifs apart from an if/elif chain.", tags: ["if"],
  }),
  predictPy({
    id: "py-and-or-basics", topic: "py-conditionals", subtopic: "logic", difficulty: 1,
    code: `age = 16
has_ticket = True
print(age >= 18 and has_ticket)
print(age >= 18 or has_ticket)`,
    options: ["False\nTrue", "True\nTrue", "False\nFalse", "True\nFalse"], correct: 0,
    explanation: "and needs both sides to be True; or needs just one. age >= 18 is False for 16, so the and is False. has_ticket is True, which is enough for the or.",
    objective: "Use and when both must hold, or when one is enough.", tags: ["and", "or"],
  }),
  fillPy({
    id: "py-assign-vs-compare", topic: "py-conditionals", subtopic: "comparisons", difficulty: 1, type: "spot_bug",
    prompt: "This should print \"match\" but doesn't run. Which line should replace the blank?",
    code: `answer = "b"
____
    print("match")`,
    options: ["if answer == \"b\":", "if answer = \"b\":", "if answer == \"b\"", "if answer == b:"], correct: 0, expected: "match",
    explanation: "A comparison uses ==, and the line must end with a colon. A single = stores a value, so Python rejects it inside an if. Without quotes, b is read as a variable name, and no variable called b exists.",
    objective: "Compare with ==, and end the if line with a colon.", tags: ["comparisons", "syntax"],
  }),
  predictPy({
    id: "py-indent-after-if", topic: "py-conditionals", subtopic: "indentation", difficulty: 1,
    code: `logged_in = False
if logged_in:
    print("Welcome back")
print("Goodbye")`,
    options: ["Goodbye", "Welcome back\nGoodbye", "Nothing is printed", "Welcome back"], correct: 0,
    explanation: "Indentation decides what belongs to the if. Only the indented line depends on logged_in, which is False, so it's skipped. print(\"Goodbye\") starts at the left edge, so it's outside the if and always runs.",
    objective: "Use indentation to see which lines an if controls.", tags: ["indentation"],
  }),
  predictPy({
    id: "py-or-string-trap", topic: "py-conditionals", subtopic: "truthiness", difficulty: 3,
    code: `day = "Monday"
if day == "Saturday" or "Sunday":
    print("weekend")
else:
    print("weekday")`,
    options: ["weekend", "weekday", "Raises TypeError", "Nothing is printed"], correct: 0,
    explanation: "This reads as (day == \"Saturday\") or \"Sunday\". The second part is just a non-empty string, which counts as True, so the if always runs. Write day == \"Saturday\" or day == \"Sunday\", or the shorter day in (\"Saturday\", \"Sunday\").",
    objective: "Repeat the comparison on both sides of or, or use in.", tags: ["or", "truthiness"],
  }),

  // Loops & range -------------------------------------------------------------
  predictPy({
    id: "py-range-stop", topic: "py-loops", subtopic: "range", difficulty: 1,
    code: `for i in range(3):
    print(i, end=" ")`,
    options: ["0 1 2 ", "1 2 3 ", "0 1 2 3 ", "3 3 3 "], correct: 0,
    explanation: "range(3) gives three numbers starting at 0: 0, 1 and 2. The stop value is never included. To count 1, 2, 3 you'd write range(1, 4).",
    objective: "Know that range(n) runs from 0 to n - 1.", tags: ["range"],
  }),
  predictPy({
    id: "py-accumulate", topic: "py-loops", subtopic: "accumulating", difficulty: 1,
    code: `total = 0
for price in [5, 10, 20]:
    total += price
print(total)`,
    options: ["35", "20", "0", "5\n15\n35"], correct: 0,
    explanation: "total += price adds each price to what's already there: 5, then 15, then 35. The print isn't indented, so it runs once, after the loop ends. You'd see 20 if the loop replaced total (total = price) instead of adding to it.",
    objective: "Build up a result across a loop with +=.", tags: ["for", "+="],
  }),
  fillPy({
    id: "py-while-countdown", topic: "py-loops", subtopic: "while", difficulty: 1,
    prompt: "Which line makes this print 3 2 1 and then stop?",
    code: `n = 3
while n > 0:
    print(n, end=" ")
    ____`,
    options: ["n -= 1", "n -= 2", "n -= 3", "n = 0"], correct: 0, expected: "3 2 1 ",
    explanation: "A while loop repeats until its condition is False, so something inside must move toward that. n -= 1 gives 3, 2, 1, then 0 ends it. n -= 2 skips 2, and n = 0 stops after the first pass. With no change to n at all, the loop would never end.",
    objective: "Change the loop variable so a while loop can end.", tags: ["while"],
  }),
  predictPy({
    id: "py-break-continue", topic: "py-loops", subtopic: "break", difficulty: 2,
    code: `for n in range(1, 7):
    if n == 2:
        continue
    if n == 5:
        break
    print(n, end=" ")`,
    options: ["1 3 4 ", "1 3 4 6 ", "1 ", "1 2 3 4 "], correct: 0,
    explanation: "continue skips the rest of this turn and moves to the next one, so 2 isn't printed. break ends the whole loop, so 5 isn't printed and 6 is never reached. 1 3 4 6 would mean break only skipped one number, which is what continue does.",
    objective: "Use continue to skip one turn and break to stop the loop.", tags: ["break", "continue"],
  }),
  predictPy({
    id: "py-loop-over-string", topic: "py-loops", subtopic: "for", difficulty: 1,
    code: `count = 0
for letter in "banana":
    if letter == "a":
        count += 1
print(count)`,
    options: ["3", "6", "1", "aaa"], correct: 0,
    explanation: "Looping over a string gives one character at a time. count goes up only when the character is \"a\", which happens 3 times. Six is how many times the loop runs, not how many times the if matches.",
    objective: "Count matches with a loop, an if and a counter.", tags: ["for", "counting"],
  }),
  predictPy({
    id: "py-nested-loop-count", topic: "py-loops", subtopic: "nested loops", difficulty: 2,
    code: `count = 0
for row in range(3):
    for col in range(4):
        count += 1
print(count)`,
    options: ["12", "7", "4", "3"], correct: 0,
    explanation: "The inner loop runs from start to finish for every turn of the outer loop. That's 4 turns, three times: 12. Nested loops multiply. 7 would be running one loop after the other.",
    objective: "Multiply the counts to see how often nested loops run.", tags: ["nested loops"],
  }),

  // Functions -----------------------------------------------------------------
  predictPy({
    id: "py-return-value", topic: "py-functions", subtopic: "return", difficulty: 1,
    code: `def double(n):
    return n * 2

result = double(4)
print(result + 1)`,
    options: ["9", "8", "10", "Raises TypeError"], correct: 0,
    explanation: "return sends a value back to where the function was called, so double(4) stands for 8. That's stored in result, and 8 + 1 is 9. Nothing prints inside the function; it only hands back a value for you to use.",
    objective: "Use a function's return value in later code.", tags: ["return"],
  }),
  predictPy({
    id: "py-print-vs-return", topic: "py-functions", subtopic: "return", difficulty: 1,
    code: `def add(a, b):
    print(a + b)

total = add(2, 3)
print(total)`,
    options: ["5\nNone", "5\n5", "5", "None"], correct: 0,
    explanation: "print shows a value on the screen. It doesn't hand it back. add prints 5, but it has no return, so the call gives None, and that's what total holds. Use return a + b when you need the result later.",
    objective: "Tell printing a value apart from returning it.", tags: ["return", "None"],
  }),
  predictPy({
    id: "py-function-not-called", topic: "py-functions", subtopic: "calling", difficulty: 1,
    code: `def greet():
    print("hi")

print("start")
greet()
print("end")`,
    options: ["start\nhi\nend", "hi\nstart\nend", "start\nend", "hi\nstart\nhi\nend"], correct: 0,
    explanation: "def only creates the function. Its body runs when you call it with greet(). So start prints first, then the call prints hi, then end. The code inside a def is skipped as Python reads past it.",
    objective: "Know that a function's body runs only when it's called.", tags: ["def", "calling"],
  }),
  predictPy({
    id: "py-default-argument", topic: "py-functions", subtopic: "parameters", difficulty: 1,
    code: `def power(base, exponent=2):
    return base ** exponent

print(power(5), power(2, 3))`,
    options: ["25 8", "25 4", "Raises TypeError", "10 6"], correct: 0,
    explanation: "exponent=2 is a default: it's used only when the caller leaves that argument out. power(5) is 5 ** 2 = 25. power(2, 3) replaces the default with 3, so it's 2 ** 3 = 8. ** means \"to the power of\", not times.",
    objective: "Give a parameter a default so callers can leave it out.", tags: ["default arguments"],
  }),
  predictPy({
    id: "py-return-ends", topic: "py-functions", subtopic: "return", difficulty: 2,
    code: `def first_even(nums):
    for n in nums:
        if n % 2 == 0:
            return n
    return None

print(first_even([3, 8, 5, 6]))`,
    options: ["8", "6", "None", "[8, 6]"], correct: 0,
    explanation: "return leaves the function at once, even in the middle of a loop. 3 is odd, then 8 is even, so the function returns 8 and never looks at 5 or 6. return None is reached only if no number matched.",
    objective: "Use an early return to stop as soon as you have the answer.", tags: ["return", "loops"],
  }),
  predictPy({
    id: "py-local-variable", topic: "py-functions", subtopic: "scope", difficulty: 2,
    code: `x = 1

def change():
    x = 99

change()
print(x)`,
    options: ["1", "99", "None", "Raises NameError"], correct: 0,
    explanation: "Assigning to a name inside a function creates a local variable that exists only there. The x = 99 disappears when change() finishes, and the outer x is still 1. To pass a new value out, return it: x = change().",
    objective: "Know that assignments inside a function stay inside it.", tags: ["scope"],
  }),

  // Lists & slicing -------------------------------------------------------------
  predictPy({
    id: "py-list-index", topic: "py-lists", subtopic: "indexing", difficulty: 1,
    code: `colors = ["red", "green", "blue"]
print(colors[1], len(colors))`,
    options: ["green 3", "red 3", "green 2", "blue 3"], correct: 0,
    explanation: "List positions start at 0, so colors[1] is the second item, green. len counts the items, which is 3. That's why the last position is always len - 1: here colors[2] works, but colors[3] is an error.",
    objective: "Remember that the last position is len(list) - 1.", tags: ["indexing", "len"],
  }),
  predictPy({
    id: "py-append", topic: "py-lists", subtopic: "adding items", difficulty: 1,
    code: `nums = [1, 2]
nums.append(3)
nums.append([4, 5])
print(len(nums))`,
    options: ["4", "5", "3", "2"], correct: 0,
    explanation: "append adds exactly one item to the end. The second append adds the list [4, 5] as a single item, so nums is [1, 2, 3, [4, 5]] with length 4. To add 4 and 5 separately, use nums.extend([4, 5]).",
    objective: "Use append for one item and extend for several.", tags: ["append", "extend"],
  }),
  predictPy({
    id: "py-list-index-error", topic: "py-lists", subtopic: "indexing", difficulty: 1,
    code: `items = ["a", "b", "c"]
print(items[3])`,
    options: ["Raises IndexError", "c", "None", "Raises KeyError"], correct: 0,
    explanation: "Three items sit at positions 0, 1 and 2. Position 3 is one past the end, so Python raises IndexError rather than guessing. Use items[-1] or items[len(items) - 1] for the last item.",
    objective: "Recognize an off-by-one mistake from IndexError.", tags: ["IndexError"],
  }),
  fillPy({
    id: "py-slice-first-two", topic: "py-lists", subtopic: "slicing", difficulty: 1,
    prompt: "Which expression gives the first two items?",
    code: `queue = ["ana", "ben", "cy", "dee"]
print(____)`,
    options: ["queue[:2]", "queue[2]", "queue[1:2]", "queue[2:]"], correct: 0, expected: "['ana', 'ben']",
    explanation: "A slice goes from the start position up to, but not including, the stop. queue[:2] covers positions 0 and 1. queue[2] is a single item, queue[1:2] is only position 1, and queue[2:] is everything from position 2 on.",
    objective: "Take the first n items with list[:n].", tags: ["slicing"],
  }),
  predictPy({
    id: "py-remove-while-looping", topic: "py-lists", subtopic: "looping", difficulty: 3,
    code: `nums = [2, 4, 5, 6]
for n in nums:
    if n % 2 == 0:
        nums.remove(n)
print(nums)`,
    options: ["[4, 5]", "[5]", "[2, 4, 5, 6]", "Raises RuntimeError"], correct: 0,
    explanation: "Removing an item moves the rest left while the loop moves right, so it skips one. After 2 is removed, 4 slides into position 0 and the loop goes on to position 1. Build a new list instead: [n for n in nums if n % 2 == 1].",
    objective: "Never remove items from the list you're looping over.", tags: ["remove", "loops"],
  }),

  // Dicts & sets -----------------------------------------------------------------
  predictPy({
    id: "py-dict-update-value", topic: "py-dicts", subtopic: "updating", difficulty: 1,
    code: `stock = {"apple": 3}
stock["apple"] = 5
stock["pear"] = 2
print(stock)`,
    options: ["{'apple': 5, 'pear': 2}", "{'apple': 3, 'apple': 5, 'pear': 2}", "{'apple': 8, 'pear': 2}", "Raises KeyError"], correct: 0,
    explanation: "Each key appears once. Assigning to an existing key replaces its value, and assigning to a new key adds it. So apple becomes 5 (not 3 + 5) and pear is added. KeyError only happens when you read a missing key.",
    objective: "Use dict[key] = value both to add and to replace.", tags: ["dict"],
  }),
  predictPy({
    id: "py-dict-in-keys", topic: "py-dicts", subtopic: "membership", difficulty: 1,
    code: `ages = {"ana": 31, "ben": 25}
print("ana" in ages, 31 in ages)`,
    options: ["True False", "True True", "False True", "False False"], correct: 0,
    explanation: "in checks a dictionary's keys, not its values. \"ana\" is a key, so it's True. 31 is a value, so it's False. To search the values, write 31 in ages.values().",
    objective: "Know that in checks a dict's keys.", tags: ["dict", "in"],
  }),
  predictPy({
    id: "py-dict-items-loop", topic: "py-dicts", subtopic: "looping", difficulty: 2,
    code: `prices = {"tea": 2, "cake": 4}
for item, price in prices.items():
    print(item, price * 2, end="; ")`,
    options: ["tea 4; cake 8; ", "tea 2; cake 4; ", "tea cake; 4 8; ", "Raises ValueError"], correct: 0,
    explanation: "items() gives one (key, value) pair per turn, and the two names split it: item gets the key and price gets the value. Without .items(), the loop gives keys only, and trying to split \"tea\" into two names raises ValueError.",
    objective: "Loop over keys and values together with items().", tags: ["dict", "items"],
  }),
  fillPy({
    id: "py-count-with-dict", topic: "py-dicts", subtopic: "counting", difficulty: 2,
    prompt: "Which line counts how many times each letter appears?",
    code: `counts = {}
for ch in "abca":
    ____
print(counts)`,
    options: ["counts[ch] = counts.get(ch, 0) + 1", "counts[ch] += 1", "counts[ch] = 1", "counts[ch] = counts.get(ch, 1) + 1"], correct: 0, expected: "{'a': 2, 'b': 1, 'c': 1}",
    explanation: "get(ch, 0) reads the count so far, or 0 the first time a letter appears, then adds 1. counts[ch] += 1 fails on the first letter because there's nothing to add to yet, a KeyError. Starting from 1 makes every count one too high.",
    objective: "Count things with dict.get(key, 0) + 1.", tags: ["counting", "get"],
  }),
  predictPy({
    id: "py-set-operations", topic: "py-dicts", subtopic: "sets", difficulty: 2,
    code: `mon = {"ana", "ben", "cy"}
tue = {"ben", "cy", "dee"}
print(sorted(mon & tue), sorted(mon - tue))`,
    options: ["['ben', 'cy'] ['ana']", "['ana', 'ben', 'cy', 'dee'] ['ana']", "['ben', 'cy'] ['dee']", "['ben', 'cy'] ['ana', 'dee']"], correct: 0,
    explanation: "& keeps what's in both sets: ben and cy. - keeps what's in the first but not the second: only ana. The order matters for -, because tue - mon would give dee. For everyone from both days, use mon | tue.",
    objective: "Compare groups with set operators &, - and |.", tags: ["sets"],
  }),

  // Comprehensions -----------------------------------------------------------------
  predictPy({
    id: "py-comp-basic", topic: "py-comprehensions", subtopic: "list comprehensions", difficulty: 1,
    code: `names = ["ana", "ben"]
print([n.title() for n in names])`,
    options: ["['Ana', 'Ben']", "['ana', 'ben']", "['ANA', 'BEN']", "Ana Ben"], correct: 0,
    explanation: "A list comprehension builds a new list by running the expression on the left for each item. n.title() capitalizes each name, giving ['Ana', 'Ben']. It does the same as an empty list, a for loop and append, in one line.",
    objective: "Transform every item of a list with a comprehension.", tags: ["comprehension"],
  }),
  fillPy({
    id: "py-comp-from-loop", topic: "py-comprehensions", subtopic: "list comprehensions", difficulty: 1, type: "choose_implementation",
    prompt: "Which line builds the same list as a loop that appends n only when n is over 10?",
    code: `nums = [4, 12, 9, 30]
big = ____
print(big)`,
    options: ["[n for n in nums if n > 10]", "[n > 10 for n in nums]", "[if n > 10 for n in nums]", "[n for n > 10 in nums]"], correct: 0, expected: "[12, 30]",
    explanation: "The order is: what to keep, the for, then the filter at the end. [n > 10 for n in nums] is valid but gives True/False for every item, because the comparison sits where the value belongs. The other two are syntax errors.",
    objective: "Write a filter as [item for item in items if test].", tags: ["comprehension", "filter"],
  }),
  predictPy({
    id: "py-comp-if-else", topic: "py-comprehensions", subtopic: "conditional expressions", difficulty: 2,
    code: `print(["even" if n % 2 == 0 else "odd" for n in [1, 2, 3]])`,
    options: ["['odd', 'even', 'odd']", "['even']", "['odd', 'odd']", "[False, True, False]"], correct: 0,
    explanation: "An if/else before the for chooses a value for every item, so three items in means three out. An if after the for is a filter, and that's the one that drops items. ['even'] would come from the filter form.",
    objective: "Put if/else before the for to choose, and if after it to filter.", tags: ["comprehension", "if else"],
  }),

  // Classes -------------------------------------------------------------------------
  predictPy({
    id: "py-class-init", topic: "py-classes", subtopic: "__init__", difficulty: 1,
    code: `class Dog:
    def __init__(self, name):
        self.name = name

a = Dog("Rex")
b = Dog("Fido")
print(a.name, b.name)`,
    options: ["Rex Fido", "Fido Fido", "Rex Rex", "name name"], correct: 0,
    explanation: "__init__ runs each time you create an object, and self is that particular object. self.name = name stores the value on it, so a and b each keep their own name. Creating b doesn't touch a.",
    objective: "Store each object's own data on self in __init__.", tags: ["class", "self"],
  }),
  predictPy({
    id: "py-class-method", topic: "py-classes", subtopic: "methods", difficulty: 1,
    code: `class Counter:
    def __init__(self):
        self.value = 0

    def add(self):
        self.value += 1

c = Counter()
c.add()
c.add()
print(c.value)`,
    options: ["2", "1", "0", "Raises TypeError"], correct: 0,
    explanation: "A method can change the object it's called on through self. c starts with value 0, and each c.add() adds 1 to that same object, giving 2. You don't pass self yourself: Python fills it in from the c before the dot.",
    objective: "Change an object's data from its own methods.", tags: ["methods", "self"],
  }),
  fillPy({
    id: "py-class-missing-self", topic: "py-classes", subtopic: "self", difficulty: 1, type: "spot_bug",
    prompt: "c.hello() raises TypeError because the method line is wrong. Which line fixes it?",
    code: `class Cat:
    ____
        return "meow"

c = Cat()
print(c.hello())`,
    options: ["def hello(self):", "def hello():", "def hello(self, name):", "hello(self):"], correct: 0, expected: "meow",
    explanation: "Python passes the object as the first argument of every normal method, so the method needs a parameter to receive it, called self by convention. With def hello(), you get \"takes 0 positional arguments but 1 was given\". The 1 is the object.",
    objective: "Give every normal method self as its first parameter.", tags: ["self", "TypeError"],
  }),
  predictPy({
    id: "py-class-two-names", topic: "py-classes", subtopic: "objects", difficulty: 2,
    code: `class Box:
    def __init__(self, size):
        self.size = size

a = Box(1)
b = a
b.size = 9
print(a.size)`,
    options: ["9", "1", "None", "Raises AttributeError"], correct: 0,
    explanation: "b = a doesn't copy the object. Both names refer to the same Box, so changing it through b shows up through a. You'd need b = Box(a.size) for a separate one. (b = Box(5) would point b elsewhere and leave a alone.)",
    objective: "Know that assigning an object shares it instead of copying it.", tags: ["references"],
  }),

  // Exceptions ------------------------------------------------------------------------
  predictPy({
    id: "py-try-skips-rest", topic: "py-exceptions", subtopic: "try/except", difficulty: 1,
    code: `try:
    print("a")
    print(1 / 0)
    print("b")
except ZeroDivisionError:
    print("c")
print("d")`,
    options: ["a\nc\nd", "a\nb\nc\nd", "a\nc", "a\nc\nb\nd"], correct: 0,
    explanation: "When a line in try fails, Python jumps straight to the matching except and never returns to the lines it skipped, so b isn't printed. Once the error is handled, the program carries on after the whole try/except and prints d.",
    objective: "Follow the jump from a failing line to its except block.", tags: ["try", "except"],
  }),
  predictPy({
    id: "py-except-wrong-type", topic: "py-exceptions", subtopic: "matching", difficulty: 2,
    code: `try:
    int("ten")
except KeyError:
    print("handled")`,
    options: ["Raises ValueError", "handled", "Raises KeyError", "Nothing is printed"], correct: 0,
    explanation: "An except block catches only the error types it names. int(\"ten\") raises ValueError, because the text isn't a number. KeyError doesn't match, so the error carries on and stops the program. Read the error's name, then catch that one.",
    objective: "Catch the exact error type the code can raise.", tags: ["except", "ValueError"],
  }),
  choiceIn("python", {
    id: "py-read-traceback", topic: "py-exceptions", subtopic: "tracebacks", difficulty: 1, type: "debugging",
    prompt: "Your program stops with this message. Where should you look first?",
    code: `Traceback (most recent call last):
  File "shop.py", line 12, in <module>
    checkout(cart)
  File "shop.py", line 7, in checkout
    total = cart["total"]
KeyError: 'total'`,
    options: ["Line 7: cart has no \"total\" key", "Line 12: checkout isn't defined", "Line 7: total is spelled wrong as a variable", "Line 12: cart is empty"], correct: 0,
    explanation: "Read a traceback from the bottom. The last line says what went wrong: the key 'total' is missing. The entry just above says where: line 7, in checkout. Line 12 is only the call that led there, and it worked, since Python got inside checkout.",
    objective: "Read tracebacks from the bottom: what happened, then where.", tags: ["traceback", "KeyError"], checks: [],
  }),
  fillPy({
    id: "py-raise-error", topic: "py-exceptions", subtopic: "raise", difficulty: 1,
    prompt: "Which line makes set_age reject a negative age, so this prints \"rejected\"?",
    code: `def set_age(age):
    if age < 0:
        ____
    return age

try:
    set_age(-5)
    print("accepted")
except ValueError:
    print("rejected")`,
    options: ["raise ValueError(\"age can't be negative\")", "return ValueError(\"age can't be negative\")", "print(\"age can't be negative\")", "except ValueError"], correct: 0, expected: "rejected",
    explanation: "raise stops the function and signals the error to the caller, who can catch it. return ValueError(...) only hands back an error object as an ordinary value, so nothing stops and \"accepted\" prints. Printing a warning doesn't stop anything either.",
    objective: "Use raise to refuse bad input.", tags: ["raise", "ValueError"],
  }),
];
