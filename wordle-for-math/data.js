// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  steps: [
    { eq: '6*5+4-3-2+1+1', hot: [[0, 2]], name: 'A Pipdle puzzle, target 31', say: 'Nothing is hidden. You see seven dice and the target, and you build an equation.' },
    { eq: '30+4-3-2+1+1', hot: [], name: 'Get close', say: '6 × 5 is 30. Now use up the other five dice.' },
    { eq: '31', hot: [], name: 'Target hit', say: 'This is one answer. Someone else may find a completely different one.' },
  ],
};
