import { BookingState } from "@/components/booking/booking-state";

export default function SeatSelectionLoading() {
  return <BookingState kind="loading" title="Choose your seats" />;
}
