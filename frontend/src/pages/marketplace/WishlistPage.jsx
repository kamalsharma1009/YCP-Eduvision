import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/shared/EmptyState';
import { formatCurrency } from '../../lib/utils';

export function WishlistPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.get('/marketplace/wishlist'),
  });

  const items = data?.items || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Saved Wishlist</h1>
            <p className="text-sm text-muted mt-1">Items you&apos;ve bookmarked from the student marketplace.</p>
          </div>
          <Link to="/marketplace">
            <Button variant="outline">Browse All</Button>
          </Link>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading wishlist...</p>
        ) : items.length === 0 ? (
          <EmptyState icon={Heart} title="Your wishlist is empty" description="Save books or calculators you're interested in." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map(({ listing }) => (
              <Card key={listing.id}>
                <CardContent className="p-5 space-y-3">
                  <img
                    src={listing.imageUrls?.[0] || 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&q=80'}
                    alt={listing.title}
                    className="h-40 w-full object-cover rounded-2xl bg-stone"
                  />
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-base line-clamp-1">{listing.title}</h3>
                    <span className="font-serif font-semibold">{formatCurrency(listing.price)}</span>
                  </div>
                  <Link to={`/marketplace/${listing.id}`} className="block">
                    <Button size="sm" variant="outline" className="w-full">View Details</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
