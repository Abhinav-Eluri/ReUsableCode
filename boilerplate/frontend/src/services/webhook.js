import api from "./api";

/**
 * Webhook Events Service
 * API calls for managing webhook events (admin only)
 */

export const getWebhookEvents = (params = {}) =>
  api.get("/payments/webhook-events/", { params });

export const getWebhookEvent = (id) =>
  api.get(`/payments/webhook-events/${id}/`);

export const replayWebhookEvent = (id) =>
  api.post(`/payments/webhook-events/${id}/replay/`);
