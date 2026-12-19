const rows = [
  [
    "Counting together",
    "Touch each object once as you count.",
    "The last number tells you how many there are.",
    "Count two baskets together by starting with the first amount and counting on.",
    (a, b) => [a + " mangoes and " + b + " more. How many?", a + b],
  ],
  [
    "Taking away",
    "Start with the whole group.",
    "Cross out the items that leave.",
    "Count the ones still there. Subtraction uses the minus sign.",
    (a, b) => [
      "You have " + (a + b) + " seeds and plant " + b + ". How many remain?",
      a,
    ],
  ],
  [
    "Tens and ones",
    "Ten loose sticks make a bundle of ten.",
    "The left digit of a two-digit number counts bundles.",
    "The right digit counts single sticks.",
    (a, b) => [a + " tens and " + b + " ones make what number?", a * 10 + b],
  ],
  [
    "Equal jumps",
    "A repeating jump makes a number pattern.",
    "Subtract the first number from the second to find the jump.",
    "Add the same jump to continue the pattern.",
    (a, b) => [
      "What comes next? " + [a, a + b, a + 2 * b].join(", "),
      a + 3 * b,
    ],
  ],
  [
    "Groups of equal size",
    "Multiplication counts equal groups.",
    "Three groups of two is 2 + 2 + 2.",
    "You can swap the group count and size and get the same total.",
    (a, b) => [a + " trays hold " + b + " cups each. Total cups?", a * b],
  ],
  [
    "Sharing equally",
    "Division splits a total into equal parts.",
    "Pass one item to each person each round.",
    "Multiply your share by the number of people to check.",
    (a, b) => [
      "Share " + a * b + " fruit among " + b + " children. How many each?",
      a,
    ],
  ],
  [
    "Around the field",
    "Perimeter measures a complete boundary.",
    "A rectangle has two equal long sides and two equal short sides.",
    "Add length and width, then double the sum.",
    (a, b) => [
      "A " +
        a +
        " m by " +
        b +
        " m rectangle needs how many metres of fencing?",
      2 * (a + b),
    ],
  ],
  [
    "Time on a clock",
    "An hour lasts 60 minutes.",
    "To change hours to minutes, multiply by 60.",
    "Add any leftover minutes to this product.",
    (a, b) => [
      "How many minutes in " + a + " hours and " + b + " minutes?",
      a * 60 + b,
    ],
  ],
  [
    "Parts of a whole",
    "Fractions describe equal pieces.",
    "The denominator tells how many equal parts make one whole.",
    "Divide the total by the denominator to find one part.",
    (a, b) => ["Find 1/" + a + " of " + a * b + " litres.", b],
  ],
  [
    "Area in squares",
    "Area counts unit squares inside a shape.",
    "A row holds as many squares as the length.",
    "Multiply row length by number of rows. Use square units.",
    (a, b) => [
      "Garden " + (a + 5) + " m long and " + b + " m wide. Area in m²?",
      (a + 5) * b,
    ],
  ],
  [
    "Ratios in recipes",
    "Ratios compare amounts in the same order.",
    "Scaling a recipe multiplies both amounts by the same number.",
    "Find the scale factor from the amount you know.",
    (a, b) => [
      "Rice to water is 1 to " +
        b +
        ". For " +
        a +
        " cups of rice, how many cups of water?",
      a * b,
    ],
  ],
  [
    "Speed and distance",
    "Speed measures distance covered per unit of time.",
    "Use hours with kilometres per hour.",
    "At a steady speed, distance equals speed times time.",
    (a, b) => [
      "At " + (a + 10) + " km/h for " + b + " hours, how many km?",
      (a + 10) * b,
    ],
    "Science",
  ],
  [
    "Percent of a group",
    "Percent means per hundred.",
    "Write the percent as a fraction over 100.",
    "Multiply this fraction by the size of the group.",
    (a, b) => ["What is " + a * 10 + "% of " + b * 10 + "?", a * b],
  ],
  [
    "Changes in temperature",
    "Zero is a reference point.",
    "Cooling moves down a number line, including below zero.",
    "Subtract the size of the drop from the starting temperature.",
    (a, b) => [
      "From " + a + "°C the temperature falls by " + (a + b) + "°C. Final °C?",
      -b,
    ],
    "Science",
  ],
  [
    "Finding the unknown",
    "An equation balances two sides.",
    "Undo addition by subtracting the same amount on both sides.",
    "Check by replacing the unknown in the original equation.",
    (a, b) => ["Solve x + " + a + " = " + (a + b) + ".", b],
  ],
  [
    "Pressure and area",
    "Pressure is force per unit area.",
    "The same force on a wider area gives lower pressure.",
    "Divide force in newtons by area in square metres to get pascals.",
    (a, b) => [a * b + " N acts on " + a + " m². Pressure in Pa?", b],
    "Science",
  ],
  [
    "Linear graphs",
    "A straight line can be written y = mx + c.",
    "The slope m tells how much y rises for each step right.",
    "The intercept c is the value of y at x = 0.",
    (a, b) => ["For y = " + a + "x + " + b + ", find y at x = 3.", 3 * a + b],
  ],
  [
    "Force and motion",
    "A net force changes velocity.",
    "Acceleration measures this change every second.",
    "Force in newtons is mass in kg times acceleration in m/s².",
    (a, b) => [
      "Mass " + (a + 4) + " kg, acceleration " + b + " m/s². Net force in N?",
      (a + 4) * b,
    ],
    "Physics",
  ],
  [
    "Arithmetic sequences",
    "A common difference links consecutive terms.",
    "The first term requires zero jumps.",
    "The nth term equals the first term plus (n − 1) differences.",
    (a, b) => [
      "First term " + a + ", common difference " + b + ". Find term 8.",
      a + 7 * b,
    ],
  ],
  [
    "Electric circuits",
    "Current is the flow of charge.",
    "Resistance limits current for a given voltage.",
    "For an ohmic resistor, voltage equals current times resistance.",
    (a, b) => [
      "At " + b + " A through " + (a + 3) + " Ω, find the voltage in V.",
      b * (a + 3),
    ],
    "Physics",
  ],
  [
    "Functions and inputs",
    "A function pairs each input with one output.",
    "Replace every x with the input value.",
    "Evaluate powers before multiplication and addition.",
    (a, b) => ["If f(x) = x² + " + a + ", find f(" + b + ").", b * b + a],
  ],
  [
    "Mean of a sample",
    "A mean shares the total evenly.",
    "Add every observation once.",
    "Divide by the number of observations. Check that the result lies within the range.",
    (a, b) => ["Mean of " + [a, a + b, a + 2 * b].join(", ") + "?", a + b],
    "Statistics",
  ],
  [
    "Rate of change",
    "A derivative measures local rate of change.",
    "For x², the derivative is 2x.",
    "Keep any constant multiplier, then evaluate at the given point.",
    (a, b) => [
      "For f(x) = " + a + "x², find the derivative at x = " + b + ".",
      2 * a * b,
    ],
  ],
  [
    "Value of a determinant",
    "A two-by-two determinant is a signed area factor.",
    "Multiply the top left by the bottom right.",
    "Subtract the other diagonal product. A zero determinant means no inverse.",
    (a, b) => [
      "Find the determinant with rows [" + a + ", 1] and [2, " + b + "].",
      a * b - 2,
    ],
  ],
];
export const lessons = rows.map(
  ([title, first, second, third, make, subject = "Mathematics"], i) => {
    const qs = Array.from({ length: 6 }, (_, j) => {
      const [stem, result] = make(
        ...[
          [2, 3],
          [3, 2],
          [5, 3],
          [4, 6],
          [7, 2],
          [6, 4],
        ][j],
      );
      const options = [result - 1, result + 2, result + 1];
      options.splice((i + j * 3) % 4, 0, result);
      return {
        qtype: j % 3 === 2 ? "fill" : "mcq",
        stem,
        options: options.map(String),
        answer: String(result),
        hints: [first, second, third],
        explanation: third + " The result is " + result + ".",
      };
    });
    const sample = qs.shift();
    return {
      id: i + 1,
      title,
      subject,
      grade: 1 + Math.floor(i / 2),
      cards: [first, second, third],
      example: sample.stem + " " + sample.explanation,
      recap: [first, third].join(" "),
      questions: qs,
    };
  },
);
