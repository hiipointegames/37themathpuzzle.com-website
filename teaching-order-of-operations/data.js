// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  steps: [
    { eq: '4*(6-1)+5-2-2-3', hot: [[2, 6]], name: 'For the board: target 18', say: 'Ask the group: which part has to happen first?' },
    { eq: '4*5+5-2-2-3', hot: [[0, 2]], name: 'Parentheses are done', say: '6 − 1 makes 5. Now there is a multiplication.' },
    { eq: '20+5-2-2-3', hot: [], name: 'Multiplying is done', say: '4 × 5 makes 20. Only adding and subtracting are left, from left to right.' },
    { eq: '18', hot: [], name: 'Target hit', say: 'Now rub out the parentheses and ask what the total becomes.' },
  ],
  toy: [
    { eq: '4*(6-1)+5', total: 25, say: '6 − 1 first, then 4 × 5 + 5.' },
    { eq: '4*6-1+5', total: 28, say: 'No parentheses: 24 − 1 + 5.' },
    { eq: '4*6-(1+5)', total: 18, say: '1 + 5 first, then 24 − 6.' },
    { eq: '4*(6-1+5)', total: 40, say: 'The whole group makes 10, then 4 × 10.' },
  ],
};
