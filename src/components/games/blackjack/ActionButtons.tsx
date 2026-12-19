import Button from '../../ui/Button';

interface ActionButtonsProps {
  canHit?: boolean;
  canStand?: boolean;
  canDoubleDown?: boolean;
  canSplit?: boolean;
  canInsurance?: boolean;
  onHit: () => void;
  onStand: () => void;
  onDoubleDown: () => void;
  onSplit: () => void;
  onInsurance: () => void;
  loading?: boolean;
}

export default function ActionButtons({
  canHit = false,
  canStand = false,
  canDoubleDown = false,
  canSplit = false,
  canInsurance = false,
  onHit,
  onStand,
  onDoubleDown,
  onSplit,
  onInsurance,
  loading = false,
}: ActionButtonsProps) {
  return (
    <div className="flex flex-wrap gap-2 justify-center">
      <Button
        variant="primary"
        size="md"
        disabled={!canHit || loading}
        onClick={onHit}
        loading={loading}
        className="min-w-[80px]"
      >
        HIT
      </Button>

      <Button
        variant="secondary"
        size="md"
        disabled={!canStand || loading}
        onClick={onStand}
        className="min-w-[80px]"
      >
        STAND
      </Button>

      <Button
        variant="ghost"
        size="md"
        disabled={!canDoubleDown || loading}
        onClick={onDoubleDown}
        className="min-w-[80px]"
      >
        DOUBLE
      </Button>

      {canSplit && (
        <Button
          variant="ghost"
          size="md"
          disabled={!canSplit || loading}
          onClick={onSplit}
          className="min-w-[80px]"
        >
          SPLIT
        </Button>
      )}

      {canInsurance && (
        <Button
          variant="ghost"
          size="md"
          disabled={!canInsurance || loading}
          onClick={onInsurance}
          className="min-w-[80px] border-yellow-500 text-yellow-400 hover:bg-yellow-500 hover:text-gray-900"
        >
          INSURANCE
        </Button>
      )}
    </div>
  );
}
