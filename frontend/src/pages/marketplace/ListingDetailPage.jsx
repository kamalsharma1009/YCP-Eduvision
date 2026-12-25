import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit3, Flag, Heart, MapPin, MessageCircle, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog, ConfirmDialog } from '../../components/ui/Dialog';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { SmartImage } from '../../components/shared/SmartImage';
import { useToast } from '../../components/ui/Toast';
import { formatCurrency } from '../../lib/utils';

export function ListingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: '', details: '' });
  const [editForm, setEditForm] = useState({ title: '', price: '', status: 'ACTIVE', description: '' });

  const { data, isLoading, error } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => api.get(`/marketplace/listings/${id}`),
  });

  const wishlistMutation = useMutation({
    mutationFn: () => api.post(`/marketplace/listings/${id}/wishlist`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['listing', id] }),
  });

  const reportMutation = useMutation({
    mutationFn: () => api.post(`/marketplace/listings/${id}/report`, reportForm),
    onSuccess: () => {
      setReportOpen(false);
      setReportForm({ reason: '', details: '' });
      toast({ title: 'Report submitted', message: 'Administrators will review this listing.', type: 'success' });
    },
    onError: (err) => toast({ title: 'Report failed', message: err.message, type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/marketplace/listings/${id}`),
    onSuccess: () => {
      toast({ title: 'Listing removed', type: 'info' });
      navigate('/marketplace');
    },
  });

  const editMutation = useMutation({
    mutationFn: () =>
      api.patch(`/marketplace/listings/${id}`, {
        title: editForm.title,
        price: Number(editForm.price),
        status: editForm.status,
        description: editForm.description,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listing', id] });
      setEditOpen(false);
      toast({ title: 'Listing updated', type: 'success' });
    },
    onError: (err) => toast({ title: 'Update failed', message: err.message, type: 'error' }),
  });

  const listing = data?.listing;
  const isOwner = listing && (listing.sellerId === user?.id || user?.role === 'ADMIN');

  return (
    <AppShell>
      <div className="max-w-5xl space-y-6">
        <Link to="/marketplace">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" /> Back to Marketplace
          </Button>
        </Link>

        {isLoading ? (
          <p className="text-sm text-muted">Loading product details...</p>
        ) : error ? (
          <div className="rounded-3xl bg-peach p-6 text-sm">{error.message}</div>
        ) : (
          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-6">
              <SmartImage
                src={listing.imageUrls?.[0] || 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=80'}
                alt={listing.title}
                className="w-full h-80 sm:h-96 object-cover rounded-3xl border border-charcoal/10 bg-stone"
              />
            </div>

            <div className="md:col-span-6 space-y-5">
              <div className="flex items-center gap-2">
                <Badge variant="mint">{listing.category?.name}</Badge>
                <Badge variant="lavender">{listing.condition.replace('_', ' ')}</Badge>
                <Badge>{listing.status}</Badge>
              </div>

              <div>
                <h1 className="font-serif text-3xl font-semibold">{listing.title}</h1>
                <p className="font-serif text-2xl font-semibold text-charcoal mt-2">
                  {formatCurrency(listing.price)}
                </p>
              </div>

              <p className="text-sm text-charcoal/85 leading-relaxed">{listing.description}</p>

              <Card className="bg-stone/50">
                <CardContent className="p-4 space-y-2 text-sm">
                  <p className="font-semibold">Seller: {listing.seller?.fullName}</p>
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> Meetup Spot: {listing.campusLocation || 'Campus'}
                  </p>
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5" />{' '}
                    {listing.contactNote || 'Coordinate meetup on campus.'}
                  </p>
                </CardContent>
              </Card>

              <p className="text-xs text-muted">{data?.notice}</p>

              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => wishlistMutation.mutate()}>
                  <Heart className={`h-4 w-4 ${listing.isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                  {listing.isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                </Button>

                {!isOwner && (
                  <Button variant="ghost" onClick={() => setReportOpen(true)}>
                    <Flag className="h-4 w-4" /> Report Listing
                  </Button>
                )}

                {isOwner && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditForm({
                          title: listing.title,
                          price: listing.price,
                          status: listing.status,
                          description: listing.description,
                        });
                        setEditOpen(true);
                      }}
                    >
                      <Edit3 className="h-4 w-4" /> Edit Listing
                    </Button>
                    <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                      <Trash2 className="h-4 w-4" /> Remove Listing
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <Dialog open={reportOpen} onClose={() => setReportOpen(false)} title="Report Listing">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reportMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input
              label="Reason"
              required
              value={reportForm.reason}
              onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
              placeholder="Prohibited item, misleading description, spam..."
            />
            <Textarea
              label="Additional Details"
              rows={3}
              value={reportForm.details}
              onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={reportMutation.isPending}>Submit Report</Button>
            </div>
          </form>
        </Dialog>

        <Dialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Listing">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              editMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input label="Title" required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Price (INR)" type="number" min={0} required value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} />
              <Select label="Status" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                <option value="ACTIVE">Active</option>
                <option value="RESERVED">Reserved</option>
                <option value="SOLD">Sold</option>
              </Select>
            </div>
            <Textarea label="Description" rows={3} required value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={editMutation.isPending}>Save Changes</Button>
            </div>
          </form>
        </Dialog>

        <ConfirmDialog
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate()}
          title="Remove Listing?"
          description="This will remove the listing from the student marketplace."
          confirmText="Remove"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
