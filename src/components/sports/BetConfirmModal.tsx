import { AnimatePresence, motion } from "framer-motion";
import Button from "../ui/Button";
import type { MatchSelection, SportsMatchView } from "./MatchCard";
import { getSelectionLabel as _getLabel } from "./MatchCard";

interface BetConfirmModalProps {
  open: boolean;
  match: SportsMatchView | null;
  selection: MatchSelection | null;
  odds: number;
  amount: number;
  potentialWin: number;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

function getSelectionLabel(match: SportsMatchView | null, selection: MatchSelection | null) {
  if (!match || !selection) return "";
  return _getLabel(selection, match.homeTeam, match.awayTeam);
}

export default function BetConfirmModal({
  open,
  match,
  selection,
  odds,
  amount,
  potentialWin,
  loading = false,
  onClose,
  onConfirm,
}: BetConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && match ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111827] p-6 shadow-2xl shadow-black/40"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5">
              <div className="text-sm uppercase tracking-[0.24em] text-[#C9A84C]">Bahsini Onayla</div>
              <div className="mt-3 text-xl font-bold text-white">
                {match.homeTeam} - {match.awayTeam}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-400">Seçim</span>
                <span className="font-semibold text-white">{getSelectionLabel(match, selection)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-400">Oran</span>
                <span className="font-semibold text-white">{odds.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-400">Bahis</span>
                <span className="font-semibold text-white">{amount.toLocaleString("tr-TR")} coin</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-400">Potansiyel kazanç</span>
                <span className="font-semibold text-emerald-400">{potentialWin.toLocaleString("tr-TR")} coin</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={onClose} disabled={loading}>
                İptal
              </Button>
              <Button onClick={onConfirm} loading={loading} disabled={loading}>
                Onayla →
              </Button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
