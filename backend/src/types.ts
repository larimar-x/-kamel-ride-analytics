export type EventType =
  | "ride_posted"
  | "ride_viewed"
  | "ride_requested"
  | "ride_booked"
  | "chat_started";

export interface Event {
  id: string;
  userId: string;
  eventType: EventType;
  timestamp: number;
  rideId?: string;
  origin?: string;
  destination?: string;
}