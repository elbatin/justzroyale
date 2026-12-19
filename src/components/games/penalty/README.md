# Penalty Game UI Components

This directory contains the UI components for the Penalty game.

## Components

### PenaltyField
Visual representation of the penalty kick field with goal, ball, and goalkeeper animations.

**Props:**
- `mode`: 'shooter' | 'keeper' - Game mode
- `selectedDirection?`: number (0-4) - Player's selected direction
- `systemChoice?`: number (0-4) - System's choice (revealed after shot)
- `showResult?`: boolean - Whether to show the result animation
- `isAnimating?`: boolean - Animation state

**Features:**
- Animated goal with net pattern
- Ball and goalkeeper animations
- 5 direction markers (0: top-left, 1: top-center, 2: top-right, 3: bottom-left, 4: bottom-right)

### DirectionSelector
5-direction grid for selecting shot/save direction.

**Props:**
- `selectedDirection?`: number (0-4) - Currently selected direction
- `onSelectDirection`: (direction: number) => void - Direction selection callback
- `disabled?`: boolean - Disable selection
- `hint?`: number - Oracle Eye power-up hint (highlights a direction)

**Features:**
- 5-button grid layout matching goal positions
- Visual feedback for selection
- Oracle Eye hint highlighting
- Turkish labels for each direction

### ComboDisplay
Shows current combo count and multiplier with progress to next level.

**Props:**
- `comboCount`: number - Current consecutive goals
- `multiplier`: number - Current payout multiplier
- `isAnimating?`: boolean - Trigger animation

**Features:**
- Animated combo counter with fire emoji
- Multiplier display (1.9x → 3.5x)
- Progress bar to next combo level
- Max combo indicator (5+)

**Combo Multipliers:**
- 1st goal: 1.9x
- 2nd consecutive: 2.0x
- 3rd consecutive: 2.2x
- 4th consecutive: 2.5x
- 5th consecutive: 3.0x
- 6+ consecutive: 3.5x (capped)

### PowerUpPanel
Power-up selection panel with 4 power-up types.

**Props:**
- `selectedPowerUp?`: PowerUpType - Currently selected power-up
- `onSelectPowerUp`: (powerUp?: PowerUpType) => void - Selection callback
- `disabled?`: boolean - Disable selection
- `lastRefreshAt?`: number - Last refresh timestamp for cooldown timer

**Power-Ups:**
1. **Kahin Gözü (Oracle Eye)** 🔮 - Reveals system choice hint
2. **Demir Yumruk (Iron Fist)** 👊 - 30% chance to force win
3. **Refleks (Reflex)** ⚡ - More time to react (UI-only)
4. **Şans Çantası (Lucky Bag)** 🎁 - Random bonus multiplier (1.1x-1.5x)

**Features:**
- 2x2 grid layout
- Visual selection feedback
- 12-hour cooldown timer
- Turkish labels and descriptions

### ProvablyFairVerifier
Hash verification component for Provably Fair system.

**Props:**
- `serverHash`: string - Pre-generated server hash
- `serverSeed?`: string - Server seed (revealed after round)
- `systemChoice?`: number - System's choice (revealed after round)
- `isRevealed?`: boolean - Whether round is complete and data is revealed

**Features:**
- Expandable/collapsible panel
- Server hash display (always visible)
- Server seed and system choice (revealed after round)
- Client-side SHA-256 verification
- Visual verification result (valid/invalid)
- Explanation text in Turkish

## Usage Example

```tsx
import {
  PenaltyField,
  DirectionSelector,
  ComboDisplay,
  PowerUpPanel,
  ProvablyFairVerifier,
} from './components/games/penalty';

function PenaltyGame() {
  const [direction, setDirection] = useState<number>();
  const [powerUp, setPowerUp] = useState<PowerUpType>();
  const [result, setResult] = useState<PenaltyResult>();

  return (
    <div>
      <PenaltyField
        mode="shooter"
        selectedDirection={direction}
        systemChoice={result?.systemChoice}
        showResult={!!result}
      />
      
      <DirectionSelector
        selectedDirection={direction}
        onSelectDirection={setDirection}
        hint={result?.powerUpHint}
      />
      
      {result && (
        <ComboDisplay
          comboCount={result.comboCount}
          multiplier={result.multiplier}
        />
      )}
      
      <PowerUpPanel
        selectedPowerUp={powerUp}
        onSelectPowerUp={setPowerUp}
        lastRefreshAt={user.lastPowerUpRefreshAt}
      />
      
      <ProvablyFairVerifier
        serverHash={result?.serverHash}
        serverSeed={result?.serverSeed}
        systemChoice={result?.systemChoice}
        isRevealed={!!result}
      />
    </div>
  );
}
```

## Design System

All components follow the JustzRoyale design system:
- **Colors**: Dark theme with gold accents (#C9A84C)
- **Animations**: Framer Motion for smooth transitions
- **Typography**: Font heading for titles, font mono for numbers
- **Styling**: Tailwind CSS utility classes

## Requirements Coverage

- **8.1**: Shooter and keeper modes supported
- **8.2**: 5 direction choices (0-4)
- **8.3-8.4**: Bet limits handled by parent component
- **8.5-8.6**: Provably Fair hash verification
- **8.9-8.12**: Combo multiplier display
- **8.13**: Power-up system with 4 types
- **8.16**: Hash verification UI
