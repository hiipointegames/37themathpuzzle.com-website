// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
// js/guide.js reads this. A guide without one of the three parts simply leaves it out.
const GUIDE = {
  steps: [
    { eq: '(5+3)*3+(4+2)*2+5', hot: [[0, 4], [8, 12]], name: 'Seven dice, target 41', say: 'Which part comes first?' },
    { eq: '8*3+6*2+5', hot: [[0, 2], [4, 6]], name: 'Parentheses', say: '5 + 3 makes 8, and 4 + 2 makes 6. No exponents here, so multiply next.' },
    { eq: '24+12+5', hot: [[0, 1]], name: 'Multiply', say: '8 × 3 makes 24, and 6 × 2 makes 12. Only adding is left.' },
    { eq: '41', hot: [], name: 'Add', say: 'Left to right: 24 + 12 + 5 makes 41. Target hit!' },
  ],
  toy: [
    { eq: '6-2*3+1', total: 1, say: 'No parentheses: 2 × 3 goes first, then 6 − 6 + 1.' },
    { eq: '(6-2)*3+1', say: '6 − 2 goes first, then 4 × 3 + 1.' },
    { eq: '6-2*(3+1)', say: '3 + 1 goes first, then 2 × 4, then 6 − 8.' },
    { eq: '6-(2*3+1)', say: 'Everything in the parentheses makes 7, then 6 − 7.' },
    { eq: '(6-2)*(3+1)', say: 'Both pairs first, then 4 × 4.' },
  ],
  quiz: [
    { eq: '5+2*3', no: 21, why: 'Multiply before you add: 5 + 6.', trap: 'That adds 5 + 2 first.' },
    { eq: '6/2*3', no: 1, why: 'Left to right: 3 × 3.', trap: 'That multiplies 2 × 3 first. Division and multiplication are equals.' },
    { eq: '2*3^2', no: 36, why: 'The power touches only the 3: 2 × 9.', trap: 'That squares the whole of 2 × 3.' },
    { eq: '6-4+1', no: 1, why: 'Left to right: 2 + 1.', trap: 'That adds 4 + 1 first. Adding and subtracting are equals.' },
    { eq: '(4+2)/3*2', no: 1, why: 'Parentheses first, then left to right: 6 ÷ 3 × 2.', trap: 'That multiplies 3 × 2 before dividing.' },
  ],
};
