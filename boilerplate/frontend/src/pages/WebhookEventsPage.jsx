import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { getWebhookEvents, getWebhookEvent, replayWebhookEvent } from '@/services/webhook';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from 'sonner';
import { 
  RefreshCw, 
  Play, 
  Eye, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Webhook,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const statusConfig = {
  processed: { 
    label: 'Processed', 
    variant: 'default',
    icon: CheckCircle2,
    className: 'bg-green-500/10 text-green-500 hover:bg-green-500/20'
  },
  failed: { 
    label: 'Failed', 
    variant: 'destructive',
    icon: XCircle,
    className: 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
  },
  pending: { 
    label: 'Pending', 
    variant: 'secondary',
    icon: Clock,
    className: 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20'
  },
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString();
};

export const WebhookEventsPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [replayingId, setReplayingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [pagination, setPagination] = useState({ page: 1, count: 0, next: null, previous: null });
  const [eventTypes, setEventTypes] = useState([]);

  useEffect(() => {
    fetchEvents();
  }, [statusFilter, eventTypeFilter, pagination.page]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = { page: pagination.page };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (eventTypeFilter !== 'all') params.event_type = eventTypeFilter;
      
      const response = await getWebhookEvents(params);
      setEvents(response.data.results || response.data);
      setPagination(prev => ({
        ...prev,
        count: response.data.count || response.data.length,
        next: response.data.next,
        previous: response.data.previous
      }));
      
      // Extract unique event types for filter
      const types = [...new Set((response.data.results || response.data).map(e => e.event_type))];
      setEventTypes(prev => [...new Set([...prev, ...types])]);
    } catch (error) {
      toast.error('Failed to fetch webhook events');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (event) => {
    try {
      const response = await getWebhookEvent(event.id);
      setSelectedEvent(response.data);
      setDetailsOpen(true);
    } catch (error) {
      toast.error('Failed to fetch event details');
    }
  };

  const handleReplay = async (eventId) => {
    try {
      setReplayingId(eventId);
      const response = await replayWebhookEvent(eventId);
      if (response.data.success) {
        toast.success(response.data.message);
        fetchEvents();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Failed to replay webhook event');
    } finally {
      setReplayingId(null);
    }
  };

  const StatusBadge = ({ status }) => {
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <Badge className={`gap-1.5 ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  if (loading && events.length === 0) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2">Loading webhook events...</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Webhook className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Webhook Events</h1>
                <p className="text-muted-foreground text-sm">
                  Monitor and replay Stripe webhook events
                </p>
              </div>
            </div>
          </div>
          <Button onClick={fetchEvents} variant="outline" className="gap-2">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="processed">Processed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>

          <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
            <SelectTrigger className="w-[280px]">
              <SelectValue placeholder="Filter by event type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Event Types</SelectItem>
              {eventTypes.map(type => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event Type</TableHead>
                <TableHead>Stripe Event ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Processed</TableHead>
                <TableHead>Replays</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No webhook events found
                  </TableCell>
                </TableRow>
              ) : (
                events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-mono text-sm">{event.event_type}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {event.stripe_event_id.slice(0, 20)}...
                    </TableCell>
                    <TableCell><StatusBadge status={event.status} /></TableCell>
                    <TableCell className="text-sm">{formatDate(event.created_at)}</TableCell>
                    <TableCell className="text-sm">{formatDate(event.processed_at)}</TableCell>
                    <TableCell>
                      {event.replay_count > 0 && (
                        <Badge variant="outline">{event.replay_count}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleViewDetails(event)}
                          className="gap-1.5"
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleReplay(event.id)}
                          disabled={replayingId === event.id}
                          className="gap-1.5"
                        >
                          {replayingId === event.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                          Replay
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination.count > 20 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {events.length} of {pagination.count} events
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.previous}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.next}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Event Details Dialog */}
        <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Webhook className="h-5 w-5" />
                Event Details
              </DialogTitle>
              <DialogDescription>
                {selectedEvent?.stripe_event_id}
              </DialogDescription>
            </DialogHeader>
            
            {selectedEvent && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Event Type</label>
                    <p className="font-mono">{selectedEvent.event_type}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Status</label>
                    <div className="mt-1"><StatusBadge status={selectedEvent.status} /></div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Created</label>
                    <p>{formatDate(selectedEvent.created_at)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Processed</label>
                    <p>{formatDate(selectedEvent.processed_at)}</p>
                  </div>
                </div>
                
                {selectedEvent.error_message && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Error Message</label>
                    <p className="text-red-500 bg-red-500/10 p-3 rounded-lg mt-1 font-mono text-sm">
                      {selectedEvent.error_message}
                    </p>
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Payload</label>
                  <pre className="bg-muted p-4 rounded-lg mt-1 overflow-auto text-xs font-mono max-h-[300px]">
                    {JSON.stringify(selectedEvent.payload, null, 2)}
                  </pre>
                </div>
                
                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    onClick={() => handleReplay(selectedEvent.id)}
                    disabled={replayingId === selectedEvent.id}
                    className="gap-2"
                  >
                    {replayingId === selectedEvent.id ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    Replay Event
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};
