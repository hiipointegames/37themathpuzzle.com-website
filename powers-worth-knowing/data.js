// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  steps: [
    { eq: '2^5+3*4-6+1+1', hot: [[0, 2]], name: 'Target 40', say: 'Start with the power. 2 ^ 5 is five 2s multiplied together.' },
    { eq: '32+3*4-6+1+1', hot: [[2, 4]], name: 'Two dice made 32', say: 'That is 8 away from the target. Multiply next.' },
    { eq: '32+12-6+1+1', hot: [], name: 'Now close the gap', say: '32 + 12 is 44. Take away 6, then add the two 1s.' },
    { eq: '40', hot: [], name: 'Target hit', say: 'One power did most of the work.' },
  ],
  toy: [
    { eq: '3^2+1', total: 10, say: 'Only the 3 is squared: 9 + 1.' },
    { eq: '3^(2+1)', total: 27, say: 'The group is the exponent: 3 ^ 3.' },
    { eq: '(3+1)^2', total: 16, say: 'The group is squared: 4 ^ 2.' },
    { eq: '3^(2-1)', total: 3, say: 'An exponent of 1 changes nothing.' },
    { eq: '(3-1)^2', total: 4, say: '2 ^ 2.' },
  ],
  quiz: [
    { eq: '2^4', no: 8, why: 'Four 2s: 2 × 2 × 2 × 2.', trap: 'That is 2 × 4. A power is repeated multiplying.' },
    { eq: '3^3', no: 9, why: 'Three 3s: 9 × 3.', trap: 'That is 3 squared, or 3 × 3.' },
    { eq: '1^6', no: 6, why: 'However many 1s you multiply, you get 1.', trap: 'That is 1 × 6.' },
    { eq: '6^2-4^2', no: 4, why: '36 − 16.', trap: 'That subtracts first and then squares 2.' },
    { eq: '2*5^2', no: 100, why: 'The power goes first: 2 × 25.', trap: 'That squares the whole of 2 × 5.' },
  ],
};
