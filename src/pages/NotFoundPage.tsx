import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass className="size-6" />}
      title="Looks like you wandered off the map"
      description="The page you’re looking for doesn’t exist or has moved."
      action={
        <Link to="/" className="rounded-lg bg-ocean-600 px-4 py-2 text-sm font-medium text-white hover:bg-ocean-700">
          Back home
        </Link>
      }
    />
  );
}
