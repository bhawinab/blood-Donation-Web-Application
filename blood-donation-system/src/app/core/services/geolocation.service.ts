import { Injectable } from '@angular/core';
import { Observable, from, BehaviorSubject } from 'rxjs';

export interface Coordinates {
  lat: number;
  lng: number;
}

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  private userLocationSubject = new BehaviorSubject<Coordinates | null>(null);
  userLocation$: Observable<Coordinates | null> = this.userLocationSubject.asObservable();

  /** Request browser geolocation */
  getCurrentPosition(): Observable<Coordinates> {
    return new Observable(observer => {
      if (!navigator.geolocation) {
        observer.error('Geolocation not supported');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const coords: Coordinates = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          };
          this.userLocationSubject.next(coords);
          observer.next(coords);
          observer.complete();
        },
        err => observer.error(err),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  /** Calculate distance between two coordinates (Haversine formula) in km */
  calculateDistance(from: Coordinates, to: Coordinates): number {
    const R = 6371;
    const dLat = this.toRad(to.lat - from.lat);
    const dLng = this.toRad(to.lng - from.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.toRad(from.lat)) *
        Math.cos(this.toRad(to.lat)) *
        Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /** Sort blood banks by proximity to user */
  sortByProximity<T extends { latitude: number; longitude: number }>(
    items: T[],
    userLocation: Coordinates
  ): T[] {
    return [...items].sort((a, b) => {
      const distA = this.calculateDistance(userLocation, { lat: a.latitude, lng: a.longitude });
      const distB = this.calculateDistance(userLocation, { lat: b.latitude, lng: b.longitude });
      return distA - distB;
    });
  }

  private toRad(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
}
