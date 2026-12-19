## 🐎 At Yarışı

> "Build a fully functional Horse Racing game for the CoinRush casino app. Here are the complete requirements:
>
> ### Convex Schema:
> ```
> horse_races: { id, status ('waiting'|'running'|'finished'), horses: [{id, name, color, odds, position, lane}], startedAt, finishedAt, winnerId }
> horse_bets: { userId, raceId, horseId, amount, odds, payout, createdAt }
> ```
>
> ### Game Mechanics:
> - 6 horses per race, each with a name, jockey color, and dynamic odds (2.0x to 8.0x)
> - Odds are calculated based on how many coins are bet on each horse — more bets = lower odds
> - Race starts automatically when either: 30 seconds have passed OR all 6 horses have at least one bet
> - Each horse has hidden speed stats randomized per race (with slight weight toward lower-odds horses winning more often — house edge ~5%)
> - Race duration: 12-15 seconds of animation
> - Multiple users can bet on the same race simultaneously (real-time Convex)
> - One bet per horse per race, multiple horses allowed
> - Minimum bet: 50 coin, Maximum: 5,000 coin
>
> ### Race Animation:
> - Top-down or side-view race track (side-view preferred)
> - 6 horizontal lanes, each horse is an SVG character with distinct color (red, blue, green, yellow, purple, orange jockey silks)
> - Horses animate from left to right across the screen
> - Speed varies — horses overtake each other during the race (not just fixed speed)
> - Finish line on the right with a checkered flag
> - Winning horse gets a trophy animation at finish
> - Camera follows the leading horse (translate the track left as horses move right)
> - Each horse has a name label above it and current position number (#1, #2...) that updates live
>
> ### Betting UI:
> - Pre-race lobby: grid of 6 horse cards showing name, odds, total coins bet, jockey color
> - Bet input per horse: chip selector (50/100/500/1000) + custom input
> - "Place Bet" button per horse — confirmed bets show green checkmark
> - Live odds update as other users place bets (Convex realtime)
> - Countdown timer to race start
> - Total potential payout shown per horse: 'Bet 200 → Win 740'
>
> ### Race Results:
> - Podium screen: 1st, 2nd, 3rd place with their horses
> - User's result: Won X coin / Lost X coin
> - All bets resolved atomically in Convex mutation
> - Transaction logged as 'horse_race_win' or 'horse_race_loss'
> - XP awarded: 10 base + 25 if won
> - Next race countdown starts immediately (45 second lobby)
>
> ### Design:
> - Green grass track with brown dirt lane dividers
> - Stadium crowd silhouette in background
> - Dark sky with spotlights
> - Gold trophy for winner
> - Match CoinRush theme: #0A0E17 background, #C9A84C gold accents, Cinzel font for race title
> - Mobile responsive — betting UI stacks vertically on small screens
>
> Build everything end-to-end. No placeholder code. Every button must work."

---

## 💣 Hazine Avı

> "Build a fully functional Treasure Hunt game for the CoinRush casino app. Complete requirements:
>
> ### Convex Schema:
> ```
> treasure_games: { userId, grid: [{index, type ('treasure'|'bomb'|'empty'), value, revealed}], betAmount, multiplier, status ('active'|'cashed_out'|'exploded'), totalWon, createdAt }
> ```
>
> ### Game Mechanics:
> - 5x5 grid = 25 tiles, hidden face-down
> - Each game: 3 bombs placed randomly by server, 22 safe tiles (mix of treasure and empty)
> - Treasure tile values (server-assigned, hidden until revealed):
>   - Empty (💨): 0 coin — 8 tiles
>   - Small chest (📦): 1.2x current bet — 6 tiles
>   - Medium chest (🎁): 1.8x current bet — 4 tiles
>   - Large chest (💰): 2.5x current bet — 2 tiles
>   - Golden chest (👑): 5.0x current bet — 1 tile
>   - Diamond (💎): 10.0x current bet — 1 tile
> - Multipliers are ADDITIVE — each treasure found adds to total payout multiplier
> - Player can cash out at any time (keeping what they've found so far)
> - Hitting a bomb = game over, lose entire bet
> - Surviving all 22 safe tiles = 50x bonus multiplier on top
>
> ### Provably Fair:
> - Server generates bomb positions and treasure values BEFORE the game starts
> - Sends a SHA256 hash of the seed to the client
> - After game ends, reveals the seed so player can verify
>
> ### UI Layout:
> - Top: current bet, current multiplier (e.g. 'x3.4'), potential payout, 'CASH OUT' button
> - Center: 5x5 grid of tiles
> - Each tile: face-down shows a question mark with subtle gold shimmer on hover
> - Revealed safe tile: flips with CSS 3D transform, shows treasure type + value added
> - Revealed bomb: screen shakes, red flash, all remaining tiles flip to show what was hidden
> - Cash out: all remaining tiles flip (green tint), win screen with total payout
>
> ### Tile Flip Animation:
> - 3D CSS rotateY flip animation (0.4s)
> - Safe tile flips to gold/green background with treasure icon
> - Bomb tile flips to dark red with bomb icon + screen shake keyframe
> - Smooth, no lag even if clicking fast (disable clicked tile immediately)
>
> ### Bet Selection:
> - Before starting: chip selector 25 / 50 / 100 / 250 / 500 coin
> - Custom input allowed
> - Difficulty selector: Easy (2 bombs) / Normal (3 bombs) / Hard (5 bombs) / Insane (8 bombs)
> - Difficulty affects house edge and max potential multiplier shown
>
> ### Cash Out Button:
> - Always visible and enabled during active game
> - Glows gold when multiplier > 2x
> - Pulses when multiplier > 5x (urgency feeling)
> - Confirmation NOT required — instant cash out (speed matters)
>
> ### Design:
> - Dark dungeon/adventure theme
> - Tile faces: dark stone texture using CSS (layered box-shadows, no images)
> - Gold and jewel colors for treasures
> - Red/dark for bombs
> - Match CoinRush theme: #0A0E17 background, #C9A84C gold, Cinzel font for title
> - Exciting, high-contrast visuals
> - Mobile responsive — grid scales down on small screens
>
> Build everything end-to-end. No placeholder code. Every button must work."

---

## 🎡 Rulet

> "Build a fully functional Roulette game for the CoinRush casino app. European Roulette (single zero). Complete requirements:
>
> ### Convex Schema:
> ```
> roulette_rounds: { userId, bets: [{type, numbers, amount}], result: {number, color}, totalBet, totalPayout, createdAt }
> ```
>
> ### Roulette Rules (European):
> - Numbers 0-36, single green zero
> - House edge: 2.7%
> - Minimum bet per position: 10 coin
> - Maximum total bet per round: 10,000 coin
>
> ### Bet Types & Payouts:
> ```
> Straight up (single number): 35:1
> Split (2 numbers): 17:1
> Street (3 numbers): 11:1
> Corner (4 numbers): 8:1
> Six line (6 numbers): 5:1
> Dozen (1st/2nd/3rd 12): 2:1
> Column: 2:1
> Red/Black: 1:1
> Odd/Even: 1:1
> Low/High (1-18/19-36): 1:1
> ```
>
> ### Wheel Animation:
> - SVG roulette wheel, full circle, all 37 numbered pockets rendered
> - Alternating red/black with green zero
> - Numbers in correct European roulette order: 0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26
> - Wheel spins clockwise, ball spins counter-clockwise
> - Ball is a small white circle that orbits the outer rim, then spirals inward to land on winning number
> - Minimum 5 full wheel rotations before result
> - Smooth deceleration cubic-bezier
> - Winning pocket highlights with gold glow after ball lands
> - Total animation duration: 4-6 seconds
>
> ### Betting Table UI:
> - Classic roulette betting layout below the wheel
> - Full number grid (0-36) with correct red/black coloring
> - Outside bets: Red/Black, Odd/Even, 1-18/19-36, Dozens, Columns
> - Click a position to place current chip value
> - Click again to add more to same position
> - Right-click or long-press to remove bet from position
> - Chip denominations: 10 / 50 / 100 / 500 / 1000 coin (visual chip buttons)
> - Active chip type highlighted
> - Each betting position shows stacked chip visual when bet placed
> - Total bet amount shown live
> - SPIN button (disabled during animation)
> - Clear All Bets button
> - Repeat Last Bets button
>
> ### Result Display:
> - After ball lands: winning number shown in large display (with color)
> - Each winning bet highlighted green on the table
> - Losing bets fade out
> - Total won/lost shown with animation
> - Last 10 results history shown as colored number pills (hot/cold indicator)
> - Statistics panel: Red vs Black count, Odd vs Even, number frequency
>
> ### Design:
> - Dark green felt table for betting layout
> - Deep mahogany/dark border
> - Gold trim on wheel
> - Cinzel font for number displays
> - JetBrains Mono for coin amounts
> - Match CoinRush: #0A0E17 background, gold accents
> - Mobile: wheel on top, betting table scrollable below
>
> Build everything end-to-end. No placeholder code. Every button must work."

---

## ⛳ Golf Putt

> "Build a fully functional Golf Putt game for the CoinRush casino app. Complete requirements:
>
> ### Convex Schema:
> ```
> golf_games: { userId, betAmount, holeNumber, par, shots: [{power, angle, result}], totalShots, result ('hole_in_one'|'eagle'|'birdie'|'par'|'bogey'|'double_bogey'|'failed'), payout, createdAt }
> ```
>
> ### Game Mechanics:
> - Top-down 2D putting green view
> - Ball starts at a fixed position, hole is somewhere on the green
> - Player has maximum 5 putts to get the ball in the hole
> - Par is 2 for all holes (putting green only, not full golf)
> - Player controls TWO things: direction (angle) and power
> - Wind factor: random wind direction and strength shown each hole, affects ball path
> - Green has subtle slope zones that curve the ball (shown as faint gradient areas)
>
> ### Controls:
> - **Direction:** Click and drag from the ball outward — a dotted aim line shows projected path
> - **Power:** Drag distance from ball = power (short drag = gentle putt, long drag = hard hit)
> - Power bar also shown on side as visual indicator (0-100%)
> - Release to shoot
> - On mobile: touch drag works the same way
> - Projected path line accounts for wind and slope (approximate, not pixel-perfect)
>
> ### Ball Physics:
> - Ball rolls in the aimed direction with given power
> - Decelerates naturally (friction)
> - Wind pushes ball slightly off course based on wind strength/direction
> - Slope zones add curve to the path
> - Ball stops when speed reaches zero OR falls in hole
> - If ball reaches edge of green: stops at border (out of bounds warning, counts as a shot)
> - Hole-in: ball shrinks with CSS animation into the hole, flag waves
>
> ### Hole Generation:
> - 9 different hole layouts (randomly selected each game)
> - Each layout has: hole position, 2-3 slope zones (direction + strength), obstacles (sand bunkers as impassable areas, water hazard = shot penalty)
> - Holes get progressively harder with worse par expectations if you fail
> - Layouts stored as JSON config: { holeX, holeY, slopes: [{x,y,w,h,dx,dy}], bunkers: [{x,y,r}], water: [{x,y,w,h}] }
>
> ### Scoring & Payouts:
> ```
> Hole in one (1 shot): 10x bet
> Eagle (2 under par = impossible on par 2, skip)
> Birdie (1 under = 1 shot on par 2): 10x bet  
> Par (2 shots): 2x bet
> Bogey (3 shots): 1.2x bet (small profit)
> Double bogey (4 shots): 0.5x bet (lose half)
> Failed (5 shots, no hole): lose full bet
> Water hazard: +1 stroke penalty, ball repositions
> ```
>
> ### Visual Design:
> - Top-down view, green circular/irregular putting green
> - Bright green grass (#2d7a2d) with darker green slope indicators
> - Sand bunkers: beige/tan circles
> - Water: blue with subtle wave animation (CSS)
> - Ball: white circle with subtle shadow
> - Hole: dark circle with a small flag (flag waves with CSS animation)
> - Wind indicator: arrow in corner showing direction + strength label (Calm/Light/Strong)
> - Shot power bar: vertical bar on the right side
> - Aim line: white dotted line from ball showing projected path
> - After each shot: ball path traced with a fading line
> - Score display: current shots / par, shot result label ('Nice putt!', 'Too hard!', 'So close!')
>
> ### Course UI:
> - Top bar: hole number, par, current shots, wind info, bet amount
> - After hole ends: scorecard popup with result name + payout
> - 'Next Hole' button (same bet) or 'Change Bet' option
> - After 9 holes: full scorecard summary, total coins won/lost
>
> ### Design Theme:
> - Match CoinRush: #0A0E17 background for UI chrome
> - Game canvas itself uses golf colors (greens, blues, beiges)
> - Gold accent #C9A84C for UI elements, score highlights
> - Cinzel font for hole title and score result
> - JetBrains Mono for coin amounts
> - Mobile responsive — canvas scales to fit screen width
>
> Build everything end-to-end. No placeholder code. Every button must work. Physics must feel satisfying."
