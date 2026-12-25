import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart, Plus, ShoppingBag, MapPin, Info } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { SmartImage } from '../../components/shared/SmartImage';
import { useToast } from '../../components/ui/Toast';
import { formatCurrency } from '../../lib/utils';

export function MarketplaceHomePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [maxPrice, setMaxPrice] = useState('');
  const [openCreate, setOpenCreate] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    condition: 'GOOD',
    categoryId: '',
    campusLocation: '',
    contactNote: '',
  });
  const [imageFiles, setImageFiles] = useState([]);

  const { data: catData } = useQuery({
    queryKey: ['marketplace-categories'],
    queryFn: () => api.get('/marketplace/categories'),
  });

  const { data: listData, isLoading } = useQuery({
    queryKey: ['marketplace-listings', search, category, sort, maxPrice],
    queryFn: () =>
      api.get(
        `/marketplace/listings?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}&sort=${encodeURIComponent(sort)}&maxPrice=${encodeURIComponent(maxPrice)}`
      ),
  });

  const categories = catData?.categories || [];
  const listings = listData?.listings || [];

  const createMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('price', form.price);
      fd.append('condition', form.condition);
      fd.append('categoryId', form.categoryId || categories[0]?.id || '');
      fd.append('campusLocation', form.campusLocation);
      fd.append('contactNote', form.contactNote);
      for (const f of imageFiles) fd.append('images', f);
      return api.post('/marketplace/listings', fd);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] });
      setOpenCreate(false);
      setForm({ title: '', description: '', price: '', condition: 'GOOD', categoryId: '', campusLocation: '', contactNote: '' });
      setImageFiles([]);
      toast({ title: 'Listing published', type: 'success' });
    },
    onError: (err) => toast({ title: 'Could not publish', message: err.message, type: 'error' }),
  });

  const wishlistMutation = useMutation({
    mutationFn: (id) => api.post(`/marketplace/listings/${id}/wishlist`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  return (
    <AppShell searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search books, calculators, notes...">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Student Marketplace</h1>
            <p className="text-sm text-muted mt-1">Buy and sell textbooks, calculators, and study notes within campus.</p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/marketplace/wishlist">
              <Button variant="outline">
                <Heart className="h-4 w-4" /> Wishlist
              </Button>
            </Link>
            {(user?.role === 'STUDENT' || user?.role === 'ADMIN') && (
              <Button onClick={() => setOpenCreate(true)}>
                <Plus className="h-4 w-4" /> Create Listing
              </Button>
            )}
          </div>
        </div>

        {/* v1 Off-Platform Notice */}
        <div className="rounded-2xl bg-butter/50 border border-amber-200 px-4 py-3 text-xs text-charcoal flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Payments and physical delivery are arranged directly between students outside YCP EduVision v1. Always meet in safe campus locations.
          </span>
        </div>

        {/* Filters & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setCategory('all')}
              className={`rounded-2xl px-4 py-1.5 text-xs font-semibold border transition ${
                category === 'all' ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/10'
              }`}
            >
              All Items
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategory(c.slug)}
                className={`rounded-2xl px-4 py-1.5 text-xs font-semibold border transition ${
                  category === c.slug ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/10'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-24 h-9 rounded-xl border border-charcoal/15 bg-white px-3 text-xs"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-9 rounded-xl border border-charcoal/15 bg-white px-3 text-xs font-medium"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Listings Grid */}
        {isLoading ? (
          <p className="text-sm text-muted">Loading marketplace...</p>
        ) : listings.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="No listings found" description="Try another category or create the first listing." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((item) => (
              <Card key={item.id} className="overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative h-44 bg-stone">
                    <SmartImage
                      src={
                        item.imageUrls?.[0] ||
                        'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&q=80'
                      }
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <button
                      onClick={() => wishlistMutation.mutate(item.id)}
                      className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 flex items-center justify-center shadow-soft hover:scale-105 transition"
                      aria-label="Toggle wishlist"
                    >
                      <Heart
                        className={`h-4 w-4 ${item.isWishlisted ? 'fill-red-500 text-red-500' : 'text-charcoal'}`}
                      />
                    </button>
                    <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold">
                      {item.condition.replace('_', ' ')}
                    </span>
                  </div>

                  <CardContent className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="mint">{item.category?.name}</Badge>
                      <span className="font-serif text-lg font-semibold">{formatCurrency(item.price)}</span>
                    </div>
                    <Link to={`/marketplace/${item.id}`} className="block">
                      <h3 className="font-semibold text-base hover:underline line-clamp-1">{item.title}</h3>
                    </Link>
                    <p className="text-xs text-muted line-clamp-2">{item.description}</p>
                  </CardContent>
                </div>

                <div className="px-5 pb-5 pt-2 border-t border-charcoal/[0.06] flex items-center justify-between text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {item.campusLocation || 'Campus'}
                  </span>
                  <Link to={`/marketplace/${item.id}`}>
                    <Button size="sm" variant="outline">View</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Create Listing Modal */}
        <Dialog open={openCreate} onClose={() => setOpenCreate(false)} title="Create Student Listing">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input
              label="Product Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Operating System Concepts (Silberschatz)"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={form.categoryId || categories[0]?.id || ''}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <Select
                label="Condition"
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
              >
                <option value="NEW">New</option>
                <option value="LIKE_NEW">Like New</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Price (INR)"
                type="number"
                min={0}
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
              <Input
                label="Campus Meetup Spot"
                value={form.campusLocation}
                onChange={(e) => setForm({ ...form, campusLocation: e.target.value })}
                placeholder="Central Library"
              />
            </div>
            <Textarea
              label="Description"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <Input
              label="Privacy-Conscious Contact Note"
              value={form.contactNote}
              onChange={(e) => setForm({ ...form, contactNote: e.target.value })}
              placeholder="Available Mon-Fri 1 PM near Canteen"
            />
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-charcoal/80">Images (optional, max 4)</label>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
                className="text-xs text-muted"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Publishing...' : 'Publish Listing'}
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
