// The sums a reader plays with in this guide. guide.test.js checks every one with the game's real rules.
const GUIDE = {
  plain: true, // written numbers, not dice
  steps: [
    { eq: '47+38', hot: [[2, 2]], name: 'Hard as it stands', say: '38 is awkward. But it is very close to 40.' },
    { eq: '47+40-2', hot: [[0, 2]], name: 'Swap it', say: 'Add 40 instead, and remember to give 2 back.' },
    { eq: '87-2', hot: [], name: 'Now it is easy', say: '47 + 40 is 87. Take away the 2.' },
    { eq: '85', hot: [], name: 'Done', say: 'You never had to carry a digit.' },
  ],
  quiz: [
    { eq: '99+46', no: 155, why: '100 + 46, then take away 1.', trap: 'That is 10 too many.' },
    { eq: '18*5', no: 80, why: 'Half of 18 is 9, then times 10.', trap: 'That is 16 × 5.' },
    { eq: '9*7', no: 61, why: '10 × 7, then take away one 7.', trap: 'Check it: 70 − 7.' },
    { eq: '25*12', no: 250, why: 'Four 25s make 100, and 12 is three fours.', trap: 'That is 25 × 10. Two more 25s are missing.' },
    { eq: '83-29', no: 64, why: '83 − 30 is 53, then give 1 back.', trap: 'That is 10 too many.' },
  ],
};
