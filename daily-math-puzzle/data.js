// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  steps: [
    { eq: '5*4+3+3-6+2-1', hot: [[0, 2]], name: 'Target 21, seven dice', say: 'A typical Easy puzzle. Where would you start?' },
    { eq: '20+3+3-6+2-1', hot: [[2, 6]], name: 'Get close', say: '5 × 4 is 20. Then 3 + 3 − 6 makes 0, so three dice are gone.' },
    { eq: '20+2-1', hot: [], name: 'Almost there', say: 'One too few, with a 2 and a 1 left. Add the 2, take away the 1.' },
    { eq: '21', hot: [], name: 'Done for today', say: 'A new one arrives tomorrow.' },
  ],
};
