import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProvablyFairVerifierProps {
  serverHash: string;
  serverSeed?: string;
  systemChoice?: number;
  isRevealed?: boolean;
}

export default function ProvablyFairVerifier({
  serverHash,
  serverSeed,
  systemChoice,
  isRevealed = false,
}: ProvablyFairVerifierProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [verificationResult, setVerificationResult] = useState<'pending' | 'valid' | 'invalid'>('pending');

  const handleVerify = async () => {
    if (!serverSeed || systemChoice === undefined) {
      return;
    }

    try {
      // Simple client-side verification
      // In production, this would use the same SHA-256 implementation as backend
      const message = serverSeed + systemChoice.toString();
      const encoder = new TextEncoder();
      const data = encoder.encode(message);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const calculatedHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

      setVerificationResult(calculatedHash === serverHash ? 'valid' : 'invalid');
    } catch (error) {
      console.error('Verification error:', error);
      setVerificationResult('invalid');
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">🔒</span>
          <h3 className="text-gold font-heading text-sm font-bold">PROVABLY FAIR</h3>
        </div>
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          className="text-gold text-xl"
        >
          ▼
        </motion.span>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-3 space-y-3 overflow-hidden"
          >
            {/* Server Hash (always visible) */}
            <div>
              <p className="text-xs text-gray-400 mb-1">Server Hash (Önceden Oluşturuldu)</p>
              <div className="bg-gray-900 rounded p-2 font-mono text-[10px] text-green-400 break-all">
                {serverHash}
              </div>
            </div>

            {/* Server Seed (revealed after round) */}
            {isRevealed && serverSeed && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Server Seed (Açıklandı)</p>
                <div className="bg-gray-900 rounded p-2 font-mono text-[10px] text-blue-400 break-all">
                  {serverSeed}
                </div>
              </div>
            )}

            {/* System Choice (revealed after round) */}
            {isRevealed && systemChoice !== undefined && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Sistem Seçimi</p>
                <div className="bg-gray-900 rounded p-2 font-mono text-xs text-purple-400">
                  Yön: {systemChoice}
                </div>
              </div>
            )}

            {/* Verify button */}
            {isRevealed && serverSeed && systemChoice !== undefined && (
              <div>
                <button
                  onClick={handleVerify}
                  className="w-full bg-gold text-gray-900 font-heading font-bold text-sm py-2 rounded-lg hover:bg-gold-light transition-colors"
                >
                  DOĞRULA
                </button>

                {verificationResult !== 'pending' && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className={`mt-2 p-2 rounded text-center text-sm font-bold ${
                      verificationResult === 'valid'
                        ? 'bg-green-900/50 text-green-400'
                        : 'bg-red-900/50 text-red-400'
                    }`}
                  >
                    {verificationResult === 'valid' ? '✓ Doğrulama Başarılı' : '✗ Doğrulama Başarısız'}
                  </motion.div>
                )}
              </div>
            )}

            {/* Explanation */}
            <div className="text-xs text-gray-500 leading-relaxed">
              <p>
                Provably Fair sistemi, oyun sonucunun önceden belirlendiğini ve değiştirilemediğini garanti eder.
                Server hash, oyun başlamadan önce oluşturulur ve sonuç açıklandıktan sonra doğrulanabilir.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
