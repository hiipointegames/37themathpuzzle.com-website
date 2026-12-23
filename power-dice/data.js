// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  steps: [
    { eq: '3^2r+4*5b+6g-2-1', hot: [[0, 2], [4, 6]], name: 'Expert, target 32', say: 'Red is a power, blue is multiplied, green is added. All three rules are met.' },
    { eq: '9+4*5b+6g-2-1', hot: [[2, 4]], name: 'Red: the power', say: '3 ^ 2 makes 9. The red die sits right after the ^ sign.' },
    { eq: '9+20+6g-2-1', hot: [[3, 4]], name: 'Blue: multiply', say: '4 × 5 makes 20. Blue is part of a multiplication.' },
    { eq: '35-2-1', hot: [], name: 'Green: add', say: '9 + 20 + 6 makes 35. Green is part of an addition.' },
    { eq: '32', hot: [], name: 'A Perfect Solve', say: '35 − 2 − 1 makes 32, with all seven dice and all three colors used correctly.' },
  ],
  quiz: [
    { eq: '6g*2+5', ask: 'Does the green die count?', right: 'No', no: 'Yes', why: 'Green is multiplied by the 2. Only that sign matters.', trap: 'There is a + in the line, but it belongs to the 5.' },
    { eq: '(6g+1)*2', ask: 'Does the green die count?', right: 'Yes', no: 'No', why: 'Inside the parentheses, green is added to 1. What happens later makes no difference.', trap: 'The × works on the whole group, not on the green die.' },
    { eq: '3b^2+4', ask: 'Does the blue die count?', right: 'No', no: 'Yes', why: 'Blue is raised to a power. It needs a × or ÷ of its own.', trap: 'A power is repeated multiplying, but it is not a × sign.' },
    { eq: '1^4r+3', ask: 'Does the red die count?', right: 'Yes', no: 'No', why: 'Red is the exponent. It counts even though 1 ^ 4 is just 1.', trap: 'It doesn’t have to change the total. It only has to be in the right place.' },
    { eq: '2^(3r+1)', ask: 'Does the red die count?', right: 'No', no: 'Yes', why: 'Red is added to 1 first. The exponent is the whole group, not the red die.', trap: 'Red has to stand alone right after the ^ sign.' },
  ],
};
