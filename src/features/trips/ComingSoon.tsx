import { Construction } from 'lucide-react';
import { EmptyState } from '@/components/ui';

/** Placeholder for features scheduled after the MVP (spec §9). */
export default function ComingSoon({ feature, spec }: { feature: string; spec: string }) {
  return (
    <EmptyState
      icon={<Construction className="size-6" />}
      title={`${feature} – coming soon`}
      description={`Planned for v1.1 (spec ${spec}). The route and navigation are in place so the feature can be built here.`}
    />
  );
}
