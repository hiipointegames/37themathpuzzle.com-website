// The site's brand in ONE place. This is a plain static site with no build
// step, so the HTML can't import these values. brand.test.js reads them and
// checks every page against them instead. To change the name, the one-liner
// or a domain: edit it here, run `node --test`, and the failures list every
// page that still needs the old value replaced.
'use strict';

module.exports = Object.freeze({
  NAME: 'Pipdle',
  GALAXY: 'the Pippy Way', // galaxy mode, formerly "Sector 73"
  ONE_LINER:
    'Pipdle is a free daily math puzzle: roll 7 dice and combine them to hit the target number.',
  SITE: 'https://www.pipdle.com', // this site; the bare pipdle.com redirects here
  GAME: 'https://www.pipdle.com/game', // the full game in the browser (the app repo's web build)
  OLD_NAME_PATTERN: /37\s*(?:-|—|–|&mdash;|&ndash;|,)?\s*the math puzzle/i,
  OLD_DOMAIN_PATTERN: /37themathpuzzle\.(?:com|app)/,
  // The weekly $37 giveaway ended on 2026-12-06 and was removed from every page.
  // Wordle only as a comparison ("a daily math puzzle like Wordle"), never as if Pipdle were a Wordle.
  WORDLE_CLAIM_PATTERN: /Pipdle (?:is|a) (?:a |the )?(?:math )?Wordle|Is Pipdle a (?:math )?Wordle|the Wordle of math!/i,
  GIVEAWAY_PATTERN: /giveaway|\$37|sweepstake|official rules|prize|\/drawing|#prize|win money/i,
});
