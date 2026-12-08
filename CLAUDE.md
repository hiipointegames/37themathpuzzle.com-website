# pipdle.com website

This repo is the website for our game **Pipdle**, served at https://www.pipdle.com
(Vercel project `37themathpuzzle-com-website`, team `hii-pointe-games-llc`). The repo name still
says 37themathpuzzle; that is expected. Don't rename it.

Plain static HTML with no build step. The only server code is `api/` (the `/play/:code` share page).
Tests: `node --test` from the repo root.

## Rules

1. **Merging to `main` means it goes live on www.pipdle.com.** Always: branch → PR → check the
   Vercel preview link → merge only when David says "go". `main` has no branch protection, so
   never push to it directly.
2. **The name, the one-liner and the domains live in `brand.js`.** Change them there, then run
   `node --test`: the failures list every page that still has the old value. Tests ship in the
   same commit as the change.
3. **`/app-ads.txt` must keep returning 200 (never a redirect)** on BOTH www.pipdle.com and
   www.37themathpuzzle.com, with identical content. AdMob reads it, and if it breaks, ad revenue
   stops. The same goes for `/ads.txt` and the Google verification file
   (`/google25ecc382b541775d.html`).
4. **`/privacy`, `/terms` and `/delete-account` must keep working forever** (the app stores link
   to them). They are legal text: change only names and URLs unless David sends approved wording.
5. **The $37 giveaway has ENDED for good.** Never add giveaway, prize, drawing or "$37" wording
   back (`brand.test.js` blocks it).
6. **Brand:** "Pipdle" (capital P only). The galaxy mode is "the Pippy Way". Never put "Math"
   and "Dice" together as a name ("Math Dice"). Never call Pipdle a Wordle, and never imply a
   link to The New York Times (Wordle and Pips are their trademarks). Wordle may appear only as a
   comparison.
7. **Stay in this repo.** Don't edit the game repo (`37---The-Math-Puzzle-Full-Source-Code-`,
   which David's coordinator owns) or DNS. Never touch MX, SPF or TXT records on
   hiipointegames.com (they carry our business email).
8. **No secrets** in code, commits, chat or screenshots. Anything that costs money or changes
   DNS: stop and ask.
9. **After each live change, verify with curl** (expected status code and `Location` header) and
   report what you checked. For example:
   `curl -sI https://www.pipdle.com/app-ads.txt` → `200`, and
   `curl -sI https://www.37themathpuzzle.com/terms` → `308` with `Location: https://www.pipdle.com/terms`.
10. **Never add a Vercel redirect on 37themathpuzzle.app, and never remove that domain (or
    pipdle.app) from the Vercel project `37themathpuzzle-app`.** The GAME moves those visitors to
    pipdle.app itself, carrying their login and saved progress. That only works while the old
    domain keeps serving the game. A Vercel-level redirect would skip that step and sign everyone
    out (guests would lose their accounts for good).
11. **Lanes.**
    - **Bryce's Claude owns:** this repo, hiipointegames.com, DNS and Vercel DOMAIN settings.
    - **David's Claude owns:** the game repo, Supabase, CapGo, Play, and the
      `37themathpuzzle-app` / pipdle.app game build.

    If a task needs a change in the other lane, write it down for Bryce to pass to David. Don't
    make the change yourself.
