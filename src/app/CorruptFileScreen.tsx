/**
 * Blocking state from section 7.3 point 5. Not a third tab.
 * Arabic copy for this screen is not specified.
 * Import uses the same path as the backup sheet. It does not write over the corrupt file until the user confirms a valid file.
 */
import { ImportPanel } from "../features/backup/BackupSheet";

export function CorruptFileScreen({ onRecovered }: { onRecovered?: () => void }) {
  return (
    <div data-screen="corrupt-file" role="alert" className="screen min-h-dvh p-4">
      <ImportPanel onApplied={onRecovered} />
    </div>
  );
}
