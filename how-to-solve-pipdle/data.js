// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  steps: [
    { eq: '6*(5+3)+4-2-2-1', hot: [[0, 6]], name: 'Target 47', say: 'The anchor comes first. 5 + 3 makes 8, and 6 × 8 is close to 47.' },
    { eq: '48+4-2-2-1', hot: [[0, 0]], name: 'Count the gap', say: 'We have 48 and need 47. The gap is 1 too many, with 4, 2, 2 and 1 still to use.' },
    { eq: '48-1', hot: [[1, 2]], name: 'Spend the rest', say: '4 − 2 − 2 makes 0, so those three dice change nothing. The 1 closes the gap.' },
    { eq: '47', hot: [], name: 'Target hit', say: 'All seven dice used, and the total is 47.' },
  ],
  toy: [
    { eq: '5+3+2+1', total: 11, say: 'Everything added: the largest total you can get with + and −.' },
    { eq: '5+3+2-1', total: 9, say: 'Turning + 1 into − 1 takes away 2.' },
    { eq: '5+3-2+1', total: 7, say: 'Turning + 2 into − 2 takes away 4.' },
    { eq: '5-3+2-1', total: 3, say: 'Still odd. Plus and minus never make these four dice even.' },
    { eq: '5*3-2-1', total: 12, say: 'Multiplying two odd dice is what makes the total even.' },
  ],
};
