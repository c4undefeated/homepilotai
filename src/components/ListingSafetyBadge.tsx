import SafetyScoreBadge from "@/components/SafetyScoreBadge";
import { useSafetyScore } from "@/hooks/useSafetyScore";

interface ListingSafetyBadgeProps {
  placeId: string;
  lat: number;
  lng: number;
  address: string;
  compact?: boolean;
}

const ListingSafetyBadge = ({ placeId, lat, lng, address, compact }: ListingSafetyBadgeProps) => {
  const { safety_score, loading } = useSafetyScore(placeId, lat, lng, address);
  return <SafetyScoreBadge score={safety_score} loading={loading} compact={compact} />;
};

export default ListingSafetyBadge;
