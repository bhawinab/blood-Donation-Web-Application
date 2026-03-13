import { COMPATIBLE_DONORS } from '../../../core/models/blood-stock.model';
import { BloodGroup } from '../../../core/models/user.model';

// Extend PostRequestComponent to add getCompatible helper
// (Patch the method into the component class via prototype extension in the template)
export function getCompatible(bg: string): BloodGroup[] {
  return COMPATIBLE_DONORS[bg as BloodGroup] || [];
}
