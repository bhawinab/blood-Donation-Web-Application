import { Pipe, PipeTransform } from '@angular/core';
import { BloodGroup } from '../../core/models/user.model';

@Pipe({ name: 'bloodBadge' })
export class BloodBadgePipe implements PipeTransform {
  transform(value: BloodGroup | string): string {
    return value || '?';
  }
}
